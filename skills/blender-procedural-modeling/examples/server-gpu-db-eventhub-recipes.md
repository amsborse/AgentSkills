# Parameterized Hardware Recipe Signatures

All recipes live in `arsenal-assets/tools/recipes/` and import `arsenal-assets/materials/blender_pbr_lib.py`.

1. **`generate_server(rack_count=4, blades_per_rack=6, material="champagne_titanium", out_dir=...)`**
   - Outputs `arsenal.infrastructure.cloud-server@2.0.0` (LOD0/1/2).
   - Preserves `Plinth_Base`, `Rack_Cabinet_01..04`, `Cabinet_XX_Blade_YY`, `Top_Vent_Mesh_*`, `Rear_Manifold_*`, `Blade_PCB*`, `Copper_Heatsink*`, `Blade_Slide_Rails*`, plus `IdleOperational`, `BladeMaintenanceSlide`, `RackUpgradeReveal`.
2. **`generate_database(storage_layers=3, accent="azure", out_dir=...)`**
   - Outputs `arsenal.infrastructure.database@2.0.0`.
   - Brushed silver platters (`#B9C0C8`, `R=0.28`), `#2B3138` dark spacer rings, `#6FA8FF` + `#F2C14E` R/W indicator rings, Sutra Lotus top cap.
3. **`generate_gpu(fan_count=3, material="graphite", out_dir=...)`**
   - Outputs `arsenal.infrastructure.gpu@2.0.0`.
   - `#2B3138` layered shroud, `Fan_Rotor_01..03` centered pivots with `#C9A66B` hubs, `#C7814A` internal fin stack, gold PCIe fingers.
4. **`generate_eventhub(partitions=4, accent="teal", out_dir=...)`**
   - Outputs `arsenal.infrastructure.eventhub@2.0.0`.
   - `#6F7885` smoked glass cylinder (`IOR 1.48`, `alpha 0.38`), `#C9A66B` rings, 4 `#59C3C3` internal streaming lanes + `Consumer_Offset_*` nodes.
