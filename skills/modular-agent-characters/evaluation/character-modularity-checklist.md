# Character Modularity Acceptance Checklist

- [ ] All 9 named animation clips (`idle`, `walking`, `thinking`, `coding`, `testing`, `carrying`, `waiting-approval`, `celebrating`, `charging`) + `IdleOperational` play smoothly in Three.js `AnimationMixer`.
- [ ] Toggleable accessories (`Acc_Engineer_Tablet`, `Acc_Builder_Wrench`, `Acc_Tester_Probe`, `Acc_Carried_Artifact`) switch cleanly with zero orphan floats.
- [ ] Only 1 shared `.glb` mesh (`arsenal.characters.base-agent@2.0.0`) is loaded across all roles and themes.
- [ ] Glossy `#171B20` visor stays dark and reflective in `lightsOff` mode while `#59C3C3` eyes dim cleanly.
- [ ] Character GLB stays `< 450 KB` Meshopt+WebP and renders inside tabletop static batching exclusions without freezing articulation.
