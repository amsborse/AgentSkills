# PBR Calibration Reference (Blender 4.0 & Three.js WebGL2)

## Master Material Presets

| Preset | sRGB Hex | Metalness | Roughness | IOR / Extras |
| --- | --- | :---: | :---: | --- |
| `ivory_ceramic` | `#F4F1E8` | `0.00` | `0.34` | `IOR 1.56`, `clearcoat 0.35`, `clearcoatRoughness 0.14` |
| `warm_stone` | `#E6DED1` | `0.00` | `0.64` | Honed tabletop limestone, subtle procedural grain |
| `brushed_silver` | `#B9C0C8` | `1.00` | `0.28` | `anisotropy 0.60`, directional micro-brush normal `±0.03` |
| `champagne_titanium` | `#C9A66B` | `1.00` | `0.30` | `anisotropy 0.55`, signature architectural rim & handles |
| `polished_gold_edge` | `#DFBE82` | `1.00` | `0.16` | High-sheen chamfered Lotus emblems and contacts |
| `graphite_metal` | `#2B3138` | `0.24` | `0.42` | Anodized dark aluminum blades, chassis, GPU shrouds |
| `recessed_black` | `#171B20` | `0.15` | `0.50` | Deep bay cavities (`R=0.08` override for glossy visor) |
| `exposed_copper` | `#C7814A` | `1.00` | `0.26` | Skived heatsinks, radial fins, coils |
| `rubber` | `#171B20` | `0.00` | `0.76` | Plinth isolation feet and cable grommets |
| `smoked_glass` | `#6F7885` | `0.05` | `0.08` | `IOR 1.48`, `opacity 0.38`, `depthWrite: false` |

## Negative-Fill Studio PMREM Rules

- **Dome floor & lower hemisphere:** `rgb(18, 22, 28)` to `rgb(32, 36, 44)` — absorbs downward bounce so metallic lower chamfers carve dark contrast bands.
- **Key & Rim Softboxes:** `rgb(230, 240, 255)` overhead-left key (`45°`) and warm-amber rim (`rgb(255, 225, 185)`) on opposite rear edge.
- **Texture Color Spaces:** `THREE.SRGBColorSpace` for albedo/emissive maps; `THREE.NoColorSpace` for ORM, roughness, metallic, normal, and baked AO (`TEXCOORD_1`).
