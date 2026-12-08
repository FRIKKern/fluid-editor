// After a published form is sent, its Post-Submit message is followed by a 'Keep a copy' line: Download saves
// '<Form Name> - <date>.txt', Print opens the browser's print view of the same list on a plain page. Ours, since the
// site keeps no submissions (decision 0005). The copy is read from the form's fields when formSubmitJs fires
// fe-form-sent, before anything is cleared, so it is what was sent: each question's label and the answer, one per
// line, checkboxes and options as their chosen words, a Rating as its number, File Upload as its file names, and the time sent. A form
// set to redirect after sending shows none. A popup copy (Lightbox on) is a form.fe-form too.
// The published page (page.html, exportPage) and Preview run it with FORM_POPUP_LINK_SCRIPT, so it names nothing
// outside itself.
export function bindFormCopy(d) {
  const w = d.defaultView;
  if (w.__formCopy) return;
  w.__formCopy = true;
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  // The label without its '(required)' mark.
  const labelOf = (item) => {
    const l = item.querySelector(':scope > label.title, :scope > legend, :scope > .title');
    if (!l) return '';
    const c = l.cloneNode(true);
    c.querySelectorAll('.req').forEach((r) => r.remove());
    return clean(c.textContent);
  };
  const picked = (item) => [...item.querySelectorAll('input:checked')].map((i) => clean(i.closest('label')?.textContent)).filter(Boolean).join(', ');
  const valueOf = (c) => {
    if (c.type === 'file') return [...(c.files || [])].map((x) => x.name).join(', ');
    if (c.type === 'checkbox' || c.type === 'radio') return '';
    if (c.tagName === 'SELECT') return c.classList.contains('is-empty') && c.selectedIndex === 0 ? '' : clean(c.selectedOptions[0]?.textContent);
    return c.value.trim();
  };
  const answerOf = (item) => {
    if (item.matches('.form-survey')) return [...item.querySelectorAll('fieldset.item')].map((q) => { const a = picked(q); return a ? `${clean(q.querySelector('legend')?.textContent)}: ${a}` : ''; }).filter(Boolean).join('; ');
    if (item.matches('.form-checkbox')) return picked(item);
    // A Rating sends the picked star's number (form-rating.js).
    if (item.matches('.form-rating')) return item.querySelector('input:checked')?.value || '';
    const parts = [...item.querySelectorAll('input, select, textarea')].filter((c) => !c.closest('.form-signup')).map(valueOf).filter(Boolean);
    let a = parts.join(item.matches('.form-address') ? ', ' : ' ');
    const signup = item.querySelector('.form-signup input:checked');
    if (signup) a += ` (${clean(signup.closest('label')?.textContent)})`;
    return a;
  };
  const rowsOf = (f) => [...f.querySelectorAll('.form-item:not(.form-line)')]
    .filter((item) => !item.closest('.followup-question-container[hidden], fieldset.followup-fields[disabled]'))
    .map((item) => [labelOf(item), answerOf(item)]).filter(([l, a]) => l || a);
  const pad = (n) => String(n).padStart(2, '0');
  const textOf = (c) => `${c.name}\nSent: ${c.at.toLocaleString()}\n\n${c.rows.map(([l, a]) => `${l}: ${a}`).join('\n')}\n`;
  const fileOf = (c) => `${c.name.replace(/[\\/:*?"<>|]+/g, '-')} - ${c.at.getFullYear()}-${pad(c.at.getMonth() + 1)}-${pad(c.at.getDate())}.txt`;
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const download = (c) => {
    const url = w.URL.createObjectURL(new w.Blob([textOf(c)], { type: 'text/plain;charset=utf-8' }));
    const a = d.createElement('a');
    a.href = url;
    a.download = fileOf(c);
    a.style.display = 'none';
    d.body.append(a);
    a.click();
    a.remove();
    w.setTimeout(() => w.URL.revokeObjectURL(url), 10000);
  };
  // A plain page in a hidden frame, printed from there, so the site's own look is not in it.
  const print = (c) => {
    const x = d.createElement('iframe');
    x.setAttribute('aria-hidden', 'true');
    x.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    x.onload = () => { x.contentWindow.focus(); x.contentWindow.print(); w.setTimeout(() => x.remove(), 60000); };
    x.srcdoc = `<!doctype html><meta charset="utf-8"><title>${esc(fileOf(c).slice(0, -4))}</title><body style="font:14px/1.5 sans-serif;color:#000;background:#fff;margin:2em"><h1 style="font-size:20px">${esc(c.name)}</h1><p>Sent: ${esc(c.at.toLocaleString())}</p><dl>${c.rows.map(([l, a]) => `<dt style="font-weight:bold;margin-top:.8em">${esc(l)}</dt><dd style="margin:0;white-space:pre-wrap">${esc(a)}</dd>`).join('')}</dl></body>`;
    d.body.append(x);
  };
  d.addEventListener('fe-form-sent', (e) => {
    const f = e.target;
    if (!f.matches?.('form.fe-form')) return;
    const post = f.parentNode?.querySelector(':scope > .form-post');
    post?.querySelector('.form-copy')?.remove();
    if (!post || f.dataset.redirect) return;
    const c = { name: clean(f.dataset.name) || 'Form', at: new Date(), rows: rowsOf(f) };
    const line = d.createElement('p');
    line.className = 'form-copy';
    line.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:.5em;margin:1em 0 0;font-size:.9em';
    const word = d.createElement('span');
    word.textContent = 'Keep a copy';
    line.append(word);
    for (const [label, go] of [['Download', download], ['Print', print]]) {
      const b = d.createElement('button');
      b.type = 'button';
      b.className = `form-copy-${label.toLowerCase()}`;
      b.textContent = label;
      b.style.cssText = 'font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:4px;padding:.2em .8em;cursor:pointer';
      b.addEventListener('click', () => go(c));
      line.append(b);
    }
    const text = post.querySelector('.form-submission-text');
    if (text) text.after(line); else post.append(line);
  });
}
export const FORM_COPY_SCRIPT = `(${bindFormCopy})(document);`;
