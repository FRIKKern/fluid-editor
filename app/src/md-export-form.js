// Export Markdown of a Form block (export-markdown.js): its Form Name in bold, then its questions as one numbered list in
// the order the visitor meets them. Each is its label, '(required)' when it must be answered, and its kind in italics when
// it is not a plain text box; a Dropdown, Radio or Checkbox lists its choices under it, a Survey its statements. A Page
// Break starts a '**Step 2: Title**' line (form-steps.js); a Line or a Hidden field asks nothing and is left out.
import { plainLabel, isRequired } from './form-fields.js';
import { stepsOf } from './form-steps.js';
import { starsOf } from './form-rating.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// A Date bound (form-date-range.js) as words: 'today', '2 days from today' or '1 March 2026'.
const dayWords = (b) => {
  if (b === 'today') return 'today';
  if (b && typeof b === 'object') return `${b.days} day${b.days === 1 ? '' : 's'} from today`;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
};
const dateKind = (f) => {
  const from = dayWords(f.earliest), to = dayWords(f.latest);
  const span = from && to ? `, from ${from} to ${to}` : from ? `, from ${from}` : to ? `, to ${to}` : '';
  return `date${span}${f.weekdays ? ', weekdays only' : ''}`;
};
const numberKind = (f) => {
  const lo = f.min ?? null, hi = f.max ?? null;
  if (lo != null && hi != null) return `number ${lo}${Number(lo) < 0 ? ' to ' : '-'}${hi}`;
  return lo != null ? `number, ${lo} or more` : hi != null ? `number, ${hi} or less` : 'number';
};
const KINDS = {
  email: () => 'email', phone: () => 'phone', textarea: () => 'long text', website: () => 'website', time: () => 'time',
  name: () => 'name', address: () => 'address', x: () => 'X username', date: dateKind, number: numberKind,
  currency: (f) => `amount in ${f.symbol ?? '$'}`,
  file: (f) => ((f.maxFiles || 1) > 1 ? `files, up to ${f.maxFiles}` : 'file'),
  rating: (f) => `rating, 1-${starsOf(f)} stars`,
  select: () => 'pick one', radio: () => 'pick one', checkbox: () => 'pick any',
  survey: () => 'rate each, Strongly Disagree to Strongly Agree',
};
const LISTS = ['select', 'radio', 'checkbox', 'survey'];

// One question as its list line's words (no number) and, for a field with choices, its choices as '- ' lines.
export function fieldLine(field, md) {
  const label = plainLabel(field.label || '').trim(), kind = KINDS[field.kind]?.(field);
  const head = [label && md(label), (field.required || isRequired(field.label || '')) && '(required)', kind && `*${md(kind)}*`].filter(Boolean).join(' ');
  const choices = LISTS.includes(field.kind) ? (field.options || []).map((o) => `- ${md(o)}`) : [];
  return { head, choices };
}

export function formMarkdown(b, md) {
  const out = [`**${md(b.formName || 'Form')}**`];
  let n = 0;
  stepsOf(b.fields || []).forEach((step, i) => {
    const lines = [];
    for (const f of step.fields) {
      if (f.kind === 'line' || f.kind === 'hidden') continue;
      const { head, choices } = fieldLine(f, md), num = `${++n}. `;
      lines.push(num + head, ...choices.map((c) => ' '.repeat(num.length) + c));
    }
    if (i > 0) out.push(`**Step ${i + 1}${step.title.trim() ? `: ${md(step.title.trim())}` : ''}**`);
    if (lines.length) out.push(lines.join('\n'));
  });
  return out.join('\n\n');
}
