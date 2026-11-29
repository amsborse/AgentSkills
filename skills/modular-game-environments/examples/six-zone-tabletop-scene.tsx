import React from "react";
import { InfrastructureScene, Asset } from "@arsenal/graphics";

export function SixZoneTabletop({ dark = false }: { dark?: boolean }) {
  return (
    <InfrastructureScene
      theme={dark ? "midnight-graphite" : "champagne-industrial"}
      quality="ultra"
      cameraPreset="iso60"
    >
      <Asset id="arsenal.environments.tabletop" version="2.0.0" position={[0, 0, 0]} />
      <Asset id="arsenal.environments.sanctuary" version="2.0.0" position={[-4.2, 0, -3.4]} />
      <Asset id="arsenal.infrastructure.cloud-server" version="2.0.0" zone="compute" position={[-2.8, 0.08, -1.6]} />
      <Asset id="arsenal.infrastructure.database" version="2.0.0" zone="storage" position={[0, 0.06, -1.6]} />
      <Asset id="arsenal.intelligence.viveka-dome" version="2.0.0" zone="intelligence" position={[2.8, 0.10, -1.6]} />
      <Asset id="arsenal.workflow.approval-dock" version="2.0.0" zone="agents-approvals" position={[0, 0.02, 2.2]} />
      <Asset id="arsenal.characters.base-agent" version="2.0.0" variant="engineer" animation="waiting-approval" position={[0.9, 0.02, 2.2]} />
    </InfrastructureScene>
  );
}
