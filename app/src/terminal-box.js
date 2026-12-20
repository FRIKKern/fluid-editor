// Two edges and a space inside each leave 76 of 80 display cells. Keep joined emoji and
// combining marks intact, even where a long word or URL has to cross the right edge.
const room = 76;
const graphemes = Intl.Segmenter && new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const wide = /[\p{Emoji_Presentation}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff01-\uff60\ufe0f]/u;
const cells = (s) => wide.test(s) ? 2 : /^[\p{Mark}\p{Cf}]+$/u.test(s) ? 0 : 1;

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
      let part = '', width = 0, gap = match.index - from;
      from = match.index + word.length;
      // Plain ASCII words need no segmentation. Older hosts still iterate whole code points.
      const ascii = !/[^\x20-\x7e]/.test(word);
      for (const unit of ascii || !graphemes ? word : graphemes.segment(word)) {
        const segment = unit.segment ?? unit;
        const n = ascii ? 1 : cells(segment);
        // Keep code indentation and spaces between table cells. Drop a gap at a soft wrap.
        if (used + gap + width + n > room) {
          if (used) end();
          gap = 0;
        }
        if (width + n > room) {
          row = part; used = width; end();
          part = ''; width = 0;
        }
        part += segment; width += n;
      }
      row += ' '.repeat(gap) + part;
      used += gap + width;
    }
    end();
  }
  lines.push(`└${rule}┘`);
  return lines.join('\n');
}
