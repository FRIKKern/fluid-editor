// Cookie Banner choices per kind (ours, as consent banners with categories do; not read on the oracle). With the dialog's
// Manage choices on, the published banner shows Manage beside Accept and Decline; a press opens a panel listing only the
// kinds the page has, each with its switch. The kept choice is 'accept' (all), 'decline' (none) or { videos: true, ... },
// so a page written before this reads 'accept' as before. Every function here is a declaration that reads only KINDS and
// its siblings: CHOICES_SCRIPT writes them as they are into the published page's script, beside bindCookieBanner.
export const KINDS = [
  { kind: 'videos', name: 'Videos', line: 'Players from YouTube, Vimeo and Loom.' },
  { kind: 'music', name: 'Music', line: 'Players from Spotify and SoundCloud.' },
  { kind: 'maps', name: 'Maps', line: 'Maps from Google Maps.' },
  { kind: 'other', name: 'Other content', line: 'Any other site shown in a frame.' },
];

// The kind a frame's address loads.
export function kindOf(src) {
  const s = String(src || '').toLowerCase();
  if (/youtube|youtu\.be|vimeo|loom\.com/.test(s)) return 'videos';
  if (/spotify|soundcloud/.test(s)) return 'music';
  if (/\/\/maps\.|google\.[a-z.]+\/maps/.test(s)) return 'maps';
  return 'other';
}

// Whether a kept choice lets a kind load.
export function allowed(choice, kind) {
  return choice === 'accept' || (!!choice && typeof choice === 'object' && choice[kind] === true);
}

// The kept choice as one switch per kind.
export function keptChoices(raw) {
  const out = {};
  for (const { kind } of KINDS) out[kind] = allowed(raw, kind);
  return out;
}

// The panel's rows, only the kinds named, in KINDS order, and its buttons.
export function choicesPanelHtml(kinds) {
  const rows = KINDS.filter((k) => kinds.includes(k.kind)).map((k) => `<label class="fe-cookie-kind"><input type="checkbox" role="switch" data-kind="${k.kind}"><span><b>${k.name}</b><br>${k.line}</span></label>`).join('');
  return `<h2 class="fe-cookie-panel-head" id="fe-cookie-choices-head">Cookie choices</h2>${rows || '<p>Nothing on this page waits for a choice.</p>'}<div class="fe-cookie-buttons"><button type="button" data-cookie="cancel">Cancel</button><button type="button" data-cookie="save">Save choices</button></div>`;
}

// Fills the banner's panel and binds Manage. kinds: the kinds the page has; kept(): the kept choice; save(choices): keeps
// and applies them. Returns open(), for the footer's Cookie settings, or null with Manage off.
export function bindChoices(doc, { kinds, kept, save }) {
  const panel = doc.querySelector('.fe-cookie-panel'), manage = doc.querySelector('[data-cookie="manage"]');
  if (!panel || !manage) return null;
  panel.innerHTML = choicesPanelHtml(kinds);
  let back = null;
  const close = () => { panel.hidden = true; if (back && back.isConnected && back.offsetParent) back.focus(); };
  const open = () => {
    back = doc.activeElement;
    const now = keptChoices(kept());
    for (const el of panel.querySelectorAll('[data-kind]')) el.checked = now[el.dataset.kind];
    panel.hidden = false; panel.querySelector('input, button').focus();
  };
  manage.addEventListener('click', open);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cookie]');
    if (!b) return;
    const next = keptChoices(kept());
    for (const el of panel.querySelectorAll('[data-kind]')) next[el.dataset.kind] = el.checked;
    close();
    if (b.dataset.cookie === 'save') save(next);
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...panel.querySelectorAll('input, button')], at = all.indexOf(doc.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  return open;
}

// The page script's half: these declarations, read by bindCookieBanner where it runs as written.
export const CHOICES_SCRIPT = `const KINDS = ${JSON.stringify(KINDS)};
${kindOf}
${allowed}
${keptChoices}
${choicesPanelHtml}
${bindChoices}`;
