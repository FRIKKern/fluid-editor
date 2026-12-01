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
**Monday 30 November.** 28 pull requests merged, and most of the day's other work went straight to main as direct commits. A block panel's Stroke, Thickness, Padding and Corner choices are now one Tab stop each, moved by the arrow keys, and the Blend Mode list opens, closes and hands back the focus by keyboard as the oracle's does. On a desktop Wave Intensity fall, a block that stays now holds back the blocks under the foot only when the fall would take one into it. Direct commits made the published page play animations, run a code block's script, open the demo's other pages and hold a form with a required field empty, and scrolling-check grew from 1,795 to 1,903 rows, its stored total now taken from hosted runs. [The full day](docs/news/2026-11-30.md)
- **The block panel by keyboard:** Stroke, Thickness, Padding and Corner are one Tab stop moved by the arrows; the Blend Mode list opens, closes and gives the focus back as the oracle's; arrows on the panel move nothing ([#890](https://github.com/FRIKKern/fluid-editor/pull/890), [#892](https://github.com/FRIKKern/fluid-editor/pull/892), [#899](https://github.com/FRIKKern/fluid-editor/pull/899), [#900](https://github.com/FRIKKern/fluid-editor/pull/900), [#884](https://github.com/FRIKKern/fluid-editor/pull/884), [#888](https://github.com/FRIKKern/fluid-editor/pull/888), [#896](https://github.com/FRIKKern/fluid-editor/pull/896), [#882](https://github.com/FRIKKern/fluid-editor/pull/882))
- **Blocks under a falling foot:** a block that stays holds the followers back only when the fall would take one into it, decided once from the foot's own fall ([#883](https://github.com/FRIKKern/fluid-editor/pull/883), [#891](https://github.com/FRIKKern/fluid-editor/pull/891), [#898](https://github.com/FRIKKern/fluid-editor/pull/898), [#904](https://github.com/FRIKKern/fluid-editor/pull/904), [#909](https://github.com/FRIKKern/fluid-editor/pull/909))
- **Checks:** scrolling-check 1,795 to 1,903 rows, its biggest part split in two and its total stitched from hosted runs; block-design-check 250 to 306 ([#897](https://github.com/FRIKKern/fluid-editor/pull/897), [#902](https://github.com/FRIKKern/fluid-editor/pull/902), [#907](https://github.com/FRIKKern/fluid-editor/pull/907), [#895](https://github.com/FRIKKern/fluid-editor/pull/895), [#880](https://github.com/FRIKKern/fluid-editor/pull/880))

**Saturday 28 November.** 31 pull requests merged, one of them the News for Friday. On the desktop, a one-step Wave Intensity fall on a Scrolling block now moves its foot up by the line's fall, whether the block was made taller by hand or is as added, and a Cmd+Z that takes back a fall or a growth gives the oracle's rows. The block panel's and Edit Section's tabs now take ArrowRight and ArrowLeft, keep the focus on a pressed tab, and make only the open tab a Tab stop. scrolling-check grew from 1,357 to 1,705 rows and got 120 minutes after it ran out at 1,661, and row-check now fails a drop that starts more than two oracle frames late. [The full day](docs/news/2026-11-28.md)
- **The Scrolling block's foot:** a one-step desktop fall moves the foot by the line's fall; in the phone view blocks follow a landing block; Cmd+Z of a fall or a growth refits ([#833](https://github.com/FRIKKern/fluid-editor/pull/833), [#845](https://github.com/FRIKKern/fluid-editor/pull/845), [#840](https://github.com/FRIKKern/fluid-editor/pull/840), [#854](https://github.com/FRIKKern/fluid-editor/pull/854), [#858](https://github.com/FRIKKern/fluid-editor/pull/858))
- **Panel tabs and keys:** arrow keys go round the block panel's and Edit Section's tabs, a press keeps the focus, only the open tab is a Tab stop ([#834](https://github.com/FRIKKern/fluid-editor/pull/834), [#846](https://github.com/FRIKKern/fluid-editor/pull/846), [#851](https://github.com/FRIKKern/fluid-editor/pull/851), [#855](https://github.com/FRIKKern/fluid-editor/pull/855))
- **Checks:** scrolling-check 1,357 to 1,705 rows and 120 minutes; block-design-check 125 to 179; row-check times each start to the frame ([#831](https://github.com/FRIKKern/fluid-editor/pull/831), [#849](https://github.com/FRIKKern/fluid-editor/pull/849), [#856](https://github.com/FRIKKern/fluid-editor/pull/856))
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
npm run check      # 28 plain-Node guards: render, design, items, traces, claims, docs and more
npm run status     # progress per milestone and area
npm run capture && npm run fixtures   # grow the corpus politely, then extract CSS
node scripts/box-diff.mjs --surface cdp:<ours> --oracle-frame cdp:<oracle> --oracle-path /how-fluid-engine-works --ours http://127.0.0.1:<port>/page.html   # Gate B, headless Chrome
node scripts/oracle-record.mjs --page <title> --path <path> --id T0002-… --journey J07 --keys ArrowDown   # H6, on an oracle page that is not the demo
FLUID_SURFACE=<ref> node scripts/replay.mjs   # Gate C: replay every trace in our editor
eval "$(npm run -s surfaces)"; ORACLE_DEMO_WRITES=1 npm run review   # gap inventory, pixel diff, Barkpark paper; demo clicks, only when the lead asks (0006)
```

The oracle is a Squarespace trial site, set by `FLUID_ORACLE_SITE` and driven through cmux. A new trial follows [QUALITY.md, "A new trial"](QUALITY.md#a-new-trial). Its page "How Fluid Engine works" is built by `scripts/oracle-build.mjs` ([0004](docs/decisions/0004-oracle-page-and-preview-frame.md)). `app/page.html` is our published version of it.
