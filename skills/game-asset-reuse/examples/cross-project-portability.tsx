import React from "react";
import { InfrastructureScene, Asset } from "@arsenal/graphics";

// Exact same @2.0.0 assets reused across 3 distinct product contexts with zero new GLBs:
export function PortabilityShowcase() {
  return (
    <div className="grid grid-cols-3 gap-4">
      <InfrastructureScene theme="champagne-industrial" cameraPreset="iso60">
        <Asset id="arsenal.infrastructure.cloud-server" version="2.0.0" state="active" />
        <Asset id="arsenal.characters.base-agent" version="2.0.0" variant="engineer" animation="coding" position={[1.6, 0, 0.6]} />
      </InfrastructureScene>

      <InfrastructureScene theme="space-operations" cameraPreset="iso60">
        <Asset id="arsenal.infrastructure.cloud-server" version="2.0.0" state="warning" />
        <Asset id="arsenal.characters.base-agent" version="2.0.0" variant="tester" animation="waiting-approval" position={[1.6, 0, 0.6]} />
      </InfrastructureScene>

      <InfrastructureScene theme="botanical-technology" cameraPreset="iso60">
        <Asset id="arsenal.infrastructure.cloud-server" version="2.0.0" state="healthy" />
        <Asset id="arsenal.characters.base-agent" version="2.0.0" variant="courier" animation="carrying" position={[1.6, 0, 0.6]} />
      </InfrastructureScene>
    </div>
  );
}
