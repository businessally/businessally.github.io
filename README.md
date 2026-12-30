# The Nocturne Tramway

A hand-painted exhibition landing page with a database-backed timed-entry reservation flow. The schedule, booking mode, hold duration, quotas, and per-departure seat capacity are configurable for a remix in `shared/event-config.json`.

## Remix the event

Before opening reservations for a real event, edit `shared/event-config.json`:

- Set `"bookingMode": "live"` (the template ships in `"preview"` mode so public Marketplace preview visitors can try the booking dialog safely without writing to the shared template database).
- Update the event name, timezone, event dates/labels, departure times, per-departure capacity, maximum party size, hold duration (`holdDurationMinutes`), and per-guest active seat quota (`maxActiveSeatsPerGuest`).
- Replace the exhibition copy, images, dates, and venue/organizer details for your event.

On server startup, the app applies additive migrations (`001_reservations`, `002_reservation_holds_and_quotas`) and synchronizes configured departure rows without modifying or deleting existing reservation records.

## What reservations do

- **Preview mode (`"bookingMode": "preview"`):** Serves clean configured availability and runs full server-side validation and burst rate limiting, returning a `DEMO-…` reference without inserting rows into MySQL.
- **Live mode (`"bookingMode": "live"`):** Enforces a server-issued single-use cryptographic challenge (`/api/bookings/challenge`), bounded per-client IP burst throttling, transactional per-client and per-email active seat quotas across the event, transactional slot locking, retry idempotency, and automatic expiry of unconfirmed `pending_hold` reservations (`expires_at`). Guest contact details are never returned by any public API.

The template does not take payment, send email confirmations, provide a guest-management dashboard, or define event-specific privacy/retention/legal terms. Add an organizer contact, admission/confirmation process, and an appropriate privacy notice before inviting real guests. Do not advertise the reference as a paid ticket.

## Database and safe testing

The managed database is shared by development and production. Avoid test bookings or destructive queries against the shared database. Run the isolated integration suites instead:

```sh
manus-webdev-test run --empty-db \
  --setup "node server/migrate.mjs" \
  --server "BOOKING_MODE=live pnpm dev" -- pnpm test:integration

manus-webdev-test run --empty-db \
  --setup "node server/migrate.mjs" \
  --server "BOOKING_MODE=preview pnpm dev" -- pnpm test:preview
```

The production container uses the committed Dockerfile; the app listens on `PORT` (default 3000) and reports readiness at `/api/health`.
