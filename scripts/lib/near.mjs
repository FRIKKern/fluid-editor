// Two boxes (or any number lists) match when every value is within t px.
export const near = (a, b, t = 1.5) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
