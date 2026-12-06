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
**Saturday 5 December.** 22 pull requests merged, between 12:43 and 22:39 Oslo time. HTML written by a page's author no longer runs script with the editor's origin: the canvas holds it inert, and Exit and Preview Export draw the page in a sealed frame. The oracle (Squarespace's real editor, which we copy by watching) moved to a new trial site that read back with no differences, five PRs read it, and eight more turned those reads into a rule, a menu change, predictions or check rows. Three PRs mended browser checks that had gone red on main after Friday's changes; 14 PR bodies say no test suite ran before merge, so CI is their proof. [The full day](docs/news/2026-12-05.md)
- **Author HTML sealed:** on the canvas, HTML Code, Embed code, a Video's embed, a text block and a form's Post-Submit HTML are held inert with scripts and handlers removed, and the canvas follows no link or form; Exit and Preview Export draw the page at an opaque origin; the published page and exports keep the HTML as written ([#1868](https://github.com/FRIKKern/fluid-editor/pull/1868), [#1883](https://github.com/FRIKKern/fluid-editor/pull/1883))
- **Read on the oracle:** a new trial site read back with no differences from the stored bases; a Text that falls on widening lifts unshared blocks in its old rows by the fall; View Layouts turns on, faded, for Accordion + Image and Scrolling + Text; a group scrolled partly out stays selected until every member is above ([#1870](https://github.com/FRIKKern/fluid-editor/pull/1870), [#1877](https://github.com/FRIKKern/fluid-editor/pull/1877), [#1876](https://github.com/FRIKKern/fluid-editor/pull/1876), [#1885](https://github.com/FRIKKern/fluid-editor/pull/1885), [#1871](https://github.com/FRIKKern/fluid-editor/pull/1871), [#1874](https://github.com/FRIKKern/fluid-editor/pull/1874), [#1875](https://github.com/FRIKKern/fluid-editor/pull/1875))
- **Red checks mended:** a form message keeps its highlight and Paragraph 1 and 3; a pack picked in a key-opened Site Styles popover stays on the canvas; J14 reaches Mobile View by the Device group's arrows ([#1866](https://github.com/FRIKKern/fluid-editor/pull/1866), [#1865](https://github.com/FRIKKern/fluid-editor/pull/1865), [#1867](https://github.com/FRIKKern/fluid-editor/pull/1867))

**Friday 4 December.** 56 pull requests merged: Wednesday's News just after 01:00 Oslo time, the other 55 between 13:58 and 22:46. A Social Links block can now be a Share bar, an Embed block plays a link to an Instagram, TikTok, X or Pinterest post, and 13 PRs let more menus, popovers and pickers be worked by keys alone. Seven PRs narrowed what a page's own words can do: raw HTML in a Markdown block can no longer lay a layer over the whole published page, and an opened page file with markup in an id is refused. 41 PR bodies say no test ran on the build Macs, so CI is their only proof. [The full day](docs/news/2026-12-04.md)
- **New on the page:** a Social Links block shares the page to X, Facebook, LinkedIn, email or a copied link; an Embed block plays Instagram, TikTok, X and Pinterest posts; Export Markdown keeps a '1984.' paragraph as words; Export Site keeps Page Not Found at 404.html and encodes accented page names; kr 1 250 000 is no longer a phone link ([#1803](https://github.com/FRIKKern/fluid-editor/pull/1803), [#1816](https://github.com/FRIKKern/fluid-editor/pull/1816), [#1810](https://github.com/FRIKKern/fluid-editor/pull/1810), [#1841](https://github.com/FRIKKern/fluid-editor/pull/1841), [#1827](https://github.com/FRIKKern/fluid-editor/pull/1827), [#1797](https://github.com/FRIKKern/fluid-editor/pull/1797))
- **By the keyboard alone:** the Notes list, the Button style menu, the List Marker menu, Site Styles packs, the Find bar's Look in, the block menu and a gradient's third colour answer keys; choice rows are one Tab stop moved by arrows; Escape gives the focus back where it came from ([#1802](https://github.com/FRIKKern/fluid-editor/pull/1802), [#1804](https://github.com/FRIKKern/fluid-editor/pull/1804), [#1814](https://github.com/FRIKKern/fluid-editor/pull/1814), [#1819](https://github.com/FRIKKern/fluid-editor/pull/1819), [#1824](https://github.com/FRIKKern/fluid-editor/pull/1824), [#1833](https://github.com/FRIKKern/fluid-editor/pull/1833), [#1862](https://github.com/FRIKKern/fluid-editor/pull/1862), [#1805](https://github.com/FRIKKern/fluid-editor/pull/1805), [#1796](https://github.com/FRIKKern/fluid-editor/pull/1796), [#1801](https://github.com/FRIKKern/fluid-editor/pull/1801))
- **Raw HTML and opened files:** raw HTML in Markdown keeps no style, handler, live role, page id or oversize width; a calendar link's text cannot add to the .ics file; an opened page or styles file with markup in a value is refused ([#1798](https://github.com/FRIKKern/fluid-editor/pull/1798), [#1857](https://github.com/FRIKKern/fluid-editor/pull/1857), [#1807](https://github.com/FRIKKern/fluid-editor/pull/1807), [#1829](https://github.com/FRIKKern/fluid-editor/pull/1829), [#1800](https://github.com/FRIKKern/fluid-editor/pull/1800), [#1820](https://github.com/FRIKKern/fluid-editor/pull/1820), [#1806](https://github.com/FRIKKern/fluid-editor/pull/1806))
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
npm run check      # 34 plain-Node guards: render, design, items, traces, claims, docs and more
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
