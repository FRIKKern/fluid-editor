// A published Number field without a Step, and a Currency field, write their value as the page's language groups it
// once the visitor leaves the field ('12,500.5' in English, '12 500,5' in Norwegian or French, '12.500,5' in German) and
// read back what is typed: spaces, the group sign, a decimal comma or point, a currency sign or code before or after
// the number ('$5', 'NOK 1 200', '12,50 €', '1 200 kr') and a whole amount's dash ('1 200,-'). Back in the field the plain digits return. A value that is no number, or outside the field's Minimum and Maximum
// (form-number.js), holds the send with its line (form-errors.js). What is sent and copied is the plain number with a
// point ('12500.5'). Ours, inferred: not read on the oracle. The page runs it from its source text (FORM_LIMIT_SCRIPT),
// with the same separator rules for reading and writing.

function numberSeparators(lang) {
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0];
  if (/^(de|es|it|nl|pt|da)$/.test(base)) return '.,';
  if (/^(fr|nb|no|nn|sv|fi|pl)$/.test(base)) return ' ,';
  return ',.';
}

// The number in text, or null when it is none.
export function readNumber(text, lang) {
  const s = String(text ?? '').trim();
  // Very small and large values use this notation when written back into the field.
  if (/^[-−+]?\d+(?:\.\d+)?e[+-]?\d+$/i.test(s)) {
    const n = Number(s.replace('−', '-'));
    return Number.isFinite(n) ? n : null;
  }
  const [head, sign, prefix, innerSign] = s.match(/^([-−+]?)\s*(?:(\p{Sc}|[A-Za-z]{1,3}\.?)\s*)?([-−+]?)/u);
  const tail = s.slice(head.length).trimStart();
  // After the number: a currency sign, or a code as Nordic, German and Polish prices write it ('1 200 kr', '12,50 EUR',
  // '1 200 zł'): after a space, or two or three letters glued on, so '12a' stays no number.
  const suffix = tail.match(/(?:\p{Sc}|\s\p{L}{1,3}\.?|(?<!\p{L})\p{L}{2,3}\.?)$/u)?.[0];
  if ((sign && innerSign) || (prefix && suffix)) return null;
  // A whole amount may end in a dash ('1 200,-', '12,–').
  const digits = (suffix ? tail.slice(0, -suffix.length).trimEnd() : tail).replace(/(?<=\d)[.,][-–—]$/, '');
  const num = digits.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/’/g, "'"), c = num.lastIndexOf(','), p = num.lastIndexOf('.');
  let dec = '';
  if (c >= 0 && p >= 0) dec = c > p ? ',' : '.';
  else if (c >= 0 || p >= 0) {
    const ch = c >= 0 ? ',' : '.';
    // One sign is the decimal one, unless it is the language's group sign with three digits after it.
    if (num.indexOf(ch) === num.lastIndexOf(ch) && (ch === numberSeparators(lang)[1] || !/^\d{1,3}[.,]\d{3}$/.test(num))) dec = ch;
  }
  const at = dec ? num.lastIndexOf(dec) : num.length, i = num.slice(0, at), f = num.slice(at + 1);
  if (!/^\d*$/.test(f) || !(i === '' ? f : /^(\d+|\d{1,3}([., '])\d{3}(\2\d{3})*)$/.test(i))) return null;
  const n = Number(`${i.replace(/[., ']/g, '') || '0'}.${f || '0'}`);
  if (!Number.isFinite(n)) return null;
  return /[-−]/.test(sign + innerSign) ? -n : n;
}

// The number grouped as the language writes it.
export function groupNumber(n, lang) {
  const [separator, decimal] = numberSeparators(lang);
  const s = String(Math.abs(n));
  if (!/^\d+(\.\d+)?$/.test(s)) return String(n);
  const [int, frac] = s.split('.');
  return `${n < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+$)/g, separator)}${frac ? decimal + frac : ''}`;
}

// The page's Number and Currency fields (input[data-fe-num]). Each change sets the field's validity, read by
// form-errors.js: data-fe-num is 'nan', 'min' or 'max' for the line it needs, else empty.
export function bindNumberFields(doc, readNumber, groupNumber) {
  const win = doc.defaultView;
  if (win.__formNumber) return;
  win.__formNumber = true;
  const isNum = (c) => !!(c && c.matches && c.matches('input[data-fe-num]'));
  const lang = () => doc.documentElement.lang;
  // Keep the meaning of the point we wrote with each edit, so native Undo and Redo can restore it.
  const edits = new WeakMap();
  const pointNumber = /^[-−+]?\d*\.\d*$/;
  const check = (c) => {
    const s = c.value.trim();
    const edit = edits.get(c);
    const current = edit?.history[edit.at];
    const n = readNumber(s, current?.point && current.value === c.value ? 'en' : lang());
    const min = c.min?.trim() ? Number(c.min) : NaN, max = c.max?.trim() ? Number(c.max) : NaN;
    const bad = !s ? '' : n == null ? 'nan' : Number.isFinite(min) && n < min ? 'min' : Number.isFinite(max) && n > max ? 'max' : '';
    c.dataset.feNum = bad;
    c.setCustomValidity(bad === 'nan' ? `Enter a number, like ${groupNumber(12500, lang())}` : bad);
    return n;
  };
  const plain = (c) => {
    const n = check(c);
    if (n == null) return;
    const value = String(n);
    const edit = edits.get(c);
    if (value === c.value && edit?.history[edit.at].value === value) return;
    if (value !== c.value) c.value = value;
    if (numberSeparators(lang())[0] === '.' && pointNumber.test(value)) {
      edits.set(c, { history: [{ value, point: true }], at: 0, replaced: false });
    } else edits.delete(c);
  };
  const group = (c) => { const n = check(c); edits.delete(c); if (n != null) c.value = groupNumber(n, lang()); };
  doc.addEventListener('beforeinput', (e) => {
    const c = e.target, edit = edits.get(c);
    if (!edit) return;
    const point = c.value.indexOf('.');
    edit.replaced = c.selectionStart <= point && point < c.selectionEnd;
  }, true);
  // Capture, so the field's validity is set before form-errors.js reads it.
  doc.addEventListener('input', (e) => {
    const c = e.target;
    if (!isNum(c)) return;
    const edit = edits.get(c);
    if (edit) {
      const { history, at, replaced } = edit;
      const value = c.value;
      if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
        // The browser can undo several inputs together. Find the value it actually restored.
        const step = e.inputType === 'historyUndo' ? -1 : 1;
        let i = at + step;
        while (i >= 0 && i < history.length && history[i].value !== value) i += step;
        if (i >= 0 && i < history.length) edit.at = i;
        else edits.delete(c);
      } else {
        const point = history[at].point && !replaced && pointNumber.test(value.trim());
        history.splice(at + 1, history.length, { value, point });
        edit.at = at + 1;
      }
      edit.replaced = false;
    }
    check(c);
  }, true);
  doc.addEventListener('focusin', (e) => { if (isNum(e.target)) plain(e.target); });
  doc.addEventListener('focusout', (e) => { if (isNum(e.target)) group(e.target); });
  // The form's own send and its copy (form-copy.js) read plain numbers; the fields not in use are grouped again after.
  const send = (e) => {
    const f = e.target;
    if (!f || !f.querySelectorAll) return;
    const cs = [...f.querySelectorAll('input[data-fe-num]')];
    cs.forEach(plain);
    if (cs.length) setTimeout(() => cs.forEach((c) => { if (c !== doc.activeElement) group(c); }));
  };
  win.addEventListener('submit', send, true);
  win.addEventListener('fe-form-sent', send, true);
}
export const FORM_NUMBER_SCRIPT = `(() => { const numberSeparators = ${numberSeparators}; (${bindNumberFields})(document, ${readNumber}, ${groupNumber}); })();`;
