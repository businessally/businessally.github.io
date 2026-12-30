import mysql from 'mysql2/promise';
import eventConfig from '../shared/event-config.json' with { type: 'json' };

export function getBookingMode() {
  const configured = process.env.BOOKING_MODE ?? eventConfig.bookingMode ?? 'preview';
  return configured === 'live' ? 'live' : 'preview';
}

export function createPool() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is not configured for this server.');
  return mysql.createPool(databaseUrl, {
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: 240_000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    timezone: 'Z',
  });
}

async function columnExists(pool, tableName, columnName) {
  const [rows] = await pool.execute(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?
      LIMIT 1`,
    [tableName, columnName],
  );
  return rows.length > 0;
}

async function indexExists(pool, tableName, indexName) {
  const [rows] = await pool.execute(
    `SELECT 1 FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?
      LIMIT 1`,
    [tableName, indexName],
  );
  return rows.length > 0;
}

async function columnMatches(pool, tableName, columnName, expectedType, expectedDefault) {
  const [rows] = await pool.execute(
    `SELECT column_type AS columnType, column_default AS columnDefault
       FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?
      LIMIT 1`,
    [tableName, columnName],
  );
  if (rows.length === 0) return false;
  return (
    String(rows[0].columnType).toLowerCase() === expectedType.toLowerCase() &&
    String(rows[0].columnDefault ?? '') === expectedDefault
  );
}

export async function initializeDatabase(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_migrations (
      version VARCHAR(100) NOT NULL PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);

  const [v1] = await pool.execute(
    'SELECT version FROM app_migrations WHERE version = ?',
    ['001_reservations'],
  );
  if (v1.length === 0) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS event_slots (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        event_date DATE NOT NULL,
        entry_time TIME NOT NULL,
        slot_label VARCHAR(120) NOT NULL,
        capacity SMALLINT UNSIGNED NOT NULL,
        is_open BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_event_slot (event_date, entry_time)
      ) ENGINE=InnoDB
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reservations (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        booking_reference VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        idempotency_key CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        slot_id BIGINT UNSIGNED NOT NULL,
        event_date DATE NOT NULL,
        entry_time TIME NOT NULL,
        guest_name VARCHAR(100) NOT NULL,
        email VARCHAR(254) NOT NULL,
        party_size TINYINT UNSIGNED NOT NULL,
        status ENUM('reserved', 'cancelled') NOT NULL DEFAULT 'reserved',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_booking_reference (booking_reference),
        UNIQUE KEY uq_idempotency_key (idempotency_key),
        KEY idx_reservations_slot_status (slot_id, status),
        CONSTRAINT fk_reservations_slot FOREIGN KEY (slot_id) REFERENCES event_slots(id)
      ) ENGINE=InnoDB
    `);
    await pool.execute(
      'INSERT IGNORE INTO app_migrations (version) VALUES (?)',
      ['001_reservations'],
    );
  }

  const [v2] = await pool.execute(
    'SELECT version FROM app_migrations WHERE version = ?',
    ['002_reservation_holds_and_quotas'],
  );
  if (v2.length === 0) {
    if (
      !(await columnMatches(
        pool,
        'reservations',
        'status',
        "enum('pending_hold','reserved','cancelled','expired')",
        'pending_hold',
      ))
    ) {
      await pool.query(`
        ALTER TABLE reservations
          MODIFY COLUMN status ENUM('pending_hold', 'reserved', 'cancelled', 'expired') NOT NULL DEFAULT 'pending_hold'
      `);
    }
    if (!(await columnExists(pool, 'reservations', 'expires_at'))) {
      await pool.query(`
        ALTER TABLE reservations
          ADD COLUMN expires_at TIMESTAMP NULL DEFAULT NULL AFTER status
      `);
    }
    if (!(await columnExists(pool, 'reservations', 'client_hash'))) {
      await pool.query(`
        ALTER TABLE reservations
          ADD COLUMN client_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL DEFAULT NULL AFTER expires_at
      `);
    }
    if (!(await indexExists(pool, 'reservations', 'idx_reservations_slot_active'))) {
      await pool.query(`
        ALTER TABLE reservations
          ADD KEY idx_reservations_slot_active (slot_id, status, expires_at)
      `);
    }
    if (!(await indexExists(pool, 'reservations', 'idx_reservations_client_active'))) {
      await pool.query(`
        ALTER TABLE reservations
          ADD KEY idx_reservations_client_active (client_hash, status, expires_at)
      `);
    }
    if (!(await indexExists(pool, 'reservations', 'idx_reservations_email_active'))) {
      await pool.query(`
        ALTER TABLE reservations
          ADD KEY idx_reservations_email_active (email, status, expires_at)
      `);
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS used_booking_challenges (
        challenge_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
        expires_at TIMESTAMP NOT NULL,
        KEY idx_used_challenges_expires (expires_at)
      ) ENGINE=InnoDB
    `);
    await pool.execute(
      'INSERT IGNORE INTO app_migrations (version) VALUES (?)',
      ['002_reservation_holds_and_quotas'],
    );
  }

  const seedRows = eventConfig.dates.flatMap((date) =>
    eventConfig.times.map((time) => [
      date.iso,
      `${time}:00`,
      `${date.label} · ${time} HKT`,
      eventConfig.seatsPerDeparture,
    ]),
  );
  if (seedRows.length > 0) {
    await pool.query(
      `INSERT INTO event_slots (event_date, entry_time, slot_label, capacity)
       VALUES ?
       ON DUPLICATE KEY UPDATE slot_label = VALUES(slot_label), capacity = VALUES(capacity), is_open = TRUE`,
      [seedRows],
    );
  }
}

export { eventConfig };
