# Master Carbon v1.0 Palette & Distribution Ratios

## Palette Tokens

| Token | Hex | Linear / Role |
| --- | --- | --- |
| `ivoryCeramic` | `#F4F1E8` | Smooth matte-glazed ceramic shells (AI Agent head/torso, keycap) |
| `warmStone` | `#E6DED1` | Light-mode honed architectural tabletop slab |
| `graphite` | `#2B3138` | Dark anodized aluminum chassis, bezels, blades, GPU fans |
| `recessedBlack` | `#171B20` | Deep blade bays, conduit channels, glossy visor base |
| `brushedSilver` | `#B9C0C8` | Primary metallic enclosures, DB platters, CPU IHS, RAM spines |
| `smokedGlass` | `#6F7885` | Tinted enclosures (`IOR 1.48`, `alpha 0.38`) framing internal glow |
| `champagneGold` | `#C9A66B` | Cabinet frames, U-handles, Sutra Lotus emblems, tabletop rim |
| `copperAccent` | `#C7814A` | Skived heatsinks, radial fins, inductive coils, busbars |
| `amberLed` | `#F2C14E` | Compute activity, SQS message cubes, tabletop conduit nodes |
| `tealStatus` | `#59C3C3` | Healthy throughput, EventHub lanes, AI Agent visor eyes |
| `softAzure` | `#6FA8FF` | Storage/memory R/W telemetry, secondary optical links |
| `lavenderAccent` | `#8B7BFF` | Intelligence quota cores, Viveka routing halos |
| `darkTabletop` | `#20242B` | Dark-mode architectural basalt slab (on `#15181E` surround) |
| `warmShadow` | `#918477` | Grounded ambient occlusion and contact shadow tint |

## Semantic Status Tokens

- `healthy`: `#45B98A`
- `warning`: `#E9A23B`
- `error`: `#D85B60`
- `offline`: `#737B88`

## Anti-Whitewashing Rules

1. **Contrast anchor:** every mechanical asset requires at least `25%` dark graphite/recessed surface area (`#2B3138` / `#171B20`) so champagne and silver trims read sharply.
2. **Smoked glass over clear white:** transparent housings use `#6F7885` smoked tint so `#59C3C3`, `#F2C14E`, and `#8B7BFF` internal cores pop in both light and dark scenes.
3. **No plaster exports:** check every glTF material for `roughnessFactor < 0.85` on metals/ceramics (reject `R=1.00`).
4. **Prohibited shortcuts:** razor-sharp 90° unbeveled boxes, missing PMREM reflections, RGB neon glow, recolor-only upgrade tiers.
