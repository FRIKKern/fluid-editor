// A Text block's fourth column and its Balance (ours, not read on the oracle). Four columns drop to two below 900 px and,
// as every count does, to one under 640 px, so a phone never gets four thin columns. Balance on (the start) shares the words
// out so the columns end level; off, each column fills to the block's height before the next begins.
export const MORE_COLS = [4];
export const NARROW = 900, PHONE = 640;
// The columns drawn at a page width.
export const colsAt = (count, width) => (width < PHONE ? 1 : count > 3 && width < NARROW ? 2 : count);
export const fillCss = (balance) => (balance ? 'column-fill: balance;' : 'column-fill: auto; height: 100%;');
