import express from 'express';
import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { resolve } from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createPool, eventConfig, getBookingMode, initializeDatabase } from './database.mjs';

const app = express();
const pool = createPool();
const api = express.Router();
const configuredDates = new Set(eventConfig.dates.map((date) => date.iso));
const configuredTimes = new Set(eventConfig.times);

const bookingMode = getBookingMode();
const holdDurationMinutes = Math.max(1, Number(process.env.HOLD_DURATION_MINUTES ?? eventConfig.holdDurationMinutes ?? 15));
const maxActiveSeatsPerGuest = Math.max(1, Number(eventConfig.maxActiveSeatsPerGuest ?? eventConfig.maxPartySize ?? 6));
const rateLimitWindowMs = Math.max(1, Number(eventConfig.rateLimitWindowMinutes ?? 10)) * 60_000;
const rateLimitMaxRequests = Math.max(1, Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? eventConfig.rateLimitMaxRequests ?? 5));
const challengeDifficulty = Math.min(18, Math.max(8, Number(process.env.BOOKING_CHALLENGE_DIFFICULTY ?? 12)));
const challengeTtlMs = 120_000;
const maxRateLimiterEntries = 5_000;

const signingKey = process.env.BOOKING_SIGNING_SECRET
  ? createHash('sha256').update(process.env.BOOKING_SIGNING_SECRET).digest()
  : createHmac('sha256', 'nocturne-booking-signing-v1')
    .update(process.env.DATABASE_URL ?? randomBytes(32))
    .digest();

// Trust the single immediate reverse proxy hop so req.ip reflects the proxy-appended client IP.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

api.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
api.use(express.json({ limit: '12kb', strict: true }));

class HttpError extends Error {
  constructor(status, code, message, retryAfterSeconds = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function createSlidingWindowLimiter(maxRequests, windowMs) {
  const buckets = new Map();
  return function check(key, now = Date.now()) {
    const cutoff = now - windowMs;
    const existing = buckets.get(key);
    const active = existing ? existing.filter((timestamp) => timestamp > cutoff) : [];
    if (active.length >= maxRequests) {
      const oldest = active[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      buckets.set(key, active);
      return { allowed: false, retryAfterSeconds };
    }
    active.push(now);
    buckets.delete(key);
    buckets.set(key, active);
    if (buckets.size > maxRateLimiterEntries) {
      for (const [entryKey, timestamps] of buckets) {
        if (buckets.size <= maxRateLimiterEntries) break;
        const fresh = timestamps.filter((timestamp) => timestamp > cutoff);
        if (fresh.length === 0) buckets.delete(entryKey);
        else buckets.delete(entryKey);
      }
    }
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

const checkBookingRateLimit = createSlidingWindowLimiter(rateLimitMaxRequests, rateLimitWindowMs);
const checkChallengeRateLimit = createSlidingWindowLimiter(Math.max(20, rateLimitMaxRequests * 4), rateLimitWindowMs);

function getClientHash(req) {
  const rawIp = typeof req.ip === 'string' && req.ip.length > 0 ? req.ip : (req.socket?.remoteAddress ?? 'unknown');
  const normalizedIp = rawIp.startsWith('::ffff:') ? rawIp.slice(7) : rawIp;
  return createHmac('sha256', signingKey).update(`client:${normalizedIp}`).digest('hex');
}

function signChallenge({ challengeId, salt, difficulty, expiresAtMs, clientHash }) {
  return createHmac('sha256', signingKey)
    .update(`challenge:${challengeId}:${salt}:${difficulty}:${expiresAtMs}:${clientHash}`)
    .digest('hex');
}

function hasLeadingZeroBits(buffer, bits) {
  const fullBytes = Math.floor(bits / 8);
  const remainder = bits % 8;
  for (let i = 0; i < fullBytes; i += 1) {
    if (buffer[i] !== 0) return false;
  }
  if (remainder === 0) return true;
  const mask = (0xff << (8 - remainder)) & 0xff;
  return (buffer[fullBytes] & mask) === 0;
}

function verifyChallengePayload(challenge, clientHash) {
  if (!challenge || typeof challenge !== 'object' || Array.isArray(challenge)) {
    throw new HttpError(400, 'invalid_challenge', 'Complete the reservation verification and try again.');
  }
  const challengeId = typeof challenge.challengeId === 'string' ? challenge.challengeId : '';
  const salt = typeof challenge.salt === 'string' ? challenge.salt : '';
  const signature = typeof challenge.signature === 'string' ? challenge.signature : '';
  const nonce = typeof challenge.nonce === 'string' ? challenge.nonce : '';
  const difficulty = Number(challenge.difficulty);
  const expiresAtMs = Number(challenge.expiresAtMs);

  if (!/^[0-9a-f]{32}$/.test(challengeId) || !/^[0-9a-f]{16}$/.test(salt) || !/^[0-9a-f]{64}$/.test(signature)) {
    throw new HttpError(400, 'invalid_challenge', 'Verification token is invalid. Please try submitting again.');
  }
  if (!/^[0-9a-zA-Z_-]{1,32}$/.test(nonce) || difficulty !== challengeDifficulty || !Number.isFinite(expiresAtMs)) {
    throw new HttpError(400, 'invalid_challenge', 'Verification challenge parameters are invalid. Please try again.');
  }
  if (expiresAtMs <= Date.now()) {
    throw new HttpError(400, 'challenge_expired', 'Your verification step expired. Please submit again.');
  }

  const expectedSignature = signChallenge({ challengeId, salt, difficulty, expiresAtMs, clientHash });
  const actualBuf = Buffer.from(signature, 'hex');
  const expectedBuf = Buffer.from(expectedSignature, 'hex');
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    throw new HttpError(403, 'invalid_challenge', 'Verification signature did not match. Please refresh and try again.');
  }

  const digest = createHash('sha256').update(`${challengeId}:${salt}:${nonce}`).digest();
  if (!hasLeadingZeroBits(digest, difficulty)) {
    throw new HttpError(400, 'invalid_challenge', 'Verification check was incomplete. Please try submitting again.');
  }

  return { challengeId, expiresAtSeconds: Math.ceil(expiresAtMs / 1000) };
}

function toIsoTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value).includes('T') ? String(value) : `${String(value).replace(' ', 'T')}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function bookingPayload(row) {
  return {
    reference: row.booking_reference,
    date: row.eventDate,
    time: row.entryTime,
    partySize: Number(row.partySize),
    status: row.status ?? 'pending_hold',
    expiresAt: toIsoTimestamp(row.expiresAt),
  };
}

function sameRequest(row, body) {
  return row.eventDate === body.date
    && row.entryTime === body.time
    && Number(row.partySize) === body.partySize
    && row.guestName === body.fullName
    && row.email === body.email;
}

function isRowActive(row, nowMs = Date.now()) {
  if (row.status === 'reserved') return true;
  if (row.status !== 'pending_hold') return false;
  const iso = toIsoTimestamp(row.expiresAt);
  return iso !== null && Date.parse(iso) > nowMs;
}

async function findByIdempotencyKey(key) {
  const [rows] = await pool.execute(
    `SELECT booking_reference, DATE_FORMAT(event_date, '%Y-%m-%d') AS eventDate,
            TIME_FORMAT(entry_time, '%H:%i') AS entryTime, party_size AS partySize,
            guest_name AS guestName, email, status, expires_at AS expiresAt,
            client_hash AS clientHash
       FROM reservations WHERE idempotency_key = ? LIMIT 1`,
    [key],
  );
  return rows[0] ?? null;
}

async function saveReservation(body, clientHash) {
  const connection = await pool.getConnection();
  let transactionOpen = false;
  try {
    await connection.beginTransaction();
    transactionOpen = true;

    const [existingRows] = await connection.execute(
      `SELECT booking_reference, DATE_FORMAT(event_date, '%Y-%m-%d') AS eventDate,
              TIME_FORMAT(entry_time, '%H:%i') AS entryTime, party_size AS partySize,
              guest_name AS guestName, email, status, expires_at AS expiresAt,
              client_hash AS clientHash
         FROM reservations WHERE idempotency_key = ? LIMIT 1`,
      [body.idempotencyKey],
    );
    const existing = existingRows[0];
    if (existing) {
      const sameOwner = !existing.clientHash || existing.clientHash === clientHash;
      if (!sameRequest(existing, body) || !sameOwner) {
        throw new HttpError(409, 'idempotency_conflict', 'This submission key was already used for another reservation. Please submit again.');
      }
      if (!isRowActive(existing)) {
        throw new HttpError(409, 'hold_expired', 'That previous reservation hold has expired. Please submit a new reservation.');
      }
      await connection.commit();
      transactionOpen = false;
      return { status: 200, booking: bookingPayload(existing) };
    }

    const verifiedChallenge = verifyChallengePayload(body.challenge, clientHash);
    try {
      await connection.execute(
        'INSERT INTO used_booking_challenges (challenge_id, expires_at) VALUES (?, FROM_UNIXTIME(?))',
        [verifiedChallenge.challengeId, verifiedChallenge.expiresAtSeconds],
      );
    } catch (error) {
      if (error?.code === 'ER_DUP_ENTRY') {
        throw new HttpError(400, 'invalid_challenge', 'That verification token was already used. Please submit again.');
      }
      throw error;
    }

    const [slotRows] = await connection.execute(
      `SELECT id, capacity FROM event_slots
        WHERE event_date = ? AND entry_time = ? AND is_open = TRUE
        FOR UPDATE`,
      [body.date, `${body.time}:00`],
    );
    const slot = slotRows[0];
    if (!slot) throw new HttpError(404, 'departure_unavailable', 'That departure is no longer available. Choose another time.');

    // Atomically release any expired holds affecting this departure, client, or email.
    await connection.execute(
      `UPDATE reservations
          SET status = 'expired'
        WHERE status = 'pending_hold'
          AND expires_at IS NOT NULL
          AND expires_at <= UTC_TIMESTAMP()
          AND (slot_id = ? OR client_hash = ? OR email = ?)`,
      [slot.id, clientHash, body.email],
    );

    // Enforce DB-backed burst limit per client across instances/restarts.
    const [recentRows] = await connection.execute(
      `SELECT COUNT(*) AS recentCount FROM reservations
        WHERE client_hash = ?
          AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? SECOND)`,
      [clientHash, Math.ceil(rateLimitWindowMs / 1000)],
    );
    if (Number(recentRows[0]?.recentCount ?? 0) >= rateLimitMaxRequests) {
      throw new HttpError(
        429,
        'rate_limited',
        'Too many reservation requests from this network. Please wait a few minutes before trying again.',
        Math.ceil(rateLimitWindowMs / 1000),
      );
    }

    // Lock active rows for this slot, client, and email in one query to enforce both
    // per-guest/client quotas and per-departure capacity atomically.
    const [activeRows] = await connection.execute(
      `SELECT slot_id AS slotId, client_hash AS clientHash, email, party_size AS partySize
         FROM reservations
        WHERE (slot_id = ? OR client_hash = ? OR email = ?)
          AND (status = 'reserved' OR (status = 'pending_hold' AND expires_at > UTC_TIMESTAMP()))
        FOR UPDATE`,
      [slot.id, clientHash, body.email],
    );

    let slotReserved = 0;
    let clientActiveSeats = 0;
    let emailActiveSeats = 0;
    for (const row of activeRows) {
      const seats = Number(row.partySize);
      if (Number(row.slotId) === Number(slot.id)) slotReserved += seats;
      if (row.clientHash === clientHash) clientActiveSeats += seats;
      if (row.email === body.email) emailActiveSeats += seats;
    }

    if (clientActiveSeats + body.partySize > maxActiveSeatsPerGuest || emailActiveSeats + body.partySize > maxActiveSeatsPerGuest) {
      throw new HttpError(
        429,
        'quota_exceeded',
        `You can hold up to ${maxActiveSeatsPerGuest} active seats across this event. Wait for an existing hold to expire or choose fewer guests.`,
      );
    }

    const remaining = Number(slot.capacity) - slotReserved;
    if (body.partySize > remaining) {
      throw new HttpError(409, 'not_enough_seats', remaining > 0
        ? `Only ${remaining} ${remaining === 1 ? 'seat is' : 'seats are'} left at this time. Choose fewer guests or another departure.`
        : 'This departure has sold out. Choose another time.');
    }

    const reference = `NT-${randomBytes(5).toString('hex').toUpperCase()}`;
    const holdSeconds = Math.max(1, Math.round(Number(process.env.HOLD_DURATION_SECONDS ?? (holdDurationMinutes * 60))));
    const expiresAtDate = new Date(Date.now() + holdSeconds * 1000);
    await connection.execute(
      `INSERT INTO reservations
         (booking_reference, idempotency_key, slot_id, event_date, entry_time,
          guest_name, email, party_size, status, expires_at, client_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_hold', DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND), ?)`,
      [
        reference,
        body.idempotencyKey,
        slot.id,
        body.date,
        `${body.time}:00`,
        body.fullName,
        body.email,
        body.partySize,
        holdSeconds,
        clientHash,
      ],
    );
    await connection.commit();
    transactionOpen = false;

    // Best-effort cleanup of expired single-use challenge records outside the transaction.
    void pool.execute(
      'DELETE FROM used_booking_challenges WHERE expires_at <= UTC_TIMESTAMP() LIMIT 100',
    ).catch(() => undefined);

    return {
      status: 201,
      booking: {
        reference,
        date: body.date,
        time: body.time,
        partySize: body.partySize,
        status: 'pending_hold',
        expiresAt: expiresAtDate.toISOString(),
      },
      remainingSeats: Math.max(0, remaining - body.partySize),
      previewOnly: false,
    };
  } catch (error) {
    if (transactionOpen) await connection.rollback();
    if (error?.code === 'ER_DUP_ENTRY') {
      const existing = await findByIdempotencyKey(body.idempotencyKey);
      const sameOwner = existing && (!existing.clientHash || existing.clientHash === clientHash);
      if (existing && sameOwner && sameRequest(existing, body)) {
        if (!isRowActive(existing)) {
          throw new HttpError(409, 'hold_expired', 'That previous reservation hold has expired. Please submit a new reservation.');
        }
        return { status: 200, booking: bookingPayload(existing) };
      }
      if (existing) throw new HttpError(409, 'idempotency_conflict', 'This submission key was already used for another reservation. Please submit again.');
    }
    throw error;
  } finally {
    connection.release();
  }
}

api.get('/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true });
});

api.get('/availability', async (_req, res) => {
  const isoDates = eventConfig.dates.map((date) => date.iso);
  if (isoDates.length === 0) {
    return res.json({ timezone: eventConfig.timezone, bookingMode, holdDurationMinutes, maxActiveSeatsPerGuest, slots: [] });
  }
  const placeholders = isoDates.map(() => '?').join(', ');

  if (bookingMode === 'preview') {
    // In Marketplace preview mode, serve clean configured slot capacities without
    // reading or reflecting rows stored in the live reservations table.
    const [rows] = await pool.execute(
      `SELECT DATE_FORMAT(event_date, '%Y-%m-%d') AS date,
              TIME_FORMAT(entry_time, '%H:%i') AS time,
              capacity
         FROM event_slots
        WHERE event_date IN (${placeholders}) AND is_open = TRUE
        ORDER BY event_date, entry_time`,
      isoDates,
    );
    return res.json({
      timezone: eventConfig.timezone,
      bookingMode,
      holdDurationMinutes,
      maxActiveSeatsPerGuest,
      slots: rows.map((row) => {
        const capacity = Number(row.capacity);
        return { date: row.date, time: row.time, capacity, remaining: capacity };
      }),
    });
  }

  const [rows] = await pool.execute(
    `SELECT DATE_FORMAT(s.event_date, '%Y-%m-%d') AS date,
            TIME_FORMAT(s.entry_time, '%H:%i') AS time,
            s.capacity AS capacity,
            COALESCE(SUM(CASE
              WHEN r.status = 'reserved' OR (r.status = 'pending_hold' AND r.expires_at > UTC_TIMESTAMP())
              THEN r.party_size
              ELSE 0
            END), 0) AS reserved
       FROM event_slots s
       LEFT JOIN reservations r ON r.slot_id = s.id
      WHERE s.event_date IN (${placeholders}) AND s.is_open = TRUE
      GROUP BY s.id, s.event_date, s.entry_time, s.capacity
      ORDER BY s.event_date, s.entry_time`,
    isoDates,
  );
  return res.json({
    timezone: eventConfig.timezone,
    bookingMode,
    holdDurationMinutes,
    maxActiveSeatsPerGuest,
    slots: rows.map((row) => {
      const capacity = Number(row.capacity);
      return { date: row.date, time: row.time, capacity, remaining: Math.max(0, capacity - Number(row.reserved)) };
    }),
  });
});

api.get('/bookings/challenge', (req, res) => {
  const clientHash = getClientHash(req);
  const limit = checkChallengeRateLimit(clientHash);
  if (!limit.allowed) {
    throw new HttpError(
      429,
      'rate_limited',
      'Too many verification requests from this network. Please wait a moment and try again.',
      limit.retryAfterSeconds,
    );
  }
  const challengeId = randomBytes(16).toString('hex');
  const salt = randomBytes(8).toString('hex');
  const expiresAtMs = Date.now() + challengeTtlMs;
  const signature = signChallenge({ challengeId, salt, difficulty: challengeDifficulty, expiresAtMs, clientHash });
  res.json({
    bookingMode,
    challengeId,
    salt,
    difficulty: challengeDifficulty,
    expiresAtMs,
    signature,
  });
});

api.post('/bookings', async (req, res) => {
  const clientHash = getClientHash(req);
  const limit = checkBookingRateLimit(clientHash);
  if (!limit.allowed) {
    throw new HttpError(
      429,
      'rate_limited',
      'Too many reservation attempts from this network. Please wait a few minutes before trying again.',
      limit.retryAfterSeconds,
    );
  }

  const input = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const fullName = typeof input.fullName === 'string' ? input.fullName.normalize('NFC').trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const date = typeof input.date === 'string' ? input.date : '';
  const time = typeof input.time === 'string' ? input.time : '';
  const partySize = Number(input.partySize);
  const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey : '';

  if (fullName.length < 2 || fullName.length > 100 || /[\u0000-\u001f\u007f]/.test(fullName)) {
    throw new HttpError(400, 'invalid_name', 'Enter a name between 2 and 100 characters.');
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'invalid_email', 'Enter a valid email address.');
  }
  if (!configuredDates.has(date) || !configuredTimes.has(time)) {
    throw new HttpError(400, 'invalid_departure', 'Choose a date and time from the listed schedule.');
  }
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > eventConfig.maxPartySize) {
    throw new HttpError(400, 'invalid_party_size', `Choose between 1 and ${eventConfig.maxPartySize} guests.`);
  }
  if (input.consent !== true) {
    throw new HttpError(400, 'consent_required', 'Please confirm how your contact details will be used.');
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    throw new HttpError(400, 'invalid_request_key', 'Refresh the form and try again.');
  }

  if (bookingMode === 'preview') {
    // Validate against the configured slot read-only and return a simulated preview
    // reference without writing to or mutating the shared live database.
    const [slotRows] = await pool.execute(
      `SELECT capacity FROM event_slots
        WHERE event_date = ? AND entry_time = ? AND is_open = TRUE
        LIMIT 1`,
      [date, `${time}:00`],
    );
    const slot = slotRows[0];
    if (!slot) throw new HttpError(404, 'departure_unavailable', 'That departure is no longer available. Choose another time.');
    const capacity = Number(slot.capacity);
    if (partySize > capacity) {
      throw new HttpError(409, 'not_enough_seats', `Only ${capacity} seats are configured for this departure.`);
    }
    const reference = `DEMO-${createHmac('sha256', signingKey).update(`preview:${idempotencyKey}`).digest('hex').slice(0, 8).toUpperCase()}`;
    return res.status(200).json({
      booking: {
        reference,
        date,
        time,
        partySize,
        status: 'preview',
        expiresAt: null,
      },
      remainingSeats: capacity,
      previewOnly: true,
    });
  }

  const result = await saveReservation({
    fullName,
    email,
    date,
    time,
    partySize,
    idempotencyKey,
    challenge: input.challenge,
  }, clientHash);
  return res.status(result.status).json({
    booking: result.booking,
    remainingSeats: result.remainingSeats,
    previewOnly: false,
  });
});

api.use((_req, res) => res.status(404).json({ error: 'not_found', message: 'This API route does not exist.' }));
app.use('/api', api);
app.use((error, req, res, next) => {
  if (!req.path.startsWith('/api/')) return next(error);
  if (error instanceof HttpError) {
    if (error.retryAfterSeconds) {
      res.setHeader('Retry-After', String(error.retryAfterSeconds));
    }
    return res.status(error.status).json({ error: error.code, message: error.message });
  }
  if (error?.type === 'entity.parse.failed' || error instanceof SyntaxError) {
    return res.status(400).json({ error: 'invalid_json', message: 'The reservation details could not be read.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'request_too_large', message: 'The reservation form is too large.' });
  }
  console.error('Reservation API request failed:', error?.code ?? 'unknown_error');
  return res.status(500).json({ error: 'reservation_unavailable', message: 'We could not save this reservation right now. Please try again.' });
});

async function start() {
  await initializeDatabase(pool);
  const httpServer = createServer(app);
  let vite;

  if (process.env.NODE_ENV === 'production') {
    const publicDir = resolve('dist');
    app.use(express.static(publicDir, { index: false }));
    app.get('/', (_req, res) => res.sendFile(resolve(publicDir, 'index.html')));
  } else {
    vite = await createViteServer({
      configFile: resolve('vite.config.ts'),
      server: { middlewareMode: { server: httpServer }, ws: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => console.log(`Nocturne app listening on ${port} (${bookingMode} mode).`));

  const shutdown = () => {
    httpServer.close(async () => {
      await vite?.close();
      await pool.end();
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

start().catch(async (error) => {
  console.error('Nocturne server could not start:', error?.code ?? 'startup_error');
  await pool.end();
  process.exitCode = 1;
});
