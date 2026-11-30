---
name: peripheral-lighting-sync
description: Zero-conflict keyboard and peripheral RGB lighting synchronization across SteelSeries GameSense, Acer Predator WMI, and OpenRGB SDK with circadian dimming and auto-off before bedtime.
metadata:
  aliases: "peripheral lighting, keyboard rgb sync, steelseries gamesense night, acer predator rgb"
  keywords: "SteelSeries GG, GameSense, coreProps.json, AcerGamingFunction, OpenRGB, RGB, night lighting"
  composes: "circadian-display-engine, orange-lens-accessibility"
  risk: "low"
---

# Peripheral Lighting Sync

Synchronizes laptop and external keyboard RGB lighting with the active night/circadian mode without controller fights.

## Color Mapping
- **Original (Day):** Remove override (`POST /remove_game`) so manufacturer daytime profile resumes.
- **Orange Glass Mode:** Default dim green (`#00AA00`), optional dim amber (`#CC8800`), static mode, zero rainbow/blue LEDs.
- **Golden Ember:** Dim amber (`#CC8800`).
- **Autumn Copper:** Dim orange (`#AA4400`).
- **Crimson OLED:** Dim red (`#770000`).
- **Bedtime Auto-Off:** Turn RGB to `#000000` (`brightness = 0`) within `keyboardAutoOffMinutesBeforeBed` before bedtime and through sleep hours.

## Conflict-Free Priority Order
1. **SteelSeries GameSense (`%PROGRAMDATA%\SteelSeries\SteelSeries Engine 3\coreProps.json`)**: Official local HTTP JSON API (`game_metadata`, `bind_game_event`, `game_event`). Cleanly yields when removed.
2. **Acer Predator Built-in Keyboard (`root\WMI:AcerGamingFunction` -> `SetGamingKBBacklight`)**: Static mode `0x01` + brightness + R/G/B (note: some Acer models require PredatorSvc/admin elevation for WMI writes; surface status cleanly if blocked).
3. **OpenRGB SDK (`127.0.0.1:6742`)**: Optional fallback; do not drive simultaneously with SteelSeries GG on the same SteelSeries device.

See `references/device-protocols.md` for payloads and safety notes.
