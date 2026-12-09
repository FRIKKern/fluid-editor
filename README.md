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
**Tuesday 8 December.** 13 pull requests merged in Fluid Editor. Pasting and exporting preserve more of the original text, links and table cells. Page checks catch more link and accessibility problems, and forms and navigation handle more edge cases. [The full day](docs/news/2026-12-08.md)
- **Pasting and export:** Keep literal entities, preserve joined emoji when search titles are truncated, keep quoted CSV cells and link destinations intact, and align search highlights. ([#2024](https://github.com/FRIKKern/fluid-editor/pull/2024), [#2028](https://github.com/FRIKKern/fluid-editor/pull/2028), [#2023](https://github.com/FRIKKern/fluid-editor/pull/2023), [#2025](https://github.com/FRIKKern/fluid-editor/pull/2025))
- **Accessibility and navigation:** Flag blank image descriptions, handle pasted palette colors, restore footer toggle focus on redraw, and return focus to More when a menu link is activated from within the menu. ([#2026](https://github.com/FRIKKern/fluid-editor/pull/2026), [#2033](https://github.com/FRIKKern/fluid-editor/pull/2033), [#2035](https://github.com/FRIKKern/fluid-editor/pull/2035))
- **Forms and media:** Preserve localized decimals, validate calendar dates and handle pasted transcripts and copied time links. ([#2027](https://github.com/FRIKKern/fluid-editor/pull/2027), [#2034](https://github.com/FRIKKern/fluid-editor/pull/2034), [#2030](https://github.com/FRIKKern/fluid-editor/pull/2030))

**Monday 7 December.** 19 pull requests merged in Fluid Editor. Keyboard users can move through block options, and the unsaved-changes bar leaves room to select the first mobile row. Undo restores neighboring blocks in a tested text edit, and HTML downloads preserve more heading and page links. [The full day](docs/news/2026-12-07.md)
- **Editing:** Navigate option lists by keyboard, reach the row below the mobile banner, and restore surrounding blocks on text undo. ([#2018](https://github.com/FRIKKern/fluid-editor/pull/2018), [#2014](https://github.com/FRIKKern/fluid-editor/pull/2014), [#2012](https://github.com/FRIKKern/fluid-editor/pull/2012), [#2011](https://github.com/FRIKKern/fluid-editor/pull/2011))
- **Publishing and charts:** Keep old heading links working, use distinct filenames for same-title downloads, and keep the value axis upright on flipped Bar Charts. ([#2015](https://github.com/FRIKKern/fluid-editor/pull/2015), [#2016](https://github.com/FRIKKern/fluid-editor/pull/2016), [#2017](https://github.com/FRIKKern/fluid-editor/pull/2017), [#2009](https://github.com/FRIKKern/fluid-editor/pull/2009))
- **Evidence and checks:** Explain updated browser baselines, replay 18 observed interactions, and record four unfinished View Layouts combinations. ([#2006](https://github.com/FRIKKern/fluid-editor/pull/2006), [#2010](https://github.com/FRIKKern/fluid-editor/pull/2010), [#1989](https://github.com/FRIKKern/fluid-editor/pull/1989), [#2007](https://github.com/FRIKKern/fluid-editor/pull/2007))
<!-- news:end -->

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
