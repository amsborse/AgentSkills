# 6-Sphere Diagnostic Scene Parity Workflow

1. **Blender Cycles Baseline:** render 6 spheres (`radius = 0.28 m`) arranged in front of `arsenal.infrastructure.cloud-server@2.0.0` under identical softbox + negative-fill lighting.
   - Sphere 1: `brushed_silver` (`M=1.0, R=0.28`)
   - Sphere 2: `champagne_titanium` (`M=1.0, R=0.30`)
   - Sphere 3: `graphite_metal` (`M=0.24, R=0.42`)
   - Sphere 4: `exposed_copper` (`M=1.0, R=0.26`)
   - Sphere 5: `ivory_ceramic` (`M=0.0, R=0.34, clearcoat=0.35`)
   - Sphere 6: `smoked_glass` (`IOR=1.48, R=0.08, alpha=0.38`) enclosing a `#59C3C3` teal inner core.
2. **Three.js Runtime Stage:** open `/asset-studio.html?view=diagnostic` with `ACESFilmicToneMapping` and negative-fill `PMREMGenerator`.
3. **Parity Check:** confirm `Champagne` and `Silver` spheres display crisp bright softbox highlights AND dark negative-fill horizon bands (never flat gray or chalk white), `Graphite` reads distinctly dark (`L* ~ 20–30`), and `Smoked Glass` clearly reveals its glowing inner core.
