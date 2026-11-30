---
name: orange-lens-accessibility
description: Reusable Orange Lens Night Mode & Circadian palette system (Orange Glass, Golden Ember, Autumn Copper, Crimson OLED) with semantic tokens, contrast rules, and integration guidance for web, desktop, and mobile apps.
metadata:
  aliases: "orange lens, orange glass mode, orange glasses theme, circadian palette"
  keywords: "orange lens, blue light glasses, accessibility, night palette, semantic tokens, high contrast, oled black"
  composes: "circadian-display-engine, semantic-theme-engine"
  risk: "low"
---

# Orange Lens Accessibility

Reusable color and semantic hierarchy system tested through orange blue-light-filtering glasses, paired with progressive low-short-wavelength circadian palettes (`Golden Ember`, `Autumn Copper`, `Crimson OLED`).

## Approved Palettes

### 1. Orange Glass Mode (tested through orange blue-light glasses)
- Background: `#000000`
- Card surface: `#080808`
- Secondary surface: `#0C0C0C`
- Primary text: `#CCCCCC`
- Secondary text: `#999999`
- Highlight / Link: `#00CC00`
- Success: `#00DD00`
- Warning: `#FF9900`
- Error: `#FF3030`
- Border: `#303030`

### 2. Strict Circadian Palettes (0% blue channel in software tokens)
| Token | Golden Ember (-3h) | Autumn Copper (-1h) | Crimson OLED (Late Night) |
| --- | --- | --- | --- |
| Background | `#000000` | `#000000` | `#000000` |
| Surface | `#161000` | `#1A0800` | `#140000` |
| Text | `#DDBB66` | `#DD8800` | `#DD3300` |
| Highlight | `#FFCC00` | `#FFAA00` | `#FF5500` |
| Warning | `#DD7700` | `#BB5500` | `#BB2200` |
| Error | `#FF3300` | `#FF2200` | `#FF0000` |

## Rules
1. **No blue, purple, bright white surfaces, excessive glow, or muddy brown backgrounds.**
2. **Outlined buttons & underlined links:** Because color distinctions narrow under orange lenses or zero-blue modes, never rely on color alone — use 1px borders (`#303030` or highlight border), clear icons, underlined links, and strong typography hierarchy.
3. **Preserve media unless strict circadian filtering is active:** Keep `img`, `video`, and `canvas` untinted in Orange Glass Mode; apply calibrated warm SVG matrix filtering in strict circadian modes only when OS-level display filtering is not already active.
4. **Honest optical claim:** Zero-blue RGB tokens eliminate blue subpixel output in software, not a guarantee of zero physical blue photon emission on LCD/non-OLED backlights.

## Reference Tokens
See `references/palette-tokens.css` for drop-in CSS custom properties across web, Electron/WebView, and mobile WebView shells.
