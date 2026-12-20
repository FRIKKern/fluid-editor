# Proposal for inserting into a saved phone layout

A desktop menu insert can split a row that the author arranged as two columns on the phone. The existing landing rule picks a slot by block size and moves every block after that slot down by the new block’s height. A lock on a desktop block does not change this rule.

## Proposed behavior

For a saved or manually arranged phone grid, keep every existing phone area fixed. After a selection, find the first full-width gap below the selected blocks that fits the new block. If no gap fits, or there is no selection, append below the last occupied row. Grow the section only as far as needed.

For example, keep the two text blocks at `1/2/4/6` and `1/6/4/10`. Appending a six-row Image would put it at `4/2/10/10`. The second text block would stay beside the first. The draft’s [phone order cases](../scripts/cases/chrome/phone-reading-order.mjs) cover that append and a subsequent desktop nudge.

## Compatibility questions

- How should an unmarked saved section that looks like an automatic stack be classified?
- Should a section stopped by an overlap keep its captured slot rule even if a gap fits?

Compare phone areas and follow state after insertion, typing, resizing and reopening. Include each lock position, gaps just above and below the required height, and layouts stopped by a hand move or overlap. Keep explicit cell and box placements, drops, paste, replay and phone-view edits on their existing paths. Review recorded order and equal-layer paint behavior before adopting this proposal.
