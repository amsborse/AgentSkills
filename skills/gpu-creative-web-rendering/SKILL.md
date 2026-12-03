---
name: gpu-creative-web-rendering
description: Select, benchmark, and pair local NVIDIA RTX GPU offline production (FFmpeg NVENC, Blender CUDA/OptiX, local diffusion) with adaptive web rendering (Three.js/WebGL, Canvas2D, SVG, Motion/GSAP) and Boox e-ink/mobile fallbacks.
metadata:
  aliases: "rtx creative rendering, webgl canvas fallback, nvenc showcase, eink adaptive rendering"
  keywords: "rtx 2070, nvenc, blender, three.js, webgl, canvas, svg, gsap, motion, e-ink, fallback"
  risk: "low"
---

# GPU-Accelerated Creative Production & Adaptive Web Rendering

Deliver living, discoverable interactive web worlds without overheating GPUs, breaking mobile devices, or alienating e-ink readers.

## 1. Hardware Pre-Flight & Budget Guardrails

Before allocating heavy offline GPU tasks on Windows:
1. Run `nvidia-smi --query-gpu=name,memory.total,memory.free,temperature.gpu --format=csv,noheader`.
2. Keep peak VRAM safely below `7.2 GiB` on an `8 GiB` RTX 2070 Super Max-Q; avoid running local diffusion + Blender + heavy Chromium simultaneously.
3. Verify installed encoders/binaries (`ffmpeg -encoders | Select-String nvenc`, `blender --version`) before assuming a tool exists—fall back cleanly and record missing tools honestly.

## 2. Offline GPU Production vs. Real-Time Web Rendering

| Workload | Use Offline GPU (RTX 2070 Max-Q) | Use Real-Time Web Engine |
| --- | --- | --- |
| **Video Encode / Showcase Transcode** | `ffmpeg -c:v h264_nvenc -preset p5 -cq 23 -pix_fmt yuv420p` (benchmark vs `libx264` and record real ms + byte delta). | Never encode video in browser; serve pre-transcoded `.mp4` with muted/controls. |
| **3D Geometry & Higher-Dimensional Views** | Blender Cycles CUDA/OptiX for static cinematic renders or baked spritesheets when installed. | Self-hosted `three.module.js` WebGL for interactive orbit, 4D-to-3D projection, and cursor lighting. |
| **Atmosphere, Ink & Particles** | Pre-render ultra-heavy fluid/smoke plates if real-time FPS drops `< 45`. | Procedural Canvas2D + SVG morphing (`requestAnimationFrame` gated by visibility & `prefers-reduced-motion`). |

## 3. Mandatory Fallback Ladder & Device Tiers

Every interactive visual MUST degrade gracefully across three tiers:
1. **Tier 1 (Desktop / Capable GPU)**: Full WebGL/Three.js shaders, Canvas2D particle fields, optional Web Audio synth (strictly OFF until user click).
2. **Tier 2 (Mobile / Low-Power / Reduced Motion)**: Capped DPR (`<= 2`), zero horizontal overflow (`scrollWidth <= innerWidth`), static single-frame Canvas2D render when `prefers-reduced-motion` is set.
3. **Tier 3 (Boox E-Ink / Plain Article Mode)**: `[data-theme="eink"]` forces `#ffffff` paper, `#000000` ink, `1.5px` crisp borders, zero gradients/shadows/animations, and replaces WebGL with crisp Canvas2D/SVG linework.

## 4. Verification Standard

Verify with real headless Chromium (`--use-gl=angle --use-angle=swiftshader` on headless Linux VMs), `@axe-core/playwright` (`0` critical/serious violations), zero `console.error`/`pageerror`, and benchmark GPU vs CPU timings transparently without fabricating missing metrics.
