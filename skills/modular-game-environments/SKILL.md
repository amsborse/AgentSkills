---
name: modular-game-environments
description: Assemble A14 layered tabletops with 6 functional zones, varied platforms, sockets, and Sanctuary props. Use for "modular tabletop environment" or "6 functional zones".
metadata:
  aliases: "modular tabletop environment, 6 functional zones, a14 tabletop, layered tabletop base, tabletop connection sockets, sanctuary placement"
  keywords: "environment, tabletop, a14, zones, compute, storage, networking, messaging, intelligence, sanctuary, bonsai, conduit, socket, plinth, platform"
  composes: "premium-industrial-art-direction, web-game-rendering, game-asset-reuse"
  requires: "browser, node"
  risk: "medium"
---

# Modular game environments

Assemble architectural 3D tabletop worlds using A14 layered construction, 6 configurable functional zones with varied platform silhouettes, recessed connection conduits, typed station sockets, and corner Sanctuary greenery.

## Core standards

1. **A14 layered tabletop construction (`arsenal.environments.tabletop@2.0.0`):**
   - **Surface inset:** `#E6DED1` Warm Stone (Light Mode) or `#20242B` Deep Graphite on `#15181E` surround (Dark Mode) with `#918477` contact shadows.
   - **Outer beveled chassis:** `#2B3138` Dark Graphite architectural sidewall.
   - **Machined perimeter rim:** `#C9A66B` Champagne Gold border with corner Sutra Lotus accents.
   - **Recessed connection conduits:** `#171B20` dark channels lined with `#C9A66B` rails and `#F2C14E` amber junction nodes.
2. **6 configurable functional zones (`references/a14-tabletop-and-zones.md`):**
   - `Compute`, `Storage`, `Networking`, `Messaging`, `Intelligence`, `Agents & Approvals`.
   - Give each zone distinct platform silhouettes and subtle elevation steps (chamfered compute plinths, circular/octagonal storage & intelligence dais, recessed approval bay)—never uniform identical pads.
3. **Connection sockets & routing:** align stations via typed `power`, `network-in`, and `network-out` socket anchors so conduits and courier paths snap cleanly without clipping.
4. **Sanctuary placement (`arsenal.environments.sanctuary@2.0.0`):** place bonsai alcoves, mossy boulders, `#C9A66B` + `#2B3138` planters, and `#F2C14E` warm Shoji lanterns in balanced courtyard corners while keeping draw calls `< 150`.

## Supporting files

- `references/a14-tabletop-and-zones.md` — A14 material layers, 6-zone coordinates, platform families, and socket specs.
- `templates/tabletop-zone-layout.json` — declarative JSON layout for placing stations, zones, sockets, and sanctuaries.
- `examples/six-zone-tabletop-scene.tsx` — portable `<InfrastructureScene>` assembling the 6-zone tabletop from `@arsenal/graphics`.
- `evaluation/environment-layout-checklist.md` — zone clarity, silhouette variety, conduit alignment, and `< 150` draw-call gate.
