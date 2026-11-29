---
name: game-visual-quality-assurance
description: Run 9-view SwiftShader Playwright QA, block whitewashing/R=1.00, score Section 20 rubric (>=90), and enforce Human Approval. Use for "9-view visual QA" or "Section 20 rubric".
metadata:
  aliases: "9-view visual qa, check 3d whitewashing, section 20 rubric, webgl2 visual qa, human approval gate 3d, game visual qa"
  keywords: "qa, visual, playwright, swiftshader, 9-view, rubric, whitewashing, contrast, lightsoff, draw, calls, approval, human, gate, audit"
  composes: "premium-industrial-art-direction, web-game-rendering, audit-design"
  requires: "browser, playwright, codex-bridge?"
  risk: "low"
---

# Game visual quality assurance

Gate every 3D asset and tabletop scene on real headless WebGL2 pixels—never code inspection alone—scoring the 7-criterion Section 20 rubric (`>= 90/100`), rejecting whitewashed materials, and keeping Human Approval strictly separate from Advisory AI scores.

## Mandatory 9-view WebGL2 capture

Capture and visually inspect (`read_file`) all 9 views per benchmark asset via `chrome-headless-shell` (`--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`), closing pages cleanly with zero orphan processes:

1. `front`, `rear`, `side`, `top`, `iso60`, `closeup` (mechanical & 360° back-face detail)
2. `light` (`#E6DED1` Warm Stone), `dark` (`#20242B` Dark Tabletop), `lightsOff` (LEDs off -> `>= 90%` legibility check)

## Anti-whitewashing & budget rejection rules

Reject immediately and request surgical fixes if ANY check fails:
- **Plaster materials:** any metallic/ceramic Three.js material reports `roughness === 1.0` (`R=1.00`).
- **Whitewash / low contrast:** dark graphite `#2B3138` bays are missing or pixel luminance collapses into flat clipped `#FFFFFF` highlights.
- **Draw-call / tri budget:** full tabletop `>= 150` draw calls or `>= 500K` tris; single asset `> 48` draw calls; `> 0` console/404 errors.

## Section 20 rubric & approval separation

- Score the 7 weighted criteria (`references/section20-rubric-and-views.md`) targeting `>= 90/100`.
- **Advisory AI vs Human Gate:** automated QA sets only `advisoryAiScore` and citations; `humanApprovalStatus` MUST remain `Pending Review` until a human reviewer explicitly marks `Approved for Game` or `Changes Requested`.

## Supporting files

- `references/section20-rubric-and-views.md` — 7-criterion weights, 9-view camera specs, and SwiftShader flags.
- `templates/visual-qa-audit-script.mjs` — clean Playwright WebGL2 capture + whitewash/draw-call assertion harness.
- `examples/qa-scorecard-report.md` — sample Section 20 scorecard and defect-to-fix loop format.
- `evaluation/visual-qa-gate-checklist.md` — final release gate before tagging human review.
