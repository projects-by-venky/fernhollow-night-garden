# Project memory

## Product intent & audience

- Project is a "Fernhollow" site with an integrated CMS, built with Vite + React.
- End goal is a working preview environment where the site and CMS render correctly.

## Brand personality & voice

- Brand name "Fernhollow" suggests a nature-oriented, possibly rustic/boutique identity (inferred, unconfirmed).

## Visual design & UX direction

- No explicit design system observed yet; aesthetic direction not yet established in memory.

## Decisions, constraints & rationale

- Runtime uses npm instead of Bun; Bun is unavailable in the environment.
- `node_modules` was empty at first run — dependencies must be installed before preview/build.
- An install compatibility quirk blocked the first dependency install attempt; npm install succeeded afterward.
- Build verified to compile cleanly; preview enabled after successful build.

## Open questions & assumptions

- Assumption: "Fernhollow" is the project/site name; exact product purpose and audience unconfirmed.
- No authoritative `.bolt/prompt` present — global user instructions not yet defined.
- Unconfirmed whether Bun availability or the install quirk will recur in future turns; keep using npm for now.