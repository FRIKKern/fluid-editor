// Copy link on each published accordion item (ours, not on the oracle, 0005). A small link button at the end of every title
// row, shown on hover and on focus within the item (always on phones, faded), puts this page's address ending
// #button-<block>-<n> on the clipboard; ACCORDION_SCRIPT (render.js) opens that item from such an address and
// accordion-more.js unfolds its list. A polite line says Link copied for 2 s; where the clipboard is shut the address waits,
// selected, in a small box to copy by hand. The button sits beside the title's button, so a press never toggles the item.
// The editor canvas, Preview and Export Preview get none; print leaves it out. accordion-all.js runs bindItemLinks from its scan,
// and ACCORDION_ALL_SCRIPT carries both as text, so they import nothing.

// The address that opens one item: the page's own, with its #part swapped for the title button's id.
export function itemLink(href, button) {
  const page = String(href ?? '').split('#', 1)[0], id = String(button ?? '');
  return id ? `${page}#${encodeURIComponent(id)}` : page;
}

// Adds a link button to each title row lacking one; safe to run on every change of the page.
export function bindItemLinks(doc, itemLink) {
  const win = doc.defaultView;
  if ((win.top !== win && win.__feTop !== true) || !doc.body) return;
  if (/^about:srcdoc(?:[?#]|$)/.test(win.location.href)) return;
  if (!win.__itemLinks) {
    win.__itemLinks = true;
    const style = doc.createElement('style');
    style.textContent = '.accordion-item__title-wrapper.fe-has-item-link{position:relative}'
      + '@media screen{.accordion-item__title-wrapper.fe-has-item-link .accordion-item__title{padding-right:44px}}'
      + '.fe-item-link{position:absolute;top:50%;right:calc(var(--accordion-icon, 14px) + 8px);transform:translateY(-50%);display:flex;'
      + 'align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:4px;background:none;'
      + 'color:inherit;cursor:pointer;opacity:0;transition:opacity .15s}'
      + '[data-accordion-icon-placement="left"] .fe-item-link{right:0}'
      + '.accordion-item:hover .fe-item-link,.accordion-item:focus-within .fe-item-link{opacity:1}'
      + '.fe-item-link:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
      + '@media (hover:none){.fe-item-link{opacity:.55}}'
      + '.fe-item-link-say,.fe-item-link-box{position:fixed;left:50%;transform:translateX(-50%);z-index:1000;'
      + 'font:13px/1.4 system-ui,sans-serif;color:#000;background:#fff;border:1px solid rgba(0,0,0,.2);border-radius:4px;'
      + 'box-shadow:0 2px 6px rgba(0,0,0,.15)}'
      + '.fe-item-link-say{bottom:16px;margin:0;padding:4px 12px;pointer-events:none}.fe-item-link-say:empty{opacity:0}'
      + '.fe-item-link-box{bottom:52px;width:min(90vw,420px);box-sizing:border-box;padding:6px 8px}'
      + '@media print{.fe-item-link,.fe-item-link-say,.fe-item-link-box{display:none!important}}';
    doc.head.append(style);
    const say = doc.createElement('p');
    say.className = 'fe-item-link-say';
    say.setAttribute('role', 'status');
    say.setAttribute('aria-live', 'polite');
    doc.body.append(say);
    let timer = 0;
    const tell = (words) => {
      win.clearTimeout(timer);
      say.textContent = words;
      timer = win.setTimeout(() => { say.textContent = ''; }, 2000);
    };
    // The clipboard shut: the address selected in a box, gone on Escape or once focus leaves it.
    const byHand = (link, from) => {
      doc.querySelector('.fe-item-link-box')?.remove();
      const box = doc.createElement('input');
      box.className = 'fe-item-link-box';
      box.readOnly = true;
      box.value = link;
      box.setAttribute('aria-label', 'Link to copy');
      box.addEventListener('blur', () => box.remove());
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { box.remove(); from.focus(); } });
      doc.body.append(box);
      box.focus();
      box.select();
      tell('Copy the link from the box');
    };
    doc.addEventListener('click', (e) => {
      const b = e.target.closest?.('.fe-item-link');
      const id = b?.parentElement?.querySelector(':scope > .accordion-item__click-target')?.id;
      if (!id) return;
      e.preventDefault();
      const link = itemLink(win.location.href, id);
      let put;
      try { put = win.navigator.clipboard.writeText(link); } catch { put = Promise.reject(); }
      put.then(() => tell('Link copied'), () => byHand(link, b));
    });
  }
  for (const row of doc.querySelectorAll('.accordion-item__title-wrapper')) {
    const target = row.querySelector(':scope > .accordion-item__click-target');
    let btn = row.querySelector(':scope > .fe-item-link');
    if (!target?.id) {
      btn?.remove();
      row.classList.remove('fe-has-item-link');
      continue;
    }
    const label = `Copy link to ${row.querySelector('.accordion-item__title')?.textContent.trim() || 'this item'}`;
    if (!btn) {
      btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'fe-item-link';
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
      row.classList.add('fe-has-item-link');
      row.append(btn);
    }
    if (btn.getAttribute('aria-label') !== label) { btn.setAttribute('aria-label', label); btn.title = label; }
  }
}
