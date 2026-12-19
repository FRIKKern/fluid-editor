// scripts/cases/chrome/menu-paste-linear.mjs: menu text pasted into a Menu's box (menu-paste.js) is read in one pass. The
// price regexes split every long run of spaces and leaders between a name and its end every way before giving up, and
// the typing before the caret lost its trailing spaces to /\s+$/, which at every space of a long run read on to the run's
// end, so time grew with the square of the run: a line with 80,000 spaces, or spaces and dots, before its last word
// took 3 to 10 s, and a box with 80,000 spaces before the caret about 4 s, on every paste. Prices, names, the text a paste writes and where the caret goes read as before.
import { priceOf, looksLikeMenu, menuFromText, wireMenuPaste } from '../../../app/src/menu-paste.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`menu paste linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, size, f) => {
    const t = performance.now(), got = f(), ms = performance.now() - t;
    if (ms > 1500) errors.push(`menu paste linear: ${what} (${size} characters) took ${Math.round(ms)} ms`);
    return got;
  };
  const run = ' '.repeat(80000), dots = ' .'.repeat(40000), box = run;
  for (const [what, line, want] of [
    ['80,000 spaces before the last word', `Soup${run}x`, null],
    ['80,000 spaces and dots before the last word', `Soup${dots}x`, null],
    ['80,000 spaces before a price', `Soup${run}12`, { name: 'Soup', price: '12' }],
    ['80,000 spaces and dots before a price', `Soup${dots} $4.50`, { name: 'Soup', price: '$4.50' }],
    ['40,000 dots before a price', `Soup${'.'.repeat(40000)}12 kr`, { name: 'Soup', price: '12 kr' }],
    ['20,000 words with no price', 'Soup '.repeat(20000).trim(), null],
  ]) same(what, timed(what, line.length, () => priceOf(line)), want);
  const pasted = `Starters\nSoup${run}x\nSoup${dots}12`;
  same('a paste with long runs is a menu', timed('a paste with long runs', pasted.length, () => looksLikeMenu(pasted)), true);
  same('a paste with long runs in the pattern', timed('a paste with long runs', pasted.length, () => menuFromText(pasted)), `Starters\n--------\n\nSoup${run}x\n\nSoup\n12`);

  // The paste into the box: what the box held before the caret, 80,000 spaces inside it, loses only its trailing spaces.
  const paste = (typed, start, end, text) => {
    const handlers = {}, sets = [];
    const ta = { value: typed, defaultValue: typed, selectionStart: start, selectionEnd: end, focus() {}, setSelectionRange(a, b) { ta.caret = [a, b]; } };
    ta.closest = () => ta;
    const panel = { addEventListener: (k, f) => { handlers[k] = f; }, querySelector: () => ta };
    wireMenuPaste(panel, (t) => sets.push(t));
    let prevented = false;
    handlers.paste({ target: ta, clipboardData: { getData: () => text }, preventDefault: () => { prevented = true; } });
    return { prevented, sets, value: ta.value, caret: ta.caret };
  };
  const typed = `Soup${box}x  \n `, menu = 'Fish 12\nChips $4';
  const got = timed('the box before the caret', typed.length, () => paste(typed, typed.length, typed.length, menu));
  const text = `Soup${box}x\n\n\nFish\n12\n\nChips\n$4`;
  same('a paste after 80,000 spaces writes', got, { prevented: true, sets: [text], value: text, caret: [text.length, text.length] });
  const after = paste('Soup 4\n\n  Tea 2', 6, 8, menu), mid = 'Soup 4\n\n\nFish\n12\n\nChips\n$4';
  same('a paste between items writes', after, { prevented: true, sets: [`${mid}\n\nTea 2`], value: `${mid}\n\nTea 2`, caret: [mid.length, mid.length] });

  same('prices read as before', ['Soup 12', 'Soup .... 12', 'Soup....12', 'Soup: $12', 'Soup 12,50 €', 'Soup 1 2', '12 12', 'Soup - 5 NOK', 'Soup  12', 'Soup 12\n', '. Soup 3', 'Soup . 1234567'].map(priceOf),
    [{ name: 'Soup', price: '12' }, { name: 'Soup', price: '12' }, { name: 'Soup', price: '12' }, { name: 'Soup', price: '$12' }, { name: 'Soup', price: '12,50 €' },
      { name: 'Soup 1', price: '2' }, null, { name: 'Soup', price: '5 NOK' }, { name: 'Soup', price: '12' }, { name: 'Soup', price: '12' }, { name: '. Soup', price: '3' }, null]);
  same('a line break before the name ends the line', [priceOf('So\nup 12'), priceOf('So up 12')], [null, null]);
};
