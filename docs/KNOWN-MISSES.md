# Known misses

109/118 (1 with known misses) items done. 1 of them are done with known misses ([0008](decisions/0008-known-misses.md)): each miss below is accepted, measured and named in its check. The owner can veto any row; a vetoed row puts its item back to partial.
Generated from [`parity/items.json`](../parity/items.json) by `npm run parity`. Edit the JSON, never this page.

| Item | Miss | Size | Kind | Read |
|---|---|---|---|---|
| P3 | The Edit Section panel's top after a typed Custom height: the same steps give other tops run to run (125 gives 412 in one run and 579 in another; 3 of 9 heights differ from CAP-P3PANEL), so the run's history sets it, and the panel moves down as the section grows (256 to 568 px from height 75 to 300, 0 of 19 predicted); ours keeps the panel where it opened | up to 167 px of panel top, at 3 of 9 heights | b unsteady across reads | [CAP-P3SPLIT-1.json](../parity/findings/CAP-P3SPLIT-1.json) |
| P3 | Edge case: sections over 3000 px tall (the lead's ruling, 2026-12-06). The panel closes on its own past a section height (frame 945: between 3213 and 3307.5 px); ours stays open. A rule predicted first scored 9 of 31, so none is built | 1 threshold, past 3213 px of section height | a frozen after a rule predicted first and refit to the limit | [CAP-P3FRAME.json](../parity/findings/CAP-P3FRAME.json) |
