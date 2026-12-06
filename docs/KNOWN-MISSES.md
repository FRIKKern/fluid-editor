# Known misses

108/118 (1 with known misses) items done. 1 of them are done with known misses ([0008](decisions/0008-known-misses.md)): each miss below is accepted, measured and named in its check. The owner can veto any row; a vetoed row puts its item back to partial.
Generated from [`parity/items.json`](../parity/items.json) by `npm run parity`. Edit the JSON, never this page.

| Item | Miss | Size | Kind | Read |
|---|---|---|---|---|
| U9 | A doubled push: when the oracle's panel moves a frame or more after the scroll, it sometimes moves twice the rule's push (17 of 27 such late pushes, none of 123 next-frame ones). Walk D: three 40 px jumps for 20 px scrolls, then held 11 steps until the band caught up. Some places double in both runs, others in one only, so it is taken as unsteady on its timing. Ours keeps the frozen rule and never jumps | up to about 60 px between ours and the oracle on walk D; 7 of about 230 pushes in CAP-U9BAND and CAP-U9DEMO; 11 of 2425 replayed steps | b unsteady across reads | [CAP-U9PLUS24.json](../parity/findings/CAP-U9PLUS24.json) |
| U9 | SECTIONBAR.json's open read on the old trial's demo page sits lower throughout and reaches H - 476 scrolled up; the same walk on Gestures Probe reproduces neither (CAP-U9OPENWALK.json). The new trial (pentagon-rabbit, #1869, #1870) has only the two probe pages, and rebuilding the demo page saves a page, the owner's call (QUALITY.md, A new trial, step 9; 0006) | 23 to 24 px | c needs a Save, a demo-page write or an outside account | [SECTIONBAR.json](../parity/findings/SECTIONBAR.json) |
