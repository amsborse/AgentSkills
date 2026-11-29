---
name: blender-procedural-modeling
description: Build Blender 4.0 Python hardware recipes with calibrated ORM, CNC bevels, pivots, and Meshopt+WebP GLB export. Use for "blender python model" or "procedural 3d asset".
metadata:
  aliases: "blender python model, blender procedural modeling, procedural 3d asset, export glb with blender, blender pbr lib, gltf transform optimize, generate server recipe"
  keywords: "blender, python, bpy, procedural, meshopt, webp, glb, gltf, orm, bevel, weighted, normals, pivots, lod, recipe"
  composes: "premium-industrial-art-direction, premium-pbr-materials, game-asset-reuse"
  requires: "blender?, node?"
  risk: "medium"
---

# Blender procedural modeling

Build deterministic, parameterized 3D hardware models in Blender 4.0+ Python (`bpy` / `bmesh`) that export cleanly to Three.js WebGL2 with zero `R=1.00` plaster blowouts and preserved subcomponent hierarchies.

## Non-negotiable pipeline rules

1. **Color space & ORM calibration:** import `blender_pbr_lib.py` (`arsenal-assets/materials/blender_pbr_lib.py`). Convert every sRGB hex to Linear RGB via `((c + 0.055) / 1.055) ** 2.4` before assigning Blender `Base Color`, and clamp ORM green roughness channel (`0.22–0.42` for brushed/anodized metals) so glTF never exports `roughnessFactor = 1.0`.
2. **Coordinate & plinth contract:** `+Y` up, `+Z` front, centered on X/Z, `minY = 0.0` flush on origin. Include `Plinth_Base`, `Plinth_Light_Strip`, `Plinth_Rubber_Pad`, and hidden `Collision_Proxy`.
3. **CNC bevels & weighted normals:** apply `Bevel` (`1.5–4 mm` scaled segments) plus `WeightedNormal` (`keep_sharp=True`) on hard-surface bodies; never leave razor-sharp 90° edges.
4. **Animation pivots:** place rotational pivots (`Fan_Rotor_*`, `Orbital_Halo_*`, `Tactile_Approve_Keycap`) and translational pivots (`Cabinet_03_Blade_03`, `Quota_Level_Core_*`) at their true mechanical axes.
5. **Hierarchy-preserving Meshopt + WebP export:**
   ```bash
   npx gltf-transform optimize in.glb out.glb \
     --compress meshopt --texture-compress webp \
     --flatten false --join false --instance false --palette false
   ```
   Never omit `--flatten false --join false` or animated subnodes collapse.
6. **LOD budgets:** LOD0 `< 500 KB` std (`< 1.5 MB` hero), LOD1 `< 350 KB`, LOD2 `< 120 KB`.

## Supporting files

- `references/blender4-gltf-calibration.md` — Blender 4.0 Principled BSDF socket changes, ORM packing, and LOD decimation targets.
- `templates/procedural-recipe-template.py` — starter `generate_<asset>(...)` recipe importing `blender_pbr_lib.py` with bevels, pivots, and `.blend`/`.glb` export.
- `scripts/verify-glb-export.mjs` — inspects `.glb` JSON chunk to verify `roughnessFactor < 0.95` on metals, Meshopt/WebP extensions, node names, and byte cap.
- `examples/server-gpu-db-eventhub-recipes.md` — parameterized signatures for `generate_server`, `generate_database`, `generate_gpu`, and `generate_eventhub`.
- `evaluation/modeling-export-checklist.md` — automated + visual export gate.
