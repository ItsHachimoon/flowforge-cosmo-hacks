# FLOWFORGE 4.0 — Library Edition

A local, editable festival planning workspace for Cosmo Hacks, College+. Festival Merdeka is a fictional Malaysian campus event. The model has no live connection to a venue. Its numbers are synthetic. Never use it for emergency decisions, capacity limits, accessibility certification or crowd forecasts.

## What's new in V4

The original V3 simulation engine, 3D/2D scene, deterministic ticket model, optimizer, migration, storage, controls and exported project model remain byte-identical. V4 changes the presentation only: a new editorial command workspace, high-contrast synthetic-event label, simulator-first panel layout, local distinctive typography, compact live metrics, and explicit before/after decision cards tied to the actual current run. A separate independent 30-pair synthetic holdout is documented in [docs/V4-EVIDENCE.md](docs/V4-EVIDENCE.md).

The design uses original CSS and layout inspired by the Chimoon Studio design library: SnowUI's compact KPI hierarchy, shadcn-admin's clear navigation and the user's NextPhase dashboard guide (legibility, data-status labels, functional mobile). No third-party template screenshot or proprietary NextPhase asset is redistributed. The exact Bricolage Grotesque and Instrument Serif font bytes were reused from the user's library and their SIL OFL notices are included. V3 screenshots remain historical evidence at evidence/v3.

![V4 actual final desktop](evidence/v4/desktop.png)

V3 reference: evidence/v3/desktop.png. Full tested V4 output: evidence/v4, evidence/v4-legacy, evidence/v4-independent; [QA report](QA_REPORT.md).

## Quick start from this repository

Install Node.js 24 (or a compatible modern Node release), npm and Python 3. In the repository root, run:

    npm ci
    npm run build
    npm test
    npm start

Open http://127.0.0.1:3000/ and choose **Judge demo**. This serves the built app locally. No runtime API key, account, or paid service is required. For browser QA, see the instructions below.

## Run the separate offline package

Extract FLOWFORGE-v4-static.zip. In that directory run the following command.

    python3 launch.py

Use py launch.py on Windows with the Python launcher installed. Visit http://127.0.0.1:3000/ and select **Judge demo**. Stop with Ctrl+C. If the port is busy, pass --port 3100 and use the printed address. The launcher binds to loopback. JavaScript, the worker, icons, models and fonts are local. No runtime internet, subscriptions, server account or API keys. A direct file URL is outside the tested workflow.

## Build from source

Test environment used Node 24, npm 11, Python 3.12 and system Chromium on Linux. Installation needs npm registry access or a populated cache. Keep the lockfile.

    npm ci
    npm run build
    npm test
    npm start

With the app running, in a second terminal from the source root run the following checks. Set CHROME if Chromium is elsewhere. Set URL_LOCAL if using another loopback port. The scripts use a fresh Playwright profile with software WebGL and disable Chromium's sandbox for local Cloud testing. Run only on trusted builds in an isolated test environment. Browser checks replace screenshots and exported evidence in their corresponding subdirectories.

    npm run festival
    npm run qa
    npm run benchmark
    npm run --silent report

The first command checks the V4 interface of the unchanged V3 engine. The second checks the v2 module. The benchmark prints actual local timings plus default and stress-case data. The final command reproduces the original v2 experiment. Rebuild and restart the launcher after code changes because the launcher reads the HTML once at startup. The source build writes the runtime files to dist. For distribution include START.txt and examples from the root too.

## First experiment

1. **Projects** opens the preset library, blank grid, saved projects, imports and original market. The active festival autosaves locally under the current browser profile, origin and port. Save as stores a named copy. Reusing a name replaces that copy. Export a portable project before leaving a shared machine. Browser storage can be unavailable or cleared. Switching scenarios or loading the judge demo replaces the active project. The legacy module keeps its own session-only state.
2. **Plan** starts three minutes into Festival Merdeka. Click a building or queue row. Edit a name or parallel service slots, trace a gate and class, move or delete. Placement uses the top-left tile in 2D. The service tile is immediately below the footprint, left of centre for even widths. Keep that tile clear. Entrances can be interior. Empty terrain and paths are traversable. Other objects occupy their footprint. Set baseline before manual experiments. Undo and redo track layout edits only.
3. Use the zone shortcuts, Focus, plus/minus, wheel, drag, rotate and Overview. For keyboard control, Tab to the grid. Arrows follow plan coordinates. Enter places or selects, F focuses, Shift with arrows pans, Delete removes and Escape cancels. Use 2D when objects overlap visually. Doors and foliage can overhang their logical cells. Objects are identified in 2D by initial or booth ID. The guide describes colors and keys.
4. **Simulate** changes attendance, duration, the three wave shares, clearance mix, gate split, stage demand, queue threshold and seed. Replay scenario applies the form to both layouts and resets to zero. Playback, speed, scrubbing and heat layers work in Plan and Simulate. The chart includes future frames and a time cursor. Walking covers both directions. Queue heat uses actual modeled queue tiles. Colors represent accumulated elapsed person-seconds in the displayed bins, never density limits.
5. **Analyze** compares both designs at closing, including the paired maps, largest changes by one-based column and row, a measure selector, visit outcomes and breakdowns. Gate, destination-zone, wave and clearance rows overlap. A blocked ticket counts in its assigned group. No destination or gate means some group totals may exclude unassigned tickets.
6. **Optimize** lets you revise costs, credits and priority. Submit Update & search. Inspect ranked rows, highlighted changes, the cost breakdown and six individual outcomes. The search runs in an embedded Web Worker. Cancel or switch tabs to terminate it. Apply & analyze edits the plan and keeps the previously saved baseline. Return to Plan to undo. Optimizer deltas compare against the current plan before the proposed change. Analytics compare with the saved baseline.
7. **Report** includes both layouts, demand assumptions, costs, a visit CSV and a replay file. Import the JSON to recalculate. The optimizer's Results export includes its original project plus every ranked alternative. Importing that file restores its input project. Run the search again to regenerate the ranks. The portable Export button saves project inputs only.

## Reproduce the stage decision

Load Campus festival, retain seed 42 and budget 12, then choose Optimize layout. Alternatively use the three-step Judge demo. The control comes from the same engine as the alternatives. See examples/festival-replay.json for the chosen comparison and evidence/v3/search.json for all ranks.

| Plan | Credits | Missing pairs | Mean unfinished at 240 | Mean unfinished at 300 | Worst unfinished | Mean queue person-s across six |
|---|---:|---:|---:|---:|---:|---:|
| Original | 0 | 6 | 34.0 | 53.3 | 59 | 8,067.2 |
| Open both approaches | 2 | 0 | 30.7 | 50.7 | 59 | 11,682.2 |
| Open both and add two stage places | 10 | 0 | 13.7 | 34.0 | 42 | 7,959.5 |

At 240 people on seed 42, removing the barriers at (3, 6) and (16, 6) admits 17 previously blocked visits. Queue time rises from 7,723 to 11,193 person-seconds. Increasing simultaneous stage places from six to eight brings it to 7,407. Departures increase from 201 to 219. The peak queue still rises from 37 to 38. In the 300-person runs, total waiting is worse than the original on seeds 42 and 43. These outcomes show why an organizer should check trade-offs. No general performance guarantee follows from these six synthetic trials.

## Model specification

- src/festival/world.ts defines a 34 × 26 grid of one-metre cells. Storage uses zero-based p = 34 × row + column. The screen shows one-based coordinates. Welcome plaza occupies rows 20–26. Above it, columns 1–12 are food, 13–23 festival green and 24–34 makers. A destination belongs to the zone containing its anchor. The 3D terrain and zone shortcuts reflect this scheme. Destinations comprise booths, stage, water, help and rest. Trees, barriers and benches only block space. At most 24 destinations and five gates. Objects cannot overlap or cross edges.
- src/festival/engine.ts draws an exact ticket count, 0–400, over 180–600 seconds. An unsigned 32-bit generator uses multiplier 1664525 and increment 1013904223 modulo 2^32. Each ID always consumes nine draws. Choose a wave by configured shares, then its arrival second as floor(duration × (offset + 0.115 × (u + v))) using two uniform draws and offsets 0, .23 and .51. Remaining draws select clearance, gate, stage preference, destination, pace and service. Each person attempts one visit. The lowest-ID gate receives the configured share and others split the remainder uniformly. If only one gate exists it receives everyone. Choose an available stage or a non-stage service point uniformly within the preferred group, falling back to the other group if empty. IDs determine order. Search never changes this ordering. Manual gate or destination edits can reassign visits. Increasing attendance keeps earlier ticket IDs and adds more.
- Each gate has a breadth-first tree for standard and wider paths. Neighbour order is up, right, down, left. Wider clearance needs a traversable neighbour on both axes at each cell. This local rule cannot test turning circles, measured widths, gradients or legal compliance. An unreachable ticket is counted as blocked at arrival, never dispatched and always unfinished. Travel follows a shortest step route, without adaptive rerouting.
- One-second ticks move walkers using previous occupancy. Base speeds are 1.04–1.27 m/s or 0.66–0.89 for the wider group. Paths multiply speed by 1.2. Divide by 1 + 0.28 × min(10, other people on the tile). The active tile is the floor of continuous path distance. Arrivals join after movement. Queue ties follow ticket arrival then ID. Release finished servers and start as many FIFO requests as available places allow. Stage, booth, rest, help and water base times are 38, 14, 26, 9 and 5 seconds. Multiply by 0.8 + 0.4 × service draw and round down. A stage slot represents concurrent activity participation. No individual is a real volunteer.
- The first configured number of waiters share the service cell. Each additional rank occupies one more step back along that person's own route, capped at the gate. This soft overflow changes occupancy and thus movement. There is no hard exclusion, line abandonment or physical collision model. Lines can overlap and change position immediately on dispatch. People in service remain at the destination. Visitors walk the reverse route after service. Rendering offsets, interpolation and coincident markers do not change counts.
- Every frame conserves arrivals = blocked + inbound + waiting + serving + outbound + departed. Served = outbound + departed. Unfinished = arrivals minus departed. The total queue area sums post-dispatch counts for seconds 0 through duration−1, including incomplete waits. Spill time uses only overflow counts. Peak is the largest simultaneous waiting count after dispatch. Mean and nearest-rank P90 waits cover started service only. A dash means no starts. Heatmaps accumulate walking or waiting cells for the same elapsed intervals. The CSV uses seconds, wave 0–2, numeric IDs, gate or destination 0 for absent assignments, and −1 for unreached events.
- src/festival/search.ts and worker.ts test the current layout, up to two route-opening barrier removals, up to two extra service slots and a paving package. From the first 16 barriers by ID, pick the single removal that opens most pairs and then the next removal that further improves coverage among individually beneficial choices. Test both singly and together where available. For the two highest individual peak queues on the current seed, try one slot at either or one at each, plus a two-slot option at the busiest with capacity available. Ceiling is 16 places per station. Test paving up to three most walked empty cells as one package. Reject any loss of a previously open route or excess spending.
- Costs use planning credits relative to the saved baseline. Charge extra slots per matching ID and kind, missing baseline barrier tiles and new path tiles. There is no refund for removed capacity. Other manual edits are unpriced. The planner does not know which barriers must remain in a real venue. Credits are illustrative and have no monetary interpretation.
- The default search evaluates 38 candidates over three consecutive seeds, wrapping at 2^32, at planned attendance and ceil(1.25 × attendance), up to 500 in surge. Order by fewest missing gate–destination–class pairs, selected priority (worst unfinished or mean queue person-seconds), mean unfinished, mean queue time and cost. Stable enumeration resolves ties. A Pareto diamond means no evaluated alternative is as good on all five axes and better on one. The sample used for ranking is also used for reporting. Ranges are descriptive. The search is neither exhaustive nor a real-world validation.

## Compatibility, evidence and provenance

The festival and original market are separate deterministic models. Project version 3 stores model 3.0.0, name, layout, baseline, config, seed, time, costs and priority. src/festival/storage.ts validates portable inputs and opens v1 layouts or v2 project/report JSON in the original 17 × 13 editor at #market. The older market samples probabilistic arrivals, keeps waiting occupancy at the service point and finishes visits at service completion. Its seed-42 original still produces 99 arrivals, 91 completions and a 39.7-second mean wait. Do not subtract festival results from those numbers. See docs/V2-REFERENCE.md for historical assumptions. v2 evidence in this package is under evidence/legacy.

The browser stores festival data locally, with no accounts or remote synchronization. No third-party service, real user data, participant research or safety testing was used. src/festival/scene.ts adapts the earlier Three.js renderer. visualizations, fonts and worker code are embedded by build.mjs. Tests, timing limits and screenshots are indexed in evidence/README.md. Read docs/SUBMISSION.md and docs/PRESENTATION.md before using any competition material.

OpenAI Codex generated the original implementation and these revisions from the owner's brief. Human review of v2 was reported by the owner. No participant code contribution is attributed. Procedural scene assets use no competitor files or NextPhase template. Runtime dependencies include Three.js (MIT), Lucide (ISC with Feather MIT portions), Fraunces, Manrope and IBM Plex Mono via Fontsource (OFL). Keep NOTICES.txt with redistributed packages. TypeScript, esbuild, tsx, Prettier, Playwright Core and type packages are development tools. See package-lock.json for exact versions. Original code remains unlicensed for redistribution pending the owner's decision.

## V4 AI disclosure and provenance

OpenAI Codex/Chimoon Studio assisted V4's original visual concept, implementation, audit and packaging, using the user's concept, prior V3 output and authorized local design reference library. A separate AI-assisted independent reviewer regenerated the holdout experiment and checked conservation. V4 retains actual V3 development evidence and does not invent commit histories or participant hours. The project was prepared for Cosmo Hacks 2026, College+. The development milestones record real Codex/agent activities; they are not Git history or claims of personal coding hours. Any entry must accurately disclose actual individual contributions, demonstrate understanding of the project, and follow the current competition rules. No runtime AI service, copyrighted visual imitation, real participant data or field validation.
