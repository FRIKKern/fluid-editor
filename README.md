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
**Sunday 20 December.** Sunday's 26 merges bring an Add Block that makes room, two new Preview modes and a Print page button, beside 10 speed fixes and 10 merges that test the checks themselves. Add Block After moves colliding blocks just far enough in one undo step, Preview shows the unsaved page as Email or as an 80-column Terminal, and Print page prints only the open page, where printing used to assemble the whole site. Replace All over 40,000 blocks in one section went from 11.7–12.1 s to 26–44 ms, and Export Site's search index on 50,000 unclosed link tags from 10,372 ms to 7 ms. The first Add Block change broke landing in an empty section on main and was fixed the same day, and planted faults that the offline score checks let through, 20 of 30 in one audit, now all fail. [The full day](docs/news/2026-12-20.md)
- **Add Block, Preview and forms:** Add Block makes room for the new block, Preview shows the page as Email or Terminal and prints it, and a Currency field reads 1 200 kr. ([#2405](https://github.com/FRIKKern/fluid-editor/pull/2405), [#2408](https://github.com/FRIKKern/fluid-editor/pull/2408), [#2407](https://github.com/FRIKKern/fluid-editor/pull/2407), [#2397](https://github.com/FRIKKern/fluid-editor/pull/2397), [#2208](https://github.com/FRIKKern/fluid-editor/pull/2208))
- **Speed:** Find and Replace, Export Site's search index, Video chapters, Count Up, Search styles by value, Markdown tables and folds and the Pin offset read long input in one pass, and Layers draws picked rows faster. ([#2302](https://github.com/FRIKKern/fluid-editor/pull/2302), [#2296](https://github.com/FRIKKern/fluid-editor/pull/2296), [#2250](https://github.com/FRIKKern/fluid-editor/pull/2250), [#2256](https://github.com/FRIKKern/fluid-editor/pull/2256), [#2258](https://github.com/FRIKKern/fluid-editor/pull/2258), [#2366](https://github.com/FRIKKern/fluid-editor/pull/2366), [#2385](https://github.com/FRIKKern/fluid-editor/pull/2385), [#2388](https://github.com/FRIKKern/fluid-editor/pull/2388), [#2389](https://github.com/FRIKKern/fluid-editor/pull/2389), [#2396](https://github.com/FRIKKern/fluid-editor/pull/2396))
- **Checks:** The undo, feel and gate scorers now fail on planted faults, and pull requests that touch Add Block run the browser checks it can break. ([#2395](https://github.com/FRIKKern/fluid-editor/pull/2395), [#2398](https://github.com/FRIKKern/fluid-editor/pull/2398), [#2399](https://github.com/FRIKKern/fluid-editor/pull/2399), [#2400](https://github.com/FRIKKern/fluid-editor/pull/2400), [#2401](https://github.com/FRIKKern/fluid-editor/pull/2401), [#2402](https://github.com/FRIKKern/fluid-editor/pull/2402), [#2403](https://github.com/FRIKKern/fluid-editor/pull/2403), [#2409](https://github.com/FRIKKern/fluid-editor/pull/2409), [#2410](https://github.com/FRIKKern/fluid-editor/pull/2410), [#2411](https://github.com/FRIKKern/fluid-editor/pull/2411))

**Saturday 19 December.** 32 of Saturday's 34 merges are speed fixes, most turning a step whose time grew with the square of the page into one that grows in step with it, each with a timing check and a comparison against the old code's answers. Setting a following phone's order on 800 nested blocks took 5,987 ms and now 7 ms, Check Page's Fix all on 20,000 heading rows went from 14.5 s to 22 ms, and a Code block holding 80,000 unclosed script tags took about 19 s on every draw and now 25 ms. Shift-picking 2,000 of 4,000 sections takes 35.5% less time by median. Review found the Cookie Banner's first take could leave a frame ungated on a page whose own script reads the last regex match, and it was fixed before merge. [The full day](docs/news/2026-12-19.md)
- **Editing and the phone:** Moving, dropping and pasting many blocks, Changes, Layers, Remove Empty Rows and the phone-order steps keep up with very big sections. ([#2345](https://github.com/FRIKKern/fluid-editor/pull/2345), [#2358](https://github.com/FRIKKern/fluid-editor/pull/2358), [#2359](https://github.com/FRIKKern/fluid-editor/pull/2359), [#2386](https://github.com/FRIKKern/fluid-editor/pull/2386), [#2363](https://github.com/FRIKKern/fluid-editor/pull/2363), [#2362](https://github.com/FRIKKern/fluid-editor/pull/2362), [#2383](https://github.com/FRIKKern/fluid-editor/pull/2383), [#2370](https://github.com/FRIKKern/fluid-editor/pull/2370), [#2375](https://github.com/FRIKKern/fluid-editor/pull/2375), [#2394](https://github.com/FRIKKern/fluid-editor/pull/2394))
- **Pages, checks and code:** New Page, starters, Check Page, the Alt Text list, the Code Editor's Outline, word counts, Markdown folds and the Script Disabled note read big input in one pass. ([#2380](https://github.com/FRIKKern/fluid-editor/pull/2380), [#2361](https://github.com/FRIKKern/fluid-editor/pull/2361), [#2364](https://github.com/FRIKKern/fluid-editor/pull/2364), [#2365](https://github.com/FRIKKern/fluid-editor/pull/2365), [#2378](https://github.com/FRIKKern/fluid-editor/pull/2378), [#2390](https://github.com/FRIKKern/fluid-editor/pull/2390), [#2391](https://github.com/FRIKKern/fluid-editor/pull/2391), [#2377](https://github.com/FRIKKern/fluid-editor/pull/2377), [#2392](https://github.com/FRIKKern/fluid-editor/pull/2392))
- **Published pages and export:** Back and Forward, Search, accordions, Stagger, Loops, the word room, the Cookie Banner, scripts-off video, Page Links and Export's path check no longer grow with the square of the page. ([#2369](https://github.com/FRIKKern/fluid-editor/pull/2369), [#2376](https://github.com/FRIKKern/fluid-editor/pull/2376), [#2379](https://github.com/FRIKKern/fluid-editor/pull/2379), [#2374](https://github.com/FRIKKern/fluid-editor/pull/2374), [#2371](https://github.com/FRIKKern/fluid-editor/pull/2371), [#2387](https://github.com/FRIKKern/fluid-editor/pull/2387), [#2384](https://github.com/FRIKKern/fluid-editor/pull/2384), [#2393](https://github.com/FRIKKern/fluid-editor/pull/2393), [#2360](https://github.com/FRIKKern/fluid-editor/pull/2360), [#2367](https://github.com/FRIKKern/fluid-editor/pull/2367))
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
