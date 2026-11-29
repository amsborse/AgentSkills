# Camera, Lighting & Two-Tier Batching Reference

## Orthographic Camera Presets (`CAMERA_PRESETS`)

| Preset | Elevation | Pitch / Azimuth | Frustum Height | Purpose |
| --- | :---: | :---: | :---: | --- |
| `iso60` | `60°` | `34° / 34°` | `2.85` | Default tabletop hero & catalog framing |
| `front` | `90°` | `4° / 0°` | `2.30` | Front bay & lotus badge inspection |
| `rear` | `90°` | `5° / 180°` | `2.30` | 360° rear fans, ports, manifolds |
| `side` | `90°` | `4° / -90°` | `2.30` | Side profile & chamfer check |
| `top` | `0°` | `89.5° / 0°` | `3.10` | Zone & conduit layout plan |
| `closeup` | `60°` | `24° / 28°` | `1.45` | Macro blade internals & brushed roughness |

## Tone Mapping & Exposure

- `renderer.toneMapping = THREE.ACESFilmicToneMapping`
- `renderer.outputColorSpace = THREE.SRGBColorSpace`
- `renderer.shadowMap.type = THREE.PCFSoftShadowMap`
- `DPR` capped at `Math.min(window.devicePixelRatio, 2)`.

## Two-Tier Static Batching Rules

1. **Key materials strictly by surface + texture identity** (`color`, `roughness`, `metalness`, `map?.source?.uuid`, `normalMap?.source?.uuid`, `aoMap?.source?.uuid`) so UV-mapped meshes never share a mismatched texture.
2. **Dynamic exclusion list (`isDynamicNode`):** never merge nodes matching `Agent_Character`, `Fan_Rotor_`, `Rear_Fan_`, `Cabinet_03_Blade_03`, `Quota_Level_Core_`, `Token_Disc_`, `Orbital_Halo_`, `Routing_Octahedron`, `Tactile_Approve_Keycap`, `Message_Packet_`, `Consumer_Offset_`.
3. **Target budgets:** full zoned tabletop `< 150` draw calls, `< 500K` tris; single asset studio `< 48` draw calls.
