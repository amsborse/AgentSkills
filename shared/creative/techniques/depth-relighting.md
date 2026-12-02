# Depth-map relighting

Computes surface normals on the GPU from a greyscale depth map to drive parallax offset and cursor-steered directional lantern lighting across a single 2D illustration.

## Use when

- Hero scenes or illustrated story plates that already have an offline-generated depth map (e.g. Depth Anything V2 Small).
- Interactive miniature dioramas where hover should reveal spatial relief without modeling 3D geometry.
- Not behind body prose or data tables; never continuous on battery-saving or reduced-motion sessions.

## Options

- **WebGL2 Sobel-normal quad (`DepthWindowPlate`):** Single fragment shader samples finite-difference depth neighbors (`dL - dR`, `dU - dD`), reconstructs approximate surface normals, applies depth-scaled UV parallax, and evaluates attenuated Blinn-Phong cursor light (`~3.5 KB` raw TS/GLSL, 0 deps).
- **CSS layered cutouts:** Prefer discrete alpha-matted layers when character limbs must articulate independently (`character-choreography.md`).
- **Intensity presets:** Keep `subtle` (`uStrength: 0.45`) for card grids, `expressive` (`1.0`) for hero inspection, and `cinematic` (`1.45`) only in isolated showcases.

## Dependencies

None (native WebGL2). Do not vendor third-party shader packs with non-permissive or `NOASSERTION` licenses; keep GLSL inline and owned cleanly. Offline depth maps generated with Depth Anything V2 (Apache-2.0) or MIT `roukara/depthbake` concepts remain static build-time assets.

## Accessibility

Decorative lighting layers use `aria-hidden="true"` and `pointer-events: none`; underlying semantic content uses standard HTML `<img>` alt text. Never convey essential status or readable text exclusively through lighting contrast.

## Performance

Medium during active hover; **0% idle GPU** when the rAF loop stops cleanly once the damped spring settles (`|val - target| < 0.002`) or when offscreen (`IntersectionObserver`). Clamp `devicePixelRatio <= 2` and handle `webglcontextlost` by falling back cleanly to the static `<img>`.

## Compatibility

WebGL2 is supported across modern Chromium, Firefox, and Safari. Always pair with a plain `<img>` base layer at `opacity: 1` behind the canvas so unsupported/lost contexts remain seamless.

## Reduced motion

Skip WebGL initialization completely when `prefers-reduced-motion: reduce`, `saveData`, or `qualityTier === 'static'` is active, rendering the sharp poster image directly.

## Verify

- Inspect before/hover screenshots: cursor movement visibly shifts directional highlights along foreground ridges without tearing image borders.
- Check idle CPU/rAF count reaches `0` within 500ms of pointer leave.
- Trigger synthetic `webglcontextlost` and confirm seamless fallback to `<img>`.
