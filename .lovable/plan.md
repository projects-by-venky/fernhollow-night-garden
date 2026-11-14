# Fernhollow night valley hero

## Build
- Replace `/` with the requested full-screen Fernhollow experience, matching the supplied header, centered cream typography, caption, round arrow CTA, bottom sound control, loader, and phone layout.
- Use the original Gladeye compiled valley engine and its ten original assets, as specified, rather than drawing a substitute scene. The supplied Markdown omits the promised embedded HTML payload, so load the publicly available original chunks and assets with the documented class exposure patch.
- Connect pointer/touch scrolling, hover transition, intro reveal, and sound toggle to the original engine; clean up listeners and loading on unmount where the engine allows.
- Set Fernhollow page metadata and the Antonio/Manrope fonts; keep the app UI scoped to this page.

## Technical details
- Keep the page in the existing TanStack `/` route. Load browser-only engine code from an effect so server rendering never executes it.
- Use the source assets from Gladeye’s public site, consistent with the specification’s statement that the valley is used with permission. Do not copy the large compiled engine into app source.
- Verify the live preview at desktop and phone sizes, and check the build and console/network errors.
