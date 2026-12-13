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
**Saturday 12 December.** 23 pull requests merged in Fluid Editor, two of them trains that carried seven reviewed changes. The editor now fits windows down to 320 px in more places: the Block Editor, the Pages menu, Site Styles’ pack popovers and Add a Section, and a blank page under 768 px is no longer a dead end. Focus lands somewhere sensible after Escape, Undo, Redo, paste and removing a page, and published pages stay readable at 200% text, where highlighted words had been 1.00:1 against their band in 8 of 10 themes. Every stored browser check now matches the rows it runs, 40 of 40, and main’s macOS browser checks are expected to drop from 1,580 to about 700 minutes a day. [The full day](docs/news/2026-12-12.md)
- **Small windows, keys and screen readers:** Use the Block Editor, Pages, Site Styles and Add a Section at 320 px, add blocks from a narrow window, and keep the focus and hear the result after Escape, Undo, Redo, paste and a removal. ([#2122](https://github.com/FRIKKern/fluid-editor/pull/2122), [#2129](https://github.com/FRIKKern/fluid-editor/pull/2129), [#2131](https://github.com/FRIKKern/fluid-editor/pull/2131), [#2132](https://github.com/FRIKKern/fluid-editor/pull/2132), [#2136](https://github.com/FRIKKern/fluid-editor/pull/2136), [#2127](https://github.com/FRIKKern/fluid-editor/pull/2127), [#2130](https://github.com/FRIKKern/fluid-editor/pull/2130), [#2125](https://github.com/FRIKKern/fluid-editor/pull/2125), [#2139](https://github.com/FRIKKern/fluid-editor/pull/2139), [#2112](https://github.com/FRIKKern/fluid-editor/pull/2112), [#2121](https://github.com/FRIKKern/fluid-editor/pull/2121))
- **Published pages:** Read highlighted words over their band in every theme, and read pages and the Contact form at 200% text without sideways scrolling. ([#2128](https://github.com/FRIKKern/fluid-editor/pull/2128), [#2135](https://github.com/FRIKKern/fluid-editor/pull/2135), [#2125](https://github.com/FRIKKern/fluid-editor/pull/2125))
- **Checks and CI:** Every stored browser check matches the rows it runs, main’s red rows are fixed, macOS jobs run one at a time and a red one counts for 6 hours, and Chrome starts without the keychain. ([#2114](https://github.com/FRIKKern/fluid-editor/pull/2114), [#2123](https://github.com/FRIKKern/fluid-editor/pull/2123), [#2126](https://github.com/FRIKKern/fluid-editor/pull/2126), [#2117](https://github.com/FRIKKern/fluid-editor/pull/2117), [#2134](https://github.com/FRIKKern/fluid-editor/pull/2134), [#2137](https://github.com/FRIKKern/fluid-editor/pull/2137), [#2118](https://github.com/FRIKKern/fluid-editor/pull/2118), [#2116](https://github.com/FRIKKern/fluid-editor/pull/2116), [#2133](https://github.com/FRIKKern/fluid-editor/pull/2133), [#2124](https://github.com/FRIKKern/fluid-editor/pull/2124))

**Friday 11 December.** 18 pull requests merged in Fluid Editor, five of them trains that carried 22 reviewed changes. Export now takes pages made in the browser, saves unsaved edits first and says in plain words what the zip holds. On a phone the text bar fits with a More button, the empty Image’s + opens a picture picker, and keys, focus, error lines and contrast improved across the panels. Main’s macOS browser checks went from about 1,302 to about 362 job-minutes a day, and the longest browser check from 30 minutes to under 9. [The full day](docs/news/2026-12-11.md)
- **Export:** Export a site with the pages made in this browser, have unsaved edits saved first, and read what the zip holds in plain words. ([#2068](https://github.com/FRIKKern/fluid-editor/pull/2068), [#2081](https://github.com/FRIKKern/fluid-editor/pull/2081))
- **Phones, keys and contrast:** Reach every text tool on a phone, add a picture from an empty Image’s +, move through menus and the canvas by keys, see errors on screen, and read placeholders at 4.5:1. ([#2076](https://github.com/FRIKKern/fluid-editor/pull/2076), [#2079](https://github.com/FRIKKern/fluid-editor/pull/2079), [#2088](https://github.com/FRIKKern/fluid-editor/pull/2088), [#2091](https://github.com/FRIKKern/fluid-editor/pull/2091), [#2097](https://github.com/FRIKKern/fluid-editor/pull/2097), [#2096](https://github.com/FRIKKern/fluid-editor/pull/2096), [#2101](https://github.com/FRIKKern/fluid-editor/pull/2101), [#2106](https://github.com/FRIKKern/fluid-editor/pull/2106))
- **Checks and CI:** Run main’s macOS checks at most every 6 hours, split the longest browser check into four, fix a red image check, keep browsers off a no-browser machine and batch housekeeping. ([#2090](https://github.com/FRIKKern/fluid-editor/pull/2090), [#2092](https://github.com/FRIKKern/fluid-editor/pull/2092), [#2105](https://github.com/FRIKKern/fluid-editor/pull/2105), [#2111](https://github.com/FRIKKern/fluid-editor/pull/2111), [#2084](https://github.com/FRIKKern/fluid-editor/pull/2084), [#2089](https://github.com/FRIKKern/fluid-editor/pull/2089), [#2075](https://github.com/FRIKKern/fluid-editor/pull/2075), [#2087](https://github.com/FRIKKern/fluid-editor/pull/2087))
<!-- news:end -->

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
