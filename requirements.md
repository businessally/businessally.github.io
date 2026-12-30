# Product Requirements — The Nocturne Tramway

## Experience
- Build an interactive storytelling website for a fictional midnight exhibition celebrating vintage neon signage and miniature hand-painted paper-cut dioramas of 1970s Hong Kong.
- Maintain a rich gouache-and-paper-cutout illustration style throughout. Never use photorealistic visuals.
- Use Nano Banana 3-generated transparent foreground and midground layers with background depth planes for scroll-driven multi-layer parallax.
- Provide multiple narrative chapters with visible exhibition identity, coherent narrative copy, and navigable interactions.

## Exhibition and reservations
- Visitors can browse event dates and timed-entry departures, see remaining seat counts, and submit a reservation.
- Collect the guest name, email, party size, selected date/time, and explicit consent needed to administer a reservation.
- Support two configurable operating modes via `shared/event-config.json` (`bookingMode`):
  - **`preview` (Marketplace template default):** Serves clean configured schedule availability and validates the full booking form end to end, returning a `DEMO-…` preview reference without writing guest data to the shared database or mutating live inventory.
  - **`live` (for remixed real events):** Persists time-limited `pending_hold` reservations (`expires_at`), idempotency keys, status, and non-guessable `NT-…` references in the project's managed MySQL database. Keep guest contact data server-side; never return it from public APIs or expose database credentials to the browser.
- Protect live reservations against inventory exhaustion with server-issued single-use cryptographic challenges, bounded per-client IP burst throttling, transactional per-client and per-email active seat quotas across the event, transactional per-departure capacity locking, retry idempotency, and automatic expiry of unconfirmed holds.
- Keep the event schedule, booking mode, hold duration, guest seat quota, timezone, maximum party size, and seat capacity in one shared configuration file that a remix owner can edit before opening a real event.
- Be transparent that this template does not collect payment or send confirmation email. A remix owner must switch `bookingMode` to `"live"` and provide guest-facing organizer contact/admission details and appropriate privacy/retention information before inviting real guests.

## Accessibility and responsiveness
- Support mobile, keyboard use, semantic labels, and reduced-motion preferences.
- Preserve useful content and ticketing if motion is disabled.
- Use a clear, brand-aligned focus indicator, not the previous yellow outline.

## Platform boundaries
- Use the project-managed Webdev server and MySQL database for the booking API.
- Development and published versions share the managed database. Keep tests isolated; never create test reservations in shared live data or delete existing owner data without approval.
- Do not add payment processing, marketing email, or guest-data read/admin endpoints without a separate user request and appropriate access controls.
