---
name: circadian-display-engine
description: Adaptive circadian display control architecture for Windows (Magnification API, Gamma LUT, Overlay fallback, WMI/DDC brightness) with bedtime schedule interpolation and instant reset.
metadata:
  aliases: "circadian display, melatonin friendly display, windows display filter, magnification color matrix"
  keywords: "circadian, Magnification.dll, MagSetFullscreenColorEffect, SetDeviceGammaRamp, DisplayLink, HDR, brightness, bedtime schedule"
  composes: "orange-lens-accessibility, peripheral-lighting-sync"
  risk: "medium"
---

# Circadian Display Engine

Implements multi-monitor, DisplayLink-safe, HDR-aware circadian display attenuation and progressive bedtime curves.

## Architecture (3-Tier Fallback)
1. **Tier 1 (Primary): `Magnification.dll` (`MagSetFullscreenColorEffect`)**
   - Uses a 5x5 RGBA `MAGCOLOREFFECT` transform matrix.
   - Works across **DisplayLink USB docks**, mixed OLED/LCD panels, and HDR paths where `SetDeviceGammaRamp` is rejected or capped.
2. **Tier 2 (Fallback): `gdi32.dll` (`GetDeviceGammaRamp` / `SetDeviceGammaRamp`)**
   - Always snapshot initial 256-entry RGB LUTs before first modification so reset restores bit-for-bit.
3. **Tier 3 (Last Resort): Click-through layered overlay**
   - `WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE` per monitor.

## Configurable Presets (Engineering Defaults, Not Medical Thresholds)
| Window | Mode | Green | Blue | RGB Intensity |
| --- | --- | ---: | ---: | ---: |
| Daytime | Original | 100% | 100% | 100% |
| Bedtime - 3h | Golden Ember | 100% | 0% | 65% |
| Bedtime - 1h | Autumn Copper | 40% | 0% | 45% |
| Bedtime -> Wake | Crimson OLED | 0% | 0% | 30% |

## Rules
- Smoothly interpolate R, G, B, and intensity over `transitionMinutes` across stage boundaries.
- Expose independent R/G/B, intensity, software dimming, hardware brightness (`WmiMonitorBrightnessMethods` + `dxva2.dll` DDC/CI VCP `0x10`), contrast, and text readability controls.
- Listen to `SystemEvents.PowerModeChanged` (wake/resume) and `SystemEvents.DisplaySettingsChanged` (dock/undock) and re-apply active profile automatically.
- Always provide an instant Emergency Reset restoring identity matrix, original gamma LUTs, and daytime brightness.
- Never claim zero physical blue-light emission based solely on RGB values; document backlight leakage and panel limitations.

See `references/presets-and-matrix.md` for the exact 5x5 color matrix formula and schedule math.
