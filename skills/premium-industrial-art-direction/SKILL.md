---
name: premium-industrial-art-direction
description: Apply Carbon v1.0 palette, 45/25/15/10/5 material balance, anti-whitewashing, and Lights-Off rules. Use for "art direction", "carbon palette" or "fix whitewashed 3D".
metadata:
  aliases: "art direction, carbon palette, carbon v1.0, industrial art direction, hardware visual bible, fix whitewashed 3d, material balance, lights off rule"
  keywords: "carbon, palette, art, direction, industrial, hardware, ceramic, graphite, champagne, copper, smoked, glass, lotus, contrast, whitewash, silhouette"
  composes: "premium-pbr-materials, game-visual-quality-assurance, create-visuals"
  requires: "browser?"
  risk: "low"
---

# Premium industrial art direction

Craft interactive 3D hardware and game environments with tactile precision: machined champagne metals, dark anodized graphite structure, smoked glass enclosures, and restrained status accents. Reject cyberpunk neon clichés, plastic gray metal, and chalky whitewashed surfaces.

## Core rules

1. **Master Carbon v1.0 palette:** lock hex and semantic roles from `references/carbon-palette-and-ratios.md` (`#F4F1E8` Ivory Ceramic, `#E6DED1` Warm Stone, `#2B3138` Graphite, `#B9C0C8` Brushed Silver, `#6F7885` Smoked Glass, `#C9A66B` Champagne Gold, `#C7814A` Copper, `#F2C14E` Amber LED, `#59C3C3` Teal, `#6FA8FF` Soft Azure, `#8B7BFF` Lavender).
2. **45 / 25 / 15 / 10 / 5 material balance:**
   - **45%** neutral metal/ceramic (`#B9C0C8` / `#F4F1E8`)
   - **25%** dark graphite & recessed bays (`#2B3138` / `#171B20`)
   - **15%** champagne gold frames, handles, and Sutra Lotus trims (`#C9A66B`)
   - **10%** smoked glass (`#6F7885`)
   - **5%** copper internals & functional LED accents (`#C7814A`, `#F2C14E`, `#59C3C3`, `#6FA8FF`, `#8B7BFF`)
3. **Anti-whitewashing:** never coat `> 50%` of an asset in pale beige/ivory, never export `roughnessFactor = 1.0`, and never light metals with an unshaded bright environment floor.
4. **Component distinction:** differentiate stations by macro silhouette, elevation, plinth shape, and internal mechanisms (`examples/component-distinction-matrix.md`), never recolored boxes.
5. **Lights-Off beauty rule:** with all emissives disabled (`lightsOff = true`), every asset retains `>= 90%` silhouette, mechanical legibility, and material contrast.

## Workflow & supporting files

- `references/carbon-palette-and-ratios.md` — full Master Carbon v1.0 swatches, semantic tokens, and dark/light environment pairing.
- `templates/art-direction-brief.md` — reusable specification template before modeling or theming new assets.
- `examples/component-distinction-matrix.md` — silhouette and material contrast benchmarks across compute, storage, messaging, intelligence, and agent stations.
- `evaluation/art-direction-checklist.md` — pre-review acceptance gate (`>= 90/100` Section 20 rubric alignment).
