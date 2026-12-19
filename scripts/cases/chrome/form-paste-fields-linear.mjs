// scripts/cases/chrome/form-paste-fields-linear.mjs: Paste Questions (form-paste-fields.js) reads a long pasted line full
// of '[' in linear time. Its 'Label [choices]' pattern scanned to the end again from every '[' with no ']' after it, so
// 80,000 '[' took over 2 s, and time grew with the square of the length. The line is now read in one pass; fields read as before.
import { fieldFromLine, fieldsFromText } from '../../../app/src/form-paste-fields.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`form paste fields linear: ${what}`);
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = JSON.stringify(run());
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${got}, want ${want}`);
  };
  const open = '['.repeat(80000);
  const text = (label, required = false) => JSON.stringify({ tile: 'Text', label, required });

  // Long runs of '[' that never close (each over the budget before), or close once at the end: one pass.
  fast('80,000 open [', () => fieldFromLine(open), text(open));
  fast('80,000 open [ then x', () => fieldFromLine(`${open}x`), text(`${open}x`));
  fast('40,000 "[ " then x*', () => fieldFromLine(`${'[ '.repeat(40000)}x*`), text(`${'[ '.repeat(40000)}x`, true));
  fast('80,000 open [ then a colon list', () => fieldFromLine(`Size${open}: S, M`), JSON.stringify({ tile: 'Dropdown', label: `Size${open}`, required: false, options: ['S', 'M'] }));
  fast('80,000 open [ closed once', () => fieldFromLine(`Size ${open}S | M]`), JSON.stringify({ tile: 'Dropdown', label: 'Size', required: false, options: [`${'['.repeat(79999)}S`, 'M'] }));
  fast('40,000 "[]" then [one of A]', () => fieldFromLine(`${'[]'.repeat(40000)} [one of A]*`), JSON.stringify({ tile: 'Radio', label: '[]'.repeat(40000), required: true, options: ['A'] }));
  fast('three lines of 40,000 open [', () => fieldsFromText(`${open.slice(40000)}\n${open.slice(40000)}a\r\nb ${open.slice(40000)}`).fields.length, '3');

  // Short lines read as the old pattern did: spaces before '[', the last '[', a ']' inside, stars, empty choices.
  for (const [line, want] of [
    ['Size [Small | Medium]', { tile: 'Dropdown', label: 'Size', required: false, options: ['Small', 'Medium'] }],
    ['Size\t 　[one of S|M]*', { tile: 'Radio', label: 'Size', required: true, options: ['S', 'M'] }],
    ['Size* [any of a, b]', { tile: 'Checkbox', label: 'Size', required: true, options: ['a', 'b'] }],
    ['a [b] [c]', { tile: 'Dropdown', label: 'a [b]', required: false, options: ['c'] }],
    ['a [b [c]', { tile: 'Dropdown', label: 'a', required: false, options: ['b [c'] }],
    ['a ] [c]', { tile: 'Dropdown', label: 'a ]', required: false, options: ['c'] }],
    ['[x]', null],
    [' [x] ', null],
    ['a [b]]', { tile: 'Text', label: 'a [b]]', required: false }],
    ['a []', { tile: 'Text', label: 'a []', required: false }],
    ['Email [ | ]', { tile: 'Email', label: 'Email [ | ]', required: false }],
    [']', { tile: 'Text', label: ']', required: false }],
    ['a: [b]', { tile: 'Dropdown', label: 'a:', required: false, options: ['b'] }],
    ['Phone: 1, 2 [x', { tile: 'Dropdown', label: 'Phone', required: false, options: ['1', '2 [x'] }],
  ]) {
    const got = JSON.stringify(fieldFromLine(line)), w = JSON.stringify(want === null ? { tile: 'Text', label: line.trim(), required: false } : want);
    if (got !== w) say(`${JSON.stringify(line)}: got ${got}, want ${w}`);
  }
};
