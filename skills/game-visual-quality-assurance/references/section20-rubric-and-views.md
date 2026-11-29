# Section 20 Weighted Rubric & 9-View Capture Protocol

## 7-Criterion Weighted Rubric (Target `>= 90 / 100`)

| # | Criterion | Weight | Pass Standard |
| :-: | :--- | :---: | --- |
| 1 | **Reference fidelity** | `20%` | Proportions, plinth family, bays, and lotus placement match the approved sheet |
| 2 | **Premium material quality** | `20%` | Crisp metallic/ceramic/copper/smoked-glass distinction; zero `R=1.00` plaster |
| 3 | **Lighting & reflections** | `15%` | Negative-fill PMREM contrast bands; clean Light, Dark, and `lightsOff` modes |
| 4 | **Component distinction** | `15%` | Each station silhouette reads clearly at `iso60` tabletop scale |
| 5 | **Mechanical detailing** | `10%` | Chamfered edges, rear ports/fans, internal PCBs/heatsinks, working pivots |
| 6 | **Rendering performance** | `10%` | `< 150` tabletop draws (`<= 48` single), `< 500K` tris, `0` console/404 errors |
| 7 | **Modularity & reuse** | `10%` | Semver `@2.0.0` GLB, 6-theme shared geometry, toggleable variants/clips |

## Playwright Headless WebGL2 Flags

```js
const args = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-webgl",
  "--ignore-gpu-blocklist",
];
```

Always inspect rendered PNGs directly with `read_file` and clean up temporary `/tmp` PNG caches after review.
