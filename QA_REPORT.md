# FLOWFORGE 4 — Final QA
Private review build, 29 December 2026 MYT.

## Build integrity
Final static runtime SHA-256: eb5afb57875bc14fb5644a8229c804dd9a56d854a298e3433c85010ae72a59e9.
V3 original archive unchanged. 18 source engine, model, storage, worker, scene, logic and tests files byte-identical; engine/model remains 3.0.0. Embedded Bricolage Grotesque and Instrument Serif font hashes match the actual design library.

## Test results
- Build succeeded (TypeScript/esbuild).
- 28/28 deterministic engine/legacy unit test groups passed twice. CLI IPC socket unavailable in cloud; equivalent node --import tsx --test command used.
- All V3 festival Playwright browser regression groups PASS, process exit 0 on final revised app. Desktop WebGL and camera, object placement/move/erase/undo, scenario validation, playback, timeline, named saves/reload, invalid JSON atomicity, worker optimizer (38 plans; 10 credits), analysis, report, CSV of 481 rows including header, report import and byte-value replay regeneration, 320px mobile pointer/edit/undo, budget and priority, cancelled search, no-WebGL fallback and legacy v1/v2 import/return. Zero page errors or external requests per original assertions.
- All V2 legacy browser regression groups PASS, exit 0: heatmap, camera, editing, objectives and rankings, demo, report/JSON, 320px workflows and forced 2D fallback. Zero page errors or external requests.
- Independent root checks 7/7: fonts loaded, desktop 1440 and mobile 390 no overflow, 216 items / 240 attendance export, keyboard placement + undo, exact selected plan, 219 vs 201 departures, no external requests/errors. Additional 320px independent placement/undo and simulation-only warning PASS.
- Revised mobile UX: tool selection below stacked map now scrolls map into the viewport, and SIMULATION ONLY badge remains visible. Initial candidate mobile pointer regression caught before release; final rerun passed.
- Actual final-build screenshots inspected (desktop, 320px mobile, optimizer, analysis, report); source V3 screenshots preserved as history. Keyboard task flow and accessible labels tested; screenreader/manual WCAG conformance and real-event usability have not been certified.
- Windows tests used existing Node 22.24 + Playwright 1.66.1/Chromium 161 portable software WebGL, isolated profile, local loopback server closed after tests. Cloud browser binary was unavailable and its CDN returned 403, so no claim of a cloud UI test. No product network access, external deployment, GPU workload, account or Salad changes.

## Independent synthetic holdout
30 previously unseen paired seeds (60 runs) with 15 planned 240 and 15 surge 300 fixed demand. 30/30 fewer unfinished, 43.00 → 24.13 average; blocked 23.10 → 0. However total queue person-seconds rose in 22/30, 7234.43 → 8148.90 average, and mean started wait rose in 23/30. Preserve this trade-off. Not field data, accessibility/safety certification, or a production guarantee.

## Release gate
All automated checks described above passed; owner private review and demonstration still required. No public repository, competition entry, award or user contribution history assumed.
