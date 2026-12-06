# Known misses

109/118 (1 with known misses) items done. 1 of them are done with known misses ([0008](decisions/0008-known-misses.md)): each miss below is accepted, measured and named in its check. The owner can veto any row; a vetoed row puts its item back to partial.
Generated from [`parity/items.json`](../parity/items.json) by `npm run parity`. Edit the JSON, never this page.

| Item | Miss | Size | Kind | Read |
|---|---|---|---|---|
| U9 | A doubled push: when the oracle's panel moves a frame or more after the scroll it sometimes moves twice the rule's push (walk D: 40 px for a 20 px scroll, three times, then held 11 steps); some places double in both runs, others in one, so it reads as a race in the oracle's page. Ours keeps the frozen rule | 11 of 2425 steps, up to 40 px on one step | b unsteady across reads | [CAP-U9PLUS24.json](../parity/findings/CAP-U9PLUS24.json) |
| U9 | SECTIONBAR.json's open read on the demo page sits lower throughout; the same walk on Gestures Probe does not reproduce it, and the demo page may not be written (0006) | 23 to 24 px | c needs a Save, a demo-page write or an outside account | [SECTIONBAR.json](../parity/findings/SECTIONBAR.json) |
| U9 | The oracle's Layers offset steps from 29.2 to 27.5 down the page; ours keeps one place | under 1 px (ours within 1 px at every read) | a frozen after a rule predicted first and refit to the limit | [SECTIONBAR.json](../parity/findings/SECTIONBAR.json) |
