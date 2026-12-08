import { recentFonts, fontRowsHtml, watchFontRows } from '../../../app/src/font-list.js';
import { fontFamily } from '../../../app/src/font-names.js';
import { findFontPacks } from '../../../app/src/font-pack-list.js';
import { pairsFor } from '../../../app/src/font-pairs.js';
import { siteStylesHead } from '../../../app/src/site-style-packs.js';
import { siteStylesHtml } from '../../../app/src/site-styles.js';
import { demoModel } from '../../../app/src/demo.js';
import { exportHtml } from '../../../app/src/render.js';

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
  const escapedComma = String.raw`Type\, Book, serif`;
  const commaRow = fontRowsHtml(styles(escapedComma), 'h');
  query(commaRow.includes('aria-label="Type, Book"') && commaRow.includes('style="font-family:&quot;Type, Book&quot;, serif"'),
    'an escaped comma joins the two words in the primary family and leaves serif as the fallback');
  const trailingSlash = fontFamily(String.raw`Type\\, serif`);
  query(trailingSlash.name === 'Type\\' && trailingSlash.css === String.raw`"Type\\", serif`,
    'a comma after an escaped backslash still separates the stack');
  const commaHead = siteStylesHead(styles(String.raw`Type\, Book`));
  query(commaHead.includes('font-family: "Type, Book", sans-serif;') && commaHead.includes('family=Type%2C+Book:'),
    'the page uses and requests a single family whose name contains an escaped comma');
  let badPick;
  try { badPick = fontRowsHtml(styles({}), 'h'); } catch { badPick = ''; }
  query(badPick === fontRowsHtml({}, 'h'), 'a malformed saved font falls back to the pack without breaking the list');
  const model = demoModel();
  const pack = { font: 'manrope', type: { h: { weight: 600 } } };
  const validPage = exportHtml({ ...model, siteStyles: pack }, '');
  const malformed = { ...pack, type: { h: { weight: 600, family: {} }, p: { family: 42 }, misc: { family: [] }, primary: { family: true } } };
  let malformedPage;
  try { malformedPage = exportHtml({ ...model, siteStyles: malformed }, ''); } catch { malformedPage = ''; }
  query(malformedPage === validPage, 'export ignores malformed saved families and retains the font pack and weight override');

  const named = 'Type &quot; <b>Specimen</b>';
  const label = 'Type &amp;quot; &lt;b&gt;Specimen&lt;/b&gt;';
  const selected = siteStylesHtml(styles(`"${named}"`), 'Headings');
  query(selected.includes(`aria-label="Font ${label}"`) && selected.includes(`<span>${label}</span>`)
    && selected.includes(`style="font-family:&quot;${label}&quot;, sans-serif"`),
    'the selected font escapes the accessible label, visible label, and style attribute');
  const tier = siteStylesHtml({ type: { primary: { family: `"${named}"` } } }, 'ButtonTier');
  query(tier.includes(`<span>${label}, 500, 1rem</span>`), 'the button tier font summary escapes its family label');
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
