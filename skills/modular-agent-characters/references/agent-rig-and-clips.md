# Base Agent Rig & 9-Clip Specification (`arsenal.characters.base-agent@2.0.0`)

## Hierarchy & Accessory Nodes

```text
Agent_Character (origin 0,0,0, minY=0)
├── Dock_Base (Champagne + Teal status ring)
├── Pelvis -> Torso (Chest Sutra Lotus, Dorsal_Pack)
│   ├── Head -> Visor (#171B20 R=0.08) + Eye_L / Eye_R (#59C3C3) + Ear_Cup_L/R
│   ├── Shoulder_L -> Arm_L -> Hand_L -> Acc_Engineer_Tablet
│   └── Shoulder_R -> Arm_R -> Hand_R -> Acc_Builder_Wrench | Acc_Tester_Probe | Acc_Carried_Artifact
└── Leg_L / Leg_R
```

## 9 Operational Clips (`+ IdleOperational` Legacy Alias)

| Clip | Loop | Motion Signature | Default Role / State |
| --- | :---: | --- | --- |
| `idle` | Loop | Subtle breathing hover & curious head micro-tilt | Standby / `IdleOperational` |
| `walking` | Loop | Synchronized arm/leg stride along conduit paths | Courier transit |
| `thinking` | Loop | Hand-to-chin pose, slow rhythmic visor pulse | Planning / Viveka routing |
| `coding` | Loop | Dual forearm typing rhythm over `Acc_Engineer_Tablet` | Engineer (`engineer`) |
| `testing` | Loop | Forward scan sweep with `Acc_Tester_Probe` | QA / Verifier (`tester`) |
| `carrying` | Loop | Raised forearms cradling `Acc_Carried_Artifact` | Artifact delivery |
| `waiting-approval` | Loop | Attentive upright stance, `#F2C14E` amber visor/dock | Approval Dock gate |
| `celebrating` | Once/Loop | Raised arms + celebratory bounce | Task verified / Done |
| `charging` | Loop | Seated/docked alignment over induction coil, slow pulse | Charging Dock recovery |
