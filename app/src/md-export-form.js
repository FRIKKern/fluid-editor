// Export Markdown's Form (ours, export-markdown.js): the Form Name in bold, then its questions as a numbered list in the
// order the visitor meets them: the label, (required) when it must be answered, and its kind in italics when it is not a
// plain text box. A Dropdown, Radio or Checkbox lists its choices under it; a Page Break is a **Step n: Title** line;
// a Line or a Hidden field is left out. Plain data only, nothing imported, so no module loop can form.

const REQ = '(required)';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const labelOf = (f) => { const l = String(f.label ?? ''); return (l.endsWith(REQ) ? l.slice(0, -REQ.length) : l).trim(); };
const requiredOf = (f) => f.required === true || String(f.label ?? '').endsWith(REQ);
// A Date field's bound as words (form-date-range.js): 'today', 'in 2 days', '1 March 2026'.
const dayWords = (b) => {
  if (b === 'today') return 'today';
  if (b && typeof b === 'object') return `in ${b.days} day${b.days === 1 ? '' : 's'}`;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
};
const KINDS = { email: 'email', phone: 'phone', website: 'website', time: 'time', currency: 'currency', address: 'address', name: 'first and last name', x: 'X username', file: 'file upload', survey: 'survey' };

// A field's kind in words ('' for a plain text box).
function kindOf(f) {
  const k = f.kind || 'text';
  if (k === 'select' || k === 'radio') return 'pick one';
  if (k === 'checkbox') return 'pick any';
  if (k === 'date') { const lo = dayWords(f.earliest), hi = dayWords(f.latest); return `date${lo ? `, from ${lo}` : ''}${hi ? `${lo ? '' : ','} to ${hi}` : ''}`; }
  if (k === 'number') { const lo = f.min ?? '', hi = f.max ?? ''; return lo !== '' && hi !== '' ? `number ${lo}-${hi}` : lo !== '' ? `number from ${lo}` : hi !== '' ? `number up to ${hi}` : 'number'; }
  if (k === 'rating') return `rating 1-${Math.min(10, Math.max(3, Math.round(Number(f.stars)) || 5))}`;
  return KINDS[k] || '';
}

// One question as its list line, numbered n, its choices under it.
export function fieldLine(field, md, n = 1) {
  const kind = kindOf(field), head = `${n}. ${md(labelOf(field))}${requiredOf(field) ? ` ${REQ}` : ''}${kind ? ` *${kind}*` : ''}`;
  const options = ['select', 'radio', 'checkbox', 'survey'].includes(field.kind) ? field.options || [] : [];
  return [head, ...options.map((o) => `   - ${md(o)}`)].join('\n');
}

// A Form block as Markdown: its name, then its questions, each step after the first under its own line.
export function formMarkdown(b, md) {
  const out = [`**${md(b.formName || 'Form')}**`];
  let n = 0, step = 1, list = [], next = null;
  for (const f of b.fields || []) {
    if (f.kind === 'line' || f.kind === 'hidden') continue;
    // A break opens a step only when a question came before it and one comes after it.
    if (f.kind === 'break') { if (n) next = labelOf(f); continue; }
    if (next != null) {
      out.push(list.join('\n'), `**Step ${++step}${next ? `: ${md(next)}` : ''}**`);
      list = []; next = null;
    }
    list.push(fieldLine(f, md, ++n));
  }
  if (list.length) out.push(list.join('\n'));
  return out.join('\n\n');
}
