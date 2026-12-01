// Export Markdown of a Form block (export-markdown.js): its Form Name in bold, then its fields as a numbered list in the
// order the visitor meets them. Each is its label, '(required)' when it must be answered, and its kind in italics when
// it is not a plain text box; a Dropdown, Radio, Checkbox or Survey lists its choices under it. A Page Break is a
// '**Step 2: Title**' line; a Line or a Hidden field is left out, as the visitor never answers them.
import { isRequired, plainLabel } from './form-fields.js';
import { starsOf } from './form-rating.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// A Date bound (form-date-range.js) in words: 'today', 'in 2 days', '1 March 2026'.
const dayText = (b) => {
  if (b === 'today') return 'today';
  if (b && typeof b === 'object') return `in ${b.days} day${b.days === 1 ? '' : 's'}`;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(b);
};
const dateKind = (f) => {
  const from = f.earliest ? `from ${dayText(f.earliest)}` : '', to = f.latest ? `${from ? 'to' : 'until'} ${dayText(f.latest)}` : '';
  return ['date', [from, to].filter(Boolean).join(' '), f.weekdays ? 'weekdays only' : ''].filter(Boolean).join(', ');
};
// A Number's Minimum and Maximum (form-number.js): 'number 1-10', 'number from 1', 'number up to 10'.
const numberKind = (f) => {
  const lo = f.min != null && f.min !== '', hi = f.max != null && f.max !== '';
  return lo && hi ? `number ${f.min}-${f.max}` : lo ? `number from ${f.min}` : hi ? `number up to ${f.max}` : 'number';
};
const KINDS = {
  name: () => 'name', email: () => 'email', phone: () => 'phone', textarea: () => 'long text', address: () => 'address',
  website: () => 'website', date: dateKind, number: numberKind, time: () => 'time', x: () => 'X username',
  currency: (f) => `amount in ${f.symbol ?? '$'}`, file: () => 'file upload', rating: (f) => `rating, 1 to ${starsOf(f)} stars`,
  select: () => 'pick one', radio: () => 'pick one', checkbox: () => 'pick any', survey: () => 'rate each, Strongly Disagree to Strongly Agree',
};
const SKIP = ['line', 'hidden', 'break'];
const CHOICES = ['select', 'radio', 'checkbox', 'survey'];
const required = (f) => !!f.required || isRequired(f.label) || (f.parts || []).some((p) => isRequired(p));

// One field as its list item, numbered n, with its choices as a sub-list. md escapes plain words for Markdown.
export function fieldLine(field, md, n = 1) {
  const kind = KINDS[field.kind]?.(field);
  const head = `${n}. ${md(plainLabel(field.label || '').trim())}${required(field) ? ' (required)' : ''}${kind ? ` *${kind}*` : ''}`;
  const choices = CHOICES.includes(field.kind) && field.options ? field.options.map((o) => `   - ${md(o)}`) : [];
  return [head, ...choices].join('\n');
}

// The form as Markdown: its name in bold, then its questions; a Page Break after any question starts 'Step 2: Title'.
export function formMarkdown(b, md) {
  const out = [`**${md(b.formName || 'Form')}**`];
  let n = 0, step = 1, items = [], head = null; // head: the Step line waiting for its first question
  const flush = () => { if (items.length) out.push(items.join('\n')); items = []; };
  for (const f of b.fields || []) {
    if (f.kind === 'break') {
      if (n && items.length) head = { title: plainLabel(f.label || '').trim() };
      else if (head) head.title = plainLabel(f.label || '').trim();
    } else if (!SKIP.includes(f.kind)) {
      if (head) { flush(); out.push(`**Step ${++step}${head.title ? `: ${md(head.title)}` : ''}**`); head = null; }
      items.push(fieldLine(f, md, ++n));
    }
  }
  flush();
  return out.join('\n\n');
}
