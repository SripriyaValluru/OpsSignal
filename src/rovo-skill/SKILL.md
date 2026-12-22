---
name: rovo-skill
description: Exposes healthcare equipment reliability data as invokable tools for other Rovo agents.
---

# OpsSignal Equipment Skill

This skill exposes healthcare equipment reliability data as invokable tools for other Rovo agents.

## Tools

- `getEquipmentList` — Returns the full list of demo equipment records with risk scores and departments.
- `getCriticalEquipment` — Returns equipment items flagged as Critical or High risk, with a count.
- `getEquipmentById` — Returns a single equipment record by its ID.

## Data

All equipment data is synthetic demonstration data. Reliability scores are illustrative and not clinically validated.
