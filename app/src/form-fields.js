// A form's fields (parity/findings/FORMFIELDS.json): what each kind draws on the page, and the
// Edit Form Fields views. A label ending in (required) is a required field, as in FORMADD.json.
import { escapeHtml as e } from './render.js';
import { richSafe, safeUrl, unwrapUnsafeLinks } from './markdown.js';
import { COUNTRIES, PHONE_COUNTRIES } from './form-countries.js';
import { lookBox } from './code-look.js';
import { postHtmlSlot, POST_HTML_RUN_JS } from './form-post-html.js';
import { setsHtml } from './form-field-sets.js';
import { NUMBER_BOUNDS, numberRowsHtml, numberInputAttrs, writeNumberBound } from './form-number.js';
import { DATE_BOUNDS, dateRowsHtml, dateAttrs, dateBoundText, writeDateBound } from './form-date-range.js';
import { LIMIT_KEY, limitAttr, limitCountHtml, limitRowHtml, writeLimit } from './form-limit.js';
import { breakHtml, breakViewHtml } from './form-steps.js';
import { sortOrder, sortOptions, sortRowsHtml } from './form-option-sort.js';
import { DEFAULT_ZONE_LINE } from './form-timezone.js';
import { halfClass, widthRowHtml, writeWidth } from './form-width.js';
import { RATING_KEY, STAR_ICON, newRating, ratingHtml, ratingRowsHtml, writeStars } from './form-rating.js';

const REQ = '(required)';
export const isRequired = (l = '') => l.endsWith(REQ);
export const plainLabel = (l = '') => (isRequired(l) ? l.slice(0, -REQ.length) : l);
const withReq = (l, on) => plainLabel(l) + (on ? REQ : '');
const req = (t = '') => (isRequired(t) ? `${e(plainLabel(t))}<span class="req${plainLabel(t) ? '' : ' req--alone'}">${REQ}</span>` : e(t));

// Tile, kind, new field. New fields are not required. A new Checkbox or Radio has its options
// further apart than the imported Contact form's (drawn; T9.json): loose.
const opts = () => ['Option 1', 'Option 2'];
export const FIELD_TILES = [
  ['Name', 'name', () => ({ label: 'Name', parts: ['First Name', 'Last Name'] })],
  ['Text', 'text', () => ({ label: 'Text' })],
  ['Email', 'email', () => ({ label: 'Email' })],
  ['Phone', 'phone', () => ({ label: 'Phone' })],
  ['Text Area', 'textarea', () => ({ label: 'Text Area' })],
  ['Dropdown', 'select', () => ({ label: 'Dropdown', placeholder: 'Select an option', options: opts() })],
  ['Checkbox', 'checkbox', () => ({ label: 'Checkbox', options: opts(), loose: true })],
  ['Radio', 'radio', () => ({ label: 'Radio', options: opts(), loose: true })],
  ['Survey', 'survey', () => ({ label: 'Survey', options: opts() })],
  ['Address', 'address', () => ({ label: 'Address' })],
  ['Line', 'line', () => ({ label: 'Line', underline: true })],
  ['Website', 'website', () => ({ label: 'Website' })],
  ['Date', 'date', () => ({ label: 'Date' })],
  ['Number', 'number', () => ({ label: 'Number' })],
  ['Time', 'time', () => ({ label: 'Time' })],
  ['Currency', 'currency', () => ({ label: 'Currency', symbol: '$' })],
  ['Hidden', 'hidden', () => ({ label: 'Hidden' })],
  ['X', 'x', () => ({ label: 'X Username' })],
  ['File Upload', 'file', () => ({ label: 'File Upload', maxFiles: 1 })],
  // Ours (form-rating.js): three to ten stars, sent as the picked number.
  ['Rating', 'rating', newRating],
  // Ours (form-steps.js): the oracle's Add Field has none.
  ['Page Break', 'break', () => ({ label: 'Page Break' })],
];
// What each kind asks for, as the browser's autocomplete purpose (WCAG 1.3.5), so it offers the visitor's saved
// details. Name by part; Phone alone, then its number beside a country picker; Address in drawn order. Ours.
export const FIELD_PURPOSE = {
  name: ['given-name', 'family-name'],
  email: 'email',
  phone: ['tel', 'tel-national'],
  address: ['country-name', 'address-line1', 'address-line2', 'postal-code', 'address-level2'],
  website: 'url',
};
export const purposeAttr = (p) => (p ? ` autocomplete="${p}"` : '');
const tileOf = (f) => FIELD_TILES.find((t) => t[1] === (f.kind || 'text')) || FIELD_TILES[1];
export const newField = (name) => { const t = FIELD_TILES.find((x) => x[0] === name); return { kind: t[1], ...t[2]() }; };
// A field's kind can change within its group (ours, not read on the oracle): a single box to another single box,
// an option field to another option field. The label stays unless it is still the old kind's own name; the
// description, the required mark, a placeholder the new kind has, and options with their follow-ups carry over.
const BOX_KINDS = ['text', 'email', 'phone', 'textarea', 'website', 'number', 'date', 'time', 'currency', 'x'];
const OPTION_KINDS = ['select', 'checkbox', 'radio', 'survey'];
const PLACEHOLDER_KINDS = ['text', 'email', 'textarea', 'website', 'number', 'select'];
export const kindsLike = (f) => [BOX_KINDS, OPTION_KINDS].find((l) => l.includes(f.kind || 'text')) || null;
export function changeFieldKind(f, kind) {
  const from = tileOf(f), to = FIELD_TILES.find((t) => t[1] === kind);
  if (!to || from[1] === kind || !kindsLike(f)?.includes(kind)) return false;
  const old = { ...f }, fresh = to[2](), plain = plainLabel(old.label);
  for (const key of Object.keys(f)) delete f[key];
  Object.assign(f, { kind, ...fresh, label: withReq(plain === from[2]().label ? fresh.label : plain, isRequired(old.label)) });
  if (old.description) f.description = old.description;
  if (old.placeholder && PLACEHOLDER_KINDS.includes(kind)) f.placeholder = old.placeholder;
  if (old.limit && (kind === 'text' || kind === 'textarea')) f.limit = old.limit;
  if (OPTION_KINDS.includes(kind)) {
    f.options = old.options || fresh.options;
    if (old.follow) f.follow = old.follow;
    if ('loose' in fresh && ['checkbox', 'radio'].includes(from[1])) { if (old.loose) f.loose = true; else delete f.loose; }
  }
  return true;
}

// The oracle's list, with the site's country chosen.
// A Phone field's options carry their dial code, so the published page needs no country list.
const countryOptions = (list = COUNTRIES, dial = false) => list.map(([v, n, c]) => `<option value="${v}"${dial ? ` data-dial="${c}"` : ''}${v === 'NO' ? ' selected' : ''}>${e(n)}</option>`).join('');
// A Phone field's Country sets the prefix. It's what a visitor picks, so it stays out of the model (country.dial).
// Self-contained: page.html and the export run it from its source text.
export function bindPhonePrefix(d) {
  d.addEventListener('change', (ev) => {
    const s = ev.target.closest && ev.target.closest('.field-country select');
    const o = s && s.selectedOptions[0];
    if (o) s.closest('.phone-parts').querySelector('.form-input-prefix').textContent = `+${o.dataset.dial}`;
  });
}
// Hidden's Variable: letters and digits of any alphabet stay, upper case, and each other run is one _ (FORMFIELDS.json, hiddenVariable).
const variableOf = (f) => `SQF_${plainLabel(f.label).toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '_')}`;

const CHEVRON = '<svg class="form-chevron" viewBox="0 0 18 12" width="18" height="12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 3l7 7 7-7"/></svg>';
const PICK_ICONS = {
  date: '<rect x="1.5" y="2.5" width="13" height="12"/><path d="M1.5 6h13M5 1v3M11 1v3"/>',
  time: '<circle cx="8" cy="8" r="6.5"/><path d="M8 4v4.5l3 1.5"/>',
};
const UPLOAD = '<svg viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M11 17V6M6.5 10.5L11 6l4.5 4.5M4 3h14"/></svg>';
const LIKERT = ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'];
// A description's id is its control's plus -desc; the control's aria-describedby names it to a screen reader.
const desc = (f, tag = 'p', id = '') => (f.description ? `<${tag} class="description"${id ? ` id="${id}-desc"` : ''}>${e(f.description)}</${tag}>` : '');
const describedBy = (f, id) => (f.description ? ` aria-describedby="${id}-desc"` : '');
const ph = (f) => (f.placeholder ? ` placeholder="${e(f.placeholder)}"` : '');
// A control's id, unique on the page and so in its form; its label's for names it to a screen reader.
let fieldId = 0;
const nid = () => `fe-field-${++fieldId}`;
const forId = (id) => (id ? ` for="${id}"` : '');
// A second copy of a form on the page (desktop and phone differ on Lightbox) takes its own ids.
export const otherFieldIds = (html) => html.replace(/ (id|for|aria-labelledby|aria-describedby)="fe-field-/g, ' $1="fe-field-v');
const caption = (t, cls = '', id = '') => `<label class="caption"${forId(id)}><span class="caption-row${cls}">${req(t)}</span></label>`;

// The displayed http:// prefix lets visitors enter a domain with or without a scheme.
// IDNA maps alternative dots and compatibility digits before HTTP(S) checks the last label for IPv4.
const WEB_IGNORABLE = String.raw`\p{Default_Ignorable_Code_Point}`;
const WEB_OUTLINED = String.raw`\u{1CCF0}-\u{1CCF9}`;
const WEB_HAS_OUTLINED = URL.canParse?.('https://a.𜳰.com') === true;
const WEB_DISALLOWED_NUMBERS = String.raw`[\u2488-\u249B\u{1F100}${WEB_HAS_OUTLINED ? '' : WEB_OUTLINED}]`;
const WEB_LABEL_CHARS = String.raw`\p{L}\p{M}\p{N}\-`;
// IDNA's middle dot rule requires an l on both sides after mapping.
const WEB_L = '[LlˡᴸₗℒℓⅬⅼＬｌ𝐋𝐥𝐿𝑙𝑳𝒍𝓁𝓛𝓵𝔏𝔩𝕃𝕝𝕷𝖑𝖫𝗅𝗟𝗹𝘓𝘭𝙇𝙡𝙻𝚕]';
const WEB_MIDDLE_DOT = String.raw`(?<=${WEB_L}${WEB_IGNORABLE}*)\u00B7(?=${WEB_IGNORABLE}*${WEB_L})`;
const WEB_LABEL = String.raw`(?![${WEB_LABEL_CHARS}\u00B7]*${WEB_DISALLOWED_NUMBERS})[\p{L}\p{N}](?:(?:[${WEB_LABEL_CHARS}]|${WEB_MIDDLE_DOT})*[\p{L}\p{M}\p{N}])?`;
const WEB_DOT = String.raw`[.\u3002\uFF0E\uFF61]`;
// Only digits that map to ASCII enter the IPv4 check. Other scripts keep their own digits.
const WEB_DIGITS = `0-9¹²³⁰⁴-⁹₀-₉①-⑳⓪㉑-㉟㊱-㊿０-９𝟎-𝟿🯰-🯹${WEB_HAS_OUTLINED ? WEB_OUTLINED : ''}`;
const WEB_DECIMAL = String.raw`[${WEB_DIGITS}][${WEB_DIGITS}${WEB_IGNORABLE}]*`;
// The hex form also recognizes zero, x, and hex letters that IDNA folds to ASCII.
const WEB_ZERO = '0⁰₀⓪０𝟎𝟘𝟢𝟬𝟶🯰' + (WEB_HAS_OUTLINED ? '𜳰' : '');
const WEB_X = 'XxˣₓⅩⅹＸｘ𝐗𝐱𝑋𝑥𝑿𝒙𝒳𝓍𝓧𝔁𝔛𝔵𝕏𝕩𝖃𝖝𝖷𝗑𝗫𝘅𝘟𝘹𝙓𝙭𝚇𝚡';
const WEB_HEX_LETTERS = 'A-Fa-fªᴬᴮᴰᴱᵃᵇ-ᵉᶜᶠₐₑℂℬℭℯ-ℱⅅ-ⅇⅭⅮⅽⅾꟲꟳﬀＡ-Ｆａ-ｆ'
  + '𝐀-𝐅𝐚-𝐟𝐴-𝐹𝑎-𝑓𝑨-𝑭𝒂-𝒇𝒜𝒞𝒟𝒶-𝒹𝒻𝓐-𝓕𝓪-𝓯𝔄𝔅𝔇-𝔉𝔞-𝔣𝔸𝔹𝔻-𝔽𝕒-𝕗'
  + '𝕬-𝕱𝖆-𝖋𝖠-𝖥𝖺-𝖿𝗔-𝗙𝗮-𝗳𝘈-𝘍𝘢-𝘧𝘼-𝙁𝙖-𝙛𝙰-𝙵𝚊-𝚏';
const WEB_HEX = String.raw`[${WEB_ZERO}]${WEB_IGNORABLE}*[${WEB_X}][${WEB_DIGITS}${WEB_HEX_LETTERS}${WEB_IGNORABLE}]*`;
const WEB_DOMAIN = String.raw`(?:${WEB_LABEL}${WEB_DOT})*(?!${WEB_IGNORABLE}*(?:${WEB_DECIMAL}|${WEB_HEX})${WEB_DOT}?(?:[:\/?#]|$))${WEB_LABEL}${WEB_DOT}?`;
const WEB_OCTET = String.raw`(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)`;
const ipv4Pattern = (dot) => `(?:${WEB_OCTET}${dot}){3}${WEB_OCTET}`;
const WEB_IPV4 = ipv4Pattern(String.raw`\.`);
const WEB_HEXTET = String.raw`[\dA-Fa-f]{1,4}`;
// A double colon takes at least one of eight groups, and a dotted IPv4 tail takes two.
const WEB_COMPRESSED_IPV6 = Array.from({ length: 8 }, (_, before) => {
  const prefix = before ? `(?:${WEB_HEXTET}:){${before}}:` : '::';
  const remaining = 7 - before;
  const tails = [''];
  if (remaining >= 1) tails.push(`${WEB_HEXTET}(?::${WEB_HEXTET}){0,${remaining - 1}}`);
  if (remaining >= 2) tails.push(`(?:${WEB_HEXTET}:){0,${remaining - 2}}${WEB_IPV4}`);
  return `${prefix}(?:${tails.join('|')})`;
});
const WEB_IPV6 = [`(?:${WEB_HEXTET}:){6}(?:${WEB_HEXTET}:${WEB_HEXTET}|${WEB_IPV4})`, ...WEB_COMPRESSED_IPV6].join('|');
const WEB_PORT = String.raw`0*(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5])`;
const WEBSITE_PATTERN = String.raw`(?:[Hh][Tt][Tt][Pp][Ss]?:\/\/|(?=${WEB_LABEL}${WEB_DOT}))(?:${ipv4Pattern(WEB_DOT)}${WEB_DOT}?|${WEB_DOMAIN}|\[(?:${WEB_IPV6})\])(?::${WEB_PORT})?(?:[\/?#]\S*)?`;

// Follow-up questions (FORMFIELDS.json, followUp). Kept per option in f.follow, next to f.options.
export const followOf = (f, i) => f.follow?.[i] || [];
export function addFollow(f, i, tile) {
  f.follow ||= [];
  (f.follow[i] ||= []).push(newField(tile));
  return f.follow[i].length - 1;
}
const tidyFollow = (f) => { if (f.follow && !f.follow.some((l) => l?.length)) delete f.follow; };
export function deleteFollow(f, i, k) { f.follow[i].splice(k, 1); tidyFollow(f); }
export function deleteOption(f, i) {
  f.options.splice(i, 1);
  f.follow?.splice(i, 1);
  tidyFollow(f);
}
export function moveOption(f, from, to) {
  const [o] = f.options.splice(from, 1);
  f.options.splice(to, 0, o);
  if (f.follow) { f.follow.length = Math.max(f.follow.length, f.options.length); const [l] = f.follow.splice(from, 1); f.follow.splice(to, 0, l); }
}
// A copy right after the option, with no follow-ups of its own: the ones after it shift with their options.
export function duplicateOption(f, i) {
  f.options.splice(i + 1, 0, f.options[i]);
  if (f.follow?.length > i + 1) f.follow.splice(i + 1, 0, []);
}
// Pasted lines: the option becomes the first, the rest come right after it with no follow-ups of their own.
export function pasteOptions(f, i, lines) {
  f.options.splice(i, 1, ...lines);
  if (f.follow?.length > i + 1) f.follow.splice(i + 1, 0, ...lines.slice(1).map(() => []));
}
// An option's ... menu (followUp.menu). Duplicate, Move to Top, Move to Bottom and the sorts are ours, not read on the oracle,
// so they carry data-ff-ours; a follow-up's own option keeps the oracle's Delete Option alone. A move with nowhere to go is not offered.
export function optionMenuHtml(f, i, inFollow) {
  const row = (k, t, more = ' data-ff-ours') => `<button type="button" role="menuitem"${more} data-ff-pop="${k}">${t}</button>`;
  const del = row('delete', 'Delete Option', ' class="is-red"'), last = (f.options || []).length - 1;
  if (inFollow) return del;
  return `${row('follow', 'Add follow-up question', '')}${row('dup', 'Duplicate')}${i > 0 ? row('top', 'Move to Top') : ''}${i < last ? row('bottom', 'Move to Bottom') : ''}${sortRowsHtml(f)}${del}`;
}
export const OPTION_MENU_LABELS = { dup: 'Option duplicated', top: 'Option moved to top', bottom: 'Option moved to bottom', 'sort-az': 'Options sorted', 'sort-za': 'Options sorted', delete: 'Option deleted' };
// A sort gives back where option i went, for the focus.
export function optionMenuAct(f, i, act) {
  if (act === 'sort-az' || act === 'sort-za') { const at = sortOrder(f, act.slice(5)).indexOf(i); sortOptions(f, act.slice(5)); return at; }
  if (act === 'dup') duplicateOption(f, i);
  else if (act === 'top') moveOption(f, i, 0);
  else if (act === 'bottom') moveOption(f, i, f.options.length - 1);
  else if (act === 'delete') deleteOption(f, i);
}
// They draw under the field, in option order, only for what a visitor picked. While editing none draws.
// A hidden one sits in a disabled fieldset, so its required control does not hold the form's submit.
const followJs = (skip) => `if(document.querySelector('.fluid-engine.is-editing')&&!document.body.classList.contains('is-preview'))return;if(event.target.closest('.followup-question-container'))return;var t=this.firstElementChild,s=t.querySelector('select'),a=t.querySelectorAll('input'),q=t.querySelectorAll('fieldset.item');this.querySelectorAll(':scope > .followup-question-container').forEach(function(x){var i=+x.dataset.fu;x.firstElementChild.disabled=x.hidden=!(q.length?q[i].querySelector('input:checked'):s?s.selectedIndex-${skip}===i:a[i].checked)})`;
// A required Checkbox needs one box ticked: every box is required until one is, then none is.
const BOX_JS = "var a=this.querySelectorAll(':scope > .option input'),n=[].some.call(a,function(x){return x.checked});a.forEach(function(x){x.required=!n})";
// A File Upload lists what was picked under its box (ours: the oracle's chosen-file look was not read). Each row's
// Remove takes its file back out, rebuilding input.files; with a Max Files above 1 a new pick adds up to that number.
const FILE_DRAW = "var d=new DataTransfer();k.forEach(function(f){d.items.add(f)});i.files=d.files;i._k=k;var z=function(b){return b<1e3?b+' B':b<1e6?(b/1e3).toFixed(1)+' KB':(b/1e6).toFixed(1)+' MB'};l.textContent='';k.forEach(function(f,j){var r=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.className='file-list-name';s.textContent=f.name+' ('+z(f.size)+')';b.type='button';b.className='file-list-remove';b.textContent='Remove';b.setAttribute('aria-label','Remove '+f.name);b.dataset.j=j;r.append(s,b);l.append(r)});if(o){var p=document.createElement('li');p.className='file-list-more';p.textContent=o+(o>1?' files were':' file was')+' left out: up to '+m+' files';l.append(p)}l.hidden=!l.children.length";
const FILE_PICK_JS = `var i=this,l=i.closest('.form-item').querySelector('.file-list'),m=+i.dataset.max||1,k=(i._k||[]).slice(),n=[].slice.call(i.files),o=0;if(m<2)k=n.length?n.slice(0,1):k;else n.forEach(function(f){if(k.length<m)k.push(f);else o++});${FILE_DRAW}`;
const FILE_REMOVE_JS = `var b=event.target.closest('.file-list-remove');if(!b)return;var l=this,i=l.parentNode.querySelector('input[type=file]'),m=+i.dataset.max||1,k=(i._k||[]).slice(),o=0;k.splice(+b.dataset.j,1);${FILE_DRAW};(l.querySelector('.file-list-remove')||i).focus()`;
let radioGroup = 0; // a name per group, so a press on one radio lets go of the other
export function formFieldHtml(f, ctl, zone = DEFAULT_ZONE_LINE) {
  const html = oneFieldHtml(f, ctl, zone);
  if (!f.follow?.some((l) => l?.length)) return halfClass(html, f);
  const after = f.follow.flatMap((l, i) => (l || []).map((x) => `<div class="followup-question-container" data-fu="${i}" hidden><fieldset class="followup-fields" disabled>${oneFieldHtml(x, (h) => h)}</fieldset></div>`)).join('');
  return halfClass(`<div class="form-followed" onchange="${followJs(f.placeholder != null ? 1 : 0)}">${html}${after}</div>`, f);
}
// One field on the page. ctl wraps the form's first control for First Input Highlight.
// A required field's control is required too, so the browser holds a submit with it empty.
function oneFieldHtml(f, ctl, zone = DEFAULT_ZONE_LINE) {
  const rq = isRequired(f.label) ? ' required' : '';
  const id = nid();
  const db = describedBy(f, id);
  const title = `<label class="title"${forId(id)}>${req(f.label)}</label>${desc(f, 'p', id)}`;
  const legend = `<legend>${req(f.label)}</legend>${desc(f, 'p', id)}`;
  const P = FIELD_PURPOSE[f.kind], ac = (i) => purposeAttr(Array.isArray(P) ? P[i] : i === undefined ? P : '');
  const affix = (sign, wide = false, more = '') => ctl(`<span class="form-affix${wide ? '' : ' form-affix--short'}"><span class="form-input-prefix">${e(sign)}</span><input type="text"${more} id="${id}"${db}${ph(f)}${ac()}${rq}></span>`);
  const pick = (type, more = '') => ctl(`<span class="form-pick"><input type="${type}" id="${id}"${db}${more}${rq}><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">${PICK_ICONS[type]}</svg></span>`);
  switch (f.kind) {
    case 'name': {
      const parts = (f.parts || []).map((p, i) => [p, i]).filter(([, i]) => !f.hide?.[i]);
      return `<fieldset class="form-item form-name"${db}>${legend}<div class="name-parts">${parts.map(([p, i]) => { const pid = nid(); return `<div class="field">${caption(p, '', pid)}${ctl(`<input type="text" id="${pid}"${ac(i)}${isRequired(p) ? ' required' : ''}>`)}</div>`; }).join('')}</div></fieldset>`;
    }
    case 'textarea': return `<div class="form-item">${title}${ctl(`<textarea id="${id}"${db}${ph(f)}${limitAttr(f)}${rq}></textarea>`)}${limitCountHtml(f)}</div>`;
    case 'checkbox':
    case 'radio': { const group = `form-radio-${++radioGroup}`; const box = f.kind === 'checkbox' && rq; return `<fieldset class="form-item form-checkbox${f.kind === 'radio' ? ' form-radio' : ''}${f.loose ? ' form-checkbox--loose' : ''}"${db}${box ? ` onchange="${BOX_JS}"` : ''}>${legend}${(f.options || []).map((o) => `<div class="option"><label><input type="${f.kind}"${f.kind === 'radio' ? ` name="${group}"${rq}` : rq}><span>${e(o)}</span></label></div>`).join('')}</fieldset>`; }
    case 'select': return `<div class="form-item form-select">${title}${ctl(`<span class="form-select-box"><select id="${id}"${db}${f.placeholder != null ? ' class="is-empty"' : ''}${rq}>${f.placeholder != null ? `<option${rq && ' value=""'}>${e(f.placeholder)}</option>` : ''}${(f.options || []).map((o) => `<option>${e(o)}</option>`).join('')}</select>${CHEVRON}</span>`)}</div>`;
    // No one control to point at: the title names the questions' group. It stays a label.title for the form's CSS.
    case 'survey': return `<div class="form-item form-survey" role="group" aria-labelledby="${id}-title"${db}><label class="title" id="${id}-title">${req(f.label)}</label>${desc(f, 'p', id)}${(f.options || []).map((o) => { const group = `form-radio-${++radioGroup}`; return `<fieldset class="item"><legend class="question">${e(o)}</legend><div class="likert-options">${LIKERT.map((l) => `<div class="option"><label><input type="radio" name="${group}"${rq}><span>${l}</span></label></div>`).join('')}</div></fieldset>`; }).join('')}</div>`;
    // A Phone with no captions is named by its legend. Its number brings up a phone pad, as a Number's brings up a digit pad.
    case 'phone': { const cid = nid(); return `<fieldset class="form-item form-phone"${db}><legend id="${id}-legend">${req(f.label)}</legend>${desc(f, 'p', id)}<div class="phone-parts">${f.countryCode ? `<div class="field field-country">${caption('Country', '', cid)}${ctl(`<span class="form-select-box"><select id="${cid}">${countryOptions(PHONE_COUNTRIES, true)}</select>${CHEVRON}</span>`)}</div><div class="field">${caption('Number', '', id)}${ctl(`<span class="form-affix"><span class="form-input-prefix">+47</span><input type="text" inputmode="tel" id="${id}"${ac(1)}${rq}></span>`)}</div>` : `<div class="field">${ctl(`<input type="text" inputmode="tel" id="${id}" aria-labelledby="${id}-legend"${ac(0)}${rq}>`)}</div>`}</div></fieldset>`; }
    case 'address': { const [a1, a2, pc, ct] = [nid(), nid(), nid(), nid()]; return `<fieldset class="form-item form-address"${db}>${legend}<div class="field">${caption('Country', ' caption-row--lead', id)}${ctl(`<span class="form-select-box"><select id="${id}"${ac(0)}>${countryOptions()}</select>${CHEVRON}</span>`)}</div><div class="field">${caption(`Address Line 1${REQ}`, '', a1)}<input type="text" id="${a1}"${ac(1)}${rq}></div><div class="field">${caption('Address Line 2', '', a2)}<input type="text" id="${a2}"${ac(2)}></div><div class="address-row"><div class="field">${caption(`Postal Code${REQ}`, '', pc)}<input type="text" id="${pc}"${ac(3)}${rq}></div><div class="field">${caption(`City / Town${REQ}`, '', ct)}<input type="text" id="${ct}"${ac(4)}${rq}></div></div></fieldset>`; }
    case 'line': return `<div class="form-item form-line${f.underline ? ' underline' : ''}"><div class="title">${req(f.label)}</div>${desc(f, 'div')}</div>`;
    case 'website': return `<div class="form-item">${title}${affix('http://', true, ` inputmode="url" pattern="${e(WEBSITE_PATTERN)}"`)}</div>`;
    case 'currency': return `<div class="form-item">${title}${affix(f.symbol ?? '$', false, ' inputmode="decimal" data-fe-num')}</div>`;
    case 'x': return `<div class="form-item">${title}${affix('@')}</div>`;
    case 'date': return `<div class="form-item">${title}${pick('date', dateAttrs(f))}</div>`;
    case 'time': return `<div class="form-item form-time">${title}${pick('time')}<p class="caption-text">${e(zone)}</p></div>`;
    case 'file': return `<div class="form-item">${title}<div class="file-upload"><label><input type="file" id="${id}"${db}${fileAttrs(f)} data-max="${f.maxFiles || 1}" onchange="${FILE_PICK_JS}"${rq}><span class="file-upload-in"><span class="file-upload-ic">${UPLOAD}</span><span>Add a File</span></span></label></div><ul class="file-list" aria-live="polite" onclick="${FILE_REMOVE_JS}" hidden></ul></div>`;
    case 'rating': return ratingHtml(f, { legend, db, rq, group: `form-radio-${++radioGroup}` });
    case 'hidden': return '';
    case 'break': return breakHtml(f);
    default: return `<div class="form-item">${title}${ctl(`<input${f.kind === 'number' ? numberInputAttrs(f) : ` type="${f.kind === 'email' ? 'email' : 'text'}"`} id="${id}"${db}${ph(f)}${limitAttr(f)}${ac()}${rq}>`)}${limitCountHtml(f)}${f.signup ? `<div class="form-signup"><label><input type="checkbox"><span>${e(f.signup)}</span></label></div>` : ''}</div>`;
  }
}

// A File Upload takes the switched-on types' extensions, and more than one file when its max allows.
// The switch on with no type picked restricts nothing.
function fileAttrs(f) {
  const exts = [...new Set(FILE_TYPES.filter((_, i) => f.fileTypes?.[i]).flatMap((t) => t.match(/\.\w+/g)))];
  return `${exts.length ? ` accept="${exts.join(',')}"` : ''}${(f.maxFiles || 1) > 1 ? ' multiple' : ''}`;
}

// After a submit (FORMFIELDS.json, postSubmit). The editor shows it while its view is open; a real
// submit shows the same, which is inferred: a submit writes to form storage (0005).
import { THANKS } from './form-thanks.js';
export { THANKS };
export const postOf = (b) => ({ redirect: false, message: THANKS, align: 'left', position: 'top', html: '', href: '', ...b.post });
// The message is the box's rich text. One from before that, or from a file, is plain lines.
export const messageHtml = (m) => (!m ? '' : /^\s*<(p|h[1-4]|pre)[\s>]/i.test(m) ? richSafe(m) : m.split('\n').map((l) => `<p>${e(l)}</p>`).join(''));
// A message left as it came is marked, so the published page writes it in the page's language (form-errors.js).
export const thanksAttr = (p) => (p.message === THANKS ? ' data-fe-thanks' : '');
export function formPostHtml(b, hold = false) { // hold: on the canvas, the Post-Submit HTML waits for raw-held.js
  const p = postOf(b);
  return `<div class="form-post form-post--${e(p.position)}"><div class="form-submission-text form-submission-text--align-${e(p.align)}" role="status" tabindex="-1"${thanksAttr(p)}>${unwrapUnsafeLinks(messageHtml(p.message))}</div>${postHtmlSlot(p.html, hold)}</div>`;
}
// In a frame, as our editor's Preview is, a redirect stays put and shows the message.
// A redirect safeUrl refuses, such as javascript:, is none.
const redirectOf = (p) => (p.redirect && p.href && safeUrl(p.href) ? p.href : '');
// The target rides on the form as data-redirect, so page.html can point /<page> at page.html?page=<page>.
export const formRedirectAttr = (b) => { const href = redirectOf(postOf(b)); return href ? ` data-redirect="${e(href)}"` : ''; };
// The message takes the focus from the now hidden button, so a screen reader reads it.
// First the button shows Site Styles > Forms > Effects > Submit Button Validation for a moment: the pick is
// --form-submit-button-style (form-rows.js), Ellipsis when none, drawn by site.css; Label swaps the words.
// A second press while it sends does nothing. Once sent it fires fe-form-sent, which clears the kept copy (form-draft.js),
// and the Post-Submit HTML is put in place and run (form-post-html.js).
export const FORM_SENDING_MS = 600;
export function formSubmitJs(b) {
  const p = postOf(b);
  const go = `${redirectOf(p) ? `if((top===self||self.__feTop===true)){${p.newTab ? `window.open(f.dataset.redirect,'_blank')` : `location.href=f.dataset.redirect`};return}` : ''}w.classList.add('is-submitted');${POST_HTML_RUN_JS};var t=w.querySelector('.form-submission-text');if(t)t.focus()`;
  return `var f=this,w=f.parentNode,s=f.querySelector('.form-submit');if(s.classList.contains('is-sending'))return false;`
    + `var k=getComputedStyle(document.body).getPropertyValue('--form-submit-button-style').trim()||'ellipsis',x=s.textContent;s.dataset.sending=k;s.classList.add('is-sending');if(k==='label')s.textContent=window.__feWords?window.__feWords().sending:'Submitting';`
    + `var u=function(){s.classList.remove('is-sending');delete s.dataset.sending;s.textContent=x},d=function(){u();f.dispatchEvent(new CustomEvent('fe-form-sent',{bubbles:true}));${go}};`
    + `if(f.dataset.send&&window.__feFormSend)window.__feFormSend(f,d,u);else setTimeout(d,${FORM_SENDING_MS});return false`; // Storage's Send to (form-send-to.js)
}

// A form's Lightbox (FORMFIELDS.json, lightbox). The button and its rows are read. What the button
// opens is ours: the oracle opens it only after a Save, so it is not read (decision 0005).
const inkOn = (css) => {
  const hex = css.match(/^#([0-9a-f]{6})/i)?.[1];
  const [r, g, b] = hex ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : (css.match(/\d+(\.\d+)?/g) || [255, 255, 255]).map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#000' : '#fff';
};
// The opened copy is kept hidden on close and shown again, so what was typed stays. A sent one, or
// one the editor took away, is made again from the form.
const LB_OPEN = "if(document.querySelector('.fluid-engine.is-editing')&&!document.body.classList.contains('is-preview'))return;var n=this.feLb;if(n&&n.classList.contains('is-open'))return;if(n&&(!n.isConnected||n.querySelector('.is-submitted'))){n.remove();n=null}"
  + "if(!n){n=this.feLb=this.parentNode.nextElementSibling.cloneNode(true);n.querySelectorAll('[id^=fe-field-]').forEach(function(x){x.id+='-lb'});n.querySelectorAll('[for^=fe-field-]').forEach(function(x){x.htmlFor+='-lb'});['aria-labelledby','aria-describedby'].forEach(function(a){n.querySelectorAll('['+a+'^=fe-field-]').forEach(function(x){x.setAttribute(a,x.getAttribute(a)+'-lb')})});document.body.append(n)}n.classList.add('is-open');"
  // The page under it does not scroll while it is open: the same lock as the image lightbox (lightbox.js).
  + "var r=document.documentElement;if(r.feScroll)r.feScroll.n++;else{var b=innerWidth-r.clientWidth,k=r.feScroll={n:1,o:r.style.overflow,p:r.style.paddingRight,x:scrollX,y:scrollY};r.style.overflow='hidden';if(b>0)r.style.paddingRight=parseFloat(getComputedStyle(r).paddingRight)+b+'px';"
  + "r.feUnlock=function(a){if(r.feScroll!==k||--k.n>0&&!a)return;r.style.overflow=k.o;r.style.paddingRight=k.p;delete r.feScroll;delete r.feUnlock;scrollTo({left:k.x,top:k.y,behavior:'instant'})}}"
  // A dialog: the focus goes to its first field, Tab wraps inside it, Escape closes it, and closing
  // puts the focus back on the button that opened it.
  + "n.h=this;var L=function(){return [].filter.call(n.querySelectorAll('a[href],button,input,select,textarea,[tabindex]'),function(x){return !x.disabled&&x.tabIndex>=0&&x.getClientRects().length})};"
  + "var f=L(),g=f.filter(function(x){return !x.classList.contains('form-lightbox-close')})[0]||f[0];g&&g.focus();"
  + "n.onkeydown=function(e){if(e.key==='Escape'){e.preventDefault();n.classList.remove('is-open');var u=document.documentElement.feUnlock;u&&u();n.h.focus();return}if(e.key!=='Tab')return;var t=L(),a=t[0],z=t[t.length-1],c=document.activeElement;"
  + "if(!a)return e.preventDefault();if(e.shiftKey?c===a||!n.contains(c):c===z){e.preventDefault();(e.shiftKey?z:a).focus()}}";
const LB_CLOSE = "var l=this.closest('.form-lightbox');l.classList.remove('is-open');var u=document.documentElement.feUnlock;u&&u();l.h&&l.h.focus()";
// Lightbox, its Button Text and Background Color, Button Alignment and Button Style are per view: the
// phone follows desktop on each one until the phone changes that one, and then keeps it (FORMFIELDS.json,
// phone). The form's own Button Text is one value for both views.
export const formView = (b, view = 'desktop') => {
  const o = view === 'mobile' ? b.formMobile || {} : {};
  const own = (k) => (k in o ? o[k] : b[k]);
  return { lightbox: !!own('lightbox'), lightboxText: own('lightboxText') || '', buttonAlign: own('buttonAlign') || 'left', buttonStyle: own('buttonStyle') || 'primary', lightboxBg: own('lightboxBg') || 'rgb(255, 255, 255)' };
};
// The default is left out on desktop. On the phone it stays, because it differs from following desktop.
export function setFormView(b, view, key, v) {
  if (view === 'mobile') (b.formMobile ||= {})[key] = v;
  else if (v) b[key] = v;
  else delete b[key];
}
export const phoneStyle = (b) => { const d = formView(b).buttonStyle, m = formView(b, 'mobile').buttonStyle; return m === d ? '' : ` sqs-button-element--phone-${e(m)}`; };
export const phoneAlign = (kind, b) => { const d = formView(b).buttonAlign, m = formView(b, 'mobile').buttonAlign; return m === d ? '' : ` ${kind}--phone-${e(m)}`; };
// The popup's title is the Form Name, or the page's '<title> Form' the panel shows when it is empty, and it names the
// dialog. Its id is a field's, so the opened copy renames it with the rest (LB_OPEN).
export function formLightboxHtml(b, form, pageTitle = '') {
  const d = formView(b), m = formView(b, 'mobile'), bg = d.lightboxBg, tid = nid();
  const title = `<h2 class="form-lightbox-title" id="${tid}">${e(b.formName || `${pageTitle || 'Page'} Form`)}</h2>`;
  const phoneBg = m.lightboxBg === bg ? '' : `;--lb-bg-phone:${e(m.lightboxBg)};--lb-ink-phone:${inkOn(m.lightboxBg)}`;
  const word = d.lightboxText === m.lightboxText ? e(d.lightboxText || 'Open Form') : `<span class="lb-word--desktop">${e(d.lightboxText || 'Open Form')}</span><span class="lb-word--phone">${e(m.lightboxText || 'Open Form')}</span>`;
  return `<div class="lightbox-handle-wrapper lightbox-handle-wrapper--align-${d.buttonAlign}${phoneAlign('lightbox-handle-wrapper', b)}"><button type="button" class="lightbox-handle sqs-button-element--${d.buttonStyle}${phoneStyle(b)}" aria-haspopup="dialog" onclick="${LB_OPEN}">${word}</button></div>`
    + `<div class="form-lightbox"><div class="form-lightbox-shade" onclick="${LB_CLOSE}"></div><div class="form-lightbox-box${phoneBg ? ' form-lightbox-box--phone' : ''}" role="dialog" aria-modal="true" aria-labelledby="${tid}" style="--lb-bg:${e(bg)};--lb-ink:${inkOn(bg)}${phoneBg}"><button type="button" class="form-lightbox-close" aria-label="Close" onclick="${LB_CLOSE}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${title}${form}</div></div>`;
}

// The panel's views.
const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${d}</svg>`;
const ICONS = {
  name: '<rect x="3" y="5" width="18" height="14"/><circle cx="12" cy="10.5" r="2.2" fill="currentColor"/><path d="M7.5 19c.5-3 2.3-4.5 4.5-4.5s4 1.5 4.5 4.5" fill="currentColor"/>',
  text: '<path d="M5 6h14M12 6v13"/>',
  email: '<rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 18.5h3"/>',
  textarea: '<rect x="3.5" y="3.5" width="17" height="17"/><path d="M8.5 9h7M12 9v7"/>',
  select: '<rect x="2" y="7" width="20" height="10"/><path d="M12 10.5h6l-3 3z" fill="currentColor"/>',
  checkbox: '<rect x="3.5" y="3.5" width="17" height="17"/><path d="M8 12l3 3 5-6"/>',
  radio: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  survey: '<circle cx="4.5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="3"/><circle cx="19.5" cy="12" r="2" fill="currentColor"/><path d="M6.5 12h2.5M15 12h2.5"/>',
  address: '<path d="M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2"/>',
  line: '<path d="M2 12h20"/>',
  website: '<rect x="3.5" y="4.5" width="17" height="15"/><path d="M3.5 9h17M6.5 13h4v3h-4zM13 13h4"/>',
  date: '<rect x="3.5" y="4.5" width="17" height="15"/><path d="M3.5 9h17M14 13h4v3h-4z"/>',
  number: '<path d="M9.5 3.5L7.5 20.5M16.5 3.5l-2 17M4 9h17M3 15h17"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l4 2"/>',
  currency: '<rect x="2" y="6" width="20" height="12"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M5 9v6M19 9v6"/>',
  hidden: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/><path d="M4 20L20 4"/>',
  x: '<path d="M4 4l16 16M20 4L4 20" /><path d="M4 4h4l12 16h-4z"/>',
  file: '<path d="M12 21V8M7 13l5-5 5 5M4 4h16"/>',
  break: '<path d="M5 3v5h14V3M5 21v-5h14v5M2 12h3M8 12h3M13 12h3M19 12h3"/>',
  rating: STAR_ICON,
};
const BACK = '<path d="M15 6l-6 6 6 6"/>', ARROW = '<path d="M9 6l6 6-6 6"/>';
const TRASH = '<path d="M5 7h14M9 7V4.5h6V7M6.5 7v13h11V7M10 10.5v6M14 10.5v6"/>';
const COPY = '<rect x="8.5" y="8.5" width="11" height="11"/><path d="M15.5 8.5V4.5h-11v11h4"/>';
const GRIP = '<span class="bp-acc-grip bp-ff-grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
const OGRIP = GRIP.replace('bp-ff-grip', 'bp-ffo-grip');
const DOTS = '<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>';
const nameOf = (f) => plainLabel(f.label) || tileOf(f)[0];
const head = (title) => `<div class="bp-ishape-head" data-drag-panel><button type="button" class="bp-back bp-fx-back" data-ff="back">${ic(BACK)}Back</button><span class="bp-ff-title">${e(title)}</span></div>`;

// A row says Required under its name, and its Duplicate (ours, not read on the oracle) shows on hover or focus,
// over the end of the name, so the read row keeps its layout.
function listHtml(fields) {
  const rows = fields.map((f, n) => {
    const name = e(plainLabel(f.label) || `Item ${n + 1}`); // an emptied label (FORMFIELDS.json, emptyLabel)
    return `<div class="bp-ff-row" data-ff="edit:${n}">${GRIP}<span class="bp-ff-ic">${ic(ICONS[tileOf(f)[1]])}</span><span class="bp-ff-txt"><span class="bp-ff-name">${name}</span>${isRequired(f.label) ? '<span class="bp-ff-req">Required</span>' : ''}</span><button type="button" class="bp-ff-dup" aria-label="Duplicate ${name}" data-ff="dup:${n}">${ic(COPY)}</button><button type="button" class="bp-ff-del" aria-label="Delete ${name}" data-ff="delete:${n}">${ic(TRASH)}</button><button type="button" class="bp-ff-go" aria-label="Navigate to ${name}">${ic(ARROW, 16)}</button></div>`;
  }).join('');
  return `${head('Edit Form Fields')}<div class="bp-ff bp-ff-list">${rows}<button type="button" class="bp-soc-add bp-ff-add" data-ff="add">Add Field</button></div>`;
}
const addHtml = (title = 'Add Field', act = 'tile') => `${head(title)}${act === 'tile' ? setsHtml() : ''}<div class="bp-ff bp-ff-tiles${act === 'fu-tile' ? ' is-follow' : ''}">${FIELD_TILES.filter(([, k]) => act !== 'fu-tile' || k !== 'break').map(([t, k], i) => `<button type="button" class="bp-ff-tile" tabindex="${i ? -1 : 0}" data-ff="${act}:${t}">${ic(ICONS[k])}<span>${act === 'fu-tile' && t === 'X' ? 'X Username' : t}</span></button>`).join('')}</div>`;

const swi = (set, on, label, off = false) => `<div class="sp-row bp-ff-sw${off ? ' is-off' : ''}"><span class="sp-label">${label}</span><label class="sp-switch"><input type="checkbox" aria-label="${label}" data-ff-set="${set}"${on ? ' checked' : ''}${off ? ' disabled' : ''}><span aria-hidden="true"></span></label></div>`;
const cap = (t) => `<div class="bp-soccap bp-ff-cap">${t}</div>`;
const line = (t, key, hint, v) => `${cap(t)}<input class="bp-socf" type="text" aria-label="${t}" data-ff-field="${key}" placeholder="${e(hint)}" value="${e(v ?? '')}">`;
const FILE_TYPES = ['Image (.png, .jpg, .tiff, .heic)', 'Document (.docx, .doc, .pdf, .txt)', 'Presentation (.pptx, .pdf)', 'Video (.mp4, .avi, .avchd, .flv)', 'Audio (.mp3, .wav, .aac, .mp4, .alac)'];
const required = (f) => swi('required', isRequired(f.label), 'Required');
const actions = (n) => `<div class="bp-ff-acts"><button type="button" class="bp-soc-add" data-ff="dup:${n}">Duplicate</button><button type="button" class="bp-soc-add bp-ff-red" data-ff="del:${n}">Delete</button></div>`;

// A field's option rows. An option with follow-ups is a row to open; a follow-up's own options have no follow-ups.
const optionRows = (f, n, inFollow = false) => (f.options || []).map((o, i) => {
  const many = followOf(f, i).length;
  if (many && !inFollow) return `<div class="bp-ffo-row is-follow" data-ff="opt:${n}:${i}">${OGRIP}<span class="bp-ffo-name"><span>${e(o)}</span><small>${many} follow-up${many > 1 ? 's' : ''}</small></span>${ic(ARROW, 22)}</div>`;
  return `<div class="bp-ffo-row">${OGRIP}<input type="text" placeholder="Option ${i + 1}" data-ff-opt="${i}" value="${e(o)}"><button type="button" class="bp-ffo-menu" aria-label="Open Menu" data-tip="Open menu" data-ff-menu="${n}:${i}">${ic(DOTS)}</button></div>`;
}).join('');
const fuLine = (t, key, hint, v) => `<div class="bp-fu-cap">${t}</div><span class="bp-fu-box"><input type="text" aria-label="${t}" data-ff-field="${key}" placeholder="${e(hint)}" value="${e(v ?? '')}"></span>`;
const fuSub = (t) => `<div class="bp-fu-sub">${t}</div>`;
// A follow-up's editor (followUp.editors): its own look and fewer rows than a field's.
function followHtml(f, n, i, k) {
  const kind = f.kind || 'text';
  const top = fuLine('Label', 'label', '', plainLabel(f.label));
  const description = fuLine('Description', 'description', 'Add description', f.description);
  const placeholder = fuLine('Placeholder', 'placeholder', 'Add placeholder', f.placeholder);
  let rows, ours = '';
  if (kind === 'hidden') {
    rows = `<div class="bp-ff-note bp-fu-hidden">Hidden fields can be used to track which URL your form traffic originates from. <span class="bp-ff-u" data-unbuilt title="Not built yet">Learn More.</span></div>${top}<div class="bp-fu-cap">Variable</div><span class="bp-fu-box bp-fu-var">${e(variableOf(f))}</span><div class="bp-ff-note bp-fu-tofill">To fill in this field, include the variable from the box above in the query string for this page.</div>${fuLine('Value', 'value', 'Default value', f.value)}`;
  } else {
    let more;
    if (kind === 'name') {
      const one = (x, t) => `${fuSub(t)}${swi(`show:${x}`, !f.hide?.[x], 'Show', !!f.hide?.[1 - x])}${!f.hide?.[x] ? swi(`require:${x}`, isRequired(f.parts?.[x]), 'Require') : ''}`;
      more = `${one(0, 'First Name')}${one(1, 'Last Name')}<div class="bp-ff-note bp-fu-atleast">At least one name field must be showing.</div>`;
    } else if (kind === 'phone') more = `${swi('countryCode', !!f.countryCode, 'Country dropdown')}${required(f)}`;
    else if (kind === 'line') more = swi('underline', !!f.underline, 'Underline');
    else if (kind === 'currency') more = `${fuLine('Currency symbol', 'symbol', '$', f.symbol)}${required(f)}`;
    else if (kind === 'file') {
      const allow = !!f.fileTypes, max = f.maxFiles || 1;
      more = `${required(f)}${swi('fileTypes', allow, 'Allow only specific file types')}${allow ? `<div class="bp-ff-types">${FILE_TYPES.map((t, x) => `<label class="sp-row"><span class="sp-label">${t}</span><input type="checkbox" aria-label="${t}" data-ff-set="fileType:${x}"${f.fileTypes[x] ? ' checked' : ''}></label>`).join('')}</div>` : ''}<div class="sp-row bp-ff-max"><span class="sp-label">Max number of files</span><input type="text" readonly aria-label="Max number of files" value="${max}"><button type="button" aria-label="decrement" data-ff="max:-1"${max <= 1 ? ' disabled' : ''}>${ic('<path d="M5 12h14"/>')}</button><button type="button" aria-label="increment" data-ff="max:1">${ic('<path d="M5 12h14M12 5v14"/>')}</button></div>`;
    } else if (kind === 'select' || kind === 'checkbox' || kind === 'radio' || kind === 'survey') {
      more = `${required(f)}${cap('Options').replace('bp-ff-cap', 'bp-ff-cap bp-ff-cap-opt')}${optionRows(f, n, true)}<button type="button" class="bp-soc-add bp-ffo-add" data-ff="opt-add">Add option</button>`;
    } else if (kind === 'address' || kind === 'date' || kind === 'time' || kind === 'x') more = required(f);
    else if (kind === 'rating') more = `${ratingRowsHtml(f, fuLine)}${required(f)}`;
    // Ours (Character Limit) under Delete Field, so the oracle's Required and Delete Field keep their places, as in a field's view.
    else { more = `${placeholder}${required(f)}`; ours = limitRowHtml(f, fuLine); }
    rows = `${top}${description}${more}`;
  }
  return `<div class="bp-ff-note bp-fu-note">Follows-ups appear when visitors select one of your form field options.</div>${rows}<button type="button" class="bp-fu-act bp-ff-red" data-ff="fu-del:${n}:${i}:${k}">Delete Field</button>${ours}`;
}
function optionHtml(f, n, i) {
  const list = followOf(f, i);
  return `<div class="bp-fu-cap">Option</div><span class="bp-fu-box"><input type="text" aria-label="Option" data-ff-opt="${i}" value="${e(f.options[i])}"></span>${fuSub(list.length > 1 ? 'Follow-ups' : 'Follow-up')}${list.map((x, k) => `<button type="button" class="bp-fu-row" data-ff="fu:${n}:${i}:${k}"><span class="bp-fu-ic">${ic(ICONS[tileOf(x)[1]], 22)}</span><span class="bp-fu-name">${e(nameOf(x))}</span>${ic(ARROW, 22)}</button>`).join('')}<button type="button" class="bp-fu-act bp-fu-add" data-ff="fu-add:${n}:${i}">Add follow-up</button><button type="button" class="bp-fu-act bp-fu-del bp-ff-red" data-ff="opt-del:${n}:${i}">Delete Option</button>`;
}
function editorHtml(f, n) {
  const k = f.kind || 'text', tile = tileOf(f)[0];
  const top = line('Label', 'label', tile === 'X' ? 'X' : tile, plainLabel(f.label));
  const description = `${cap('Description')}<textarea class="bp-socf bp-ff-area" rows="1" aria-label="Description" data-ff-field="description" placeholder="Add description">${e(f.description || '')}</textarea>`;
  const placeholder = line('Placeholder', 'placeholder', 'Add placeholder text', f.placeholder);
  let rows, ours = '';
  if (k === 'break') return breakViewHtml(f, line, actions(n));
  if (k === 'name') {
    const one = (i, t) => {
      const shown = !f.hide?.[i], otherOff = !!f.hide?.[1 - i];
      return `${cap(t)}${swi(`show:${i}`, shown, 'Show', otherOff)}${shown ? swi(`require:${i}`, isRequired(f.parts?.[i]), 'Require') : ''}`;
    };
    rows = one(0, 'First Name') + one(1, 'Last Name') + '<div class="bp-ff-note bp-ff-note-tight">At least one name field must be showing.</div>';
  } else if (k === 'hidden') {
    return `<div class="bp-ff-note bp-ff-intro">Hidden fields can be used to track which URL your form traffic originates from. <span class="bp-ff-u" data-unbuilt title="Not built yet">Learn More.</span></div>${line('Label', 'label', '', plainLabel(f.label))}${cap('Variable')}<div class="bp-ff-var">${e(variableOf(f))}</div><div class="bp-ff-note">To fill in this field, include the variable from the box above in the query string for this page.</div>${line('Value', 'value', 'Default Value', f.value)}<div class="bp-ff-note">If no value is passed through the query string, the default value above will be used.</div><button type="button" class="bp-soc-add bp-ff-red bp-ff-field-del" data-ff="del:${n}">Delete Field</button>${actions(n)}`;
  } else if (k === 'phone') {
    rows = `${swi('countryCode', !!f.countryCode, 'Show Country Code')}${swi('sms', false, 'SMS Marketing Opt-in', true).replace('bp-ff-sw', 'bp-ff-sw bp-ff-sms')}<div class="bp-ff-note bp-ff-note-sms">Allow people to sign up for SMS marketing through this form. <span class="bp-ff-u">SMS Subscribers</span> are automatically stored in Contacts.</div><div class="bp-ff-plan"><strong>SMS subscription required</strong><p>Select a plan to set up SMS marketing and start collecting opt-ins through this form.</p><button type="button" disabled data-unbuilt title="Not built yet">View plans</button></div>${required(f)}`;
  } else if (k === 'line') {
    rows = swi('underline', !!f.underline, 'Underline');
  } else if (k === 'currency') {
    rows = `${line('Currency Symbol', 'symbol', '$', f.symbol)}${required(f)}`;
  } else if (k === 'file') {
    const allow = !!f.fileTypes, max = f.maxFiles || 1;
    rows = `${required(f)}${cap('File Details')}${swi('fileTypes', allow, 'Allow only specific file types')}${allow ? `<div class="bp-ff-types">${FILE_TYPES.map((t, i) => `<label class="sp-row"><span class="sp-label">${t}</span><input type="checkbox" aria-label="${t}" data-ff-set="fileType:${i}"${f.fileTypes[i] ? ' checked' : ''}></label>`).join('')}</div>` : ''}<div class="sp-row bp-ff-max"><span class="sp-label">Max Number of Files</span><input type="text" readonly aria-label="Max Number of Files" value="${max}"><button type="button" aria-label="decrement" data-ff="max:-1"${max <= 1 ? ' disabled' : ''}>${ic('<path d="M5 12h14"/>')}</button><button type="button" aria-label="increment" data-ff="max:1">${ic('<path d="M5 12h14M12 5v14"/>')}</button></div>`;
  } else if (k === 'select' || k === 'checkbox' || k === 'radio' || k === 'survey') {
    const list = optionRows(f, n);
    rows = `${k === 'select' ? placeholder : ''}${required(f)}${cap('Options').replace('bp-ff-cap', 'bp-ff-cap bp-ff-cap-opt')}${list}<button type="button" class="bp-soc-add bp-ffo-add" data-ff="opt-add">Add option</button>`;
  } else if (k === 'rating') {
    rows = `${ratingRowsHtml(f, line)}${required(f)}`;
  } else if (k === 'phone' || k === 'address' || k === 'date' || k === 'time' || k === 'x') {
    rows = required(f);
    // A Date's bounds are ours, under Duplicate and Delete as Number's are.
    if (k === 'date') ours = dateRowsHtml(f, line);
  } else {
    rows = `${placeholder}${required(f)}`;
    // Ours (Character Limit, Number's bounds) go under Duplicate and Delete, so the oracle's rows keep their places
    // (FORMFIELDS.json: Required at 348, Duplicate and Delete at 400).
    ours = `${limitRowHtml(f, line)}${k === 'number' ? numberRowsHtml(f, line) : ''}`;
    // The form's first Email carries the sign-up row and verification (types.default:Email).
    if (k === 'email' && (f.signup != null || f.signupOff != null)) rows += `<div class="bp-ff-note">This email address will be stored in <span class="bp-ff-u">Contacts</span> as the contact for the form submission.</div>${swi('signup', f.signup != null, 'Email Signup')}<div class="bp-ff-note">Allow form submitters to sign up for your marketing emails. Subscribers will be automatically stored in <span class="bp-ff-u">Contacts</span>.</div>${cap('Verification')}${swi('confirm', false, 'Send confirmation email', true)}`;
  }
  return `${top}${description}${rows}${actions(n)}${ours}${widthRowHtml(f)}`;
}
// The Field Type list in the view's head, for a kind with others like it: the kind's icon over a native list.
function kindListHtml(f) {
  const list = kindsLike(f), k = f.kind || 'text';
  if (!list) return '';
  const opts = list.map((x) => `<option value="${x}"${x === k ? ' selected' : ''}>${FIELD_TILES.find((t) => t[1] === x)[0]}</option>`).join('');
  return `<span class="bp-ff-kind" data-tip="Field type">${ic(ICONS[k])}<select aria-label="Field Type" data-ff-kind>${opts}</select></span>`;
}

const ALIGN_ICONS = { left: '<path d="M4 6h16M4 10h11M4 14h16M4 18h11"/>', center: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', right: '<path d="M4 6h16M9 10h11M4 14h16M9 18h11"/>' };
const POSITION_ICONS = { top: '<path d="M4 4h16M12 21V8M8 12l4-4 4 4"/>', middle: '<path d="M4 12h16M12 2v7M9 6l3 3 3-3M12 22v-7M9 18l3-3 3 3"/>', bottom: '<path d="M4 20h16M12 3v13M8 12l4 4 4-4"/>' };
// Newsletter's Post-Submit is the form's without Alignment and Position, under its own title (CAP-T12NLPOST.json).
function postHtml(p, link, short) {
  const seg = (on, v, t) => `<button type="button" role="radio" aria-checked="${on}" class="bp-ffp-seg${on ? ' is-on' : ''}" data-ff="post-mode:${v}">${t}</button>`;
  const three = (k, cur, icons) => Object.entries(icons).map(([v, d]) => `<button type="button" role="radio" aria-checked="${cur === v}" aria-label="${v[0].toUpperCase()}${v.slice(1)}" class="bp-ffp-pick${cur === v ? ' is-on' : ''}" data-ff="post-${k}:${v}">${ic(d, 22)}</button>`).join('');
  const body = p.redirect
    ? `<div class="bp-ffp-link">${link}</div><div class="bp-ff-note bp-ffp-help">Add a URL to redirect the user after they submit the form.</div>`
    : `<div class="bp-soccap bp-ff-cap bp-ffp-cap">Message</div><div class="bp-ffp-msg${p.message ? '' : ' is-empty'}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message" data-ff-post="message">${messageHtml(p.message) || '<p><br></p>'}</div><div class="bp-ff-note bp-ffp-help">This message displays after users submit a form.</div>${short ? '' : `<div class="sp-row bp-ffp-row"><span class="sp-label">Alignment</span><span class="bp-ffp-three" role="radiogroup">${three('align', p.align, ALIGN_ICONS)}</span></div><div class="sp-row bp-ffp-row"><span class="sp-label">Position</span><span class="bp-ffp-three" role="radiogroup">${three('position', p.position, POSITION_ICONS)}</span></div>`}<div class="bp-soccap bp-ff-cap bp-ffp-cap bp-ffp-htmlcap">HTML</div>${lookBox('data-ff-post="html"', p.html, 'html', { placeholder: 'Add', label: 'HTML', cls: ' bp-ffp-code' })}<div class="bp-ff-note bp-ffp-help">HTML to be rendered in addition to the Post-Submit Message.</div>`;
  return `${head(short ? 'Post-Submit' : 'Edit Post-Submit')}<div class="bp-ff bp-ffp${short ? ' bp-ffp-short' : ''}"><div class="bp-soccap bp-ff-cap bp-ffp-cap bp-ffp-first">After Submission</div><div class="bp-ffp-segs" role="radiogroup">${seg(!p.redirect, 'message', 'Message')}${seg(p.redirect, 'redirect', 'Redirect')}</div>${body}</div>`;
}

export function formFieldsPanelHtml(c, view, linkField) {
  const fields = c.fields;
  if (view === 'ff-post') return postHtml(c.post, linkField(c.post.href, c.pages).replace('>Link<', '>Redirect Url<'), c.kind === 'newsletter');
  if (view === 'ff-add') return addHtml();
  const [v, a, b, k] = (view || '').split(':');
  if (v === 'ff-fuadd') return addHtml('Add Follow-Up', 'fu-tile');
  if (v === 'ff-opt') return `${head('Option Details')}<div class="bp-ff bp-fu">${optionHtml(fields[a], Number(a), Number(b))}</div>`;
  if (v === 'ff-fu') {
    const f = followOf(fields[a], b)[k];
    return `${head(nameOf(f)).replace('bp-ishape-head', 'bp-ishape-head bp-fu-head')}<div class="bp-ff bp-fu bp-ff-edit bp-ff-edit--${f.kind || 'text'}">${followHtml(f, Number(a), Number(b), Number(k))}</div>`;
  }
  if (view?.startsWith('ff-edit:')) {
    const n = Number(view.slice(8)), f = fields[n];
    return `${head(nameOf(f)).replace(/<\/div>$/, `${kindListHtml(f)}</div>`)}<div class="bp-ff bp-ff-edit bp-ff-edit--${f.kind || 'text'}">${editorHtml(f, n)}</div>`;
  }
  return listHtml(fields);
}

// A typed value: the label keeps its required mark. An empty value is no value. A Number's or a Date's bound may be
// refused (false).
export function writeFieldText(f, key, v) {
  if (key === 'label') f.label = withReq(v, isRequired(f.label));
  else if (NUMBER_BOUNDS.includes(key)) return writeNumberBound(f, key, v);
  else if (DATE_BOUNDS.includes(key)) return writeDateBound(f, key, v);
  else if (key === LIMIT_KEY) return writeLimit(f, v);
  else if (key === RATING_KEY) return writeStars(f, v);
  else if (v || key === 'symbol') f[key] = v;
  else delete f[key];
}
// What a typed box shows of its value, once a refused value is let go: a Date's bound reads as it was typed.
export const fieldBoxText = (f, key) => (DATE_BOUNDS.includes(key) ? dateBoundText(f[key]) : f[key] ?? '');
// A toggle, by the name the panel gave it.
export function writeFieldSet(f, set, on) {
  const [k, arg] = set.split(':'), i = Number(arg);
  if (k === 'required') f.label = withReq(f.label, on);
  else if (k === 'show') { f.hide = [...(f.hide || [false, false])]; f.hide[i] = !on; if (!f.hide.some(Boolean)) delete f.hide; }
  else if (k === 'require') f.parts[i] = withReq(f.parts[i], on);
  else if (k === 'countryCode' || k === 'underline' || k === 'weekdays') { if (on) f[k] = true; else delete f[k]; }
  else if (k === 'signup') { if (on) { f.signup = f.signupOff; delete f.signupOff; } else { f.signupOff = f.signup; delete f.signup; } }
  else if (k === 'fileTypes') { if (on) f.fileTypes = [false, false, false, false, false]; else delete f.fileTypes; }
  else if (k === 'fileType') f.fileTypes[i] = on;
  else if (k === 'width' && on) writeWidth(f, arg);
}
