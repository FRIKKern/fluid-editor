[![Fluid editor roadmap: milestones M0 to M6, each with the reward it ships, its item count and its status on the board](docs/images/roadmap.svg)](docs/ROADMAP.md)
[![Parity: every item that has to match Fluid Engine, one cell each, done, partial, open or unknown](docs/images/parity.svg)](docs/PARITY.md)

## Vision

A grid editor that behaves like Squarespace Fluid Engine, 1:1. Same grid, same published CSS, same feel when you drag, resize and type. We copy behaviour by watching it, never by copying Squarespace code ([0001](docs/decisions/0001-black-box-oracle.md)). "1:1" is a number here. A real Squarespace trial site is the oracle, and three gates compare against it: CSS round trip, block boxes at 5 widths, and recorded gestures replayed in both editors ([0002](docs/decisions/0002-three-gates.md)).

![The editor during a drag: the grid shows, a dashed outline marks where the block was, the blue area shows where it will land](docs/images/editor/drag-desktop.png)

## What we get

| Reward | Milestone |
|---|---|
| 1:1 becomes a number we can watch go up | M0 |
| The demo page exists on real Squarespace to compare against | M1 |
| Published pages match the oracle at every width | M2 |
| Nothing left to guess: every unknown has a recorded answer | M3 |
| Drag, resize and type feel the same | M4 |
| It looks like the real editor, with every block type | M5 |
| Save, publish and keyboard use are ready for real work | M6 |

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

## Where things live (one fact, one home)

| What | Where |
|---|---|
| Milestones | [`docs/ROADMAP.md`](docs/ROADMAP.md) |
| Every item and its status, with evidence | [`parity/items.json`](parity/items.json), listed in [`docs/PARITY.md`](docs/PARITY.md) |
| Status of milestones, who does what | Goal issue [#1](https://github.com/FRIKKern/fluid-editor/issues/1) and its sub-issues. Never in docs |
| The journeys (the spec of "works") | [`JOURNEYS.md`](JOURNEYS.md) |
| The quality bar and the gates | [`QUALITY.md`](QUALITY.md) |
| Captured oracle CSS, stamped | [`fixtures/`](fixtures/README.md) |
| Gate results; what the corpus covers | [`parity/`](parity/): `gate-a.json`, `gate-b.json`, `gate-c.json`, `corpus.json` |
| Recorded oracle gestures | [`traces/`](traces/README.md) |
| What the oracle shows that ours does not | `docs/MISSING.md`, from `npm run review` ([QUALITY.md](QUALITY.md#finding-what-is-missing)) |
| How we work | [`CONTRIBUTING.md`](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md) |
| Decisions | [`docs/decisions/`](docs/decisions/), one page each |

## Layout

```
app/          the editor: index.html shell, site.html canvas, src/ renderer + editor
              page.html published page (Exit, Gate B); help-markdown.html, help-embed.html help pages
docs/         roadmap, parity list, decisions, news
fixtures/     oracle CSS per section (css/, index.json); raw pages stay local
parity/       items.json (one home for item status), gate results
scripts/      gates, generators for the pictures, doc checks
traces/       recorded oracle gestures, replayed by Gate C
```

## Run it

```sh
npm run dev        # the editor on http://127.0.0.1:5178
npm run check      # 35 plain-Node guards: render, design, items, traces, claims, docs and more
npm run status     # progress per milestone and area
npm run capture && npm run fixtures   # grow the corpus politely, then extract CSS
node scripts/box-diff.mjs --surface cdp:<ours> --oracle-frame cdp:<oracle> --oracle-path /how-fluid-engine-works --ours http://127.0.0.1:<port>/page.html   # Gate B, headless Chrome
node scripts/oracle-record.mjs --page <title> --path <path> --id T0002-… --journey J07 --keys ArrowDown   # H6, on an oracle page that is not the demo
FLUID_SURFACE=<ref> node scripts/replay.mjs   # Gate C: replay every trace in our editor
eval "$(npm run -s surfaces)"; ORACLE_DEMO_WRITES=1 npm run review   # gap inventory, pixel diff, Barkpark paper; demo clicks, only when the lead asks (0006)
```

The oracle is a Squarespace trial site, set by `FLUID_ORACLE_SITE` and driven through cmux. A new trial follows [QUALITY.md, "A new trial"](QUALITY.md#a-new-trial). Its page "How Fluid Engine works" is built by `scripts/oracle-build.mjs` ([0004](docs/decisions/0004-oracle-page-and-preview-frame.md)). `app/page.html` is our published version of it.

## Licence
Our code and docs are under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Not covered, and owned by their respective owners: what we recorded from Squarespace's editor and from public Squarespace sites, kept only for testing. That is `parity/findings/` (captures of the editor's UI and behaviour), `fixtures/css/`, `fixtures/sites.txt`, `fixtures/index.json` and `fixtures/design.json` (CSS captured from public sites, its index and the design rules read from those pages), and the imported oracle pages and gestures with Squarespace ids and HTML: `fixtures/oracle/`, `app/src/demo-data.js`, `app/src/pages/` and `traces/`.
