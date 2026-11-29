---
name: web-game-rendering
description: Render @arsenal/graphics scenes with 60-deg ortho camera, ACESFilmic, <150 draw-call batching, and adaptive scheduler. Use for "arsenal graphics scene" or "draw call batching".
metadata:
  aliases: "arsenal graphics scene, tabletop webgl rendering, draw call batching, infrastructure scene component, adaptive frame scheduler, 60 deg orthographic camera"
  keywords: "webgl2, threejs, graphics, infrastructurescene, orthographic, iso60, acesfilmic, batching, draw, calls, scheduler, fps, eco, pmrem"
  composes: "premium-pbr-materials, build-3d, game-visual-quality-assurance"
  requires: "browser, node"
  risk: "medium"
---

# Web game rendering

Render reusable `@arsenal/graphics` 3D scenes in Three.js / React Three Fiber with elevated 60° orthographic framing, negative-fill studio lighting, ACESFilmic tone mapping, `< 150` draw calls via two-tier static batching, and demand-driven adaptive scheduling.

## Core standards

1. **Declarative `@arsenal/graphics` API:** compose scenes with `<InfrastructureScene theme="champagne-industrial" quality="ultra" cameraPreset="iso60">` and `<Asset id="arsenal.infrastructure.cloud-server" version="2.0.0" ... />` (`templates/infrastructure-scene-example.tsx`). Keep business/DB state outside `@arsenal/graphics`.
2. **Elevated 60° orthographic camera:** use `CAMERA_PRESETS` (`iso60` at `elevationDeg: 60`, `pitchDeg: 34`, `azimuthDeg: 34`, plus `front`, `rear`, `side`, `top`, `closeup`) and `computeOrthoFrustum` (`references/camera-lighting-batching.md`).
3. **Negative-fill PMREM + ACESFilmic:** pair `THREE.ACESFilmicToneMapping` with negative-fill studio `PMREM` (`rgb(18..36)` dark floor, `rgb(225..255)` softbox panels) and calibrated exposure per theme (`light`, `dark`, `lightsOff`).
4. **Two-tier static & cross-station batching (`< 150` draw calls):**
   - **Tier 1 (intra-station):** merge static meshes sharing identical `(material + texture source + normal map)` keys inside each station.
   - **Tier 2 (cross-station):** merge static plinths, frames, and environment trays across stations while excluding animated subtrees (`Agent_Character`, `Fan_Rotor_*`, `Quota_Level_Core_*`, `Cabinet_03_Blade_03`, `Tactile_Approve_Keycap`, `Orbital_Halo_*`).
5. **Adaptive frame scheduler (`createAdaptiveFrameScheduler`):** wake instantaneously (`< 1 ms`) to `60fps` (`active-60fps`) on pointer/orbit/scrub/pulse, decay smoothly to `eco-idle` (`15fps`, or `8fps` in `lightsOff`), and drop to `0fps` (`paused-hidden`) when hidden (`examples/adaptive-scheduler-integration.ts`).

## Supporting files

- `references/camera-lighting-batching.md` — camera presets, ACESFilmic settings, texture-aware batching rules, and draw-call budgets.
- `templates/infrastructure-scene-example.tsx` — portable `<InfrastructureScene>` + `<Asset>` TSX composition.
- `examples/adaptive-scheduler-integration.ts` — wiring `createAdaptiveFrameScheduler` to `visibilitychange`, `OrbitControls`, and `lightsOff`.
- `evaluation/rendering-performance-checklist.md` — draw calls (`< 150`), tris (`< 500K`), scheduler states, and context-loss checks.
