# Traces

One recorded gesture per file, `<id>.json`. The format and the Gate C comparison live in [`scripts/lib/trace.mjs`](../scripts/lib/trace.mjs).

| Step | Script |
|---|---|
| Record on the oracle: read, one gesture, read, undo, reload, check the saved layout came back | `scripts/oracle-record.mjs` |
| Replay in our editor and compare the end state | `scripts/replay.mjs`, writes `parity/gate-c.json` |

`npm run check` validates every trace and fails when there are none.

Two traces have `view`: T0010 and T0016. It holds the target block's top in the canvas window and the window size when the gesture began. Replay scrolls the target to the same height, so edge effects such as auto-scroll happen at the same distance. The other traces have no `view` and replay centres the target.

`traces/retired/` holds T0001-key-right.json, the first trace, recorded on the oracle's home page before the demo page was built. It is kept because `docs/PARITY.md` cites it as evidence (H6, R1, R2, Y1), and `npm run check` fails if a cited trace file is missing. Neither `scripts/replay.mjs` nor `scripts/check-traces.mjs` reads it: both read only the `.json` files directly in `traces/`.
