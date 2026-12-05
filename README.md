[![Fluid editor roadmap: milestones M0 to M6, each with the reward it ships, its item count and its status on the board](docs/images/roadmap.svg)](docs/ROADMAP.md)

[![Parity: every item that has to match Fluid Engine, one cell each, done, partial, open or unknown](docs/images/parity.svg)](docs/PARITY.md)

## Vision

A grid editor that behaves like Squarespace Fluid Engine, 1:1. Same grid, same published CSS, same feel when you drag, resize and type. We copy behaviour by watching it, never by copying Squarespace code ([0001](docs/decisions/0001-black-box-oracle.md)).

"1:1" is a number here. A real Squarespace trial site is the oracle, and three gates compare against it: CSS round trip, block boxes at 5 widths, and recorded gestures replayed in both editors ([0002](docs/decisions/0002-three-gates.md)).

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
**Friday 4 December.** 56 pull requests merged: Wednesday's News just after 01:00 Oslo time, the other 55 between 13:58 and 22:46. A Social Links block can now be a Share bar, an Embed block plays a link to an Instagram, TikTok, X or Pinterest post, and 13 PRs let more menus, popovers and pickers be worked by keys alone. Seven PRs narrowed what a page's own words can do: raw HTML in a Markdown block can no longer lay a layer over the whole published page, and an opened page file with markup in an id is refused. 41 PR bodies say no test ran on the build Macs, so CI is their only proof. [The full day](docs/news/2026-12-04.md)
- **New on the page:** a Social Links block shares the page to X, Facebook, LinkedIn, email or a copied link; an Embed block plays Instagram, TikTok, X and Pinterest posts; Export Markdown keeps a '1984.' paragraph as words; Export Site keeps Page Not Found at 404.html and encodes accented page names; kr 1 250 000 is no longer a phone link ([#1803](https://github.com/FRIKKern/fluid-editor/pull/1803), [#1816](https://github.com/FRIKKern/fluid-editor/pull/1816), [#1810](https://github.com/FRIKKern/fluid-editor/pull/1810), [#1841](https://github.com/FRIKKern/fluid-editor/pull/1841), [#1827](https://github.com/FRIKKern/fluid-editor/pull/1827), [#1797](https://github.com/FRIKKern/fluid-editor/pull/1797))
- **By the keyboard alone:** the Notes list, the Button style menu, the List Marker menu, Site Styles packs, the Find bar's Look in, the block menu and a gradient's third colour answer keys; choice rows are one Tab stop moved by arrows; Escape gives the focus back where it came from ([#1802](https://github.com/FRIKKern/fluid-editor/pull/1802), [#1804](https://github.com/FRIKKern/fluid-editor/pull/1804), [#1814](https://github.com/FRIKKern/fluid-editor/pull/1814), [#1819](https://github.com/FRIKKern/fluid-editor/pull/1819), [#1824](https://github.com/FRIKKern/fluid-editor/pull/1824), [#1833](https://github.com/FRIKKern/fluid-editor/pull/1833), [#1862](https://github.com/FRIKKern/fluid-editor/pull/1862), [#1805](https://github.com/FRIKKern/fluid-editor/pull/1805), [#1796](https://github.com/FRIKKern/fluid-editor/pull/1796), [#1801](https://github.com/FRIKKern/fluid-editor/pull/1801))
- **Raw HTML and opened files:** raw HTML in Markdown keeps no style, handler, live role, page id or oversize width; a calendar link's text cannot add to the .ics file; an opened page or styles file with markup in a value is refused ([#1798](https://github.com/FRIKKern/fluid-editor/pull/1798), [#1857](https://github.com/FRIKKern/fluid-editor/pull/1857), [#1807](https://github.com/FRIKKern/fluid-editor/pull/1807), [#1829](https://github.com/FRIKKern/fluid-editor/pull/1829), [#1800](https://github.com/FRIKKern/fluid-editor/pull/1800), [#1820](https://github.com/FRIKKern/fluid-editor/pull/1820), [#1806](https://github.com/FRIKKern/fluid-editor/pull/1806))

**Wednesday 2 December.** 94 pull requests merged, all between 00:01 and 09:25 Oslo time, and no commit went straight to main. 54 are titled feature: Cmd+K opens a Find an action box, Cmd+. hides the editor around the page, Save asks first when another tab saved the page, and Export Site writes a search index. 13 PRs add chrome-check rows, most of them working the editor by the keyboard alone, several replaying the oracle's recorded traces. Seven PRs mended browser checks that were red on main and found real bugs on the way, among them Chrome on a Mac being taken for Windows. [The full day](docs/news/2026-12-02.md)
- **Features of our own:** 54 PRs titled feature, among them Find an action on Cmd+K, a Focus view on Cmd+., a question before one tab saves over another's work, a search index in Export Site, Check your answers at the end of a stepped form, and Copy as Markdown or HTML ([#1699](https://github.com/FRIKKern/fluid-editor/pull/1699), [#1698](https://github.com/FRIKKern/fluid-editor/pull/1698), [#1760](https://github.com/FRIKKern/fluid-editor/pull/1760), [#1733](https://github.com/FRIKKern/fluid-editor/pull/1733), [#1666](https://github.com/FRIKKern/fluid-editor/pull/1666), [#1703](https://github.com/FRIKKern/fluid-editor/pull/1703))
- **By the keyboard alone:** recorded moves, drags, resizes and toolbar presses replayed by keys end where the oracle's did; a block reached by Tab shows its hover ring and name; a screen reader hears which blocks are selected; Preview and the published page are compared box by box ([#1778](https://github.com/FRIKKern/fluid-editor/pull/1778), [#1787](https://github.com/FRIKKern/fluid-editor/pull/1787), [#1790](https://github.com/FRIKKern/fluid-editor/pull/1790), [#1785](https://github.com/FRIKKern/fluid-editor/pull/1785), [#1765](https://github.com/FRIKKern/fluid-editor/pull/1765), [#1769](https://github.com/FRIKKern/fluid-editor/pull/1769), [#1762](https://github.com/FRIKKern/fluid-editor/pull/1762), [#1764](https://github.com/FRIKKern/fluid-editor/pull/1764))
- **Red checks on main mended:** code-check, mid-check, text-check, standin-check and three others; product bugs found on the way: a Mac in Chrome taken for Windows, Go to line, Undo reselecting a Text; an hourly full run was added and taken out the same night ([#1781](https://github.com/FRIKKern/fluid-editor/pull/1781), [#1783](https://github.com/FRIKKern/fluid-editor/pull/1783), [#1782](https://github.com/FRIKKern/fluid-editor/pull/1782), [#1780](https://github.com/FRIKKern/fluid-editor/pull/1780), [#1695](https://github.com/FRIKKern/fluid-editor/pull/1695), [#1696](https://github.com/FRIKKern/fluid-editor/pull/1696), [#1645](https://github.com/FRIKKern/fluid-editor/pull/1645), [#1774](https://github.com/FRIKKern/fluid-editor/pull/1774))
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
npm run check      # 32 plain-Node guards: render, design, items, traces, claims, docs and more
npm run status     # progress per milestone and area
npm run capture && npm run fixtures   # grow the corpus politely, then extract CSS
node scripts/box-diff.mjs --surface cdp:<ours> --oracle-frame cdp:<oracle> --oracle-path /how-fluid-engine-works --ours http://127.0.0.1:<port>/page.html   # Gate B, headless Chrome
node scripts/oracle-record.mjs --page <title> --path <path> --id T0002-… --journey J07 --keys ArrowDown   # H6, on an oracle page that is not the demo
FLUID_SURFACE=<ref> node scripts/replay.mjs   # Gate C: replay every trace in our editor
eval "$(npm run -s surfaces)"; ORACLE_DEMO_WRITES=1 npm run review   # gap inventory, pixel diff, Barkpark paper; demo clicks, only when the lead asks (0006)
```

The oracle is a Squarespace trial site, set by `FLUID_ORACLE_SITE` and driven through cmux. A new trial follows [QUALITY.md, "A new trial"](QUALITY.md#a-new-trial). Its page "How Fluid Engine works" is built by `scripts/oracle-build.mjs` ([0004](docs/decisions/0004-oracle-page-and-preview-frame.md)). `app/page.html` is our published version of it.
