# 0010 Words never lie on words on a published page

Date: 2026-12-14 · Status: accepted (the Executive's ruling, 2026-12-14)

```
stored layout: a block starts inside the rows of the block above it
     │
     ├─ the upper block's words reach the lower block's words ─► the lower block moves down (ours, every width)
     └─ they don't (text over a picture, a block laid over another) ─► stored place, as on the oracle
```

## Context

A Fluid Engine block may start inside the rows of the block above it. Rows are `minmax(<row height>, auto)`. When the upper block's words wrap, its rows grow, but the lower block still starts on its stored row, so its words are drawn on top of the upper block's words. Measured on main fa656f5d, in real windows:

- **100 % text:** the demo's headings lie 28 to 61 px into their paragraphs at 768, 800, 900, 1024 and 1280 ("24 columns and two gutter tracks" on "The grid has 26 tracks."). About's two names lie 1 to 3 px into their titles at 768 to 900.
- **200 % text** (root 32 px): both pages, at every width from 768 to 1440, by up to 64 px.
- **Phones:** #2165 already fixed them (About at 320, 18 px).

The oracle does the same. Its published CSS is the one `render.js` writes, and Gate B stored our boxes within 1 px of the oracle's at 768 and 1280 (`parity/gate-b.json`, `parity/gate-b-about.json`). Copying it means copying text that can't be read.

## Decision

**Readability and accessibility come before parity**, even where the look is a deliberate copy. That has been the owner's standard since 2026-12-11. The reason here is *lesbarhet: tekst over tekst* ("readability: text over text"). At 200 % text, the reason is WCAG 1.4.4 (Resize Text).

- On a published page, at every width, a block whose words would lie on the words of a block it starts inside gets a top margin as tall as the overlap (`app/src/word-room.js`). Its rows grow, and the blocks under it move down.
- Only words count. A layout made that way on purpose keeps its stored place: text over a picture, or a block laid over another.
- Preview shows what the reader sees, so the pass runs there too (`preview-scripts.js`); J13 holds Preview to the published page within 1 px, with the word room on both sides. Only the editor's canvas keeps the stored layout. A page read with scripts off keeps it too: the word room needs scripts, so a reader without them can still see the overlap (Y5 measures the stored layout).
- **This is a deliberate deviation from the oracle.** Blocks moved at 100 % text, main against this change:
  - in the page, the demo moves 59 blocks at 768, 1024 and 1280, and About moves 12 at 768. Nothing moves at 375, 390, 1440 or 1600.
  - in Gate B's terms, each box relative to its section, the demo has 37 rows at 768 and 31 at 1280, and About has 5 at 768 and 0 at 1280.
- **Gate B names them.** `parity/gate-b-ours.json` lists each of those boxes per page and width. `scripts/box-diff.mjs` counts a listed box as *named*, not as a fail, only when its x and its width are still within the tolerance. This decision moves things up and down, never sideways. Every box not listed is still held to 1 px on all four numbers. A new deviation needs its own decision and its own entry.
- **How it was stored.** The oracle is only read in its logged-in editor preview (0006, 0009), and no session was available. `parity/gate-b-0010-demo.json` and `parity/gate-b-0010-about.json` were therefore stored by `box-diff.mjs`, with main's published page (fa656f5d) as the oracle side and this change as ours, at 768 and 1280. Main stands in for the oracle because Gate B stored main within 1 px of the oracle at those widths. The oracle files from 2026-11-04 stay as they are. The next real oracle run of Gate B counts the listed boxes as named.

## Considered

- **Phones only (#2165).** It left the desktop overlaps.
- **Desktop only when the reader's text is over 16 px.** That fixes 200 % and moves nothing Gate B measures, but it keeps the 100 % overlaps at 768 to 1280. Rejected by this ruling.
- **Change the stored layouts of the demo and About.** It would only fix these pages, not a page someone builds the same way, and it changes the content the oracle comparisons read.
