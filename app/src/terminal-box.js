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

// Count bases and their spacing marks inside each unbroken grapheme.
// Unicode Indic_Syllabic_Category=Virama. A joined consonant shares the
// second cell of a conjunct with its spacing vowel, as in हिन्दी.
const virama = new RegExp('^['
  + '\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d\u0dca\u1b44\ua806\ua8c4\ua9c0'
  + '\u{11046}\u{110b9}\u{111c0}\u{11235}\u{1134d}\u{11442}\u{114c2}\u{115bf}\u{1163f}\u{116b6}\u{11839}\u{119e0}\u{11c3f}'
  + ']', 'u');
const double = (c) => wide.test(c) || /\p{Emoji_Presentation}/u.test(c);

function cells(segment) {
  let width = 0, base = '', extended = false, joined = false, afterVirama = false;
  for (const c of segment) {
    if (joined) { joined = false; continue; }
    if (c === '\u200d') { joined = !afterVirama; continue; }
    const consonant = afterVirama && /\p{Letter}/u.test(c);
    afterVirama = virama.test(c);
    const emojiStyle = c === '\ufe0f' && /\p{Emoji}/u.test(base) && !double(base);
    if (consonant || emojiStyle || /\p{Mc}/u.test(c)) {
      if (!extended) width++;
      extended = true;
      continue;
    }
    if (/[\p{Mn}\p{Me}\p{Cf}\u1160-\u11ff\u3164\uffa0\ud7b0-\ud7ff]/u.test(c)) continue;
    if (/\p{Emoji_Modifier}/u.test(c) && /\p{Extended_Pictographic}/u.test(base)) continue;
    if (/\p{Regional_Indicator}/u.test(c) && /\p{Regional_Indicator}/u.test(base)) continue;
    width += double(c) ? 2 : 1;
    base = c; extended = false;
  }
  return width;
}

function* clusters(word) {
  let joined = '';
  for (const { segment, index } of graphemes.segment(word)) {
    // Some joiners (e.g. between letters) span a grapheme boundary.
    joined += segment;
    if (joined.endsWith('\u200d') && index + segment.length < word.length) continue;
    if (joined.length > room / 2 && cells(joined) > room) yield* joined;
    else yield joined;
    joined = '';
  }
}

export function terminalBox(text) {
  const rule = '─'.repeat(room + 2), lines = [`┌${rule}┐`];
  let row = '', used = 0;
  const end = () => {
    lines.push(`│ ${row}${' '.repeat(room - used)} │`);
    row = ''; used = 0;
  };
  for (const line of text.replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, ' ').split('\n')) {
    let from = 0;
    for (const match of line.matchAll(/\S+/g)) {
      const word = match[0];
      let part = '', width = 0, gap = match.index - from, cut;
      from = match.index + word.length;
      // Plain ASCII words need no segmentation. Older hosts still iterate whole code points.
      const ascii = !/[^\x20-\x7e]/.test(word);
      for (const segment of ascii || !graphemes ? word : clusters(word)) {
        // Remember the last discretionary break with room for the printed hyphen.
        if (segment === '\u00ad') {
          if (width && used + gap + width < room) cut = { at: part.length, width };
          continue;
        }
        const n = ascii ? 1 : cells(segment);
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
