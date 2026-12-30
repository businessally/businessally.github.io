import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import mysql from 'mysql2/promise';

const baseUrl = process.env.MANUS_WEBDEV_TEST_BASE_URL;
assert.ok(baseUrl, 'Run these integration tests with manus-webdev-test --server.');

test('preview mode serves clean full inventory and never mutates the reservations table', async () => {
  // Seed one pre-existing reservation row in the isolated test DB to confirm preview mode
  // protects existing rows without exposing or mutating them.
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  try {
    const [[slot]] = await conn.execute(
      `SELECT id FROM event_slots WHERE event_date = '2026-12-22' AND entry_time = '21:30:00' LIMIT 1`,
    );
    await conn.execute(
      `INSERT INTO reservations
         (booking_reference, idempotency_key, slot_id, event_date, entry_time,
          guest_name, email, party_size, status)
       VALUES ('NT-EXISTING01', ?, ?, '2026-12-22', '21:30:00', 'Existing Row', 'row@test.com', 2, 'reserved')`,
      [randomUUID(), slot.id],
    );
  } finally {
    await conn.end();
  }

  const availResponse = await fetch(`${baseUrl}/api/availability`, { cache: 'no-store' });
  assert.equal(availResponse.status, 200);
  const avail = await availResponse.json();
  assert.equal(avail.bookingMode, 'preview');
  const dec22 = avail.slots.find((s) => s.date === '2026-12-22' && s.time === '21:30');
  assert.equal(dec22.remaining, 12);

  const key = randomUUID();
  const bookingResponse = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '198.51.100.88' },
    body: JSON.stringify({
      fullName: 'Preview Visitor',
      email: 'visitor@example.test',
      date: '2026-12-22',
      time: '21:30',
      partySize: 2,
      consent: true,
      idempotencyKey: key,
    }),
  });
  assert.equal(bookingResponse.status, 200);
  const payload = await bookingResponse.json();
  assert.equal(payload.previewOnly, true);
  assert.match(payload.booking.reference, /^DEMO-[A-F0-9]{8}$/);

  const verifyConn = await mysql.createConnection(process.env.DATABASE_URL);
  try {
    const [[counts]] = await verifyConn.query('SELECT COUNT(*) AS total FROM reservations');
    assert.equal(Number(counts.total), 1);
  } finally {
    await verifyConn.end();
  }
});
