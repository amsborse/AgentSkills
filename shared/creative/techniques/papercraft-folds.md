# Papercraft folds

Physically inspired 3D hinge unfolds, grab-point corner peels, and V-fold pop-up structures built from CSS 3D transforms, `grid-template-rows`, and clip paths.

## Use when

- Tactile disclosures (sealed letters, editorial briefs), corner discovery previews, or scroll-linked miniature architectural pop-ups on textured reading surfaces.
- Never on high-frequency Operate controls (tables, form dropdowns, navigation menus).

## Options

- **Hinged crease bi-fold:** Pair `grid-template-rows: 0fr -> 1fr` layout expansion with inner `transform-origin: 50% 0%` `rotateX(-52deg -> 0deg)`, subtle inset crease gradient, and split-clip seal separation.
- **Analytical grabfold corner peel (MIT `javocsoft/grabfold` concept, 0 deps):** Track pointer distance from sheet corner to size/angle a `clip-path: polygon(100% 0, 0 100%, 100% 100%)` paper-back triangle with directional drop shadow, revealing underlying imprint copy.
- **Origami V-fold plinth:** Hinge a cutout landmark asset from its base (`transform-origin: 50% 94%`, `rotateX(75deg -> 0deg)`) synced with an elongating ground shadow (`OrigamiSimulator` MIT crease-angle concept).

## Dependencies

None (CSS 3D transforms + Pointer Events). Keep heavyweight spring-mass origami solvers (`OrigamiSimulator`, CUDA `kami`) out of browser reading paths.

## Accessibility

Always bind toggle buttons with `aria-expanded` and focus-visible rings; secret corner marks use descriptive button labels (`aria-label`). Essential text inside disclosures must be readable in DOM regardless of pointer drag.

## Performance

Low–medium (`< 0.5ms`/frame): animate `transform`, `opacity`, `clip-path`, and measured `grid-template-rows` during transition only (`360–420ms` strong ease-out `cubic-bezier(0.22, 1, 0.36, 1)`), zero ongoing rAF loops once settled.

## Compatibility

CSS `perspective`, `transform-style: preserve-3d`, and `grid-template-rows: 0fr/1fr` work across Chromium, Firefox, and Safari.

## Reduced motion

Open disclosures cleanly without `rotateX` hinge travel or bounce; keep seal/text state change crystal clear in 0–120ms.

## Verify

- Capture closed, mid-unfold, and settled open frames; verify zero layout overflow on 390px mobile and keyboard toggle via `Enter`/`Space`.
- Verify `0` `nested-interactive` Axe violations around corner/seal buttons.
