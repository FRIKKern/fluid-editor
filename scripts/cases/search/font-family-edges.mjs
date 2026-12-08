import { recentFonts, fontFileName, fontRowsHtml, inUse, watchFontRows } from '../../../app/src/font-list.js';
import { fontFamily } from '../../../app/src/font-names.js';
import { findFontPacks } from '../../../app/src/font-pack-list.js';
import { pairsFor } from '../../../app/src/font-pairs.js';
import { addCustomFont, customFontNames, fontFamilyCss, fontPickerStyles, pickedFonts, removeCustomFont, siteFontFamily, siteStylesHead } from '../../../app/src/site-style-packs.js';
import { siteStylesHtml } from '../../../app/src/site-styles.js';
import { typeSheetHtml } from '../../../app/src/ss-type-sheet.js';
import { demoModel } from '../../../app/src/demo.js';
import { exportHtml } from '../../../app/src/render.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default ({ query }) => {
  const styles = (family) => ({ type: { h: { family } } });
  const secondaryHead = siteStylesHead({ type: { secondary: { family: 'Georgia, serif' } } });
  query(/sqs-button-element--secondary[^{]*\{[^}]*font-family: Georgia/.test(secondaryHead),
    'the secondary button rule matches the marks check for Georgia');
  query(fontFamily('Georgia, serif').css === 'Georgia, serif'
    && fontFamily('Arial, Helvetica, sans-serif').css === 'Arial, Helvetica, sans-serif'
    && fontFamily('Type-2').css === '"Type-2", sans-serif',
    'safe single-word family names stay unquoted in fallback stacks while single font picks stay quoted');
  query(fontFamily('"Georgia", serif').css === '"Georgia", serif'
    && fontFamily("'Serif'").css === '"Serif", sans-serif'
    && fontFamily('Serif').css === 'serif'
    && fontFamily('Georgia', true).css === '"Georgia", sans-serif',
    'explicit quotes and uploaded names stay quoted while bare generics keep their CSS meaning');
  const reserved = ['inherit', 'initial', 'unset', 'revert', 'revert-layer', 'default', 'none', 'normal', 'auto'];
  query(reserved.every((keyword) => [keyword, keyword.toUpperCase()].every((name) =>
    fontFamily(`${name}, serif`).css === `"${name}", serif`)),
    'CSS-wide and reserved keywords stay quoted in any case');
  query(fontFamily('2Type, serif').css === '"2Type", serif'
    && fontFamily('Type_Name, serif').css === '"Type_Name", serif',
    'names with leading digits or special characters stay quoted');
  query(same(siteFontFamily('Arial/**/, serif'), { name: 'Arial', css: 'Arial, serif', local: true }),
    'a comment after the primary family preserves the local fallback stack');
  query(fontFamilyCss(`/* prefix */ Arial/**/ /* skip: , ' " */,/**/ Helvetica, SeRiF/**/`) === 'Arial, Helvetica, serif',
    'multiple comments and their contents are ignored around family names and commas');
  query(fontFamilyCss('Gill/**/ \t /**/Sans, serif') === '"Gill Sans", serif'
    && fontFamilyCss('Gill/**/Sans, serif') === '"Gill Sans", serif',
    'comments separate identifier tokens and collapse with surrounding CSS whitespace');
  query(fontFamilyCss('sans/**/-serif, monospace') === '"sans -serif", monospace'
    && fontFamilyCss('se/**/rif, system-ui') === '"se rif", system-ui'
    && fontFamilyCss('/**/ sans-serif /**/') === 'sans-serif',
    'comments between identifiers cannot create a generic, and comments around a generic leave it intact');
  query(fontFamilyCss(`'Type/* literal, note */Book'/**/, serif`) === '"Type/* literal, note */Book", serif'
    && fontFamilyCss('"Type/*", serif/**/') === '"Type/*", serif',
    'quoted strings keep literal comment markers and commas');
  query(fontFamilyCss(String.raw`Type\/* literal */, serif`) === '"Type/* literal */", serif'
    && fontFamilyCss(String.raw`"Type\"/* literal */"/**/, serif`) === String.raw`"Type\"/* literal */", serif`,
    'escaped slashes and escaped quotes preserve literal comment markers');
  query(fontFamilyCss('Arial, serif/* , cursive') === 'Arial, serif'
    && fontFamilyCss('Arial/* , serif') === '"Arial", sans-serif'
    && fontFamilyCss('/* , serif') === 'sans-serif',
    'an unterminated comment consumes the remaining input and leaves the generated CSS intact');
  query(fontFamilyCss('Arial/* </style>; {} */, serif') === 'Arial, serif'
    && fontFamilyCss('"Type/* </style> */", serif') === String.raw`"Type/* \3c /style> */", serif`,
    'CSS comments are discarded and style end tags in quoted names are escaped');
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
  query(fontFamily('Gill\tSans, serif').css === '"Gill Sans", serif'
    && fontFamily(' \fGill  \r\n\t Sans \t, serif\r\n').css === '"Gill Sans", serif',
    'unquoted family names collapse internal CSS whitespace and trim it at the edges');
  query(fontFamily('"foo"\t bar, serif').css === String.raw`"\"foo\" bar", serif`,
    'unquoted text after a closing quote uses the same whitespace separator');
  query(fontFamily('"Gill\tSans", serif').css === String.raw`"Gill\9 Sans", serif`,
    'quoted family names preserve tabs');
  query(fontFamily(String.raw`Gill\9 Sans, serif`).css === String.raw`"Gill\9 Sans", serif`
    && fontFamily(String.raw`Gill\20 Sans, serif`).css === '"Gill Sans", serif'
    && fontFamily('Gill\\20 \tSans, serif').css === '"Gill  Sans", serif'
    && fontFamily('Times\\20 ').css === '"Times ", sans-serif',
    'escaped whitespace keeps its value inside unquoted names and at their edges');
  query(fontFamilyCss(String.raw`\41 rial, sans-serif`) === '"Arial", sans-serif'
    && fontFamilyCss('\\41\r\nrial, sans-serif') === '"Arial", sans-serif'
    && fontFamilyCss(String.raw`\41  rial, sans-serif`) === '"A rial", sans-serif',
    'unquoted hexadecimal escapes consume at most one CSS whitespace character');
  query(fontFamilyCss(String.raw`\73 erif`) === 'serif'
    && fontFamilyCss(String.raw`"\73 erif"`) === '"serif", sans-serif'
    && fontFamilyCss(String.raw`Type\ , serif`) === '"Type ", serif',
    'escaped generics and escaped trailing spaces keep their CSS meaning');
  query(fontFamilyCss(String.raw`Type\2c Book, serif`) === '"Type,Book", serif'
    && fontFamilyCss(String.raw`\000041rial, sans-serif`) === '"Arial", sans-serif'
    && fontFamilyCss(String.raw`\0\D800\110000, cursive`) === '"\ufffd\ufffd\ufffd", cursive',
    'hex escapes preserve literal commas, end after six digits, and replace invalid code points');
  query(fontFamilyCss(String.raw`Type\22 ;\a \3c /style>, system-ui`) === String.raw`"Type\";\a \3c /style>", system-ui`,
    'decoded quotes, control characters and style end tags are escaped in the generated CSS');
  const longName = 'Book' + ' '.repeat(8000) + 'Display';
  // Use the quickest batch so unrelated scheduler delays do not fail the scaling check.
  const elapsed = [0, 1, 2].map(() => {
    const start = performance.now();
    for (let i = 0; i < 4; i++) fontFamilyCss(longName);
    return performance.now() - start;
  });
  query(fontFamilyCss(longName) === '"Book Display", sans-serif' && Math.min(...elapsed) < 32,
    'long internal whitespace collapses and parses in under 8 ms per family');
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
  const src = 'data:font/woff2;base64,AAAA';
  const upload = (site, file) => addCustomFont(site, fontFileName(file), src);
  query(same(upload({}, 'Specimen.woff2').fonts, [{ name: 'Specimen', src }]),
    'an upload with a regular family name keeps the plain font entry');
  const uploaded = (file, fallback) => upload({ type: { h: { family: `"${fontFileName(file)}"` }, p: { family: fallback } } }, file);
  const activeFontRow = (html, attrs) => [...html.matchAll(/<button[^>]+>/g)]
    .some(([tag]) => tag.includes(attrs) && tag.includes('aria-pressed="true"'));
  for (const [file, fallback] of [['Serif.woff2', 'serif'], ['Monospace.woff2', 'Georgia, serif'], ['Cursive.woff2', 'system-ui']]) {
    const site = uploaded(file, fallback), name = site.fonts[0].name, head = siteStylesHead(site);
    query(head.includes(`@font-face { font-family: "${name}";`)
      && head.includes(`h1, h2, h3, h4, .header-title { font-family: "${name}", sans-serif; }`)
      && head.includes(`body, .header-nav-item, .header-action { font-family: ${fallback}; }`)
      && !head.includes(`family=${name}`),
      `an uploaded ${file} is used for headings and the paragraph fallback stays generic`);
    const sample = `style="font-family:&quot;${name}&quot;, sans-serif"`;
    query(activeFontRow(fontRowsHtml(site, 'h', name), `data-ss-font="&quot;${name}&quot;" data-ss-custom`)
      && siteFontFamily(site.type.h.family, site).css === `"${name}", sans-serif`
      && siteStylesHtml(site, 'Headings').includes(sample),
      `the custom ${name} picker row is active and its selected sample uses the uploaded face`);
  }
  const generics = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong'];
  for (const name of generics) {
    const site = { fonts: [{ name, src }], type: { h: { family: name } } };
    const pick = `"${name}"`, head = siteStylesHead(site);
    query(head.includes(`h1, h2, h3, h4, .header-title { font-family: ${pick}, sans-serif; }`)
      && !head.includes('fonts.googleapis.com'), `legacy ${name} uses the uploaded face without a Google Fonts request`);
    const picker = fontPickerStyles(site, 'h');
    query(picker.type.h.family === pick && site.type.h.family === name && same(customFontNames(site), [pick])
      && activeFontRow(fontRowsHtml(picker, 'h', name), `data-ss-font="&quot;${name}&quot;" data-ss-custom`)
      && siteStylesHtml(site, 'Headings').includes(`style="font-family:&quot;${name}&quot;, sans-serif"`),
      `legacy ${name} activates the Custom row and uses the uploaded face in the editor`);
    query(same(pickedFonts(site), []) && same(inUse(site), ['Poppins']), `legacy ${name} is excluded from pickedFonts and In Use`);
    query([name, pick].every((family) => same(removeCustomFont(site, family), { fonts: [], type: { h: {} } })),
      `removing legacy ${name} by either spelling clears its heading pick`);
  }
  query(generics.every((keyword) => [keyword, keyword.toUpperCase()].every((name) => {
    const site = uploaded(`${name}.woff2`, keyword);
    return fontFamilyCss(keyword, site) === keyword && fontFamilyCss(site.type.h.family, site) === `"${name}", sans-serif`;
  })), 'bare lowercase CSS generics keep their meaning alongside uploads with the same name');
  query(generics.every((keyword) => {
    const name = keyword.toUpperCase();
    const legacy = { fonts: [{ name, src }] };
    return fontFamilyCss(name, legacy) === `"${name}", sans-serif`
      && fontFamilyCss(keyword, legacy) === keyword
      && fontFamilyCss(name, upload({}, `${name}.woff2`)) === keyword;
  }), 'the exact bare mixed-case name selects a legacy face, and new uploads require a quoted pick');

  const paragraphRule = 'body, .header-nav-item, .header-action { font-family: serif; }';
  const decodePick = (html, attr) => new RegExp(`${attr}="([^"]+)"`).exec(html)?.[1].replaceAll('&quot;', '"');
  const legacySerif = {
    type: { h: { family: 'Serif', weight: 600 }, p: { family: 'serif' }, misc: { family: '"Serif"' } },
    fonts: [{ name: 'Serif', src }],
  };
  const legacyHead = siteStylesHead(legacySerif);
  query(legacyHead.includes('h1, h2, h3, h4, .header-title { font-family: "Serif", sans-serif; }') && legacyHead.includes(paragraphRule),
    'legacy bare Serif uses the uploaded headings face and leaves the lowercase paragraph generic');
  query(same(pickedFonts(legacySerif), ['serif']) && !legacyHead.includes('fonts.googleapis.com'),
    'neither spelling of the uploaded Serif triggers a Google Fonts link');
  const legacyRows = fontRowsHtml(fontPickerStyles(legacySerif, 'h'), 'h', 'Serif');
  const quotedRows = fontRowsHtml(fontPickerStyles(legacySerif, 'misc'), 'misc', 'Serif');
  const legacyCustomRow = 'data-ss-font="&quot;Serif&quot;" data-ss-custom';
  query(activeFontRow(legacyRows, legacyCustomRow) && activeFontRow(quotedRows, legacyCustomRow)
    && legacySerif.type.h.family === 'Serif',
    'both saved spellings activate the same Custom row and opening it leaves the saved family intact');
  const legacyRemove = decodePick(legacyRows, 'data-ss-font-remove');
  query(legacyRemove === '"Serif"' && same(removeCustomFont(legacySerif, legacyRemove), {
    type: { h: { weight: 600 }, p: { family: 'serif' }, misc: {} }, fonts: [],
  }), 'removing Serif.woff2 clears both uploaded picks and preserves the lowercase generic and heading weight');
  const replacement = addCustomFont(legacySerif, 'Serif', 'data:font/woff2;base64,BBBB');
  query(same(replacement.fonts, [{ name: 'Serif', src: 'data:font/woff2;base64,BBBB', quoted: true }])
    && same(replacement.type, { ...legacySerif.type, h: { family: '"Serif"', weight: 600 } })
    && legacySerif.type.h.family === 'Serif',
    'replacing a legacy font file preserves the heading selection and the generic paragraph');

  const headingRule = 'h1, h2, h3, h4, .header-title { font-family: "serif", sans-serif; }';
  const beforeSerif = { type: { h: { weight: 600 }, p: { family: 'serif' } } };
  const withSerif = upload(beforeSerif, 'serif.woff2');
  const beforePick = fontRowsHtml(withSerif, 'h', 'serif');
  const customPick = decodePick(beforePick, 'data-ss-font');
  const genericRow = 'data-ss-font="serif"';
  const customRow = 'data-ss-font="&quot;serif&quot;" data-ss-custom';
  query(same(withSerif.fonts, [{ name: 'serif', src, quoted: true }])
    && customPick === '"serif"' && !activeFontRow(beforePick, customRow),
    'uploading serif.woff2 adds a distinct unselected Custom row');
  query([beforeSerif, withSerif].every((site) => siteStylesHead(site).includes(paragraphRule))
    && fontPickerStyles(withSerif, 'p') === withSerif && inUse(withSerif).includes('serif'),
    'uploading serif.woff2 preserves the already-selected generic Paragraphs CSS');
  const serifHeadings = { ...withSerif, type: { ...withSerif.type, h: { ...withSerif.type.h, family: customPick } } };
  const serifHead = siteStylesHead(serifHeadings);
  query(serifHead.includes(headingRule) && serifHead.includes(paragraphRule),
    'choosing the uploaded serif for Headings keeps the Paragraphs generic CSS');
  query(same(pickedFonts(serifHeadings), ['serif']) && !serifHead.includes('family=serif:'),
    'the quoted upload is absent from pickedFonts and the generic needs no Google Fonts link');
  const headingRows = fontRowsHtml(serifHeadings, 'h'), paragraphRows = fontRowsHtml(serifHeadings, 'p');
  query(activeFontRow(headingRows, customRow) && !activeFontRow(headingRows, genericRow),
    'Headings marks the uploaded serif active');
  query(activeFontRow(paragraphRows, genericRow) && !activeFontRow(paragraphRows, customRow),
    'Paragraphs keeps the bare serif active while the uploaded row stays off');
  const removePick = decodePick(paragraphRows, 'data-ss-font-remove');
  const removedSerif = removeCustomFont(serifHeadings, removePick);
  const removedHead = siteStylesHead(removedSerif);
  query(removePick === customPick && same(removedSerif, { ...beforeSerif, fonts: [] }),
    'removing serif.woff2 clears the uploaded Headings pick and preserves Paragraphs and the heading weight');
  query(removedHead.includes(paragraphRule) && !removedHead.includes(headingRule)
    && !removedHead.includes('@font-face { font-family: "serif"')
    && activeFontRow(fontRowsHtml(removedSerif, 'p'), genericRow),
    'after removing serif.woff2 the generic Paragraphs selection stays active and its CSS stays bare');

  const monoSheet = typeSheetHtml(uploaded('monospace.woff2', 'system-ui'));
  query(monoSheet.includes('font-family:&quot;monospace&quot;, sans-serif;') && monoSheet.includes('font-family:monospace;'),
    'the type sheet uses the uploaded heading face and keeps the built-in monospace specimen generic');
  const serifSite = uploaded('serif.woff2', 'Georgia, serif');
  const serifPage = exportHtml({ ...model, siteStyles: serifSite }, '');
  query(serifPage.includes('h1, h2, h3, h4, .header-title { font-family: "serif", sans-serif; }')
    && serifPage.includes('body, .header-nav-item, .header-action { font-family: Georgia, serif; }'),
    'export keeps the uploaded lowercase name distinct from the generic inside a stack');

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
    const specimen = row('Type & Specimen'), backslash = row(String.raw`Letter\\Press`);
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
  query(pairRows.includes('>Pairs with Helvetica Neue<') && pairRows.includes('data-pair-h="&quot;Helvetica Neue&quot;, Arial, sans-serif"'),
    'the pairing label shows the primary family and its sample keeps the fallback chain');
  const alreadyUsed = { type: { h: { family: 'Helvetica Neue' }, p: { family: 'Arial, Helvetica, sans-serif' } } };
  query(!pairsFor(alreadyUsed, 'p').fonts.includes('Arial'), 'a font already selected in a stack is omitted from pair suggestions');
};
