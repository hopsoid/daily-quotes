# Daily Quotes — Digital Signage

A high-aesthetic daily-quote display for desktop, mobile, and dedicated signage
kiosks (e.g. Xibo fullscreen), with an admin dashboard for quote scheduling,
background images, text-to-speech, and refresh-timezone settings.

Built from the specs in [`specs/PRD.md`](specs/PRD.md) and
[`specs/DESIGN_SPEC.md`](specs/DESIGN_SPEC.md). Stack: Next.js 16 (App Router,
React 19), Tailwind CSS v4, Motion (Framer Motion), Prisma 7 + SQLite,
Iron-Session.

## Setup

Requires Node 24+ and npm 11+.

```bash
npm install                      # also runs `prisma generate` via postinstall

cp .env.example .env             # then edit:
```

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | SQLite file path relative to the project root (`file:./prisma/dev.db`) |
| `SESSION_SECRET` | **≥32 chars** — generate with `openssl rand -base64 32` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Single-admin dashboard credentials |
| `UNSPLASH_ACCESS_KEY` | Optional. Without it, unmatched quotes fall back to built-in gradients |

```bash
npm run db:push                  # create/sync the SQLite schema
npm run db:seed                  # idempotent sample quotes + settings
npm run dev                      # http://localhost:3000
```

The admin dashboard lives at `/admin` (sign in at `/login`).

## Production

```bash
npm run build && npm start
```

Notes for kiosk/signage deployment:

- **Wake lock and fullscreen** require a secure context — `localhost` or HTTPS.
  Plain-HTTP LAN IPs will skip the wake lock (a console warning explains why).
- **Uploads are stored on local disk** (`public/uploads/`) — deploy somewhere
  with a writable filesystem, not an ephemeral/read-only host.
- The display re-checks `/api/today` at the admin-configured refresh time (in
  the admin's timezone) and crossfades to the new quote without a reload.

## How the daily quote is chosen

1. A quote scheduled for today (`SPECIFIC_DATE`, or a `DATE_RANGE` covering it)
   wins; otherwise the favorite pool; otherwise the general pool. Random picks
   are deterministic per day, so every visitor sees the same quote.
2. The background follows a tag-matching chain: the quote's assigned custom
   image (**manual override** — pin one on the quote form) → custom uploads
   matching **all** quote tags → any tag overlap → favorite uploads →
   Unsplash search (if configured) → **auto-fetch from picsum.photos** (seeded
   per day+quote, keyless; toggle in Settings) → a deterministic gradient.
   Uploaded backgrounds always win over auto-fetch.

## Importing quotes from CSV

**Admin → Quotes → Import from CSV** bulk-loads quotes. The file needs a
header row; `content` is required, `author`, `tags` (comma-separated), and
`isFavorite` (true/false) are optional. Fields containing commas must be
quoted (standard CSV — a downloadable template is on the page). With
*Skip duplicates* on, rows matching an existing quote's content are ignored,
as are repeats within the file. Rows with problems (e.g. missing content)
are reported by line number and skipped without blocking the rest.

## Weather

The display shows today's high/low beside the clock when a location is
configured in **Settings → Weather**. Data comes from
[Open-Meteo](https://open-meteo.com) — no API key. The location text is
geocoded on save (typos are rejected); leave it empty to hide the weather
pill. The pill shows the configured city name beside the high/low.
Forecasts are cached server-side for 30 minutes.

## Display behavior

Everything scales continuously to fill the available space: the quote box
spans 88% of the viewport width with the font fitted by binary search, the
author byline tracks the fitted quote size, and the pills grow with the
viewport via `clamp()` — shrinking back to compact sizes on small screens.

The clock, weather pill and corner buttons (fullscreen, Listen, upvote,
admin) fade out after 10 seconds of inactivity; any movement brings them
back. Uncheck **Settings → Auto-hide clock, weather and controls** to keep
them always visible. The mouse cursor hides separately after 3 seconds
either way.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run db:push` | Sync the Prisma schema to SQLite |
| `npm run db:seed` | Idempotent seed (safe to re-run) |
| `npm run db:studio` | Browse data in Prisma Studio |
| `npm run lint` | ESLint |

## Project layout

```
app/(public)/        the signage display (/)
app/login, app/admin admin dashboard (quotes, backgrounds, settings)
app/api/today        JSON payload the display refreshes against
app/api/upvote       upvote with a per-window cookie lock
app/api/auth/*       login/logout
app/api/admin/uploads  background image uploads
components/display/  display page components (typography engine, pills, TTS…)
components/admin/    dashboard forms
lib/                 schedule/matching engines, db, auth, tags, validation
prisma/              schema + seed (db file lives here, gitignored)
```
