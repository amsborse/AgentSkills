# Modeling & Export Verification Checklist

- [ ] `node scripts/verify-glb-export.mjs <file.glb> <maxKb>` exits `0` with `plasterMaterials: []`.
- [ ] `EXT_meshopt_compression` and `EXT_texture_webp` present in `extensionsUsed` (when textured).
- [ ] Named subnodes and animation clips preserved (`--flatten false --join false --instance false --palette false`).
- [ ] Origin is centered X/Z with `minY == 0.0` (`+Y` up, `+Z` front).
- [ ] Cycles preview renders (`iso60` + `rear`) confirm 360° back-face detailing and CNC bevel speculars.
