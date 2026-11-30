# Peripheral Lighting Protocols

## SteelSeries GameSense
1. Read `address` from `C:\ProgramData\SteelSeries\SteelSeries Engine 3\coreProps.json`.
2. `POST http://<address>/game_metadata` with `{ "game": "SUTRA_SHRINGARA", "game_display_name": "..." }`.
3. `POST http://<address>/bind_game_event` binding `NIGHT_LIGHTING` to `device-type: "rgb-per-key-zones"` and `"keyboard"`, `zone: "all"`, `mode: "color"`, scaled `{ red, green, blue }`.
4. `POST http://<address>/game_event` with `{ "game": "SUTRA_SHRINGARA", "event": "NIGHT_LIGHTING", "data": { "value": brightness } }`.
5. On reset to Original: `POST http://<address>/remove_game` with `{ "game": "SUTRA_SHRINGARA" }`.

Reference implementation: `D:\1 - Projects\Projects\Sutra\modules\shringara\src\lighting.ts` and `D:\1 - Projects\Projects\Sutra\apps\shringara-tray\PeripheralLighting.cs`.
