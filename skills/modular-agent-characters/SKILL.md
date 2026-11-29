---
name: modular-agent-characters
description: Build base-agent@2.0.0 characters with rig/skin separation, 9 operational clips, role accessories, and shared-mesh theming. Use for "modular agent character" or "agent animation clips".
metadata:
  aliases: "modular agent character, agent animation clips, role accessories, base agent 2.0, character rig separation, 9 operational clips"
  keywords: "character, agent, rig, skeleton, animation, clip, coding, testing, carrying, celebrating, charging, accessory, tablet, wrench, probe, visor"
  composes: "blender-procedural-modeling, premium-pbr-materials, game-asset-reuse"
  requires: "blender?, browser?"
  risk: "medium"
---

# Modular agent characters

Create one shared base character (`arsenal.characters.base-agent@2.0.0`) whose separated rig, 9 operational animation clips, toggleable role accessories, and themeable materials power engineers, builders, testers, and couriers with zero duplicate meshes.

## Core architecture

1. **Rig & skin separation:** keep clean hierarchical pivots (`Agent_Root`, `Dock_Base`, `Pelvis`, `Torso`, `Head`, `Visor`, `Eye_L`, `Eye_R`, `Arm_L/R`, `Hand_L/R`, `Leg_L/R`, `Dorsal_Pack`) decoupled from material instances so skins and themes swap at runtime without re-rigging.
2. **Signature Carbon styling:** `#F4F1E8` Ivory Ceramic (`R=0.32`) head & torso, `#171B20` glossy recessed black (`R=0.08`) visor, curved `#59C3C3` Teal illuminated eyes, `#C9A66B` Champagne Gold ear cups, chest Sutra Lotus, collar & joints, `#2B3138` dark graphite hands/feet/dorsal pack.
3. **All 9 operational clips (plus `IdleOperational` alias):**
   - `idle`, `walking`, `thinking`, `coding`, `testing`, `carrying`, `waiting-approval`, `celebrating`, `charging` (`references/agent-rig-and-clips.md`).
   - Support smooth `crossFadeTo` transitions and `prefers-reduced-motion` static rest poses.
4. **Toggleable role accessories (1 mesh, N roles):** toggle visibility on embedded subnodes (`Acc_Engineer_Tablet`, `Acc_Builder_Wrench`, `Acc_Tester_Probe`, `Acc_Carried_Artifact`) based on `variant` (`examples/role-switching-animation.tsx`).
5. **Material theming without mesh duplication:** recolor visor eyes/docking ring (`#59C3C3` active, `#F2C14E` waiting-approval, `#D85B60` blocked) and swap any of the 6 Arsenal themes via shared-geometry overrides.

## Supporting files

- `references/agent-rig-and-clips.md` — hierarchy contract, all 9 clip durations/loop modes, and visor status colors.
- `templates/agent-variant-config.json` — role-to-accessory and animation preset mapping template.
- `examples/role-switching-animation.tsx` — runtime clip cross-fade and accessory toggle snippet using `<Asset>`.
- `evaluation/character-modularity-checklist.md` — rig, clip, accessory, and draw-call verification gate.
