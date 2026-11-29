---
name: premium-pbr-materials
description: Calibrate PBR metals, ceramics, smoked glass (IOR 1.48), negative-fill PMREM, and 6-Sphere Cycles/WebGL2 parity. Use for "calibrate PBR materials" or "smoked glass material".
metadata:
  aliases: "calibrate pbr materials, pbr materials, smoked glass material, pmrem reflections, six sphere diagnostic, negative fill lighting, blender threejs parity"
  keywords: "pbr, material, metalness, roughness, orm, ior, smoked, glass, copper, ceramic, pmrem, envmap, diagnostic, cycles, threejs"
  composes: "premium-industrial-art-direction, blender-procedural-modeling, web-game-rendering"
  requires: "browser?, blender?"
  risk: "low"
---

# Premium PBR materials

Keep Blender Cycles source renders and Three.js WebGL2 runtime renders visually identical by calibrating scalar/ORM roughness, negative-fill studio `PMREM` environments, and smoked glass optics.

## Workflow

1. **Calibrated material presets:** load exact specs from `references/pbr-calibration-table.md` (`ivory_ceramic`, `brushed_silver`, `champagne_titanium`, `graphite_metal`, `recessed_black`, `exposed_copper`, `rubber`, `polished_gold_edge`, `warm_stone`, `smoked_glass`).
2. **Smoked glass (`#6F7885`):** set `IOR = 1.48`, `roughness = 0.08`, `alpha / opacity = 0.38`, `metalness = 0.05` (`transmission`/`transparent` tuned per renderer) so dark tinted glass frames `#59C3C3`, `#F2C14E`, and `#8B7BFF` internal cores without turning milky white.
3. **Negative-fill `PMREM` studio environment:** replace bright dome floors with dark negative-fill zones (`rgb(18..36)`) contrasting against crisp softbox key/rim panels (`rgb(225..255)`). Without dark negative-fill zones, `M=1.0` metals reflect uniform white and look like chalk.
4. **6-Sphere Diagnostic Scene parity:** render the 6 canonical material spheres (`brushed_silver`, `champagne_titanium`, `graphite_metal`, `exposed_copper`, `ivory_ceramic`, `smoked_glass`) beside a reference server cabinet in Blender Cycles and Three.js (`/asset-studio.html?view=diagnostic`), then compare luminance and specular falloff side by side (`examples/six-sphere-diagnostic-parity.md`).
5. **Runtime 6-theme overrides:** apply `applyThemeVariantToObject3D(root, themeId)` on shared meshes without duplicating geometry (`champagne-industrial`, `midnight-graphite`, `frosted-ceramic`, `botanical-technology`, `space-operations`, `retro-industrial`).

## Supporting files

- `references/pbr-calibration-table.md` — exact Metalness, Roughness, IOR, and ORM packing values plus negative-fill PMREM recipe.
- `templates/material-tokens-template.json` — portable Carbon v1.0 `tokens.json` schema.
- `examples/six-sphere-diagnostic-parity.md` — Blender Cycles vs Three.js WebGL2 diagnostic scene setup and parity thresholds.
- `evaluation/pbr-parity-checklist.md` — sign-off checks for metals, smoked glass, and multi-theme overrides.
