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
**Thursday 10 December.** 23 pull requests merged in Fluid Editor. Export now has one dialog, reachable from the Pages menu and Cmd+K, that says what it saved, and an exported site opens from disk with a working Home page. The editor fits small windows and phones better: the top bar no longer runs into the page name, and Site Styles, image editing and Add a Section get their own narrow layouts. Browser checks now close Chrome when they end, and the longest one got 30 minutes after it timed out at 20. [The full day](docs/news/2026-12-10.md)
- **Pages and export:** Export from one dialog, open the exported site from disk, reopen a saved page file, rename pages in the Pages menu and link to made pages. ([#2049](https://github.com/FRIKKern/fluid-editor/pull/2049), [#2043](https://github.com/FRIKKern/fluid-editor/pull/2043), [#2048](https://github.com/FRIKKern/fluid-editor/pull/2048), [#2062](https://github.com/FRIKKern/fluid-editor/pull/2062), [#2046](https://github.com/FRIKKern/fluid-editor/pull/2046), [#2059](https://github.com/FRIKKern/fluid-editor/pull/2059), [#2054](https://github.com/FRIKKern/fluid-editor/pull/2054))
- **Small windows and phones:** Find the editor’s own switches in a View menu, edit the layout the canvas shows under 768 px, and use Site Styles, image editing and Add a Section on a phone. ([#2045](https://github.com/FRIKKern/fluid-editor/pull/2045), [#2060](https://github.com/FRIKKern/fluid-editor/pull/2060), [#2064](https://github.com/FRIKKern/fluid-editor/pull/2064), [#2061](https://github.com/FRIKKern/fluid-editor/pull/2061), [#2074](https://github.com/FRIKKern/fluid-editor/pull/2074), [#2055](https://github.com/FRIKKern/fluid-editor/pull/2055), [#2052](https://github.com/FRIKKern/fluid-editor/pull/2052))
- **Keyboard, buttons and checks:** Start typing in a new Text block with Enter, see the keys to a block’s tools, and get checks that close Chrome and run once a day. ([#2044](https://github.com/FRIKKern/fluid-editor/pull/2044), [#2065](https://github.com/FRIKKern/fluid-editor/pull/2065), [#2063](https://github.com/FRIKKern/fluid-editor/pull/2063), [#2051](https://github.com/FRIKKern/fluid-editor/pull/2051), [#2050](https://github.com/FRIKKern/fluid-editor/pull/2050), [#2057](https://github.com/FRIKKern/fluid-editor/pull/2057), [#2058](https://github.com/FRIKKern/fluid-editor/pull/2058), [#2053](https://github.com/FRIKKern/fluid-editor/pull/2053), [#2056](https://github.com/FRIKKern/fluid-editor/pull/2056))

**Wednesday 9 December.** Nine pull requests merged in Fluid Editor. The editor keeps more chart data intact when you paste or export it, including empty cells at the start of tab-separated rows. Site export preserves more page links and media paths. Draft recovery keeps unsaved edits attached to the revision where they were made, including when another tab changes the footer. [The full day](docs/news/2026-12-09.md)
- **Chart imports and export:** Keep decimal-comma values and empty leading cells, and protect formula-like text in CSV downloads. ([#2031](https://github.com/FRIKKern/fluid-editor/pull/2031), [#2039](https://github.com/FRIKKern/fluid-editor/pull/2039))
- **Site export and history:** Keep exported links and sitemap addresses valid, with fixes for version selection, print contents and QR links. ([#2029](https://github.com/FRIKKern/fluid-editor/pull/2029), [#2032](https://github.com/FRIKKern/fluid-editor/pull/2032))
- **Draft recovery and checks:** Recover hidden drafts on their original revision and use CPU time for more stable scaling checks. ([#2040](https://github.com/FRIKKern/fluid-editor/pull/2040), [#2042](https://github.com/FRIKKern/fluid-editor/pull/2042), [#2038](https://github.com/FRIKKern/fluid-editor/pull/2038), [#2041](https://github.com/FRIKKern/fluid-editor/pull/2041))
<!-- news:end -->

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
