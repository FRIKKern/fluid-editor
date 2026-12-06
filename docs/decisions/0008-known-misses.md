# 0008 Done with known misses

Date: 2026-12-06 · Status: accepted (the lead's ruling, 2026-12-06)

```
item ── every in-scope read built ──────────────────────────────► done
     └─ built, except named misses that are (a), (b) or (c) ─────► done-known-miss ─► docs/KNOWN-MISSES.md
          each with what, size, kind, read                              (the owner can veto any row)
```

## Context

On 2026-11-30, 108 of 118 items were done, and the count did not move for a week, although hundreds of changes merged. The 10 partial items (P3, T12, T15, X2, X8, R2, U9, U10, Y2, A2) are almost wholly built. What keeps each one partial is a handful of named misses. In those cases a rule was predicted first, refit to the limit and frozen, or the oracle reads differently run to run, or the read needs a Save. Builders can't close any of these, so the items stay partial forever, and the number hides how much of the work is finished. 0005 covers parts we may not measure. These are parts we measured and could not explain.

## Decision

An item has the status `done-known-miss` when every in-scope read is built, except named misses of these kinds:

- **(a) Frozen.** A rule was predicted first, refit to the limit and still misses. Accepted only when the miss is small and measured: its size is stated as a number with its unit (px, ms, s, rows, columns, degrees, %, or a count: cases, reads, steps, blocks, "N of M"). A miss a user would notice in normal editing does not qualify, and its item stays partial. That means a visible jump, a wrong layout at a Gate B width, or lost content.
- **(b) Unsteady.** The oracle reads differently across reads of the same steps.
- **(c) Unreadable.** Reading it needs a Save, a demo-page write or an outside account (O1, 0006).

Each accepted miss is a `knownMisses` entry on the item: `what`, `size`, `kind` (a, b or c), `read` (the finding or trace that shows it) and, when a JSON known list names it, `key` (that entry, word for word).

The 1:1 goal stays visible. Every count says both numbers, for example "116/118 (4 with known misses)": parity.svg, docs/PARITY.md, the roadmap, `npm run status` and every report. `docs/KNOWN-MISSES.md` is generated from the JSON and lists every accepted miss with its size and its read. The owner can veto any row, and a vetoed row puts its item back to partial.

`npm run check` (check-items) fails when:

- a done-known-miss item has no miss list;
- a miss has no measured size, no kind, or a read that doesn't exist;
- a JSON known list (`parity/neworder-known.json`) names a miss that no item cites;
- a `key` names no entry in a known list.

An entry is cited by an item's `key`, or by the evidence of an item that is not done-known-miss naming the entry's read. A done-known-miss item's evidence doesn't count, so once its item is done-known-miss, each of its entries needs a `key`.

## Considered

- **Rule each item on its own, as on 2026-12-05.** That works, but it is slow, and the bar stays implicit.
- **Count them as plain done.** Rejected: it lowers 1:1 quietly.
- **Put them under 0005.** Rejected: 0005 is for parts we may not measure, and these are measured.
