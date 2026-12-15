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
**Monday 14 December.** You can now reach a heading’s copy button with Tab in Preview and keep editing while the unsaved draft notice is on screen. At a width of 1,024 pixels that notice used to cover 11 of 16 text tools. All 16 were reachable in the new test. [The full day](docs/news/2026-12-14.md)
- **Keyboard:** Preview skips editor controls and Add Block announces an empty search without moving focus. ([#2173](https://github.com/FRIKKern/fluid-editor/pull/2173), [#2174](https://github.com/FRIKKern/fluid-editor/pull/2174))
- **Editing:** The draft notice leaves room for toolbars and search. Both chart confirmation buttons fit at 320 pixels. ([#2169](https://github.com/FRIKKern/fluid-editor/pull/2169), [#2172](https://github.com/FRIKKern/fluid-editor/pull/2172), [#2167](https://github.com/FRIKKern/fluid-editor/pull/2167))
- **Published pages:** Blocks move down to keep words apart and a wrapped site title makes room for the first heading. ([#2166](https://github.com/FRIKKern/fluid-editor/pull/2166), [#2171](https://github.com/FRIKKern/fluid-editor/pull/2171))

**Sunday 13 December.** 27 pull requests merged in Fluid Editor, 14 of them small fixes from scouts 12 to 17. More of the editor fits a short or narrow window and keeps the keys’ focus in view: Edit Section’s phone sheet, Earlier saves, five site dialogs, the nine older block dialogs and the Sections row menu, and number, colour and address boxes now say why they refused a value. On published phone pages a Menu is no longer cut by up to 679 px, and a block no longer lies on the words of the one above it. Nine PRs fixed browser checks that were red on main, and moving most of two macOS jobs to Linux cuts the estimated macOS minutes a day from about 830 to about 370. [The full day](docs/news/2026-12-13.md)
- **Short windows, keys and refused values:** Use Edit Section, Earlier saves, the site dialogs, the older block dialogs and the Sections row menu in a short or narrow window, see the focus ring, and read why a box refused what you typed. ([#2138](https://github.com/FRIKKern/fluid-editor/pull/2138), [#2142](https://github.com/FRIKKern/fluid-editor/pull/2142), [#2147](https://github.com/FRIKKern/fluid-editor/pull/2147), [#2150](https://github.com/FRIKKern/fluid-editor/pull/2150), [#2152](https://github.com/FRIKKern/fluid-editor/pull/2152), [#2154](https://github.com/FRIKKern/fluid-editor/pull/2154), [#2156](https://github.com/FRIKKern/fluid-editor/pull/2156), [#2157](https://github.com/FRIKKern/fluid-editor/pull/2157), [#2158](https://github.com/FRIKKern/fluid-editor/pull/2158), [#2159](https://github.com/FRIKKern/fluid-editor/pull/2159), [#2161](https://github.com/FRIKKern/fluid-editor/pull/2161), [#2164](https://github.com/FRIKKern/fluid-editor/pull/2164), [#2140](https://github.com/FRIKKern/fluid-editor/pull/2140))
- **Published pages on a phone:** Read a whole Menu on a phone, read Quote and Page Not Found at 200% text, press a heading’s # link, and read About at 320 px with no words on other words. ([#2148](https://github.com/FRIKKern/fluid-editor/pull/2148), [#2162](https://github.com/FRIKKern/fluid-editor/pull/2162), [#2165](https://github.com/FRIKKern/fluid-editor/pull/2165))
- **Checks and CI:** Main’s red gate-c, coverage-check, mid-check, text-check, x6-check and dialog-check are fixed, and marks-check, code-check and standin-check score their rows on Linux, with only font rows on macOS. ([#2141](https://github.com/FRIKKern/fluid-editor/pull/2141), [#2143](https://github.com/FRIKKern/fluid-editor/pull/2143), [#2144](https://github.com/FRIKKern/fluid-editor/pull/2144), [#2145](https://github.com/FRIKKern/fluid-editor/pull/2145), [#2146](https://github.com/FRIKKern/fluid-editor/pull/2146), [#2149](https://github.com/FRIKKern/fluid-editor/pull/2149), [#2151](https://github.com/FRIKKern/fluid-editor/pull/2151), [#2155](https://github.com/FRIKKern/fluid-editor/pull/2155), [#2160](https://github.com/FRIKKern/fluid-editor/pull/2160), [#2163](https://github.com/FRIKKern/fluid-editor/pull/2163), [#2153](https://github.com/FRIKKern/fluid-editor/pull/2153))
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
