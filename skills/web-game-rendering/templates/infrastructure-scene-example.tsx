import React from "react";
import { InfrastructureScene, Asset } from "@arsenal/graphics";

export function FactoryPreviewScene() {
  return (
    <InfrastructureScene
      theme="champagne-industrial"
      quality="ultra"
      cameraPreset="iso60"
      lightsOff={false}
    >
      <Asset
        id="arsenal.infrastructure.cloud-server"
        version="2.0.0"
        position={[0, 0, 0]}
        state="active"
      />
      <Asset
        id="arsenal.characters.base-agent"
        version="2.0.0"
        variant="engineer"
        animation="coding"
        position={[1.8, 0, 0.8]}
      />
    </InfrastructureScene>
  );
}
