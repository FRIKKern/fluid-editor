<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/wordmark-dark.svg">
  <img src="docs/brand/wordmark-light.svg" alt="Fluid Editor, a Barkpark project">
</picture>

<a href="docs/ROADMAP.md">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/milestones-dark.svg">
    <img src="docs/brand/milestones-light.svg" alt="Fluid Editor milestone roadmap">
  </picture>
</a>

**Fluid Editor records how Squarespace Fluid Engine places blocks on its grid, snaps them into place, and responds to keys and gestures, then tests its own editor for a 1:1 match.**
[Agility Editor](https://github.com/FRIKKern/agility-editor) builds on those rules for Barkpark's visual editor.

**Three things matter most**

1. [Compare published layouts](QUALITY.md#the-gates) at five screen widths.
2. [Replay recorded drags and resizes](traces/README.md) to check where blocks land.
3. [Follow the editing journeys](JOURNEYS.md#editor) through saving and keyboard use.

![The editor during a drag: the grid shows, a dashed outline marks where the block was, the blue area shows where it will land](docs/images/editor/drag-desktop.png)

## Run it

```sh
npm run dev        # open the editor at http://127.0.0.1:5178
npm run check      # 35 plain-Node guards: layouts, traces, docs and more
npm run status     # progress by milestone and area
```

See [Contributing](CONTRIBUTING.md) for the comparison, recording, and fixture commands.

## Where things live

| What | Where |
|---|---|
| What matches and what still differs | [Item status and evidence](docs/PARITY.md) · [Known differences](docs/KNOWN-MISSES.md) |
| What ships next | [Roadmap](docs/ROADMAP.md) · [Live milestone status](https://github.com/FRIKKern/fluid-editor/issues/1) |
| How we measure a match | [Quality checks](QUALITY.md) · [Captured layouts](fixtures/README.md) |
| Why we built it this way | [Decisions](docs/decisions/) |

## News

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

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
