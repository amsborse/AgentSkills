# Blender 4.0 to glTF 2.0 Calibration Reference

## Blender 4.0 Principled BSDF Socket Pitfalls

- `Specular` was renamed to **`Specular IOR Level`** in Blender 4.0.
- `Clearcoat` / `Clearcoat Roughness` were renamed to **`Coat Weight`** / **`Coat Roughness`**.
- `Transmission` was renamed to **`Transmission Weight`**.
- Always check `if sock in bsdf.inputs:` when supporting multi-version Blender scripts.

## Preventing `roughnessFactor = 1.00` Whitewashing

1. When Blender's glTF exporter sees a procedural texture or uncalibrated gray map wired directly into `Roughness`, or when `Roughness` scalar defaults to `1.0` with a multiplier node, glTF writes `"roughnessFactor": 1.0`.
2. In `blender_pbr_lib.py`, either:
   - Set calibrated scalar `metallicFactor` and `roughnessFactor` directly (`brushed_silver`: `M=1.0, R=0.28`; `champagne_titanium`: `M=1.0, R=0.30`; `graphite_metal`: `M=0.24, R=0.42`), OR
   - Pack an explicit `ORM` image (`R=AO`, `G=Roughness`, `B=Metallic`) in `Non-Color` space with `Roughness` scalar = `1.0` ONLY when the `G` channel itself encodes the calibrated `[0.22..0.42]` values (i.e., byte `56..107`, never `255`).
3. Verify exported `.glb` via `scripts/verify-glb-export.mjs`.

## Export & Compression Flags

- Blender glTF export: `export_format='GLB'`, `export_yup=True`, `export_apply=True`, `export_animations=True`, `export_nla_strips=True`, `export_normals=True`, `export_tangents=False`.
- `gltf-transform optimize`:
  `--compress meshopt --texture-compress webp --flatten false --join false --instance false --palette false`
- Keep baked AO `<= 1024x1024` on `TEXCOORD_1` and tileable maps `<= 512x512`.

## Polycount & Size Tiers

| Tier | Standard Tris | Hero 4-Cab Tris | Max Bytes |
| --- | --- | --- | --- |
| LOD0 | `18K - 35K` | `35K - 65K` | `< 500 KB` (hero `< 1.5 MB`) |
| LOD1 | `5K - 12K` | `10K - 22K` | `< 350 KB` |
| LOD2 | `1.2K - 3K` | `2.5K - 5K` | `< 120 KB` |

## `arsenal-assets/materials/blender_pbr_lib.py` Entry Points

- `build_carbon_material_library()` / `get_material(key)` — calibrated scalar glTF factors (`ivory_ceramic`, `brushed_silver`, `champagne_titanium`, `graphite_metal`, `recessed_black`, `glossy_visor`, `exposed_copper`, `rubber`, `polished_gold_edge`, `warm_stone`, `smoked_glass`, and LEDs).
- `create_sutra_lotus_emblem(name, scale, location, rotation_euler, material)` & `append_sutra_lotus_to_bmesh(...)` — 352-tri 5-petal machined Champagne-Gold Sutra Lotus emblem.
- `setup_carbon_cycles_studio_lighting(theme, samples, transparent_film)` & `verify_glb_materials(glb_path)`.
