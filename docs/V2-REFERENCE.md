# FLOWFORGE 2.0

A local, educational market layout editor for Cosmo Hacks 2026/27, College+. Pasar Harmoni is fictional. All visitors, rules and measurements are synthetic. Never rely on this model for accessibility certification, capacity, emergency planning or crowd forecasts.

![Pasar Harmoni](evidence/desktop.png)

## Start

Extract the static ZIP. Open a terminal in the extracted folder and run the launcher with Python 3.

    python3 launch.py

On Windows use py launch.py. Visit http://127.0.0.1:3000/ and press Judge demo. No internet connection, npm or API key is required for the packaged app. The launcher serves only the embedded HTML on loopback. Stop with Ctrl+C. If port 3000 is in use, pass --port 3100 and use the address printed. Keep NOTICES.txt with the app. Directly opening index.html may also work where file URLs are allowed. The tested entry point is the launcher.

For source builds use Node 24, npm 11 and Python 3 for the convenience server. Installation needs the npm registry or a populated cache. Run in the source root.

    npm ci
    npm run build
    npm test
    npm start

While the server runs, open a second terminal in that folder. The QA script uses Playwright Core with a system Chromium. Set CHROME to its executable path if different from /usr/bin/chromium. Use a disposable local QA environment because the script launches a sandbox-disabled test browser for this trusted loopback app. It regenerates evidence screenshots. The report command prints one JSON record per scenario.

    npm run qa
    npx --no-install tsx report.ts

## First experiment

1. The editor opens paused at 01:40, seed 42. Press Play, change speed, drag time or use the reset arrow to return to second zero. Judge demo introduces a narrow route, then shows the computed five-minute comparison. Expand the one-change experiment. Choosing the guided search reloads the original market and default settings. Loading the replay replaces the baseline and starts the edited scenario.
2. To reproduce by hand, reload, save a baseline in Compare layouts and switch to 2D. Select booth 1 (Kuih). Switch its route menu to Wider. The service tile has a barrier on each side.
3. Use Erase on the barrier at column 4, row 5. Coordinates here are one-based from the top left. Scrub to 05:00 and compare. Then place a Service counter at column 15, row 9, immediately right of Fruit. Compare again. Change the seed under Event settings to challenge the example. Both layouts recompute.
4. For a new experiment choose Project → Clear grid. Choose tools, then click free tiles. Use Select → Move, then pick the new anchor. Undo and redo track layouts. On phones scroll the tool strip horizontally. In 3D use the pin to hide badges, plus/minus for zoom, circular arrow to rotate and corners to fit. For exact placement use 2D. Numbers identify booths, E marks entry, F fence, T tree, B bench and C counter. Purple dots represent wider clearance in plan view.
5. Keyboard users can choose tools with Tab and Enter, focus the grid, use arrows and Enter to place or select, Delete to remove and Escape to cancel. Tab back to the inspector for Move. Arrow directions follow 2D coordinates. The time slider supports Home and End.
6. View run data shows wait bins, queue peaks and route failures. Export saves layout JSON or visit CSV through the displayed time, including both runs when paired. Import JSON through Project. No accounts, analytics, backend or persistent storage. Reload discards changes. Project JSON saves the pair together. Undo and redo cover layout edits only. They do not restore old event settings or replace the saved baseline.

## Search for a volunteer assignment

Choose Optimize layout. A credit is an illustrative effort unit. An optional barrier removal costs one. An additional staffed counter costs three. With four credits the supplied market generates 66 plans including the original. Choose a plan to see the changed tiles, its cost and paired differences. By seed opens the underlying numbers. Apply & compare saves the pre-edit layout as the baseline, replaces the previous comparison, applies the plan and jumps to closing. Close the comparison for the live map. Use Compare layouts → Five seeds & hotspots to reopen it.

| Default event, seeds 42–46 | Blocked | Unfinished, mean (range) | Completions | Queue person-s | Mean started wait |
|---|---:|---:|---:|---:|---:|
| Original | 4 | 11 (4–20) | 90.2 | 3549.2 | 33.7 s |
| Open gap and staff Batik | 0 | 3.8 (0–7) | 97.4 | 2823.2 | 26.6 s |
| Open gap and staff Fruit | 0 | 5.4 (0–9) | 95.8 | 2744.8 | 24.7 s |

Values are means of five run-level statistics. Mean wait excludes runs with no starts and shows their contributing count in the app. Unfinished includes every blocked visit. For the first-ranked Batik edit, unfinished counts change by −2, −7, −10, −13 and −4 respectively. Fruit saves an additional 78.4 queue person-seconds per run on average but leaves 1.6 more people unfinished. The same five seeds select and describe the plans. This is a sensitivity check, with no confidence guarantee or out-of-sample evaluation.

### Search method and limits

1. src/search.ts enumerates no edit or removal of one of the first twelve barriers by ascending ID. For each, it considers at most one added counter per booth. It tests free edge neighbours in row-major order, skipping shared edges, the removed tile and placements that close any originally open route in either class. The first valid position per booth is retained. The optimizer never moves an entrance or booth. It cannot infer which barriers have a real purpose. Treat any removal as hypothetical.
2. Search is limited to eight booths and four entrances. It runs the same engine in short batches, skipping intermediate frame storage. Every plan receives the same five consecutive unsigned 32-bit seeds beginning at the displayed seed, wrapping at 2^32. Each seed generates an identical set of tickets across these alternatives. Manual edits that change destination or entrance IDs can reassign tickets.
3. Sort ascending by missing routes across both classes, selected primary measure, other measure, then effort. Measures are average unfinished visits and average accumulated queue person-seconds at 300 s. Equal plans keep enumeration order. The two alternative barriers at Kuih tie. A diamond marks a plan with no other evaluated plan as good on all four axes and strictly better on at least one. This is a bounded search. It does not establish global optimality.
4. The control Results inside the optimizer exports the input project, priority order, all alternative layouts, seeds, raw outcomes and frontier flags. To reproduce a search use the nested project object as project JSON and choose the exported ordering. Regular Export → Five-seed report creates a direct replay file. Import it to recalculate both sets of results. Only validated inputs are used. Exported outcome fields are ignored on import. evidence/replay.json is a browser-generated example. The source command npm run report prints the four single-seed checks followed by the default ranked results.

### Heatmap and event settings

Walking adds one person-second to the tile at the start of each walking step. Waiting adds one person-second per queued visitor to that booth's service tile for each elapsed second, including waits still underway. At second t the waiting sum equals the area under the post-dispatch queue counts at seconds 0 through t−1. No service time is counted. Neither layer is a physical density map. The legend switches thresholds between walking (1, 5, 20, 60, 120) and waiting (1, 100, 300, 600, 1200). Both plans use the same thresholds. Select a tile for the value. Paired maps follow the playhead and first seed. The multi-seed table always uses closing time. The queue chart shows the whole computed run, including future seconds, with a playhead and dashed baseline when present.

Community market retains v1 parameters. Lunch rush, Quiet morning and Clearance study are hypothetical scenarios. Set the three probabilities from 0 to 100 percent, wider-rule share from 0 to 100 percent and shortest service from 1 to 30 seconds. The maximum is always eight seconds longer. Compare edits under a single common configuration. Changing event settings recomputes both layouts. Altering arrival probabilities can change the random sequence of later tickets. Cross-preset differences are not matched layout experiments.

## A controlled example

Computed by report.ts at second 300 with the same 99 arrivals. See evidence/example.jsonl for exact values.

| Edit | Wider pairs | Blocked | Done | Unfinished | Starts | Mean wait | P90 | Peak waiting | Shared tile loss |
|---|---|---|---|---|---|---|---|---|---|
| Original | 4/5 | 3 | 91 | 8 | 93 | 39.7 s | 101 s | 27 | 59 person-s |
| Remove barrier | 5/5 | 0 | 93 | 6 | 96 | 40.5 s | 101 s | 29 | 68 person-s |
| Add counter | 4/5 | 3 | 93 | 6 | 94 | 24.7 s | 60 s | 19 | 59 person-s |
| Both | 5/5 | 0 | 95 | 4 | 97 | 25.9 s | 60 s | 21 | 68 person-s |

Removing the barrier opens the route for three visits. More people now join Kuih's queue and its peak rises from four to six. The extra server at Fruit lets two people receive service at once. Its peak falls from ten to four. The counter alone yields the smallest mean yet leaves three visits blocked. The combined design admits all 99 and completes four more than the original. It also consumes another tile and assumes another worker. No costs are modeled. This selected seed illustrates a mechanism, with no basis for generalizing the numbers to real events.

## How it works

Imagine handing out numbered tickets before drawing the map. Each carries an arrival second, gate and destination draws, pace, clearance class and service duration. Editing the map reuses the tickets. Visitors follow shortest routes, join lines, start service when a worker is free and leave on completion. Scrubbing reads the recorded state at each second. This makes jumping backward exact.

- src/model.ts handles validation, fixtures, deterministic demand, breadth-first search and the event loop. Layout JSON has version 1 and an items array. Each item has a unique positive integer id, k from the seven object kinds, and p equal to zero-based row times 17 plus column. A booth occupies the 2 × 2 square from its top-left anchor. No overlap. IDs 1 through 5 give booths sample names. Other booths use their ID. Files up to 50,000 bytes are accepted. The v2 project wraps the v1 layout with version 2, model 2.0.0, optional baseline (null when absent), config, seed, time and budget. Legacy layouts load at second zero with default settings. Imported objects are validated and whitelisted. src/scenario.ts handles parsing. src/analysis.ts builds the metrics, maps and charts.
- src/view.ts builds original procedural geometry, merges static parts, instances visitors, projects labels and raycasts tiles. Canvas 2D uses the same frames. src/icons.ts combines hand-authored SVG tool illustrations and Lucide controls. src/main.ts manages editing, playback, paired runs and downloads. src/style.css controls responsive layout. build.mjs uses esbuild to inline code and font data.
- Each of seconds 0–239 has one Bernoulli opportunity, with probability .32 before second 45, .64 until 135 and .30 thereafter. A 32-bit linear congruential generator uses multiplier 1664525 and increment 1013904223 modulo 2^32. A ticket has a 24% chance of wider clearance, speed 0.62–0.87 m/s for wider or 1.03–1.28 otherwise, and uniform integer service 8–16 s. Gates and booths are sampled uniformly in ID order. Adding or removing either can change assignments even with identical random draws.
- The following parameters describe defaults. The grid has 17 × 13 one-metre cells. Empty, Entry and Path are walkable. Unmarked decorative ground cover has no effect. The destination is just below a booth's lower-left cell. Breadth-first search explores down, right, left, up without diagonal movement. Wider clearance requires at least one open horizontal neighbour and one open vertical neighbour at each step, including endpoints. This crude local rule can miss obstructions and reject usable turns. It models neither real dimensions nor any standard. Reachability counts gate–booth pairs for each rule. Missing or unreachable destinations produce blocked unfinished visits. No mid-run rerouting. Edits recalculate every route and replay from zero.
- For each one-second step compute occupancy at the current integer path index of every active visitor, including arrivals and people at service. Advance walkers after their arrival tick by speed × walkway multiplier (1.18 or 1) divided by 1 + 0.35 × additional occupants. Clamp at the destination. Shared tile loss sums 1 minus the reciprocal of that divisor for each moving tick, rounded overall. It estimates lost progress in equivalent person-seconds, not elapsed trip delay. Routing minimizes steps, ignoring speeds. Queued and serving visitors count at the service tile. The displayed line fans back along approach paths for legibility and can overlap. No physical exclusion, queue spillback or exit travel.
- Join in ticket order for ties, release finished servers, then fill free servers first come first served. Each booth starts with one worker. Each edge-adjacent counter adds one to the lowest-ID touching booth. Detached counters only block space. Service finishes at start plus duration. Example ticket joining at 14 s behind a worker busy until 20 s waits 6 s. With 11 s service it finishes at 31 s.
- Frames include seconds 0–300. Completed means service ended. Unfinished includes walking, blocked, queued and in service. Wait is start minus join for all starts so far, including zero. No starts yields a dash. P90 uses sorted rank ceil(0.9 × starts). Bins use integer seconds. Peak is the greatest simultaneous number waiting after dispatch. The mean excludes those still waiting. CSV blank event fields mean the event has not occurred by the displayed time. Durations are assigned in advance.

## Evidence, ownership and credits

See docs/SUBMISSION.md, docs/PRESENTATION.md, docs/MILESTONES.md and evidence/. Automated checks cover engine invariants and local Chromium workflows. Viewport emulation cannot establish physical phone compatibility. Direct file navigation was blocked by managed Chromium during v1. The v2 loopback launcher is the tested path. A failed WebGL initialization selects Canvas 2D. Browser context loss during playback has not been tested. Phone viewport checks used desktop Chromium, without physical touch or device testing. No real-world validation, assistive technology audit, performance guarantee, Safari or Firefox test is claimed.

Codex generated the implementation, tests, visual assets, documentation and example analysis in response to the owner's brief. No participant implementation is claimed here. No NextPhase asset or template was supplied. Third-party runtime credits are Three.js (MIT), Lucide (ISC and Feather MIT portions), Fraunces, Manrope and IBM Plex Mono via Fontsource (SIL OFL). Full runtime notices are in NOTICES.txt. Development tooling includes TypeScript, esbuild, tsx, Prettier, Playwright Core and type definitions. See package-lock.json for resolved versions and license metadata. No third-party package sources are vendored in the source archive. No open-source license has been chosen for original project files.
