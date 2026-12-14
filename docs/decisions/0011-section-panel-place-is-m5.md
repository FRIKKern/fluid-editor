# 0011 Where the Edit Section panel sits belongs to M5, not to P3

Date: 2026-12-14 · Status: accepted (the owner's order, 2026-12-14)

```
P3 Section height settings and padding (M2 Renderer)
   ├─ the section: S, M, L, Custom, padding, Fill Screen, alignment, field, slider, undo ─► built, P3 done
   └─ the Edit Section panel's place on screen ─────────────────────────────────────────► U14 (M5), partial
         reopen top at frame 1145: -68 px at 225, -48 px at 130          (U9's neighbour: the panel itself)
         top after a typed height, closing past a height: named, not built
```

## Context

P3 was the last partial item in M2 Renderer, 27 of 28 done. Everything P3 reads on the section itself is built and checked: the height buttons, the padding, Custom height, Fill Screen, alignment, the field, the slider and undo (`npm run section-check`, `npm run marks-check`, Gate B).

What kept P3 partial was where the Edit Section panel sits on screen. The panel reopened after Escape at frame 1145 sits higher than the oracle's: ours 122 against 190 at 225 (-68 px), ours 455 against 503 at 130 (-48 px), dialog tops in `parity/section-check.json`. Both oracle runs read the same tops (`parity/findings/CAP-P3PANELTOP2.json`), so this is not an unsteady miss. Its size was judged too large for 0008 kind a. The panel's place after a typed height, and its closing past a height, are named and not built.

These are reads of the editor's panel, not of the section or the published page. The floating Edit Section panel is U9's subject, an M5 item.

## Decision

- The reads of where the Edit Section panel sits move from P3 to a new item, **U14** in M5 (Editor chrome), beside U9. Their findings, numbers and text move with them unchanged.
- **U14 is partial.** The frame-1145 misses are steady and too large for 0008 kind a, so U14 is not done-known-miss. It stays partial until the reopen rule matches them or the owner accepts them under 0008.
- **P3 is done.** Its evidence says where the panel's reads went and repeats both frame-1145 numbers.
- U9 stays done-known-miss with its two accepted misses. Its evidence points to U14.
- `scripts/section-check.mjs` still names both misses and still requires the dialog and the Custom Height field to stay unclipped in the window. Its comment and log now say they keep U14 partial.

Nothing is hidden or rounded away. The 1:1 count is the same: M2 goes from 27 of 28 to 28 of 28, and M5 gets one more partial item (23 of 25 to 23 of 26).

## Considered

- **Add the misses to U9's known misses.** Rejected: 0008 accepts only kinds a, b and c. These misses are steady, so not b. They were judged too large for a, and they don't need a Save, so not c.
- **Make U9 partial.** Rejected: U9's own reads are built, and its two accepted misses would have to leave `docs/KNOWN-MISSES.md`.
- **Keep P3 partial.** Rejected by the owner: the misses are about the editor's panel, not the renderer.
