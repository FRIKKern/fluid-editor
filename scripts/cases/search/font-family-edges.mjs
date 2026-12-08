import { recentFonts, fontRowsHtml, watchFontRows } from '../../../app/src/font-list.js';
import { findFontPacks } from '../../../app/src/font-pack-list.js';
import { pairsFor } from '../../../app/src/font-pairs.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default ({ query }) => {
  const styles = (family) => ({ type: { h: { family } } });
  const stack = fontRowsHtml(styles('"Type, Book", system-ui'), 'h');
  query(stack.includes('aria-label="Type, Book"') && stack.includes('style="font-family:&quot;Type, Book&quot;, system-ui"'),
    'a quoted comma belongs to the first family, and the system fallback stays generic');
  const quoted = fontRowsHtml(styles("'Type, Book'"), 'h');
  query(quoted.includes('aria-label="Type, Book"') && !quoted.includes('style="font-family:\'Type, Book\'"'),
    'a single quoted family with a comma gets a regular font row');
  const escaped = fontRowsHtml(styles('"Type \\"Book\\"", serif'), 'h');
  query(escaped.includes('aria-label="Type &quot;Book&quot;"'), 'the label decodes CSS-escaped quotes in a family name');
  let badPick;
  try { badPick = fontRowsHtml(styles({}), 'h'); } catch { badPick = ''; }
  query(badPick === fontRowsHtml({}, 'h'), 'a malformed saved font falls back to the pack without breaking the list');
  const custom = 'Type &quot; Specimen';
  const own = fontRowsHtml({ fonts: [{ name: custom, src: 'data:font/woff2;base64,AAAA' }] }, 'h', 'specimen');
  query(own.includes('data-ss-font="Type &amp;quot; Specimen"') && own.includes('data-ss-font-remove="Type &amp;quot; Specimen"'),
    'picking and removing a custom font use the same literal name');

  const keys = ['localStorage', 'document', 'IntersectionObserver'];
  const saved = keys.map((key) => Object.getOwnPropertyDescriptor(globalThis, key));
  const set = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true });
  let stored = JSON.stringify(['Poppins', 'Poppins', 8, ' ', 'Georgia, serif', 'Verdana', 'Inter', 'Manrope']);
  try {
    set('localStorage', { getItem: () => stored, setItem: (_, value) => { stored = value; } });
    query(same(recentFonts.list(), ['Poppins', 'Georgia, serif', 'Verdana', 'Inter', 'Manrope']),
      'recent fonts discard duplicate and empty entries before the five-font limit');
    recentFonts.add(null);
    query(!JSON.parse(stored).includes(null), 'recent fonts never persist an invalid pick');
    recentFonts.add('Verdana');
    query(same(JSON.parse(stored), ['Verdana', 'Poppins', 'Georgia, serif', 'Inter', 'Manrope']),
      're-picking a font moves it to the front and repairs the stored list');

    const links = [];
    const row = (name) => ({ dataset: { ssFont: name }, style: {}, querySelector: () => null, hasAttribute: () => false });
    const specimen = row('Type & Specimen'), backslash = row('Letter\\Press');
    set('document', { head: { insertAdjacentHTML: (_, html) => links.push(html) } });
    set('IntersectionObserver', class {
      constructor(onEntry) { this.onEntry = onEntry; }
      observe(target) { this.onEntry([{ target, isIntersecting: true }]); }
      unobserve() {}
    });
    watchFontRows({ querySelectorAll: () => [specimen, backslash] });
    query(links[0]?.includes('family=Type+%26+Specimen&amp;text='), 'font preview requests encode family names as one URL parameter');
    query(backslash.style.fontFamily === '"Letter\\\\Press", sans-serif', 'font previews preserve literal backslashes in CSS strings');
  } finally {
    keys.forEach((key, i) => { if (saved[i]) Object.defineProperty(globalThis, key, saved[i]); else delete globalThis[key]; });
  }

  query(findFontPacks('Manrope·Poppins').some(([tab, id]) => tab === 'Sans-serif' && id === 'manrope'),
    'All Font Packs finds the same pair when its names are joined by a middle dot');
  query(findFontPacks('acumin\u2011pro').some(([tab, id]) => tab === 'Sans-serif' && id === 'sans serif 2'),
    'All Font Packs finds a hyphenated family typed with a nonbreaking hyphen');
  const paired = pairsFor(styles('"Helvetica Neue", Arial, sans-serif'), 'p');
  query(paired.fonts.includes('Arial'), 'font packs pair with the primary font of a selected system stack');
  const pairRows = fontRowsHtml(styles('"Helvetica Neue", Arial, sans-serif'), 'p');
  query(pairRows.includes('>Pairs with Helvetica Neue<') && pairRows.includes('data-pair-h="&quot;Helvetica Neue&quot;, &quot;Arial&quot;, sans-serif"'),
    'the pairing label shows the primary family and its sample keeps the fallback chain');
  const alreadyUsed = { type: { h: { family: 'Helvetica Neue' }, p: { family: 'Arial, Helvetica, sans-serif' } } };
  query(!pairsFor(alreadyUsed, 'p').fonts.includes('Arial'), 'a font already selected in a stack is omitted from pair suggestions');
};
