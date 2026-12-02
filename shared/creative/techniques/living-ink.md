# Living ink

Procedural calligraphic stroke reveals, subtle SVG paper-fiber ink bleed, and physical bookmark archival stamps without continuous fluid simulation overhead.

## Use when

- Bookmark confirmations (`ARCHIVED` ink stamp), editorial section rule dividers on load, or signature callouts on print-inspired surfaces.
- Avoid on continuous text paragraphs where ink distortion harms glyph legibility.

## Options

- **SVG stroke-dashoffset + displacement bleed (Recommended Default):** `<1 KB` inline SVG path animated with GPU-friendly `stroke-dashoffset` plus subtle `<feTurbulence>` / `<feDisplacementMap>` edge organic bleed, paired with an overshoot stamp keyframe (`scale(1.38) -> scale(0.95) -> scale(1)`). Zero idle cost.
- **Procedural FBM WebGL2 ink spread:** Single-pass fragment shader using FBM noise + clean strictly-ordered GLSL smoothstep (`e0 < e1`, premultiplied alpha) that halts its rAF loop completely after `~900ms`. Compare against MIT `PavelDoGreat/WebGL-Fluid-Simulation` before ever paying multi-pass Navier-Stokes costs.

## Dependencies

None.

## Accessibility

Mark decorative ink flourishes `aria-hidden="true"` and reflect persisted state semantically (`aria-pressed`, accessible status text like `Saved`). Ensure high ink-to-paper contrast (`>= 4.5:1` for stamps carrying text).

## Performance

Low for SVG (`< 1 KB`, 0 idle GPU); medium-short burst (`~0.5ms/frame` for 900ms, then `0`) for bounded GLSL ink spread. Full multi-pass fluid simulation (`5–8` FBO passes/frame) fails mobile thermal/battery budgets and is reserved strictly for isolated benchmarks.

## Compatibility

SVG filters (`feTurbulence`, `feDisplacementMap`) and CSS keyframe stamps work universally. On GLSL ES 3.00 shaders, strictly ensure `smoothstep(edge0, edge1, x)` uses `edge0 < edge1` (inverted edges cause undefined transparent output on ANGLE/SwiftShader).

## Reduced motion

Render final settled stroke and stamp cleanly at `opacity: 1` with zero stamp overshoot bounce or draw delay.

## Verify

- Screenshot both SVG and WebGL modes after settle (`~1s`) to confirm visible pigment contrast (watch for inverted GLSL `smoothstep` transparency).
- Confirm idle rAF callbacks return to `0` after animation completion.
