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
[Agility Editor](https://github.com/FRIKKern/agility-editor) builds on those rules for Barkpark's Universal Block.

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
**Sunday 6 December.** 101 pull requests merged, between 00:10 and 23:43 Oslo time. The repo is now Apache-2.0 with a NOTICE excluding recorded third-party material, gained a Place importer turning captured sections into pinned place layouts, and added a feel scorecard measuring undo, keyboard twins and missed frames at 4x CPU. Twelve product PRs improved charts, CSV/TSV handling and smart punctuation, while 25 oracle findings and 28 prediction/read-plan PRs drove new rules including Follow's 24 Hz spring, phone rows for 9 block types and Summary's Wall skeleton. Four PRs addressed three distinct main-red regressions (#1955 was an earlier unsuccessful attempt at the same mid-check regression resolved by #1994), and Gate C and check-claims guards now block stale counts. [The full day](docs/news/2026-12-06.md)
- **Charts, CSV, smart quotes and Place import:** Pie Chart shares sum to 100%, published charts keep locale numbers on hover, CSV/TSV keeps quoted line breaks, decimals, UTF-8 BOM and Markdown breaks; Danish, Ukrainian and Swiss German smart quotes plus '90s apostrophe; Place import converts captured sections and demo page into pinned place sections ([#1892](https://github.com/FRIKKern/fluid-editor/pull/1892), [#1896](https://github.com/FRIKKern/fluid-editor/pull/1896), [#1897](https://github.com/FRIKKern/fluid-editor/pull/1897), [#1891](https://github.com/FRIKKern/fluid-editor/pull/1891), [#1895](https://github.com/FRIKKern/fluid-editor/pull/1895), [#1900](https://github.com/FRIKKern/fluid-editor/pull/1900), [#1910](https://github.com/FRIKKern/fluid-editor/pull/1910), [#1920](https://github.com/FRIKKern/fluid-editor/pull/1920), [#1956](https://github.com/FRIKKern/fluid-editor/pull/1956), [#1890](https://github.com/FRIKKern/fluid-editor/pull/1890), [#1930](https://github.com/FRIKKern/fluid-editor/pull/1930), [#1916](https://github.com/FRIKKern/fluid-editor/pull/1916))
- **Oracle reads and built rules:** 25 finding PRs and 28 prediction/read-plan PRs against Squarespace's editor; Follow chases on a 24 Hz spring (30 of 32 fresh), phone rows land for 9 block types, Summary draws its 3-card Wall skeleton, Pricing Plan keeps 5 rows, 6-wide Jump2 rounds line 21 to the half pixel and Cmd+Z Text rows apply rule U1 where fitted ([#1940](https://github.com/FRIKKern/fluid-editor/pull/1940), [#1959](https://github.com/FRIKKern/fluid-editor/pull/1959), [#2004](https://github.com/FRIKKern/fluid-editor/pull/2004), [#1943](https://github.com/FRIKKern/fluid-editor/pull/1943), [#1974](https://github.com/FRIKKern/fluid-editor/pull/1974), [#1968](https://github.com/FRIKKern/fluid-editor/pull/1968), [#1921](https://github.com/FRIKKern/fluid-editor/pull/1921), [#1994](https://github.com/FRIKKern/fluid-editor/pull/1994), [#1981](https://github.com/FRIKKern/fluid-editor/pull/1981), [#2005](https://github.com/FRIKKern/fluid-editor/pull/2005))
- **Licence, feel scorecard and proof gates:** Apache-2.0 licence with NOTICE; feel-scorecard.mjs measures undo, keyboard twins and frames missed at 4x CPU; decision 0008 adds done-known-miss status; check-gate-c catches stale gate-c.json (21 of 23) and check-claims pins counts; sealed pages tested without FLUID_CHECKS=1 ([#1929](https://github.com/FRIKKern/fluid-editor/pull/1929), [#1932](https://github.com/FRIKKern/fluid-editor/pull/1932), [#1899](https://github.com/FRIKKern/fluid-editor/pull/1899), [#1913](https://github.com/FRIKKern/fluid-editor/pull/1913), [#1928](https://github.com/FRIKKern/fluid-editor/pull/1928), [#1967](https://github.com/FRIKKern/fluid-editor/pull/1967), [#1887](https://github.com/FRIKKern/fluid-editor/pull/1887))

**Saturday 5 December.** 22 pull requests merged, between 12:43 and 22:39 Oslo time. HTML written by a page's author no longer runs script with the editor's origin: the canvas holds it inert, and Exit and Preview Export draw the page in a sealed frame. The oracle (Squarespace's real editor, which we copy by watching) moved to a new trial site that read back with no differences, five PRs read it, and eight more turned those reads into a rule, a menu change, predictions or check rows. Three PRs mended browser checks that had gone red on main after Friday's changes; 14 PR bodies say no test suite ran before merge, so CI is their proof. [The full day](docs/news/2026-12-05.md)
- **Author HTML sealed:** on the canvas, HTML Code, Embed code, a Video's embed, a text block and a form's Post-Submit HTML are held inert with scripts and handlers removed, and the canvas follows no link or form; Exit and Preview Export draw the page at an opaque origin; the published page and exports keep the HTML as written ([#1868](https://github.com/FRIKKern/fluid-editor/pull/1868), [#1883](https://github.com/FRIKKern/fluid-editor/pull/1883))
- **Read on the oracle:** a new trial site read back with no differences from the stored bases; a Text that falls on widening lifts unshared blocks in its old rows by the fall; View Layouts turns on, faded, for Accordion + Image and Scrolling + Text; a group scrolled partly out stays selected until every member is above ([#1870](https://github.com/FRIKKern/fluid-editor/pull/1870), [#1877](https://github.com/FRIKKern/fluid-editor/pull/1877), [#1876](https://github.com/FRIKKern/fluid-editor/pull/1876), [#1885](https://github.com/FRIKKern/fluid-editor/pull/1885), [#1871](https://github.com/FRIKKern/fluid-editor/pull/1871), [#1874](https://github.com/FRIKKern/fluid-editor/pull/1874), [#1875](https://github.com/FRIKKern/fluid-editor/pull/1875))
- **Red checks mended:** a form message keeps its highlight and Paragraph 1 and 3; a pack picked in a key-opened Site Styles popover stays on the canvas; J14 reaches Mobile View by the Device group's arrows ([#1866](https://github.com/FRIKKern/fluid-editor/pull/1866), [#1865](https://github.com/FRIKKern/fluid-editor/pull/1865), [#1867](https://github.com/FRIKKern/fluid-editor/pull/1867))
<!-- news:end -->

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
