// Two edges and a space inside each leave 76 of 80 display cells. Keep joined emoji and
// combining marks intact, even where a long word or URL has to cross the right edge.
const room = 76;
const graphemes = Intl.Segmenter && new Intl.Segmenter(undefined, { granularity: 'grapheme' });
// Unicode 16.0 East_Asian_Width. Coalesce consecutive code points with ICU
// u_getIntPropertyValue(cp, UCHAR_EAST_ASIAN_WIDTH) equal to Wide or Fullwidth.
// A script test misses the long vowel mark in コーヒー and doubles halfwidth kana.
const wide = new RegExp('^['
  + '\u1100-\u115f\u231a-\u231b\u2329-\u232a\u23e9-\u23ec\u23f0\u23f3\u25fd-\u25fe\u2614-\u2615'
  + '\u2630-\u2637\u2648-\u2653\u267f\u268a-\u268f\u2693\u26a1\u26aa-\u26ab\u26bd-\u26be\u26c4-\u26c5'
  + '\u26ce\u26d4\u26ea\u26f2-\u26f3\u26f5\u26fa\u26fd\u2705\u270a-\u270b\u2728\u274c\u274e\u2753-\u2755'
  + '\u2757\u2795-\u2797\u27b0\u27bf\u2b1b-\u2b1c\u2b50\u2b55\u2e80-\u2e99\u2e9b-\u2ef3\u2f00-\u2fd5'
  + '\u2ff0-\u303e\u3041-\u3096\u3099-\u30ff\u3105-\u312f\u3131-\u318e\u3190-\u31e5\u31ef-\u321e'
  + '\u3220-\u3247\u3250-\ua48c\ua490-\ua4c6\ua960-\ua97c\uac00-\ud7a3'
  + '\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe52\ufe54-\ufe66\ufe68-\ufe6b\uff01-\uff60\uffe0-\uffe6'
  + '\u{16fe0}-\u{16fe4}\u{16ff0}-\u{16ff1}\u{17000}-\u{187f7}\u{18800}-\u{18cd5}\u{18cff}-\u{18d08}'
  + '\u{1aff0}-\u{1aff3}\u{1aff5}-\u{1affb}\u{1affd}-\u{1affe}\u{1b000}-\u{1b122}\u{1b132}'
  + '\u{1b150}-\u{1b152}\u{1b155}\u{1b164}-\u{1b167}\u{1b170}-\u{1b2fb}\u{1d300}-\u{1d356}'
  + '\u{1d360}-\u{1d376}\u{1f004}\u{1f0cf}\u{1f18e}\u{1f191}-\u{1f19a}\u{1f200}-\u{1f202}'
  + '\u{1f210}-\u{1f23b}\u{1f240}-\u{1f248}\u{1f250}-\u{1f251}\u{1f260}-\u{1f265}\u{1f300}-\u{1f320}'
  + '\u{1f32d}-\u{1f335}\u{1f337}-\u{1f37c}\u{1f37e}-\u{1f393}\u{1f3a0}-\u{1f3ca}\u{1f3cf}-\u{1f3d3}'
  + '\u{1f3e0}-\u{1f3f0}\u{1f3f4}\u{1f3f8}-\u{1f43e}\u{1f440}\u{1f442}-\u{1f4fc}\u{1f4ff}-\u{1f53d}'
  + '\u{1f54b}-\u{1f54e}\u{1f550}-\u{1f567}\u{1f57a}\u{1f595}-\u{1f596}\u{1f5a4}\u{1f5fb}-\u{1f64f}'
  + '\u{1f680}-\u{1f6c5}\u{1f6cc}\u{1f6d0}-\u{1f6d2}\u{1f6d5}-\u{1f6d7}\u{1f6dc}-\u{1f6df}'
  + '\u{1f6eb}-\u{1f6ec}\u{1f6f4}-\u{1f6fc}\u{1f7e0}-\u{1f7eb}\u{1f7f0}\u{1f90c}-\u{1f93a}'
  + '\u{1f93c}-\u{1f945}\u{1f947}-\u{1f9ff}\u{1fa70}-\u{1fa7c}\u{1fa80}-\u{1fa89}\u{1fa8f}-\u{1fac6}'
  + '\u{1face}-\u{1fadc}\u{1fadf}-\u{1fae9}\u{1faf0}-\u{1faf8}\u{20000}-\u{2fffd}\u{30000}-\u{3fffd}'
  + ']', 'u');

// Unicode Indic_Syllabic_Category=Virama. A joined consonant shares the
// second cell of a conjunct with its spacing vowel, as in हिन्दी.
const virama = new RegExp('^['
  + '\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d\u0dca\u1b44\ua806\ua8c4\ua9c0'
  + '\u{11046}\u{110b9}\u{111c0}\u{11235}\u{1134d}\u{11442}\u{114c2}\u{115bf}\u{1163f}\u{116b6}\u{11839}\u{119e0}\u{11c3f}'
  + ']', 'u');
// Unicode 17 Indic_Syllabic_Category=Consonant (ICU 78, property 0x1017).
// Only consonants join a virama. In க்界 the Han character still takes two cells.
const indicConsonant = new RegExp('^['
  + '\u0915-\u0939\u0958-\u095f\u0978-\u097f\u0995-\u09a8\u09aa-\u09b0\u09b2\u09b6-\u09b9\u09dc-\u09dd\u09df'
  + '\u09f0-\u09f1\u0a15-\u0a28\u0a2a-\u0a30\u0a32-\u0a33\u0a35-\u0a36\u0a38-\u0a39\u0a59-\u0a5c\u0a5e\u0a95-\u0aa8'
  + '\u0aaa-\u0ab0\u0ab2-\u0ab3\u0ab5-\u0ab9\u0af9\u0b15-\u0b28\u0b2a-\u0b30\u0b32-\u0b33\u0b35-\u0b39\u0b5c-\u0b5d'
  + '\u0b5f\u0b71\u0b95\u0b99-\u0b9a\u0b9c\u0b9e-\u0b9f\u0ba3-\u0ba4\u0ba8-\u0baa\u0bae-\u0bb9\u0c15-\u0c28'
  + '\u0c2a-\u0c39\u0c58-\u0c5a\u0c95-\u0ca8\u0caa-\u0cb3\u0cb5-\u0cb9\u0cde\u0d15-\u0d3a\u0d9a-\u0db1\u0db3-\u0dbb'
  + '\u0dbd\u0dc0-\u0dc6\u0e01-\u0e2e\u0e81-\u0e82\u0e84\u0e86-\u0e8a\u0e8c-\u0ea3\u0ea5\u0ea7-\u0eae\u0edc-\u0edf'
  + '\u0f40-\u0f47\u0f49-\u0f6c\u1000-\u1020\u103f\u1050-\u1051\u105a-\u105d\u1061\u1065-\u1066\u106e-\u1070'
  + '\u1075-\u1081\u108e\u1703-\u1711\u171f\u1723-\u1731\u1743-\u1751\u1763-\u176c\u176e-\u1770\u1780-\u17a2'
  + '\u1900-\u191e\u1950-\u1962\u1980-\u19ab\u1a00-\u1a16\u1a20-\u1a4c\u1a53-\u1a54\u1b13-\u1b33\u1b45-\u1b4c'
  + '\u1b8a-\u1ba0\u1bae-\u1baf\u1bbb-\u1bbd\u1bc0-\u1be3\u1c00-\u1c23\u1c4d-\u1c4f\ua807-\ua80a\ua80c-\ua822'
  + '\ua840-\ua85d\ua862-\ua865\ua869-\ua870\ua872\ua892-\ua8b3\ua90a-\ua921\ua930-\ua946\ua989-\ua98b\ua98f-\ua9b2'
  + '\ua9e0-\ua9e4\ua9e7-\ua9ef\ua9fa-\ua9fe\uaa06-\uaa28\uaa60-\uaa6f\uaa71-\uaa73\uaa7a\uaa7e-\uaaaf\uaae2-\uaaea'
  + '\uabc0-\uabcd\uabd0\uabd2-\uabda\u{10a00}\u{10a10}-\u{10a13}\u{10a15}-\u{10a17}\u{10a19}-\u{10a35}'
  + '\u{11013}-\u{11037}\u{11075}\u{1108d}-\u{110af}\u{11107}-\u{11126}\u{11144}\u{11147}\u{11155}-\u{11172}'
  + '\u{11191}-\u{111b2}\u{11208}-\u{11211}\u{11213}-\u{1122b}\u{1123f}\u{11284}-\u{11286}\u{11288}'
  + '\u{1128a}-\u{1128d}\u{1128f}-\u{1129d}\u{1129f}-\u{112a8}\u{112ba}-\u{112de}\u{11315}-\u{11328}'
  + '\u{1132a}-\u{11330}\u{11332}-\u{11333}\u{11335}-\u{11339}\u{11392}-\u{113b5}\u{1140e}-\u{11434}'
  + '\u{1148f}-\u{114af}\u{1158e}-\u{115ae}\u{1160e}-\u{1162f}\u{1168a}-\u{116aa}\u{116b8}\u{11700}-\u{1171a}'
  + '\u{11740}-\u{11746}\u{1180a}-\u{1182b}\u{1190c}-\u{11913}\u{11915}-\u{11916}\u{11918}-\u{1192f}'
  + '\u{119ae}-\u{119d0}\u{11a00}\u{11a0b}-\u{11a32}\u{11a50}\u{11a5c}-\u{11a83}\u{11c0e}-\u{11c2e}'
  + '\u{11c72}-\u{11c8f}\u{11d0c}-\u{11d30}\u{11d6c}-\u{11d89}\u{11ee0}-\u{11ef1}\u{11f12}-\u{11f33}'
  + '\u{16101}-\u{1611d}\u{16d43}-\u{16d62}'
  + ']', 'u');
const double = (c) => wide.test(c) || /\p{Emoji_Presentation}/u.test(c);

// Prepended_Concatenation_Mark characters take a cell even though they are Cf.
const prepended = /[\u0600-\u0605\u06dd\u070f\u0890-\u0891\u08e2\u{110bd}\u{110cd}]/u;

// Measure code points continuously through the word. A virama and its next
// consonant, or two Myanmar spacing marks, may straddle a grapheme boundary.
// The first extension of a base adds a cell; the rest share that cell.
function wordCounter() {
  let base = '', extended = false, joined = false, afterVirama = false, regional = 0;
  return (c) => {
    if (joined) { joined = false; return 0; }
    if (c === '\u200d') { joined = !afterVirama; return 0; }
    const consonant = afterVirama && indicConsonant.test(c);
    afterVirama = virama.test(c);
    regional = /\p{Regional_Indicator}/u.test(c) ? regional + 1 : 0;
    if (regional && regional % 2 === 0) return 0;
    const emojiStyle = c === '\ufe0f' && /\p{Emoji}/u.test(base) && !double(base);
    if (consonant || emojiStyle || /\p{Mc}/u.test(c)) {
      // A spacing virama (e.g. Balinese adeg adeg) already occupied
      // this cell. It does not join the following letter into the base.
      const extra = !extended;
      if (extra) afterVirama = false;
      extended = true;
      return extra ? 1 : 0;
    }
    if (!prepended.test(c) && /[\p{Mn}\p{Me}\p{Cf}\u1160-\u11ff\u3164\uffa0\ud7b0-\ud7ff]/u.test(c)) return 0;
    if (/\p{Emoji_Modifier}/u.test(c) && /\p{Extended_Pictographic}/u.test(base)) return 0;
    base = c; extended = false;
    return double(c) ? 2 : 1;
  };
}

// Segmentation only chooses where to wrap. Keep joined sequences together
// unless a single cluster is itself wider than a complete line.
function* measured(word) {
  if (!/[^\x20-\x7e]/.test(word)) {
    for (const c of word) yield [c, 1];
    return;
  }
  const advance = wordCounter();
  let part = '', width = 0, last = '';
  for (const item of graphemes ? graphemes.segment(word) : word) {
    const segment = item.segment ?? item;
    const conjunct = virama.test(last) && !/\p{Mc}/u.test(last) && indicConsonant.test(segment);
    const joins = last === '\u200d' || conjunct || /^\p{Mc}/u.test(segment);
    if (part && (!joins || segment === '\u00ad' || last === '\u00ad')) {
      yield [part, width];
      part = ''; width = 0;
    }
    for (const c of segment) {
      const n = advance(c);
      if (width + n > room) {
        yield [part, width];
        part = ''; width = 0;
      }
      part += c; width += n; last = c;
    }
  }
  if (part) yield [part, width];
}

export function terminalBox(text) {
  const rule = '─'.repeat(room + 2), lines = [`┌${rule}┐`];
  let row = '', used = 0;
  const end = () => {
    lines.push(`│ ${row}${' '.repeat(room - used)} │`);
    row = ''; used = 0;
  };
  // In decomposed Sinhala a vowel can end in a virama. Compose before
  // measuring so it cannot join the next consonant. Print the same form.
  const printable = text.replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, ' ').normalize('NFC');
  for (const line of printable.split('\n')) {
    let from = 0;
    for (const match of line.matchAll(/\S+/g)) {
      const word = match[0];
      let part = '', width = 0, gap = match.index - from, cut;
      from = match.index + word.length;
      for (const [segment, n] of measured(word)) {
        // Remember the last discretionary break with room for the printed hyphen.
        if (segment === '\u00ad') {
          if (width && used + gap + width < room) cut = { at: part.length, width };
          continue;
        }
        // Keep code indentation and spaces between table cells. Drop a gap at a soft wrap.
        if (used + gap + width + n > room) {
          if (cut) {
            row += ' '.repeat(gap) + part.slice(0, cut.at) + '-';
            used += gap + cut.width + 1;
            part = part.slice(cut.at); width -= cut.width; cut = null;
          }
          if (used) end();
          gap = 0;
        }
        if (width + n > room) {
          row = part; used = width; end();
          part = ''; width = 0;
        }
        part += segment; width += n;
      }
      if (!part) continue;
      row += ' '.repeat(gap) + part;
      used += gap + width;
    }
    end();
  }
  lines.push(`└${rule}┘`);
  return lines.join('\n');
}
