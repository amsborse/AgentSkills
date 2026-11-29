import React from "react";
import { Asset } from "@arsenal/graphics";

export type AgentRole = "engineer" | "builder" | "tester" | "courier";
export type AgentClip =
  | "idle"
  | "walking"
  | "thinking"
  | "coding"
  | "testing"
  | "carrying"
  | "waiting-approval"
  | "celebrating"
  | "charging";

const ROLE_ACCESSORY: Record<AgentRole, string> = {
  engineer: "Acc_Engineer_Tablet",
  builder: "Acc_Builder_Wrench",
  tester: "Acc_Tester_Probe",
  courier: "Acc_Carried_Artifact",
};

export function ModularAgentInstance(props: {
  role: AgentRole;
  clip: AgentClip;
  theme?: string;
  position?: [number, number, number];
}) {
  return (
    <Asset
      id="arsenal.characters.base-agent"
      version="2.0.0"
      variant={props.role}
      animation={props.clip}
      theme={props.theme ?? "champagne-industrial"}
      visibleAccessories={[ROLE_ACCESSORY[props.role]]}
      position={props.position ?? [0, 0, 0]}
    />
  );
}
