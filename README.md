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
  <img src="docs/brand/milestones-light.svg" width="830" alt="Four of seven milestones complete. Work on the core editor is underway.">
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

| What we check | What matches |
|---|---|
| [Published layouts](parity/gate-b.json) | 375 of 375 demo boxes land within 1 px across five screen widths. |
| [Recorded gestures](parity/gate-c.json) | 21 of 23 match. Shift-resize and Alt-drag still differ. |
| [All items](docs/PARITY.md) | 112 of 119 done, including [3 with known misses](docs/KNOWN-MISSES.md). 7 are partial. |

## How we build it

We [observe a trial site](docs/decisions/0001-black-box-oracle.md), record a gesture and replay it locally. A second person checks each [editing journey](JOURNEYS.md#editor).

Run `npm run check` for 36 fast local guards (Python 3 parses the README artwork), or `npm run status` for the [milestone board](https://github.com/FRIKKern/fluid-editor/issues/1). See [Contributing](CONTRIBUTING.md) and the [decisions](docs/decisions/).

<details><summary>News · the latest two reports</summary>

<!-- news:start -->
**Sunday 13 December.** 27 pull requests merged in Fluid Editor, 14 of them small fixes from scouts 12 to 17. More of the editor fits a short or narrow window and keeps the keys’ focus in view: Edit Section’s phone sheet, Earlier saves, five site dialogs, the nine older block dialogs and the Sections row menu, and number, colour and address boxes now say why they refused a value. On published phone pages a Menu is no longer cut by up to 679 px, and a block no longer lies on the words of the one above it. Nine PRs fixed browser checks that were red on main, and moving most of two macOS jobs to Linux cuts the estimated macOS minutes a day from about 830 to about 370. [The full day](docs/news/2026-12-13.md)
- **Short windows, keys and refused values:** Use Edit Section, Earlier saves, the site dialogs, the older block dialogs and the Sections row menu in a short or narrow window, see the focus ring, and read why a box refused what you typed. ([#2138](https://github.com/FRIKKern/fluid-editor/pull/2138), [#2142](https://github.com/FRIKKern/fluid-editor/pull/2142), [#2147](https://github.com/FRIKKern/fluid-editor/pull/2147), [#2150](https://github.com/FRIKKern/fluid-editor/pull/2150), [#2152](https://github.com/FRIKKern/fluid-editor/pull/2152), [#2154](https://github.com/FRIKKern/fluid-editor/pull/2154), [#2156](https://github.com/FRIKKern/fluid-editor/pull/2156), [#2157](https://github.com/FRIKKern/fluid-editor/pull/2157), [#2158](https://github.com/FRIKKern/fluid-editor/pull/2158), [#2159](https://github.com/FRIKKern/fluid-editor/pull/2159), [#2161](https://github.com/FRIKKern/fluid-editor/pull/2161), [#2164](https://github.com/FRIKKern/fluid-editor/pull/2164), [#2140](https://github.com/FRIKKern/fluid-editor/pull/2140))
- **Published pages on a phone:** Read a whole Menu on a phone, read Quote and Page Not Found at 200% text, press a heading’s # link, and read About at 320 px with no words on other words. ([#2148](https://github.com/FRIKKern/fluid-editor/pull/2148), [#2162](https://github.com/FRIKKern/fluid-editor/pull/2162), [#2165](https://github.com/FRIKKern/fluid-editor/pull/2165))
- **Checks and CI:** Main’s red gate-c, coverage-check, mid-check, text-check, x6-check and dialog-check are fixed, and marks-check, code-check and standin-check score their rows on Linux, with only font rows on macOS. ([#2141](https://github.com/FRIKKern/fluid-editor/pull/2141), [#2143](https://github.com/FRIKKern/fluid-editor/pull/2143), [#2144](https://github.com/FRIKKern/fluid-editor/pull/2144), [#2145](https://github.com/FRIKKern/fluid-editor/pull/2145), [#2146](https://github.com/FRIKKern/fluid-editor/pull/2146), [#2149](https://github.com/FRIKKern/fluid-editor/pull/2149), [#2151](https://github.com/FRIKKern/fluid-editor/pull/2151), [#2155](https://github.com/FRIKKern/fluid-editor/pull/2155), [#2160](https://github.com/FRIKKern/fluid-editor/pull/2160), [#2163](https://github.com/FRIKKern/fluid-editor/pull/2163), [#2153](https://github.com/FRIKKern/fluid-editor/pull/2153))

**Saturday 12 December.** 23 pull requests merged in Fluid Editor, two of them trains that carried seven reviewed changes. The editor now fits windows down to 320 px in more places: the Block Editor, the Pages menu, Site Styles’ pack popovers and Add a Section, and a blank page under 768 px is no longer a dead end. Focus lands somewhere sensible after Escape, Undo, Redo, paste and removing a page, and published pages stay readable at 200% text, where highlighted words had been 1.00:1 against their band in 8 of 10 themes. Every stored browser check now matches the rows it runs, 40 of 40, and main’s macOS browser checks are expected to drop from 1,580 to about 700 minutes a day. [The full day](docs/news/2026-12-12.md)
- **Small windows, keys and screen readers:** Use the Block Editor, Pages, Site Styles and Add a Section at 320 px, add blocks from a narrow window, and keep the focus and hear the result after Escape, Undo, Redo, paste and a removal. ([#2122](https://github.com/FRIKKern/fluid-editor/pull/2122), [#2129](https://github.com/FRIKKern/fluid-editor/pull/2129), [#2131](https://github.com/FRIKKern/fluid-editor/pull/2131), [#2132](https://github.com/FRIKKern/fluid-editor/pull/2132), [#2136](https://github.com/FRIKKern/fluid-editor/pull/2136), [#2127](https://github.com/FRIKKern/fluid-editor/pull/2127), [#2130](https://github.com/FRIKKern/fluid-editor/pull/2130), [#2125](https://github.com/FRIKKern/fluid-editor/pull/2125), [#2139](https://github.com/FRIKKern/fluid-editor/pull/2139), [#2112](https://github.com/FRIKKern/fluid-editor/pull/2112), [#2121](https://github.com/FRIKKern/fluid-editor/pull/2121))
- **Published pages:** Read highlighted words over their band in every theme, and read pages and the Contact form at 200% text without sideways scrolling. ([#2128](https://github.com/FRIKKern/fluid-editor/pull/2128), [#2135](https://github.com/FRIKKern/fluid-editor/pull/2135), [#2125](https://github.com/FRIKKern/fluid-editor/pull/2125))
- **Checks and CI:** Every stored browser check matches the rows it runs, main’s red rows are fixed, macOS jobs run one at a time and a red one counts for 6 hours, and Chrome starts without the keychain. ([#2114](https://github.com/FRIKKern/fluid-editor/pull/2114), [#2123](https://github.com/FRIKKern/fluid-editor/pull/2123), [#2126](https://github.com/FRIKKern/fluid-editor/pull/2126), [#2117](https://github.com/FRIKKern/fluid-editor/pull/2117), [#2134](https://github.com/FRIKKern/fluid-editor/pull/2134), [#2137](https://github.com/FRIKKern/fluid-editor/pull/2137), [#2118](https://github.com/FRIKKern/fluid-editor/pull/2118), [#2116](https://github.com/FRIKKern/fluid-editor/pull/2116), [#2133](https://github.com/FRIKKern/fluid-editor/pull/2133), [#2124](https://github.com/FRIKKern/fluid-editor/pull/2124))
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
