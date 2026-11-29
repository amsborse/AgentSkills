---
name: game-artwork-generation
description: Generate Nano Banana orthographic turnarounds and 512x512 Cycles RGBA WebP catalog thumbnails. Use for "orthographic turnaround sheet" or "render asset thumbnail".
metadata:
  aliases: "orthographic turnaround sheet, render asset thumbnail, game concept sheet, nano banana prompts, cycles webp thumbnail, catalog card artwork"
  keywords: "artwork, thumbnail, orthographic, turnaround, cycles, webp, rgba, sheet, concept, nano, banana, reference, fidelity, prompt"
  composes: "premium-industrial-art-direction, blender-procedural-modeling, game-visual-quality-assurance"
  requires: "image-generation?, blender?"
  risk: "low"
---

# Game artwork generation

Produce clean multi-angle orthographic engineering sheets for 3D modeling references and offline Blender Cycles transparent `512x512` RGBA WebP catalog thumbnails for UI/marketplace cards.

## Workflow

1. **Cost & tool gate:** verify an approved image generation tool is available before invoking external image generation (never run unapproved paid API calls). Offline Blender Cycles thumbnail rendering is always `$0` and local.
2. **Multi-angle orthographic sheets (Nano Banana):** generate consistent `Front`, `Rear`, `Left Side`, `Top`, and `Elevated 60° Isometric` turnarounds locked to the Carbon v1.0 45/25/15/10/5 material palette (`references/nano-banana-prompting.md`). Include the exact Sutra Lotus emblem placement and plinth geometry so 3D artists have unambiguous rear and side targets.
3. **Character & component sheets:** lock fixed proportions across turnaround angles (`examples/orthographic-sheet-prompt.md`) — e.g. `arsenal.characters.base-agent@2.0.0` ceramic silhouette, glossy `#171B20` visor, `#59C3C3` eyes, and role accessories.
4. **Offline Cycles `512x512` RGBA WebP thumbnails:** render directly from the validated `.blend` or `.glb` using `templates/cycles-thumbnail-render.py` (`film_transparent = True`, `iso60` orthographic camera, negative-fill studio lights, `<= 150 KB` WebP).
5. **Reference fidelity evaluation:** check side-by-side against the concept sheet using `evaluation/artwork-fidelity-checklist.md` before registering thumbnails in `arsenal-assets/manifests/registry.json`.

## Supporting files

- `references/nano-banana-prompting.md` — structured multi-angle orthographic and character turnaround prompt rules.
- `templates/cycles-thumbnail-render.py` — Blender 4.0 Cycles `512x512` RGBA PNG-to-WebP thumbnail renderer.
- `examples/orthographic-sheet-prompt.md` — reusable prompt templates for infrastructure stations and modular agents.
- `evaluation/artwork-fidelity-checklist.md` — transparency, framing, palette, and turnaround consistency checks.
