# FLOWFORGE 4.0 — design and evidence provenance

The V4 release candidate was generated from the exact archived V3 source ZIP (6,750,877 bytes, SHA-256 b91f6b39d059dae26086a528173c7dfedc4aa19fbc04528767f8cf57947d2826). The original ZIP remains unchanged. See evidence/v4/ENGINE_SHA256.txt for 18 byte-identical engine, scene, worker, storage, legacy and test files. V4 is a UI edition, not a new model. The project JSON still uses version 3/model 3.0.0, preserving replay compatibility.

## Design reference
- SnowUI (ByeWind / Penpot library): compact, readable metric hierarchy and restrained shaded states.
- shadcn-admin (satnaing / GitHub reference): clear separation between navigation, primary actions and content.
- Chimoon Studio's original NextPhase AI production guide: one action before evidence when demonstrating, status labels independent of color, responsive presentation and real QA.
- Bricolage Grotesque, SHA-256 413e7357809ddd12fd80a96a8a396de0e401638d4acd3cb3e37532f0472ac682
- Instrument Serif Regular, SHA-256 498efd461f6ddfcb7a111bf9a565709d2085d48201d501ead960d93e84ffbb88
The fonts match the verified local library bytes and are embedded with SIL OFL license notices. References inspired the information architecture; the UI code, brand and design are original and do not redistribute reference kits or screenshots. Three.js procedural V3 scene remains unchanged.

## Reproduced baseline
28/28 unit tests passed via Node's tsx import hook; the tsx CLI's IPC socket was blocked in the cloud, so the equivalent test runner was used. Actual V4 benchmark logs are in evidence/v4/performance.log. The Campus festival selected plan remains two barriers removed and two stage slots added for 10/12 credits across 38 candidates × 6 matched runs (228 runs per ranking). In all six original ranking runs, mean unfinished is 43.67 → 23.83 and total queue person-seconds 8,067.17 → 7,959.50. At planned 240 attendance only (three seeds), unfinished 34.00 → 13.67. Two surge runs had higher total queue time. These are synthetic model scores, not observed field outcomes.

## Independent 30-pair holdout (29 Dec 2026 MYT)
A separate AI-assisted reviewer selected the original optimizer's highest-ranked plan once, then used 30 fixed fresh seeds (20270101–20270130), 15 at planned 240 and 15 at surge 300. No reranking on the holdout. Within each pair, identical synthetic ticket attributes and attendance/config; conservation verified for all 60 runs.

| Metric | Baseline | Selected plan |
| --- | ---: | ---: |
| Mean unfinished visits | 43.00 | 24.13 |
| Mean blocked | 23.10 | 0.00 |
| Mean total queue person-s | 7,234.43 | 8,148.90 |
| Mean started wait, seconds | 24.07 | 25.67 |
| Missing route pairs | 6 | 0 |

All 30 pairs had fewer unfinished visits, but total queue time increased in 22/30; average started wait increased in 23/30. This trade-off matters: opening access admits more modeled visitors and can produce more total waiting. A simulation cannot certify access or safety or forecast a real crowd. See evidence/v4-holdout/heldout.csv, heldout.json, heldout.ts, run.log and README.md. Reproduce using node --import tsx heldout.ts from source root; no external runtime services.

## Credits and ownership
The user's concept, requirements and review direction are genuine; Codex assisted original V1–V3 build and V4 presentation/QA, including draft narrative and benchmark materials. No additional participant code contribution, work hours, public Git history, award or competition submission is claimed. See docs/SUBMISSION.md and current official competition rules.

## Final browser QA
Both complete existing regression suites passed on Windows with the exact packaged runtime SHA-256 eb5afb57875bc14fb5644a8229c804dd9a56d854a298e3433c85010ae72a59e9, including the fixed 320px placement flow, forced 2D fallback and legacy migration. A separate AI-assisted reviewer rechecked seven acceptance cases and 320px pointer placement. See QA_REPORT.md and evidence/v4/browser.log, evidence/v4-legacy/browser.log and evidence/v4-independent/*.json. No runtime network calls or JavaScript page errors. Visual QA used actual screenshots, not generated previews.
