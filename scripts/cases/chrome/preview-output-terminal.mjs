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
  // The independent wcswidth readings for the reviewer's five complete strings.
  const rowsOf = (html) => terminalText({ sections: [{ blocks: [{ type: 'text', html: '<p>' + html + '</p>' }] }] })
    .split('\n').slice(1, -1);
  for (const [phrase, n, split, last] of [
    ['น้ำ ทำ คำ ', 12, 25, 32], ['हिन्दी भाषा ', 10, 15, 24],
    ['தமிழ் மொழி ', 10, 15, 24], ['বাংলা ভাষা ', 10, 15, 24],
  ]) {
    const input = phrase.repeat(n), words = input.trim().split(' '), lines = rowsOf(input);
    check(lines.length === 2 && lines[0] === '│ ' + words.slice(0, split).join(' ') + '   │'
      && lines[1] === '│ ' + words.slice(split).join(' ') + ' '.repeat(77 - last) + '│',
      'script vowels and conjuncts wrap into 80 cells for ' + phrase);
  }
  for (const shy of ['\u00ad', '&shy;']) {
    const split = rowsOf(('ord' + shy + 'deling ').repeat(12));
    check(split.length === 2 && split[0] === '│ ' + 'orddeling '.repeat(7) + 'ord-   │'
      && split[1] === '│ deling' + ' orddeling'.repeat(4) + ' '.repeat(31) + '│',
      'only draw a soft hyphen at the chosen break');
  }
  for (const n of [0, 75, 76, 80]) {
    const prefix = 'x'.repeat(n);
    check(terminalBox(prefix + ' \u00ad') === terminalBox(prefix), 'an isolated soft hyphen adds no width at ' + n);
  }
  const legal = rowsOf('x'.repeat(69) + ' a&shy;bc&shy;defg');
  check(legal[0].slice(2, -2).trimEnd().endsWith(' abc-') && legal[1].slice(2, -2).trimEnd() === 'defg',
    'use the last fitting opportunity and leave other hyphens out');
  const marks = 'ｶ' + 'ﾞ'.repeat(80);
  const rows = terminalBox(marks).split('\n');
  check(rows.length === 4 && rows.slice(1, -1).every((s) => s.length === 80), 'a long cluster of spacing marks can wrap');
  const page = { sections: [{ blocks: [{ type: 'text', html: '<h1>North</h1><p>North</p><h2>Ferry</h2><h3>Pier</h3>' }] }] };
  const lines = terminalText(page).split('\n').slice(1, -1).map((line) => line.slice(2, -2).trimEnd());
  check(lines.join('|') === '# North|North|## Ferry|### Pier', 'headings keep level and stand apart from paragraphs');
};
