# Verification evidence

clean-v3.log is the release record. Build inputs were extracted to a new directory without node_modules. npm ci could reuse a package cache. The esbuild install-script warning did not prevent the build. The tested process was python3 launch.py from the separately extracted static archive, serving http://127.0.0.1:3000/. cmp verified the HTML, notices and launcher, the served page bytes and the regenerated festival report. The browser suites ran against this same page, with #market for the legacy editor.

- v3/unit.log records the 28 test groups. The clean transcript includes the second full run. v3/browser.log and v3/performance.log are excerpts. The benchmark is a single Node observation per preset, with no repeated timing statistics or hardware performance promise.
- v3/desktop.png, stage.png, walking.png, queues.png and tour.png show the actual WebGL planner and guide. optimizer.png, analysis.png and report.png cover selection and the resulting comparison. The mobile files and fallback.png use Chromium resized to 320 pixels wide. Software WebGL was enabled. The fallback test forces getContext for WebGL to return null.
- v3/search.json contains the browser-exported candidates, costs, ranks and seed-level statistics. v3/festival-replay.json contains the applied plan and original baseline with visit records. The same report is in examples. For v3 replays, the parser validates input fields and ignores supplied outcomes.
- legacy contains a separate regression run of the original market within the release. Prior reports and documents are historical, with the complete v2 ZIPs preserved outside the release.
- No physical mobile device, assistive technology audit, Safari, Firefox, Windows launcher, long-term storage retention or direct file navigation was verified. The server is loopback-only. A local browser with JavaScript, storage for saves, and blob workers for search is required. The test suite is not a field validation.

## V4 final evidence, 29 Dec 2026

- evidence/v4: actual final Windows portable Chromium screenshots, festival regression log, report replay/ranks, source engine hashes, cloud unit/benchmark logs.
- evidence/v4-legacy: actual final V2 legacy regression screenshots/log.
- evidence/v4-independent: independent root acceptance and 320px pointer verification JSON.
- evidence/v4-holdout: new 30-pair synthetic held-out experiment, script/data/logs.
- cloud-browser-unavailable.log records a missing system Chromium, corrected by using the already downloaded Windows portable browser (not a failed final UI test).
- QA_REPORT.md states exactly what passed and what remains unverified.
V3 and older files are retained as historical evidence only.
