# Contributing

```
item in parity/items.json ─► trace on the oracle (if unknown) ─► branch + PR ─► checks green
        ▲                                                                          │
        └──── status + evidence in items.json ◄──── review by someone else ◄───────┘
```

## How we work

- **Milestones are issues.** Goal issue [#1](https://github.com/FRIKKern/fluid-editor/issues/1) holds M0–M6 as sub-issues. Label `status:in_progress` while one is underway; close it when its exit gate in [`docs/ROADMAP.md`](docs/ROADMAP.md) passes.
- **Items live in [`parity/items.json`](parity/items.json).** Statuses are `done`, `done-known-miss`, `partial`, `open` and `unknown`. Each item has one row. A done item names its evidence: a gate report, a trace file or a screenshot.
- **Acceptance.** [Journeys J01–J14](JOURNEYS.md) → [gates A–C](QUALITY.md#the-gates) → [oracle setup and evidence](#compare-with-squarespace). See [decisions](docs/decisions/) for scope.
- **One item per PR** where it fits. Name the item in the title: `G5: snap to other blocks' edges`.
- **Evidence on close:** what ran, where to see it, screenshots for anything visible. For journeys, follow the [sign-off rule](AGENTS.md#journey-sign-off).
- **Fixtures arrive only through the scripts.** Run `npm run capture` (sites in `fixtures/sites.txt`) or save the raw page in `fixtures/raw/<host>.html`, then `node scripts/extract-fixtures.mjs`. Capture names an inner page `<host>--<path>.html` and writes a `.json` beside each page with its URL and date; an inner page saved by hand needs that `.json` too, or its host is read as `<host>--<path>` ([`fixtures/README.md`](fixtures/README.md)).

## Before you push

Follow the [item loop](AGENTS.md#item-loop). For verified changes, update `parity/items.json` and run `npm run parity` to regenerate `docs/PARITY.md`. Run `npm run check` before every commit.

### README artwork

Run `npm run hero` after editing [the scene](scripts/generate-hero.mjs) or [the landscape](scripts/hero/lofoten.mjs). Open [the result](docs/images/hero.svg) in both themes and with reduced motion. Run `node scripts/check-readme.mjs` to verify the generated files and README links offline. The XML check needs Python 3 with its standard library. When a change moves the totals in the stored reports or items, update the README’s “Where we are” table alongside it.

## Compare with Squarespace

Observe the Squarespace trial (the oracle) as a [black box](docs/decisions/0001-black-box-oracle.md). Read [O1–O4](QUALITY.md#oracle-rules) before probing.

- [A new trial](QUALITY.md#a-new-trial) covers `FLUID_ORACLE_SITE` ([config](scripts/lib/oracle-site.mjs)), `ORACLE_SURFACE`, [headless access](scripts/oracle-headless.mjs) and [setup checks](scripts/oracle-setup-check.mjs).
- [oracle-capture.mjs](scripts/oracle-capture.mjs) stores answers in `parity/findings/<ID>.json`.

Compare the published block positions at five widths (Gate B). Replace the example ports with the headless Chrome ports for our editor and the oracle. The oracle demo page is built by `scripts/oracle-build.mjs`. Our published version is `app/page.html`. See the [demo page and preview frame decision](docs/decisions/0004-oracle-page-and-preview-frame.md).

```sh
node scripts/box-diff.mjs \
  --surface cdp:9222 \
  --oracle-frame cdp:9350 \
  --oracle-path /how-fluid-engine-works \
  --ours http://127.0.0.1:5178/page.html
```

Record one keyboard gesture on a probe page with a block to move. Set `ORACLE_SURFACE` to the oracle session and replace the example trace ID with an unused one. Leave the page through Exit Without Saving. See the [oracle rules](QUALITY.md#oracle-rules).

```sh
node scripts/oracle-record.mjs \
  --page 'Gestures Probe' --path /gestures-probe \
  --id T0099-key-down --journey J07 --keys ArrowDown
```

Replay the recorded gestures in our editor (Gate C). Use the editor's browser reference for `FLUID_SURFACE`.

```sh
FLUID_SURFACE=cdp:9222 node scripts/replay.mjs
```

The gap review lists missing controls, compares screenshots, and publishes a Barkpark paper. It clicks in edit mode on the demo page, so run it only when the lead asks. See the [demo rules](docs/decisions/0006-oracle-in-headless-chrome.md) and the [review workflow](QUALITY.md#finding-what-is-missing).

```sh
surface_exports=$(npm run -s surfaces) &&
  eval "$surface_exports" &&
  ORACLE_DEMO_WRITES=1 npm run review
```

## Capture layout fixtures

Fetch the listed public pages, then extract their layout CSS. See the [fixture guide](fixtures/README.md).

```sh
npm run capture && npm run fixtures
```

## Adding a check case

A case for `check-chrome`, `check-search`, `check-anim` or `check-chart` (all in `npm run check`) goes in a new file of its own, never at the end of the check, so two PRs that add cases never touch the same lines:

```js
// scripts/cases/chrome/md-contents.mjs: [[contents]] in a Markdown block
import { tocLevels } from '../../../app/src/md-contents.js';

export default ({ errors }) => {
  if (JSON.stringify(tocLevels('2-3')) !== '[2,3]') errors.push(`tocLevels('2-3'): ${JSON.stringify(tocLevels('2-3'))}`);
};
```

`check-search` hands its files `{ errors, query(ok, what) }` and `check-anim` and `check-chart` hand `{ is(what, ok) }`; [`scripts/lib/case-files.mjs`](scripts/lib/case-files.mjs) loads each folder in file-name order.

## After a merge

Run `gh run list --workflow browser-checks.yml --branch main`. A red job means main is red. Check for an open fix first. Only one person takes it.

`pr-browser-checks` selects `marks-check`, `standin-check` or `image-check` when its stored result changes. Files in `scripts/cases/marks/*.mjs` also select `marks-check`. Add Block placement changes in `editor.js` select all three plus `tiles-check`, which verifies the destination cell after a tile drag or a double-click. Row insertion geometry selects the first three. The always-on `chrome-check` covers drawn boxes and keyboard navigation. Edited checks get priority within the six extra jobs. The plan summary lists any that did not fit.

The `browser-checks` workflow runs the headless checks on main after every push, one job per check. A run that has started is never cancelled; pushes while it runs leave one run waiting, for main's newest commit, so main gets a Linux result every few hours and a macOS one at most every 6 h (below). The job summary gives the check's count in CI next to the count stored in `parity/`, and its log is attached. It never runs on, or blocks, a PR. A PR runs chrome-check and t11-check on Linux, and each check whose own script (or a module only it imports) the PR edits, up to 6 more jobs (`pr-browser-checks`, about 10 min a push for most): a red one holds the PR, so a row you add runs before it merges. chrome-check runs as 5 shard jobs (`chrome-check --shard 1-of-5 (ubuntu-24.04)` and so on, each a share of its parts, filled by time, as scrolling-check runs as 6 on main); the job named `chrome-check (ubuntu-24.04)` adds them up and is green only when every shard passed. A part of chrome-check starts where the check starts over anyway (`viewport`, `cleanStart`, `goto`), and each case file is a part of its own, so a case file needs nothing more. The plan job's summary says which ran and which stay on main (macOS-only checks, coverage-check, any over the 6). To run some by hand: `gh workflow run browser-checks -f checks=text-check,mid-check`.

macOS runners are scarce: the account has 5, shared by all its repos, and main's macOS jobs (mid-check, text-check `--full`, marks-font-check, code-font-check, standin-font-check) take about 80 min a run. They stay on macOS because on Linux each differs from its stored rows (Helvetica Neue widths, Mac keys, mid-check's touch cases). marks-check, code-check `--full` and standin-check run on Linux: there the rows that Helvetica Neue text places (5, 17 and 1) are named known misses, and marks-font-check, code-font-check and standin-font-check (the same scripts with `--fonts`, about 2, 6 and 1 min) score those rows in full on macos-15. For marks-font-check, that means the three parts containing the five rows. A PR that changes those rows stores both files: `-f checks=code-check,code-font-check`. A run starts them one at a time, so it holds at most one macOS runner. And they run:

- on main at most once every 6 hours. A push to main runs them only when no main run started them in the last 6 h, green or red. Otherwise the run's summary says "macOS skipped, last run <sha> <time>", with a link to that run, and names the macOS jobs red there. Linux jobs still run on every push. A red macOS job stays red until the next macOS run: to see a fix sooner, run the check by hand (`-f checks=mid-check`) or `-f force_macos=true`. A cancelled macOS job, or a last run that can't be read, means they run again on the next push;
- always on a push to main that merges a train (a `train/*` PR), on a tag, and on a run by hand with `-f force_macos=true`. Fluid has no release workflow yet: whoever ships a commit tags it, or runs `force_macos` on it, and waits for its macOS jobs to be green;
- on a train branch (`train/*`), for PRs batched to merge together: a run by hand there runs the macOS jobs too;
- on any other branch, for a check you name: `-f checks=mid-check` runs mid-check on macOS. A run by hand that names no check runs Linux only, and its plan summary names the macOS jobs it left out.

A PR never runs macOS jobs (`pr-browser-checks` is Linux only), and a new push to the PR cancels its run still going. A run by hand on a branch other than main is cancelled by a newer one with the same list of checks on that branch. On main nothing is cancelled. The required checks (`check`, `chrome-check (ubuntu-24.04)`, `t11-check (ubuntu-24.04)`) are unchanged.

A PR that adds or changes a check's rows (its script, a module only it imports, or a case in `scripts/cases/<dir>/`, such as `scripts/cases/chrome-check/*.mjs`) also stores that check's new result, or CI's `check` fails with "parity/chrome-check.json is unchanged". A local `npm run check` passes without it: the stored file comes from a hosted run, which main compares with. Run `gh workflow run browser-checks --ref <branch> -f checks=chrome-check`, download that run's "stitched chrome-check" artifact (its shards put back together in order by `scripts/stitch-shards.mjs`, the same file one full run writes; a check that runs as one job leaves "result <check> (<os>)" instead), and commit its `chrome-check.json` to `parity/` with a line "Stored chrome-check: <which rows changed and why>" (as in #2046). The failing message prints these commands with your branch filled in.

## Decisions

A decision gets its own page in `docs/decisions/NNNN-title.md`. A page is superseded by a new page, never edited.
