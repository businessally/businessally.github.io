# Architecture & Design — The Nocturne Tramway

## Product architecture
A full-stack Vite + React + TypeScript Webdev application. Express serves the Vite middleware in development and the built frontend plus booking API in production. Express exposes `/api/health`, `/api/availability`, `/api/bookings/challenge`, and public `POST /api/bookings`; attendee details never appear in public reads.

The managed MySQL database stores departure schedules (`event_slots`), reservations (`reservations`), and single-use anti-abuse challenge IDs (`used_booking_challenges`). `shared/event-config.json` is the single editable source for `bookingMode` (`"preview"` or `"live"`), schedule, timezone, hold duration, active seat quota, burst rate limits, and per-departure capacity. Startup performs additive schema migrations (`001_reservations`, `002_reservation_holds_and_quotas`) plus idempotent slot seeding without altering existing reservation rows.

In `"preview"` mode (default for Marketplace templates), `GET /api/availability` serves clean configured seat counts from `event_slots`, and `POST /api/bookings` validates all inputs with burst rate limiting and returns a `DEMO-…` preview reference without writing to `reservations`. In `"live"` mode, `POST /api/bookings` enforces bounded per-client IP burst throttling (using `trust proxy: 1` and a server-salted `client_hash`), verifies and atomically consumes a single-use HMAC-signed SHA-256 challenge, locks the departure and active reservation rows in an InnoDB transaction, atomically expires timed-out `pending_hold` rows, enforces per-client and per-email active seat quotas across the event, preserves retry idempotency, and stores a time-limited `pending_hold` reservation (`expires_at`) with a private `NT-…` reference.

Art assets are authored with Nano Banana 3, staged outside the project, converted to optimized WebP and hosted from managed public storage. The app references those stable storage paths.

## Design direction
The user specified the style: tactile 1970s Hong Kong gouache miniature and paper-cut diorama. No alternate directions are proposed.

- **Design Movement:** Hong Kong retro-modern illustration translated into a miniature paper theatre; editorial web-cinema pacing.
- **Core Principles:** (1) layered, cut-paper depth rather than flat decoration; (2) human-scale neighborhood details; (3) warm pockets of neon in an ink-blue night; (4) calm legibility over spectacle.
- **Color Philosophy:** Ink / harbor blue establishes the nocturnal world, vermilion and persimmon signal tram and wayfinding, jade cools the shadows, and warm paper cream carries readable copy and ticket actions.
- **Layout Paradigm:** One full-screen cinematic stage floats above a long narrative scroll rail. Chapter copy occupies scene-specific negative space; date selection is a clearly separated, tactile ticket counter rather than a generic grid of cards.
- **Signature Elements:** Layered scalloped paper edges, a tiny golden route-dot, and a fine tram-line divider motif.
- **Interaction Philosophy:** Scroll as a slow ride through the city. Depth planes move at distinct scales; controls remain predictable, low-friction and keyboard accessible.
- **Animation:** Dolly zoom from far to near planes, modest opposing pointer parallax on desktop, smooth cross-dissolves rather than hard clipped scene wipes, and reduced-motion fallback.
- **Typography System:** Cormorant Garamond for expressive exhibit headlines; DM Sans for crisp utility copy and booking controls. Use available CSS fallbacks and responsive clamp sizing.
- **Brand Essence:** A midnight ride through painted memories of Hong Kong, for curious night wanderers; intimate, luminous, handmade.
- **Brand Voice:** Observant, lyrical, concrete. Examples: “Follow the last warm window.” “Choose a night; we’ll keep the seat by the window.”
- **Wordmark & Logo:** Letter-spaced serif wordmark beside a simple double-line tram route mark with one glowing stop dot; implement as type and CSS/SVG icon, not generated lettering.
- **Signature Brand Color:** Tram vermilion (#D85B3F).

## Runtime structure
- `src/main.tsx`, `src/App.tsx`, `src/styles.css`
- `shared/event-config.json` defines `bookingMode`, hold duration, quotas, rate limits, schedule, timezone, per-departure seats, and party-size limit
- `server/index.mjs` runs the Express API and Vite middleware or production static frontend
- `server/database.mjs` owns the managed MySQL pool, additive schema migrations, and repeatable event-slot seeding
- `server/migrate.mjs` runs one-shot database setup
- `Dockerfile` builds and serves the production server
- `public/manus-routes.json` lists `/`
- `public/` contains the project icon and root route manifest; chapter layers use managed public storage
- Vite / server listens on configured port 3000 (or the production `PORT`)

Parallax stage: fixed viewport element and 16:9 shared layer stack, four normalized scroll chapters, scene opacity from smooth crossfade, per-plane transform composed from scroll progress and optional pointer offset. Layer transforms are computed reversibly from p. Mobile uses semantic chapter illustrations and natural document flow.

Reservation UI: native `<dialog>` with date selection, seat counts, time radios, party size, guest name/email, explicit data-use consent, preview-mode notice or live verification challenge, quota/rate-limit/expiry error display, and confirmation reference. No payment, email confirmation, or organizer dashboard is configured; a remix owner must switch `bookingMode` to `"live"` and add operational details and privacy/retention terms before inviting real guests.
