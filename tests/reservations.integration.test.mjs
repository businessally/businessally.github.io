import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import test from 'node:test';
import mysql from 'mysql2/promise';
import { createPool, initializeDatabase } from '../server/database.mjs';

const baseUrl = process.env.MANUS_WEBDEV_TEST_BASE_URL;
assert.ok(baseUrl, 'Run these integration tests with manus-webdev-test --server.');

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

async function fetchAndSolveChallenge(clientIp) {
  const response = await fetch(`${baseUrl}/api/bookings/challenge`, {
    headers: { 'X-Forwarded-For': clientIp },
    cache: 'no-store',
  });
  assert.equal(response.status, 200);
  const challenge = await response.json();
  for (let attempt = 0; attempt < 250_000; attempt += 1) {
    const nonce = attempt.toString(36);
    const digest = createHash('sha256')
      .update(`${challenge.challengeId}:${challenge.salt}:${nonce}`)
      .digest();
    if (hasLeadingZeroBits(digest, challenge.difficulty)) {
      return { ...challenge, nonce };
    }
  }
  throw new Error('Failed to solve booking challenge.');
}

async function postReservation(overrides = {}, { clientIp = `198.51.100.${Math.floor(Math.random() * 200) + 1}`, solveChallenge = true } = {}) {
  const challenge = solveChallenge && overrides.challenge === undefined
    ? await fetchAndSolveChallenge(clientIp)
    : overrides.challenge;
  const body = {
    fullName: 'Alex Night',
    email: `alex-${randomUUID()}@example.test`,
    date: '2026-12-18',
    time: '19:00',
    partySize: 2,
    consent: true,
    idempotencyKey: randomUUID(),
    challenge,
    ...overrides,
  };
  const response = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': clientIp,
    },
    body: JSON.stringify(body),
  });
  return { response, body, result: await response.json() };
}

test('health endpoint responds only after the database is reachable', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('availability reflects seeded seat inventory in live mode', async () => {
  const response = await fetch(`${baseUrl}/api/availability`, { cache: 'no-store' });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.bookingMode, 'live');
  assert.equal(payload.slots.length, 30);
  assert.deepEqual(payload.slots[0], { date: '2026-12-18', time: '19:00', capacity: 12, remaining: 12 });
});

test('server rejects a reservation without explicit data-use consent', async () => {
  const { response, result } = await postReservation({ consent: false }, { clientIp: '198.51.100.11', solveChallenge: false });
  assert.equal(response.status, 400);
  assert.equal(result.error, 'consent_required');
});

test('server requires a valid single-use verification challenge in live mode', async () => {
  const missing = await postReservation({ challenge: undefined }, { clientIp: '198.51.100.12', solveChallenge: false });
  assert.equal(missing.response.status, 400);
  assert.equal(missing.result.error, 'invalid_challenge');

  const solved = await fetchAndSolveChallenge('198.51.100.13');
  const first = await postReservation({ challenge: solved, date: '2026-12-19', time: '19:00', partySize: 1 }, { clientIp: '198.51.100.13', solveChallenge: false });
  assert.equal(first.response.status, 201);

  const replay = await postReservation({ challenge: solved, date: '2026-12-19', time: '19:00', partySize: 1 }, { clientIp: '198.51.100.13', solveChallenge: false });
  assert.equal(replay.response.status, 400);
  assert.equal(replay.result.error, 'invalid_challenge');
});

test('a successful live reservation creates a timed hold, returns no PII, and retries idempotently', async () => {
  const clientIp = '198.51.100.20';
  const submission = await postReservation({ partySize: 2 }, { clientIp });
  assert.equal(submission.response.status, 201);
  assert.equal(submission.result.previewOnly, false);
  assert.match(submission.result.booking.reference, /^NT-[A-F0-9]{10}$/);
  assert.equal(submission.result.booking.status, 'pending_hold');
  assert.ok(Date.parse(submission.result.booking.expiresAt) > Date.now());
  assert.equal(submission.result.booking.date, '2026-12-18');
  assert.equal(submission.result.booking.time, '19:00');
  assert.equal(submission.result.booking.partySize, 2);
  assert.equal(JSON.stringify(submission.result).includes(submission.body.email), false);
  assert.equal(JSON.stringify(submission.result).includes(submission.body.fullName), false);

  const retry = await postReservation({ ...submission.body }, { clientIp, solveChallenge: false });
  assert.equal(retry.response.status, 200);
  assert.equal(retry.result.booking.reference, submission.result.booking.reference);

  const inventoryResponse = await fetch(`${baseUrl}/api/availability`, { cache: 'no-store' });
  const { slots } = await inventoryResponse.json();
  const first = slots.find((slot) => slot.date === submission.body.date && slot.time === submission.body.time);
  assert.equal(first.remaining, 10);
});

test('per-client active seat quota prevents one visitor from exhausting departures with fake emails', async () => {
  const clientIp = '198.51.100.30';
  const first = await postReservation({ date: '2026-12-20', time: '20:00', partySize: 6 }, { clientIp });
  assert.equal(first.response.status, 201);

  const second = await postReservation({ date: '2026-12-20', time: '20:30', partySize: 1 }, { clientIp });
  assert.equal(second.response.status, 429);
  assert.equal(second.result.error, 'quota_exceeded');
});

test('per-client burst rate limit throttles repeated booking submissions', async () => {
  const clientIp = '198.51.100.40';
  const statuses = [];
  for (let i = 0; i < 6; i += 1) {
    const attempt = await postReservation({ date: '2026-12-21', time: '19:00', partySize: 1 }, { clientIp });
    statuses.push(attempt.response.status);
  }
  assert.equal(statuses[5], 429);
});

test('expired pending holds are excluded from availability and atomically released on new bookings', async () => {
  const clientIp = '198.51.100.50';
  const held = await postReservation({ date: '2026-12-22', time: '21:00', partySize: 6 }, { clientIp });
  assert.equal(held.response.status, 201);

  // Move expires_at into the past in the isolated test DB to verify atomic expiry handling.
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  try {
    await conn.execute(
      'UPDATE reservations SET expires_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE) WHERE booking_reference = ?',
      [held.result.booking.reference],
    );
  } finally {
    await conn.end();
  }

  const availResponse = await fetch(`${baseUrl}/api/availability`, { cache: 'no-store' });
  const { slots } = await availResponse.json();
  const slot = slots.find((s) => s.date === '2026-12-22' && s.time === '21:00');
  assert.equal(slot.remaining, 12);

  // The same client can now hold seats again because their previous hold expired and releases atomically.
  const next = await postReservation({ date: '2026-12-22', time: '21:00', partySize: 4 }, { clientIp });
  assert.equal(next.response.status, 201);
  assert.equal(next.result.remainingSeats, 8);
});

test('concurrent reservations from distinct clients cannot exceed a departure capacity', async () => {
  const attempts = await Promise.all([
    postReservation({ time: '19:30', partySize: 6 }, { clientIp: '198.51.100.61' }),
    postReservation({ time: '19:30', partySize: 6 }, { clientIp: '198.51.100.62' }),
    postReservation({ time: '19:30', partySize: 6 }, { clientIp: '198.51.100.63' }),
  ]);
  assert.deepEqual(attempts.map((attempt) => attempt.response.status).sort(), [201, 201, 409]);

  const response = await fetch(`${baseUrl}/api/availability`, { cache: 'no-store' });
  const { slots } = await response.json();
  const contested = slots.find((slot) => slot.date === '2026-12-18' && slot.time === '19:30');
  assert.equal(contested.remaining, 0);
});

test('server rejects a party size above the configured maximum', async () => {
  const { response, result } = await postReservation({ partySize: 7 }, { clientIp: '198.51.100.70', solveChallenge: false });
  assert.equal(response.status, 400);
  assert.equal(result.error, 'invalid_party_size');
});

test('startup migrations use app_migrations and are idempotent on a schema-only Marketplace copy', async () => {
  const pool = createPool();
  try {
    const [tableRows] = await pool.query('SHOW TABLES');
    const tableNames = tableRows.map((row) => Object.values(row)[0]).sort();
    assert.deepEqual(tableNames, [
      'app_migrations',
      'event_slots',
      'reservations',
      'used_booking_challenges',
    ]);
    assert.equal(tableNames.includes('schema_migrations'), false);

    // Simulate a Marketplace schema-only clone: tables exist, app_migrations has 0 rows.
    await pool.query('DELETE FROM app_migrations');
    await Promise.all([initializeDatabase(pool), initializeDatabase(pool)]);

    const [versions] = await pool.query('SELECT version FROM app_migrations ORDER BY version ASC');
    assert.deepEqual(
      versions.map((row) => row.version),
      ['001_reservations', '002_reservation_holds_and_quotas'],
    );
  } finally {
    await pool.end();
  }
});
