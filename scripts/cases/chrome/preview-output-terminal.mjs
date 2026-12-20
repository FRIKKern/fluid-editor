// Independent display widths from wcswidth (Unicode 17), including characters that
// share a script but have different widths, and wide punctuation with no such script.
import { terminalBox } from '../../../app/src/terminal-box.js';
import { terminalText } from '../../../app/src/preview-outputs.js';

export default ({ errors }) => {
  const check = (ok, why) => { if (!ok) errors.push('Terminal preview: ' + why); };
  for (const [word, cells] of [
    ['コーヒー', 8], ['コーヒー'.repeat(9), 72], ['ｶﾀｶﾅ', 4], ['ｶﾞ', 2], ['あﾞ', 3], ['ﾡ', 1],
    ['漢字', 4], ['㍻', 2], ['Ａ￥', 4], ['。・〜', 6], ['𠮷', 2], ['e\u0301', 1],
    ['👩‍💻', 2], ['🇳🇴', 2], ['각', 2], ['│─┘', 3],
  ]) {
    const pad = 76 - cells;
    const row = (text) => '│ ' + text + ' │';
    const one = terminalBox(word).split('\n');
    check(one.length === 3 && one[1] === row(word + ' '.repeat(pad)), 'wcswidth ' + cells + ' for ' + word);
    const full = 'x'.repeat(pad) + word;
    const wrap = terminalBox(full + 'Q').split('\n');
    check(wrap.length === 4 && wrap[1] === row(full) && wrap[2] === row('Q' + ' '.repeat(75)), 'wrap at exactly 80 for ' + word);
  }
  const marks = 'ｶ' + 'ﾞ'.repeat(80);
  const rows = terminalBox(marks).split('\n');
  check(rows.length === 4 && rows.slice(1, -1).every((s) => s.length === 80), 'a long cluster of spacing marks can wrap');
  const page = { sections: [{ blocks: [{ type: 'text', html: '<h1>North</h1><p>North</p><h2>Ferry</h2><h3>Pier</h3>' }] }] };
  const lines = terminalText(page).split('\n').slice(1, -1).map((line) => line.slice(2, -2).trimEnd());
  check(lines.join('|') === '# North|North|## Ferry|### Pier', 'headings keep level and stand apart from paragraphs');
};
