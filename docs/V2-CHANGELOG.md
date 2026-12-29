# FLOWFORGE 2.0.0

## Changes from 1.0.0

- Added an editable three-period arrival profile, clearance share and service range with four presets. The previous parameters remain the default. The seeded 1.0 sample results are regression tested.
- Added paired five-seed experiments, constrained search and a Pareto frontier. The priority after route coverage can be switched between unfinished visits and queue time. Inspect a proposal, export all alternatives or apply one as an undoable layout change.
- Added cumulative walking and waiting layers, a playhead on the queue chart, paired maps, biggest tile changes and unfinished counts. Queue area now includes time spent by people still waiting at closing. Existing mean and P90 definitions are unchanged.
- Added a three-step judge walkthrough and project files that store the layout pair, event configuration, budget, seed and playhead. Legacy layout files remain readable. Reports include the input project and can be opened to recompute the comparison.
- Reworked typography, scene details, market palette, route feedback, chart and mobile controls. The renderer interpolates nearby visitor positions at low playback speeds, respecting reduced motion. No change to simulation tick length.
- Added a loopback-only Python launcher and expanded unit and browser evidence. No runtime network service or API key is required.

## Compatibility and provenance

The pre-edit TypeScript and style files were compared with the original source ZIP before editing. Both original archives were preserved separately in the Cloud workspace. The SHA-256 checksums are listed below.

    6fbff12f1bd61e8433b01fab2c624acf94f74b65de4de86b75d45006d95a4776  FLOWFORGE-source.zip
    46b76772b07a02f355de01455d3d1d8b014f41496ace8075c6f7fd432e45fb62  FLOWFORGE-static.zip
