# Contributing

```
item in parity/items.json ─► trace on the oracle (if unknown) ─► branch + PR ─► checks green
        ▲                                                                          │
        └──── status + evidence in items.json ◄──── review by someone else ◄───────┘
```

## How we work

- **Milestones are issues.** Goal issue [#1](https://github.com/FRIKKern/fluid-editor/issues/1) holds M0–M6 as sub-issues. Label `status:in_progress` while one is underway; close it when its exit gate in [`docs/ROADMAP.md`](docs/ROADMAP.md) passes.
- **Items live in [`parity/items.json`](parity/items.json).** Statuses are `done`, `partial`, `open` and `unknown`. A done item names its evidence: a gate report, a trace file or a screenshot.
- **One item per PR** where it fits. Name the item in the title: `G5: snap to other blocks' edges`.
- **Evidence on close:** what ran, where to see it, screenshots for anything visible.
- **Fixtures arrive only through the scripts.** Run `npm run capture` (sites in `fixtures/sites.txt`) or save the raw page in `fixtures/raw/<host>.html`, then `node scripts/extract-fixtures.mjs`. Capture names an inner page `<host>--<path>.html` and writes a `.json` beside each page with its URL and date; an inner page saved by hand needs that `.json` too, or its host is read as `<host>--<path>` ([`fixtures/README.md`](fixtures/README.md)).

## Before you push

```sh
npm run check
```

## Adding a check case

A case for `check-chrome`, `check-search` or `check-anim` (all in `npm run check`) goes in a new file of its own, never at the end of the check, so two PRs that add cases never touch the same lines:

```js
// scripts/cases/chrome/md-contents.mjs: [[contents]] in a Markdown block
import { tocLevels } from '../../../app/src/md-contents.js';

export default ({ errors }) => {
  if (JSON.stringify(tocLevels('2-3')) !== '[2,3]') errors.push(`tocLevels('2-3'): ${JSON.stringify(tocLevels('2-3'))}`);
};
```

`check-search` hands its files `{ errors, query(ok, what) }` and `check-anim` hands `{ is(what, ok) }`; [`scripts/lib/case-files.mjs`](scripts/lib/case-files.mjs) loads each folder in file-name order.

## After a merge

The `browser-checks` workflow runs the headless checks on main after every push, one job per check, and every hour at :35 on main's head in a queue of its own that pushes never cancel, so main always has a recent full result (the hourly run skips a commit that already has one). A red job means main is red: its summary gives the check's count in CI next to the count stored in `parity/`, and its log is attached. It never runs on, or blocks, a PR. A PR runs chrome-check and t11-check on Linux, and each check whose own script (or a module only it imports) the PR edits, up to 6 more jobs (`pr-browser-checks`, about 10 min a push for most): a red one holds the PR, so a row you add runs before it merges. The plan job's summary says which ran and which stay on main (macOS-only checks, coverage-check, any over the 6). To run some by hand: `gh workflow run browser-checks -f checks=text-check,mid-check`.

## Decisions

A decision gets its own page in `docs/decisions/NNNN-title.md`. A page is superseded by a new page, never edited.
