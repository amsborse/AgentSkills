# PBR Parity Verification Checklist

- [ ] No material in Three.js runtime reports `roughness === 1.0` on metallic or ceramic surfaces.
- [ ] Negative-fill PMREM dome produces visible dark-to-bright specular gradients on `brushed_silver` and `champagne_titanium`.
- [ ] `smoked_glass` uses `#6F7885`, `IOR 1.48`, `alpha ~0.38` and preserves dark interior contrast.
- [ ] All 6 themes swap colors/accents on shared geometry with zero mesh duplication.
- [ ] Blender Cycles and WebGL2 6-Sphere renders align in contrast, hue, and roughness falloff.
