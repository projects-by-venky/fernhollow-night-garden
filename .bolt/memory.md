# Project memory

## Product intent & audience

- Project: "Fernhollow Night Garden" site with integrated CMS, imported from GitHub repo `projects-by-venky/fernhollow-night-garden`, built with Vite + React.
- Goal is a working Bolt live preview where the site and CMS render and are interactive — success means visible working preview, not just a passing build.
- Site appears to be a civic/community-themed experience: homepage has a 3D "valley" night-garden scene; CMS pages include civic issues (`/cms`), record tracking (`/cms/track`), and a dashboard (`/cms/dashboard`).

## Brand personality & voice

- Tagline "Grown, not built." — nature/growth-oriented voice; hero copy and "Follow the record." tone suggest calm, organic, community-focused branding.

## Visual design & UX direction

- Homepage features a 3D valley canvas ("fern-valley-engine.js"), a loader, and animation-heavy night-garden theme.
- 3D valley engine loads chunks from an external host (gladeye.com); a "could not connect" notice in the valley indicates blocked external fetch, not a site bug — UI still renders.
- All existing design, animations, 3D effects, CMS features, typography, colours, and responsive layouts must be preserved — user explicitly forbids redesign, removal of features, or replacement with a demo page.

## Decisions, constraints & rationale

- Runtime uses npm (Bun unavailable in environment); dependencies installed (~546 packages).
- Earlier blocker was a broken/empty dependency install; fixed via npm install. No config changes were needed.
- Dev server binds to `0.0.0.0` automatically via shared config (host/port detection for preview); serves on port 8080; no manual Vite host/port edits required.
- Verification approach: build success alone is not acceptable; confirm via live server requests/rendered HTML, server logs, route checks, and passing test suite (7 tests).
- Verified working: homepage (hero, header/nav, valley canvas, loader), `/cms`, `/cms/track`, `/cms/dashboard` — no 404s, no blank pages, no runtime errors in server log.
- Caveat: verification is via server-rendered HTML and logs, not an actual browser render.

## Open questions & assumptions

- Exact product purpose, target audience, and full route list not yet confirmed beyond homepage and CMS routes.
- No authoritative `.bolt/prompt` present — global user instructions not yet defined.
- Unconfirmed whether Bun availability or the install quirk will recur; keep using npm.
- Whether the external gladeye.com asset fetch works inside Bolt's preview iframe is unconfirmed; treat valley connection notice as external-host issue if it appears.