# AGENTS.md

Lead with a picture, then the fewest words that carry the point.

[Task map](CONTRIBUTING.md#how-we-work) → milestones, decisions and oracle setup.

## Item loop

1. Take the next open item in [PARITY](docs/PARITY.md) for the current milestone. Work on a branch. Keep the main checkout on `main`.
2. For unknown behaviour, record and store a permitted oracle trace before building (O1).
3. Run the item’s check. For Social Links, `npm run t11-check` compares the local editor with stored reads.
4. Update status and evidence in `parity/items.json` only for verified changes. Keep `outOfScope` rulings ([0005](docs/decisions/0005-out-of-scope.md)). Run `npm run parity`.
5. Run `npm run check` before every commit. Prefix the commit message with the item ID (`X6: handles per block type`).
6. [After merge](CONTRIBUTING.md#after-a-merge) run `gh run list --workflow browser-checks.yml --branch main`. A red job means red main. Check for an open fix first, then assign one fixer.

## Journey sign-off

- Match [JOURNEYS.md](JOURNEYS.md) to [QUALITY.md](QUALITY.md#the-gates). Gate B covers J02 (demo boxes at all five widths) and J13 (publish matches preview). Attach the report.
- Builders cannot sign off their own work. An independent reviewer must sign off in an issue comment naming the commit SHA.

## Boundaries

- [O1](QUALITY.md#oracle-rules) — Never press Save on the trial unless the milestone or new-trial step explicitly requires it.
- Never probe Social Links Add, Display Social Icon or Delete (O1). They write site-wide without Save. Exit Without Saving cannot undo them. Keep the local list in the browser. No live writes.
- O2 — Observe Squarespace as a black box. Never copy code or assets.
- O3 — Commit only extracted fixture CSS data. Keep raw pages in ignored `fixtures/raw/`.
- O4 — Record gate-breaking oracle changes as findings and recapture.
- Supersede decisions with a new page. Never edit them. Report unrun checks as unrun. Empty checks fail.
- No secrets in prompts, files or output. Ask before pushing or doing anything destructive.
