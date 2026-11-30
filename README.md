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
**Saturday 28 November.** 31 pull requests merged, one of them the News for Friday. On the desktop, a one-step Wave Intensity fall on a Scrolling block now moves its foot up by the line's fall, whether the block was made taller by hand or is as added, and a Cmd+Z that takes back a fall or a growth gives the oracle's rows. The block panel's and Edit Section's tabs now take ArrowRight and ArrowLeft, keep the focus on a pressed tab, and make only the open tab a Tab stop. scrolling-check grew from 1,357 to 1,705 rows and got 120 minutes after it ran out at 1,661, and row-check now fails a drop that starts more than two oracle frames late. [The full day](docs/news/2026-11-28.md)
- **The Scrolling block's foot:** a one-step desktop fall moves the foot by the line's fall; in the phone view blocks follow a landing block; Cmd+Z of a fall or a growth refits ([#833](https://github.com/FRIKKern/fluid-editor/pull/833), [#845](https://github.com/FRIKKern/fluid-editor/pull/845), [#840](https://github.com/FRIKKern/fluid-editor/pull/840), [#854](https://github.com/FRIKKern/fluid-editor/pull/854), [#858](https://github.com/FRIKKern/fluid-editor/pull/858))
- **Panel tabs and keys:** arrow keys go round the block panel's and Edit Section's tabs, a press keeps the focus, only the open tab is a Tab stop ([#834](https://github.com/FRIKKern/fluid-editor/pull/834), [#846](https://github.com/FRIKKern/fluid-editor/pull/846), [#851](https://github.com/FRIKKern/fluid-editor/pull/851), [#855](https://github.com/FRIKKern/fluid-editor/pull/855))
- **Checks:** scrolling-check 1,357 to 1,705 rows and 120 minutes; block-design-check 125 to 179; row-check times each start to the frame ([#831](https://github.com/FRIKKern/fluid-editor/pull/831), [#849](https://github.com/FRIKKern/fluid-editor/pull/849), [#856](https://github.com/FRIKKern/fluid-editor/pull/856))

**Friday 27 November.** 19 pull requests merged, one of them the News for Thursday. A Wave Intensity drag on a Scrolling block now acts as the oracle's while it is held: the phone view shows the fall rows, Cmd+Z takes back the drag so far, a change the range fires mid-drag takes no step, and arrow keys keep the range's focus through Cmd+Z. On the desktop, the blocks around a Scrolling block follow its foot on a growth or a fall as the oracle's do, a fall to 0 included. scrolling-check grew from 898 to 1,357 rows, and three checks stopped going red on a busy machine or a blocked package source. [The full day](docs/news/2026-11-27.md)
- **Holding a Wave drag:** the phone shows the fall rows; Cmd+Z takes back the drag so far; a mid-drag change takes no step; keys keep the focus through Cmd+Z ([#809](https://github.com/FRIKKern/fluid-editor/pull/809), [#810](https://github.com/FRIKKern/fluid-editor/pull/810), [#814](https://github.com/FRIKKern/fluid-editor/pull/814), [#818](https://github.com/FRIKKern/fluid-editor/pull/818))
- **Blocks around the foot:** a growth moves every block below; a fall leaves a block that starts on or above the new foot; a fall to 0 moves the rest by the landing block's move ([#811](https://github.com/FRIKKern/fluid-editor/pull/811), [#821](https://github.com/FRIKKern/fluid-editor/pull/821), [#823](https://github.com/FRIKKern/fluid-editor/pull/823), [#827](https://github.com/FRIKKern/fluid-editor/pull/827))
- **Checks:** scrolling-check 898 to 1,357 rows; a drag is one call; row-check's frames start at the move; a blocked package source no longer fails setup ([#819](https://github.com/FRIKKern/fluid-editor/pull/819), [#825](https://github.com/FRIKKern/fluid-editor/pull/825), [#817](https://github.com/FRIKKern/fluid-editor/pull/817))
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
