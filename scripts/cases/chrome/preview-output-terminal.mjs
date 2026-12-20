// Independent display widths from wcswidth (Unicode 17), including characters that
// share a script but have different widths, and wide punctuation with no such script.
import { terminalBox } from '../../../app/src/terminal-box.js';
import { terminalText } from '../../../app/src/preview-outputs.js';

export default ({ errors }) => {
  const check = (ok, why) => { if (!ok) errors.push('Terminal preview: ' + why); };
  for (const [word, cells] of [
    ['コーヒー', 8], ['コーヒー'.repeat(9), 72], ['ｶﾀｶﾅ', 4], ['ｶﾞ', 2], ['あﾞ', 3], ['ﾡ', 1],
    ['漢字', 4], ['㍻', 2], ['Ａ￥', 4], ['。・〜', 6], ['𠮷', 2], ['e\u0301', 1],
    ['க்界', 3], ['க்한', 3], ['క్日本', 5], ['க்Aா', 3], ['க்ஷி', 2],
    ['ꦩꦠꦸꦂꦤꦸꦮꦸꦤ꧀', 6], ['ᬲᬸᬓ᭄ᬱ᭄ᬫ', 6], ['x\u1b44x', 3], ['x\ua9c0x', 3],
    ['👩‍💻', 2], ['🇳🇴', 2], ['각', 2], ['│─┘', 3], ['xදේශයx', 6],
  ]) {
    const pad = 76 - cells;
    const row = (text) => '│ ' + text + ' │';
    const printed = word.normalize('NFC'), prefix = 'x'.repeat(pad);
    for (const form of ['NFC', 'NFD']) {
      const input = word.normalize(form);
      const one = terminalBox(input).split('\n');
      check(one.length === 3 && one[1] === row(printed + ' '.repeat(pad)), form + ' wcswidth ' + cells + ' for ' + word);
      const wrap = terminalBox(prefix + input + 'Q').split('\n');
      check(wrap.length === 4 && wrap[1] === row(prefix + printed) && wrap[2] === row('Q' + ' '.repeat(75)),
        form + ' wrap at exactly 80 for ' + word);
    }
  }
  // Each prepended concatenation mark takes one cell. Adjacent format controls take none.
  for (const cp of [0x600, 0x601, 0x602, 0x603, 0x604, 0x605, 0x6dd, 0x70f, 0x890, 0x891, 0x8e2, 0x110bd, 0x110cd]) {
    const mark = String.fromCodePoint(cp);
    check(['', 'a'].every((prefix) => {
      const text = prefix + mark + '١\u200c';
      return terminalBox(text).split('\n')[1] === '│ ' + text + ' '.repeat(75 - prefix.length) + '│';
    }), 'prepended mark U+' + cp.toString(16) + ' alone and after a letter');
  }
  const escaped = terminalBox('port\x00\x1b[31mred\x1b[0m\x07\x9bfinish');
  check(!/[\x00-\x09\x0b-\x1f\x7f-\x9f]/.test(escaped) && /port.*red.*finish/.test(escaped),
    'no terminal controls survive in printed words');
  // Complete wrapped phrases, measured independently with Python wcwidth 0.6.0.
  const rowsOf = (html) => terminalText({ sections: [{ blocks: [{ type: 'text', html: '<p>' + html + '</p>' }] }] })
    .split('\n').slice(1, -1);
  for (const [phrase, n, readings] of [
    ['น้ำ ทำ คำ ', 12, [[25, 74], [11, 32]]], ['हिन्दी भाषा ', 10, [[15, 74], [5, 24]]],
    ['தமிழ் மொழி ', 10, [[15, 74], [5, 24]]], ['বাংলা ভাষা ', 10, [[15, 74], [5, 24]]],
    ['நன்றி தமிழ்நாடு ', 10, [[13, 75], [7, 43]]], ['ಕರ್ನಾಟಕ ', 12, [[12, 71]]],
    ['ဘာသာစကား ကျေးဇူး ', 8, [[11, 72], [5, 30]]], ['آية ۝١ ', 30, [[22, 76], [22, 76], [16, 55]]],
    ['දේශය ', 38, [[15, 74], [15, 74], [8, 39]]],
  ]) {
    const input = phrase.repeat(n), words = input.normalize('NFC').trim().split(' ');
    const expected = readings.map(([count, width]) => '│ ' + words.splice(0, count).join(' ') + ' '.repeat(77 - width) + '│');
    for (const form of ['NFC', 'NFD']) {
      const lines = rowsOf(input.normalize(form));
      check(!words.length && lines.length === expected.length && lines.every((line, i) => line === expected[i]),
        form + ' script vowels and conjuncts wrap into 80 cells for ' + phrase);
    }
  }
  // Sweep every column at which these words can end, with and without a following wrap.
  for (const [word, cells] of [['දේශය', 4], ['நன்றி', 3], ['தமிழ்நாடு', 7], ['ಕರ್ನಾಟಕ', 5], ['ဘာသာစကား', 7], ['ကျေးဇူး', 4], ['۝١', 2]]) {
    let ok = true;
    for (let start = 0; start <= 76 - cells; start++) {
      const text = 'x'.repeat(start) + word + 'y'.repeat(76 - start - cells);
      for (const form of ['NFC', 'NFD']) {
        const rows = terminalBox(text.normalize(form) + 'Z').split('\n');
        ok &&= rows.length === 4 && rows[1] === '│ ' + text.normalize('NFC') + ' │' && rows[2] === '│ Z' + ' '.repeat(76) + '│';
      }
    }
    check(ok, 'exact boundary sweep for ' + word);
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
