// Save styles to a file and Open a styles file (Site Styles > Miscellaneous; ours, not read on the oracle). Save writes the
// site's styles (palette and its edits, fonts and their rows, buttons, forms, theme rows, spacing, animations) to
// <page name>-styles.json; Open reads such a file back. Only the styles travel, never the page itself.

export const STYLES_KIND = 'fluid-site-styles';
export const STYLES_MAX = 1024 * 1024; // a bigger file is refused unread

// The file's text: { kind, version: 1, siteStyles }.
export const stylesFile = (model) => JSON.stringify({ kind: STYLES_KIND, version: 1, siteStyles: model?.siteStyles || {} });

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Site styles a file brings carry no markup: their values are written into style elements and attributes, in the
// editor and on the published page. True when a value holds '<' or '>', or a '"' anywhere but a font family (a stack
// names "Helvetica Neue"). Custom CSS (css) is left to customCss, which breaks a '</style' before it is written.
export function stylesMarkup(v, key = '') {
  if (typeof v === 'string') return /[<>]/.test(v) || (v.includes('"') && key !== 'family');
  if (Array.isArray(v)) return v.some((x) => stylesMarkup(x, key));
  return !!v && typeof v === 'object' && Object.entries(v).some(([k, x]) => (key === '' && k === 'css' ? false : stylesMarkup(x, k)));
}

// A styles file's siteStyles, or { note } saying why it is refused. text is the file's text, size its bytes.
export function readStylesFile(text, size, name = 'The file') {
  if (size > STYLES_MAX) return { note: `${name} is over 1 MB; nothing changed` };
  let data = null;
  try { data = JSON.parse(text); } catch { return { note: `${name} is not JSON; nothing changed` }; }
  if (!isObject(data) || data.kind !== STYLES_KIND || !isObject(data.siteStyles)) return { note: `${name} is not a styles file; nothing changed` };
  if (stylesMarkup(data.siteStyles)) return { note: `${name} has markup in a style value; nothing changed` };
  return { siteStyles: data.siteStyles };
}

// The hidden file input Open a styles file uses (id styles-file-input), made once; picked(file) gets the chosen file.
export function stylesFileInput(picked) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json'; input.id = 'styles-file-input'; input.hidden = true;
  input.addEventListener('change', () => { const file = input.files?.[0]; if (file) picked(file); });
  document.body.append(input);
  return () => { input.value = ''; input.click(); };
}

// A picked file: its siteStyles, or { note }. Over 1 MB is refused before it is read.
export async function openStylesFile(file) {
  if (file.size > STYLES_MAX) return readStylesFile('', file.size, file.name);
  return readStylesFile(await file.text(), file.size, file.name);
}
