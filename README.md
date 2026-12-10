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
**Wednesday 9 December.** Nine pull requests merged in Fluid Editor. The editor keeps more chart data intact when you paste or export it, including empty cells at the start of tab-separated rows. Site export preserves more page links and media paths. Draft recovery keeps unsaved edits attached to the revision where they were made, including when another tab changes the footer. [The full day](docs/news/2026-12-09.md)
- **Chart imports and export:** Keep decimal-comma values and empty leading cells, and protect formula-like text in CSV downloads. ([#2031](https://github.com/FRIKKern/fluid-editor/pull/2031), [#2039](https://github.com/FRIKKern/fluid-editor/pull/2039))
- **Site export and history:** Keep exported links and sitemap addresses valid, with fixes for version selection, print contents and QR links. ([#2029](https://github.com/FRIKKern/fluid-editor/pull/2029), [#2032](https://github.com/FRIKKern/fluid-editor/pull/2032))
- **Draft recovery and checks:** Recover hidden drafts on their original revision and use CPU time for more stable scaling checks. ([#2040](https://github.com/FRIKKern/fluid-editor/pull/2040), [#2042](https://github.com/FRIKKern/fluid-editor/pull/2042), [#2038](https://github.com/FRIKKern/fluid-editor/pull/2038), [#2041](https://github.com/FRIKKern/fluid-editor/pull/2041))

**Tuesday 8 December.** 13 pull requests merged in Fluid Editor. Pasting and exporting preserve more of the original text, links and table cells. Page checks catch more link and accessibility problems, and forms and navigation handle more edge cases. [The full day](docs/news/2026-12-08.md)
- **Pasting and export:** Keep literal entities, preserve joined emoji when search titles are truncated, keep quoted CSV cells and link destinations intact, and align search highlights. ([#2024](https://github.com/FRIKKern/fluid-editor/pull/2024), [#2028](https://github.com/FRIKKern/fluid-editor/pull/2028), [#2023](https://github.com/FRIKKern/fluid-editor/pull/2023), [#2025](https://github.com/FRIKKern/fluid-editor/pull/2025))
- **Accessibility and navigation:** Flag blank image descriptions, handle pasted palette colors, restore footer toggle focus on redraw, and return focus to More when a menu link is activated from within the menu. ([#2026](https://github.com/FRIKKern/fluid-editor/pull/2026), [#2033](https://github.com/FRIKKern/fluid-editor/pull/2033), [#2035](https://github.com/FRIKKern/fluid-editor/pull/2035))
- **Forms and media:** Preserve localized decimals, validate calendar dates and handle pasted transcripts and copied time links. ([#2027](https://github.com/FRIKKern/fluid-editor/pull/2027), [#2034](https://github.com/FRIKKern/fluid-editor/pull/2034), [#2030](https://github.com/FRIKKern/fluid-editor/pull/2030))
<!-- news:end -->

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.

<p><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/park-dark.svg"><img src="docs/brand/park-light.svg" width="768" alt="Paris Champ-de-Mars park with the Eiffel Tower and fleur scroll"></picture></p>

## Barkpark family

The knitted letters and rose stitch come from the Barkpark brand kit.
[Barkpark](https://github.com/FRIKKern/barkpark) · [Agility Editor](https://github.com/FRIKKern/agility-editor) · [Portable Doc](https://github.com/FRIKKern/portable-doc)
