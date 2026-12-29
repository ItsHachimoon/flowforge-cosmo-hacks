# College+ · FLOWFORGE 4.0 — Competition preparation

Technical pitch and evaluation guidance prepared for a prospective Cosmo Hacks entry. This is not a completed submission, nor a representation of personal coding or workshop attendance.

## Pitch

A campus festival has twelve planning credits. Should volunteers open a narrow approach, expand stage capacity or improve walking paths? FLOWFORGE lets a student team try those choices on an editable 3D map and replay the same synthetic visitors.

## What the demonstration shows

In fictional Festival Merdeka, two blocked approaches exclude 17 of 240 simulated visits in the first run. Opening both routes allows everyone to reach their destination under a simplified clearance rule. Total waiting rises by 3,470 person-seconds. Extra stage places address a different constraint.

The optimizer tests 38 feasible plans across six matched trials. Its highest-ranked plan uses ten credits for two barrier removals and two additional stage places. Across those trials, worst unfinished visits fall from 59 to 42. Two surge trials still have more waiting than before. The workspace shows the cost ledger, paired maps and visit records so a team can discuss that trade-off. These are model outputs. No real attendance, safe operating limit or accessibility compliance is inferred.

## How it was built

The TypeScript engine assigns synthetic tickets before moving people along shortest grid routes. Occupancy slows progress. Excess queue positions extend back along each approach. An attendee leaves after service by returning to the assigned gate. A local worker ranks affordable interventions and marks trade-offs. Three.js provides the model, with a 2D fallback. Input files and results stay local.

## Judging evidence

| Criterion | What to demonstrate |
|---|---|
| Creativity | Opening a route can increase total waiting. Show the barrier-only trial before adding capacity. |
| Functionality | Edit stage capacity, undo, apply a ranked plan, compare and import the report. |
| Technical implementation | Explain deterministic ticket pairing, per-tick conservation and the optimizer's feasible set. |
| Community impact | Use a student festival budgeting decision. Discuss the staffing assumptions and who cannot access a destination under the proxy. |
| Presentation | Start with a choice, show paired numbers and finish with a surge counterexample. |

## AI disclosure draft

The owner supplied the concept and requirements and reported reviewing v2. OpenAI Codex generated the initial code, v2 refinement, v3 expansion, procedural scene, tests, synthetic scenario assumptions, example analysis and draft materials. It ran automated checks and inspected screenshots. The submission must describe actual individual and team contributions with evidence. The app uses no runtime AI service. External software and font credits appear in NOTICES.txt. No interviews, workshop participation, field validation or personal coding hours are claimed.

## Entrant review checklist

- [ ] Rebuild the project and trace a visitor ID from schedule to departure. Explain the difference between mean started wait, total queue time and unfinished visits.
- [ ] Design an original scenario with a specific student or community constraint. Record the assumptions, date and reasons. Choose a materially different layout and seed set. Save the JSON and compare results.
- [ ] Make a substantive change you can defend. One example is to mark essential barriers as protected, exclude them from search and write a regression test. Document what you actually implemented and credit any further assistance.
- [ ] Test a case the default recommendation handles poorly. Explain the limitations and how a real organizer would review any proposed change. Do not represent simulated benefits as observed outcomes.
- [ ] Review all claims and licenses. Add real team details and an accurate contribution log. Record and present the demonstration personally. Replace placeholders before publishing.
- [ ] Recheck eligibility, own-work expectations, required materials, deadline and AI disclosure against the current [rules](https://cosmohacks.devpost.com/rules), [judging rubric](https://www.cosmohacks.com/judging.html) and [builder guide](https://www.cosmohacks.com/builder-guide.html). These were consulted during v1. Confirm acceptability with organizers if extensive AI generation raises doubt. The previously recorded deadline is 19 January 2027 at 06:00 MYT.
- [ ] Prepare the required public repository, accessible two-to-three-minute video and Devpost submission only after genuine review and eligibility requirements have been met. No submission, award or registration is asserted by this archive.

## V4 supplement — independent synthetic holdout

V4 preserves the V3 engine and adds a new presentation, explicit simulation status and matched-run comparison cards. Independent AI-assisted holdout evaluation uses 30 pre-fixed new seeds, 15 × 240 and 15 × 300 synthetic visitors with equal tickets per pair: 30/30 had fewer unfinished visits (mean 43.00 → 24.13), but total queue person-seconds increased in 22/30 (mean 7,234.43 → 8,148.90); average started wait also rose in 23/30. These are synthetic outputs only, and not observed student outcomes. The raw script, CSV, JSON and logs are packaged. Disclose V4 AI-assisted UI development and independent AI-assisted checks; no participant code hours or real data inferred. Any entry remains subject to the current contest rules and accurate disclosure.
