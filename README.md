<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/wordmark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/brand/wordmark-light.svg">
  <img src="docs/brand/wordmark-light.svg" width="600" alt="Fluid Editor, a Barkpark project">
</picture></p>

**Fluid Editor lets you drag, resize and layer blocks on a page, with separate layouts for desktop and phone.**
We replay edits recorded on a real Squarespace Fluid Engine site to check for a 1:1 match and share the grid rules with Barkpark’s [Agility Editor](https://github.com/FRIKKern/agility-editor).

<p align="center"><a href="docs/ROADMAP.md"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/milestones-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/brand/milestones-light.svg">
  <img src="docs/brand/milestones-light.svg" width="830" alt="Six of seven milestones complete. M4 (Editor core) is done. Only M5 (Chrome and blocks) remains.">
</picture></a></p>

**Three things matter most**

1. [Put blocks where you want them](docs/images/editor/drag-desktop.png). A dashed outline marks the starting point and a blue guide shows the drop.
2. [Adjust the phone layout](docs/images/editor/phone-layout.png) without moving the desktop blocks.
3. [Replay the same gesture](traces/README.md) and compare the grid cells, layer order and row count.

<p align="center"><a href="docs/images/hero.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/brand/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/brand/hero-light.svg">
  <img src="docs/images/brand/hero-light.svg" width="830" alt="A Lofoten guide moves in front of a lighthouse photo. On a phone they stack without overlap. The layout check finds zero drift from Squarespace.">
</picture></a></p>

The panel illustrates the [checks](QUALITY.md#the-gates) for one matching example. [Phone ordering](parity/neworder-check.json) still has exceptions.

## Run it

From a checkout with Node.js 22 or newer, run `npm run dev` and open [the editor](http://127.0.0.1:5178). Drag a block, pull a corner, then switch to **Phone**.

## Where we are

We’ve delivered six of seven milestones. All 45 items in M4 (Editor core) are done. The three remaining items are in M5 (Chrome and blocks).

| What we check | What matches |
|---|---|
| [Published layouts](parity/gate-b.json) | 375 of 375 demo boxes land within 1 px across five screen widths. |
| [Recorded gestures](parity/gate-c.json) | 23 of 23 match, including Shift-resize and Alt-drag. All 23 undo in one step. |
| [All items](docs/PARITY.md) | 116 of 119 done, including [4 with known misses](docs/KNOWN-MISSES.md). 3 are partial. |

## How we build it

We [observe a trial site](docs/decisions/0001-black-box-oracle.md), record a gesture and replay it locally. A second person checks each [editing journey](JOURNEYS.md#editor).

Run `npm run check` for 37 fast local guards (Python 3 parses the README artwork), or `npm run status` for the [milestone board](https://github.com/FRIKKern/fluid-editor/issues/1). See [Contributing](CONTRIBUTING.md) and the [decisions](docs/decisions/).

<details><summary>News · the latest two reports</summary>

<!-- news:start -->
**Thursday 17 December.** The 44 merges went into what people paste, link, export and read. A Google Docs copy now pastes as separate paragraphs, Word bullets become lists, unlisted Vimeo links play, YouTube and Vimeo links start at their set time, and a long quote fits X's 280. 25 merges made slow reads fast or stopped crashes: a Markdown block with 128,000 unclosed brackets took 34,385 ms and now 59 ms, and 3,000 nested quotes, lists or links no longer crash it. [The full day](docs/news/2026-12-17.md)
- **Paste and links:** Google Docs and Word pastes come in clean, Vimeo, YouTube and regional Google Maps links play as meant, and social links typed without https:// are added. ([#2204](https://github.com/FRIKKern/fluid-editor/pull/2204), [#2206](https://github.com/FRIKKern/fluid-editor/pull/2206), [#2207](https://github.com/FRIKKern/fluid-editor/pull/2207), [#2212](https://github.com/FRIKKern/fluid-editor/pull/2212), [#2210](https://github.com/FRIKKern/fluid-editor/pull/2210), [#2211](https://github.com/FRIKKern/fluid-editor/pull/2211), [#2214](https://github.com/FRIKKern/fluid-editor/pull/2214))
- **Export and hours:** Markdown export keeps inline code and bold, feed.xml stays well-formed, and late opening hours read right after midnight. ([#2213](https://github.com/FRIKKern/fluid-editor/pull/2213), [#2216](https://github.com/FRIKKern/fluid-editor/pull/2216), [#2217](https://github.com/FRIKKern/fluid-editor/pull/2217), [#2218](https://github.com/FRIKKern/fluid-editor/pull/2218), [#2220](https://github.com/FRIKKern/fluid-editor/pull/2220), [#2224](https://github.com/FRIKKern/fluid-editor/pull/2224), [#2221](https://github.com/FRIKKern/fluid-editor/pull/2221), [#2222](https://github.com/FRIKKern/fluid-editor/pull/2222), [#2228](https://github.com/FRIKKern/fluid-editor/pull/2228))
- **Speed:** 25 merges turned reads that grew with the square of the text into one pass, and deep nesting no longer crashes the Markdown block. ([#2219](https://github.com/FRIKKern/fluid-editor/pull/2219), [#2225](https://github.com/FRIKKern/fluid-editor/pull/2225), [#2227](https://github.com/FRIKKern/fluid-editor/pull/2227), [#2230](https://github.com/FRIKKern/fluid-editor/pull/2230), [#2226](https://github.com/FRIKKern/fluid-editor/pull/2226), [#2243](https://github.com/FRIKKern/fluid-editor/pull/2243), [#2234](https://github.com/FRIKKern/fluid-editor/pull/2234), [#2245](https://github.com/FRIKKern/fluid-editor/pull/2245))

**Wednesday 16 December.** No milestone item finished on Wednesday, but the three open M5 items got sharper checks. View Layouts now matches all three differences reported on Tuesday, and Summary blocks match all three recorded corner pulls, up from none. Two new replays give every remaining miss a measured size: 11 reads in four earlier View Layouts walks, and one of 162 pixels in Edit Section. [The full day](docs/news/2026-12-16.md)
- **View Layouts:** Heading rows, panel positions and both phone areas in all 54 growing list or quote picks match the recordings, and four older walks are replayed. ([#2198](https://github.com/FRIKKern/fluid-editor/pull/2198), [#2201](https://github.com/FRIKKern/fluid-editor/pull/2201))
- **Block types:** Summary corner pulls, an empty Quote Source and Newsletter rows match, and resize checks pass 139 of 143. ([#2199](https://github.com/FRIKKern/fluid-editor/pull/2199))
- **Edit Section:** A replay of the recorded height steps matches 16 of 17 panel reads and names the one miss. ([#2200](https://github.com/FRIKKern/fluid-editor/pull/2200))
<!-- news:end -->

</details>

## Licence

Code and docs use the [Apache License 2.0](LICENSE). The [Geist fonts](scripts/hero/Geist-OFL.txt) use the SIL Open Font License. [Squarespace recordings](NOTICE) belong to their owners and are kept only for testing.

<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/brand/park-light.svg">
  <img src="docs/brand/park-light.svg" width="830" alt="An evening walk through the Champ de Mars in Paris">
</picture></p>

## Barkpark family

The knitted letters, rose stitch and park scene come from the [Barkpark brand kit](https://github.com/FRIKKern/barkpark-supervision/tree/main/brand).

[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc) · [Barkpark Studio](https://github.com/FRIKKern/barkpark-studio) · [Fluid Editor](https://github.com/FRIKKern/fluid-editor) · [Barkever](https://github.com/FRIKKern/barkever) · [Barkdown](https://github.com/FRIKKern/barkdown) · [MinMacs](https://github.com/FRIKKern/minmacs) · [Barkpark Supervision](https://github.com/FRIKKern/barkpark-supervision) · [BarkBot](https://github.com/FRIKKern/barkbot)
