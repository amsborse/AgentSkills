# SEARCH -> REUSE -> CONFIGURE -> MODIFY -> GENERATE Protocol

## Stage Gates

| Stage | Action | Allowed Output |
| --- | --- | --- |
| 1. `SEARCH` | Query `@arsenal/registry` (`arsenal-assets/manifests/registry.json`) by keyword, domain, zone, or tag | Ranked candidate list + compatibility matrix |
| 2. `REUSE` | Match exact asset ID + semver (`arsenal.infrastructure.cloud-server@2.0.0`) | Zero new geometry; direct `<Asset id=... version="2.0.0" />` |
| 3. `CONFIGURE` | Swap 6-theme preset, accent LED, roughness/emissive slider, role accessory, or animation clip | Shared geometry, zero duplicate `.glb` files |
| 4. `MODIFY` | Fork or parameterize an existing Blender Python recipe (`arsenal-assets/tools/recipes/*.py`) | New minor/major semver version + updated manifest |
| 5. `GENERATE` | Author net-new procedural recipe or gated concept sheet only when stages 1–4 fail | Provenance record, token cost log, full QA gate |

## Compatibility & Duplicate Prevention

- **Zone compatibility:** match `zones` (`compute`, `storage`, `networking`, `messaging`, `intelligence`, `agents-approvals`).
- **Socket compatibility:** align `power`, `network-in`, and `network-out` socket descriptors before snapping to tabletop conduits.
- **Duplicate check:** reject PRs that introduce a second server rack, database, or agent `.glb` when `arsenal.*@2.0.0` already exists and differs only by color or accessory.
