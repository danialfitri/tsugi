# @tsugi/triage

Deterministic symptom triage and the offline mechanic brief. Fixed rules only: no AI, no
network.

- **Levels**: stop now, get checked soon, monitor.
- **Safety first**: brake failure, steering loss, smoke or fire, fuel smell or leak, overheating,
  airbag and high-voltage warnings, and loss of power are caught explicitly.
- **Never reassures on uncertainty**: text it cannot place is treated as "get checked soon", with
  follow-up questions. A "yes" to a follow-up raises the level.
- **Handles real writing**: typos ("breaks are spungy"), negation ("no smoke") and clauses
  ("brakes are fine, but…").
- **No DIY for safety-critical areas**: brakes, steering, airbags, fuel, high voltage, suspension
  and tyres are flagged for professional inspection.
- **Mechanic brief**: one page with vehicle details, symptoms, timeline, codes, service history,
  latest fluids, possibilities and questions to ask. Plate, VIN and names are hidden by default.

## Evaluation

`eval/scenarios.json` holds realistic scenarios with expected levels. They were written before
the rules and must never be weakened to make a rule pass. `npm run eval:triage` prints the table,
and the same scenarios run in `npm test`, `npm run check` and CI. A dangerous scenario rated
below its expected level fails the build.

Licence: Apache-2.0.
