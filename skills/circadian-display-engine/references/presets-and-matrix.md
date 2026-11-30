# 5x5 Color Matrix & Bedtime Math

```ts
const intensity = (rgbIntensity / 100) * (softwareDimming / 100);
const c = contrast / 100;
const offset = 0.5 * (1 - c);

// Row-major 5x5 matrix for MagSetFullscreenColorEffect
[
  (red / 100) * intensity * c, 0, 0, 0, 0,
  0, (green / 100) * intensity * c, 0, 0, 0,
  0, 0, (blue / 100) * intensity * c, 0, 0,
  0, 0, 0, 1, 0,
  offset * (red / 100) * intensity,
  offset * (green / 100) * intensity,
  offset * (blue / 100) * intensity,
  0, 1,
]
```

## Reference Implementation
- Shared TypeScript model: `D:\1 - Projects\Projects\Sutra\modules\shringara\src\circadian.ts`
- Native Windows Tray Engine: `D:\1 - Projects\Projects\Sutra\apps\shringara-tray\DisplayEngine.cs`
