# Development log

Times use the Cloud UTC clock on 27 December 2026. Checkpoints describe work in this session, not participant activity or Git commits.

- 17:08. Started in an empty workspace. Reviewed official rules, judging and builder guide. Initialized TypeScript project.
- 17:10. First deterministic engine and sample route checks. Moved the proposed extra server from Satay to Fruit after inspecting the queues. The demonstration is intentionally chosen and is not a blind validation.
- 17:15. Inspected the initial WebGL desktop and mobile renders. Identified a 3D picking issue. Managed Chromium blocked file URLs, so continued on loopback.
- 17:16. Added object picking, live queue badges and paired route change descriptions.
- 17:17. Added selectable route traces. Nine deterministic tests passed. The first browser test tried placing a tree on an existing bench. Switched the test to an empty tile. A second test compared JSON property order. Changed the assertion to compare parsed objects.
- 17:18. Chromium workflows passed. Generated four scenario records and added the individual changes to the demo. Rebuilt after formatting and reran browser checks.
- 17:19–17:20. Extracted the static archive. Extracted a clean copy of build inputs, installed dependencies, built, ran nine tests, byte-compared both static files and tested the extracted app on loopback. See evidence/clean-install.log. npm warned about an esbuild postinstall script. The installed package built successfully. Completed draft submission and presentation materials.

## Version 2.0 · Cloud UTC

The v1 notes above describe the archived version. Current evidence files refer to v2. All build and QA work documented below was performed by Codex in the existing one-off Cloud session.

- 27 December 2026, 23:58. Verified the v1 ZIP and compared original source files. Preserved separate archives before edits.
- 27 December, 23:59. Added scenario inputs, a summary path using the existing engine, credits, route checks, paired seeds and Pareto ranking. First sample search evaluated 66 layouts.
- 28 December, 00:00–00:03. Updated the scene, controls and typography, added heat layers, project migration, guided demo and paired report. Inspected desktop and narrow renders.
- 00:04. A conservation test found that the walking layer counted an arrival before movement. Moved accounting to the beginning of each actual walking step. Verified per-frame elapsed totals. Split walking and waiting color scales after observing saturated waiting maps.
- 00:05–00:06. Added objective switching and loopback launcher. Checked 17 unit tests, desktop and mobile workflows, comparison, export and fallback.
- 00:06–00:07. Built in a clean directory with npm ci. Compared generated files with the static archive. Ran browser QA on the extracted release via python3 launch.py at 127.0.0.1 port 3000. The regenerated replay matched the bundled report. Stopped the local test server. No deployment or external submission.

## Version 3.0 · 28 December 2026 UTC

Cloud development log. Times approximate. These are Codex activities. No participant work hours or Git history are inferred.

- 00:21. Compared working source with v2 and verified both ZIP checksums. Preserved both archives before editing.
- 00:22–00:25. Added larger grid, service locations, deterministic tickets, spillback, departures, resource constraints and the renderer with pan and focus.
- 00:25–00:31. Linked the planner, demand, analytics, optimizer and export views. Ran the judge scenario and inspected initial 3D and mobile renders.
- 00:32–00:34. Added 11 festival test groups alongside the existing 17. A legacy 320px header assertion found a 21px overrun. Replaced the narrow label with an accessible arrow and reran the legacy suite. Exercised browser storage, invalid imports, worker cancellation, matched report export and v1/v2 migration.
- 00:35–00:37. Added display interpolation, empty project, live breakdown, trial ranges and stage detailing. Extracted the static ZIP. Reinstalled dependencies in a fresh build directory, compared runtime artifacts and tested the packaged launcher. The regenerated report matched the included JSON exactly.
- 00:38. Legacy browser checks also passed on the packaged server. Reviewed final render evidence, stopped the server and prepared release archives.

## Version 4.0 · 29 December 2026 MYT

These are Codex/agent task checkpoints, not a participant Git history. Original V3 archive preserved. At 01:37–01:44, upgraded visual shell with original reference-led CSS, exact library fonts, synthetic-data labels and computed decision cards. Built and reran 28 tests and benchmark; 18 V3 code/test files byte-identical. An independent reviewer ran 30 fixed new synthetic pairs showing fewer unfinished but higher waiting in many runs. Cloud browser missing and CDN denied; transferred private exact build to Windows using existing portable Chromium for software-rendered UI tests. The first 320px test caught a tool-selection viewport shift. Fixed scroll-to-map behavior and explicit mobile simulation label, rebuilt and reran all 28 unit groups and both full browser suites. Independent root rechecked final 320px pointer and font rendering. Final screenshots and raw evidence saved. The owner must review before any public release/submission.
