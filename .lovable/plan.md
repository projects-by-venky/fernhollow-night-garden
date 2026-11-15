# Fernhollow + CMS: audit and phased plan

## Recommendation
Keep Fernhollow’s existing `/` experience, visual identity, and licensed interactive valley intact. Treat CMS as a separately scoped civic-platform experience rather than replacing the studio homepage; its eventual entry point and relationship to Fernhollow should be decided before implementation.

## Audit findings
- The project currently has one content route: the full-screen Fernhollow valley hero.
- Existing styling and type are purpose-built for Fernhollow, not a civic case-management product; the brief’s “preserve the existing design” requirement conflicts with turning that screen into CMS unchanged.
- The project has reusable shadcn UI primitives, TanStack Start routing, and a client-loaded licensed Gladeye valley runtime with scene assets. Preserve these and keep the runtime client-only.
- No database, authentication, map library, CMS pages, or civic data integration is currently present. The brief’s live metrics, reports, maps, uploads, role access, and AI investigation cannot truthfully be presented as operational today.

## Phases
1. **Product and data boundaries:** Agree on CMS’s relationship to Fernhollow, initial user groups, launch scope, and what information may be public. Define report, verification, evidence, and official-response states; distinguish citizen submissions, corroborated findings, AI assessments, and official statements.
2. **Secure foundation:** Before implementation, enable Lovable Cloud for accounts, PostgreSQL, private evidence storage, and server-side operations. Decide whether profile data is needed before writing authentication. Design least-privilege roles and jurisdiction-scoped access, private-by-default evidence, and audit history before building government workflows.
3. **First usable civic release:** Build the CMS shell and public information architecture without changing Fernhollow `/`; add a real-data-backed public report feed and an accessible report submission/review workflow. Show honest empty states until records exist; do not seed invented civic reports or statistics.
4. **Citizen tools:** Add account dashboard, report follow-up, evidence upload, locality preferences, and notifications, with server-enforced ownership and privacy.
5. **Geographic exploration and community:** Add a map only after real, approved records and suitable geographic coverage exist; provide a list alternative and filters tied to stored fields. Add report relationships and community follow-up without destructive merges.
6. **Official operations and accountability:** Add manual employment verification, scoped official work queues, audited responses, commitment tracking, and human-reviewed resolution evidence. Never equate a status change with a verified resolution.
7. **Investigation and advanced modules:** Add traceable, explicitly labelled AI assessments only when real services are connected; keep human review. Treat Reality Check, Early Warning, Impact Radar, Ask India, and Civic Simulator as later integrations requiring sourced data, uncertainty disclosures, and validation—not simulated live features.
8. **Verification and rollout:** Test privacy boundaries, account flows, uploads, access control, report lifecycle, responsive layouts, accessibility, and empty/error states before publishing each phase.

## Scope and safeguards
- This turn is an audit and plan only; no site, backend, authentication, or data was changed.
- Preserve Fernhollow’s single-page experience and existing scene files/runtime.
- Do not invent reports, government identities, statistics, sources, AI results, or coordinates.
- Keep private evidence and citizen identity non-public by default; use server-side authorization and audit sensitive official actions.
- Deliver the platform incrementally; the brief’s full module list is not a safe or verifiable single implementation phase.

## Technical direction
Use the existing TanStack Start routes and shared UI patterns. Add CMS routes and reusable modules without replacing the Fernhollow index route. Enable Lovable Cloud before any persistent data, auth, private file handling, or server logic is built; use server-validated permissions and row-level policies. Select and integrate mapping, geographic datasets, and AI services only in their relevant later phases, after verifying availability, provenance, and coverage.
