# Character choreography

Event-driven skeletal/layered character attention (cursor gaze, UI-hover inspection, interactive tap bursts, and calm resting poses) without heavyweight WASM engines.

## Use when

- Bespoke editorial mascots or desk companions rendered from segmented GPU cutouts (`BiRefNet` / `SAM 2.1`) that benefit from noticing reader actions (`headline-hover`, `cta-hover`, `save`, `tap`).
- Not when an illustration is generic stock or lacks separated limb/head/eye sprites.

## Options

- **Event-driven custom WebGL2 skeletal quad rig (Recommended):** Normalized bone rig JSON + vertex-weighted grid meshes + 2nd-order `stepSpring` integrator driven by a single spotlight event bus (`OpenBone` MIT state-machine concepts without external runtime dependencies).
- **Rive state machine (MIT runtime, paid editor):** Consider when authoring bespoke multi-minute vector timelines inside the Rive editor is already budgeted.

## Dependencies

None for WebGL2 bone-weight quads (`~5 KB` gzip). Skip `pixijs` and `rapier` WASM unless game-scale particle counts or rigid-body collisions are explicitly required.

## Accessibility

Wrap non-interactive visual stages in `role="img"` and keep interactive hotspots (`Spin gear`, `Pause animation`) as **sibling buttons outside** `role="img"` containers so automated Axe checks never flag `nested-interactive`.

## Performance

Uses one WebGL2 render target, caps DPR at 2, pauses offscreen via `IntersectionObserver` and `document.hidden`, and switches cleanly through `useAdaptiveQuality` tiers (`high` -> `balanced` -> `static`). Keeps subtle `2–5%` visible idle life when active and spikes `> 30%` local stage pixel shift cleanly on deliberate gaze/tap beats.

## Compatibility

WebGL2 with synchronous `poster-*.webp` `<img>` fallback behind `<canvas>` and `webglcontextlost` event handling.

## Reduced motion

Render crisp high-resolution resting key pose `<img>` with pause HUD hidden and zero skeletal deformation.

## Verify

- Measure **raw RGBA pixel diff** (not compressed PNG size) between idle/hover/tap frames inside `.living-canvas-stage` to prove attention & kinetic reaction are unmistakably visible.
- Run Axe `wcag21aa` to confirm `0` `nested-interactive` violations.
