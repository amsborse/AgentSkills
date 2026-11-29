---
name: game-asset-reuse
description: Query @arsenal/registry and enforce SEARCH -> REUSE -> CONFIGURE -> MODIFY -> GENERATE with semver and 6-theme sharing. Use for "reuse existing 3D asset" or "search arsenal registry".
metadata:
  aliases: "reuse existing, reuse asset, reuse 3d asset, asset from arsenal, search arsenal registry, resolve asset version, asset acquisition plan"
  keywords: "arsenal, registry, reuse, existing, asset, catalog, semver, version, cloud, server, theme, configure, modify, search, compatibility"
  composes: "blender-procedural-modeling, premium-pbr-materials, web-game-rendering"
  requires: "node"
  risk: "low"
---

# Game asset reuse

Never generate a new 3D model when an `@arsenal/registry` asset already fits or can be themed, configured, or parametrically adapted. Enforce `SEARCH -> REUSE -> CONFIGURE -> MODIFY -> GENERATE` on every visual request.

## Mandatory acquisition protocol

1. **SEARCH:** query `@arsenal/registry` (`arsenal-assets/manifests/registry.json`) via `searchAssets(query)` or `scripts/check-arsenal-reuse.mjs` before writing any Blender script or calling an external 3D generator.
2. **REUSE:** if an approved asset matches (e.g., `arsenal.infrastructure.cloud-server@2.0.0`, `arsenal.characters.base-agent@2.0.0`), resolve its pinned semver (`resolveAsset(id, "^2.0.0")`) and load it directly via `<Asset>` in `@arsenal/graphics`.
3. **CONFIGURE:** customize look, capacity, or role without duplicating meshes:
   - Apply any of the 6 themes (`champagne-industrial`, `midnight-graphite`, `frosted-ceramic`, `botanical-technology`, `space-operations`, `retro-industrial`) on shared geometry.
   - Toggle subparts/capacity (`rack_count`, `DIMM_Stick_01..04`, `Acc_Engineer_Tablet`, visor status colors) or `power`/`network-in`/`network-out` sockets.
4. **MODIFY:** only when geometry or silhouette genuinely differs, adjust an existing recipe in `arsenal-assets/tools/recipes/` (`generate_server`, `generate_gpu`, etc.) and bump version cleanly.
5. **GENERATE:** only create a brand-new asset after `planAssetAcquisition(query)` confirms no existing match, then record license, token cost (`$0` local), and `registry.json` entry (`evaluation/reuse-gate-checklist.md`).

## Supporting files

- `references/reuse-decision-protocol.md` — 5-stage decision tree, semver rules, and compatibility checks.
- `templates/asset-acquisition-plan.md` — structured reuse-before-generate justification record.
- `scripts/check-arsenal-reuse.mjs` — zero-dependency CLI search over `arsenal-assets/manifests/registry.json`.
- `examples/cross-project-portability.tsx` — reusing the exact same `@2.0.0` assets across Sutra Tabletop, Kriya, and standalone games.
- `evaluation/reuse-gate-checklist.md` — duplicate-prevention and provenance audit gate.
