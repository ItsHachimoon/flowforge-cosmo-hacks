# Independent held-out FlowForge scenario validation

This compares the existing, unchanged V3 deterministic simulation engine; it does not represent observations from a physical festival or independent real-world safety/accessibility certification. The V4 UI build's engine, search, and world source were byte-identical at comparison time.

## Reproduce

Run `npm ci` in the repository root if dependencies are not already installed, then run `node --import tsx heldout.ts` from the repository root (Node v24.24.0 in the original test). The root script imports the unchanged `src/festival` sources. No browser, paid API, or runtime network is needed. This source ZIP does not include a prebundled CJS script.

Prior original package: FLOWFORGE-v3-source.zip (SHA-256 b91f6b39d059dae26086a528173c7dfedc4aa19fbc04528767f8cf57947d2826). Source SHA-256: engine.ts d433e16336ffbb7f556f0b99cbf4c67fa5b2295503738cb8c29163921cd12397; search.ts ee06bbfe525df760a2da512d83403346d3485132d951ade3aee294ec779caac8; world.ts 81240b8479b0f5fb43bbf17c5653a7f17897b428f237b9978d45038e0fabbd5d.

The optimizer uses only training seeds 42–44 on each of planned (240) and surge (300) visitor counts, yielding 38 candidate plans ×6 matched trials. Ranking uses finish priority. This selects 10-credit plan opening grid cells 3,6 and 16,6 and adding two main-stage capacity slots. Evaluate this fixed plan against baseline on 30 fresh fixed arithmetic seeds 20270101–20270130, never re-rank on holdout. First 15 use planned demand, next 15 surge. All other config is fixed to Campus festival preset (420-second simulation; opening 25%; rush 45%; wider-route proxy 22%; main gate 55%; stage 34%; queue limit 6). Paired comparisons share exactly the same synthetic visitor assignments, and ticket equality and conservation assertions verify runs.

## Findings

Across 30 pairs, mean unfinished visits fell from 43.00 to 24.13; all 30 improved, mean reduction 43.9%. Mean blocked visits 23.10 to zero. Missing modeled routes 6 to zero. Deliberate counterexample: mean total queue time increased from 7,234.43 to 8,148.90 person-seconds (+12.64%) and increased in 22 of 30 pairs. Average of per-run mean started waiting times 24.07 seconds to 25.67 seconds, increased in 23 of 30 pairs. These wait means concern visitors who began service, so opening routes changes the included population; total queue time is the more comprehensive metric. The mean unfinished count is a simple average of two balanced demand strata; consult `heldout.json` for strata instead of interpreting as a single 240-person run. These are synthetic model results only. Do not claim universal improvement or reduced safety risk. Any real removal of barriers or staffing changes requires venue and safety professional approval.

Raw paired results in `heldout.csv`; structured metrics and exact settings in `heldout.json`; console evidence in `run.log`. Second execution `rerun.log` byte-identical to `run.log`, CSV/JSON SHA-256 reproduced, proving deterministic repeatability in this environment.
