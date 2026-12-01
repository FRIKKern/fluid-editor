// Cookie Banner choices per kind (ours, as consent banners with categories do; cookie-banner.js). With Manage choices on,
// the banner shows Manage beside Accept and Decline; it opens a panel listing only the kinds the page's waiting frames
// have, each with its switch. The kept choice is 'accept' (all), 'decline' (none) or { videos, music, maps, other }.
// Export HTML writes these as they are into the page (COOKIE_BANNER_SCRIPT): each reads only KINDS and its neighbours here.
export const KINDS = [
  { id: 'videos', name: 'Videos', what: 'YouTube, Vimeo and Loom players.', match: 'youtube|youtu\\.be|vimeo\\.com|loom\\.com' },
  { id: 'music', name: 'Music', what: 'Spotify and SoundCloud players.', match: 'spotify\\.com|soundcloud\\.com' },
  { id: 'maps', name: 'Maps', what: 'Google Maps.', match: '^maps\\.google\\.|^(www\\.)?google\\.[a-z.]+/maps|maps\\.app\\.goo\\.gl' },
  { id: 'other', name: 'Other content', what: 'Any other frame from another site.', match: '' },
];

// The kind of a frame's address, read from its host and path: 'videos', 'music', 'maps' or 'other'.
export function kindOf(src) {
  let at = String(src || '');
  try { const u = new URL(at, 'https://page.invalid/'); at = u.hostname + u.pathname; } catch {}
  at = at.toLowerCase();
  return (KINDS.find((k) => k.match && new RegExp(k.match).test(at)) || KINDS[KINDS.length - 1]).id;
}

// A kept choice as one switch per kind: 'accept' all on, 'decline' (or nothing) all off.
export function keptChoices(raw) {
  const out = {};
  for (const k of KINDS) out[k.id] = raw === 'accept' ? true : !!(raw && typeof raw === 'object' && raw[k.id] === true);
  return out;
}

export const allowed = (choice, kind) => !!keptChoices(choice)[kind];

// The panel's inside: a switch and its line for each kind given (ids from KINDS), then Save choices.
export function choicesPanelHtml(kinds) {
  const rows = KINDS.filter((k) => kinds.includes(k.id)).map((k) => `<label class="fe-cookie-kind"><input type="checkbox" role="switch" data-kind="${k.id}"><span><b>${k.name}</b><small>${k.what}</small></span></label>`).join('');
  return `${rows || '<p class="fe-cookie-none">This page loads nothing from other sites.</p>'}<div class="fe-cookie-buttons"><button type="button" data-cookie="save">Save choices</button></div>`;
}

// The Manage button and its panel. kept(): the kept choice; choose(choice): keeps it and loads what it allows.
// Returns open(), which shows the panel with the kept choices, or null when the banner has no Manage.
export function bindChoices(doc, { kept, choose }) {
  const panel = doc.querySelector('.fe-cookie-panel'), manage = doc.querySelector('.fe-cookie-banner [data-cookie="manage"]');
  if (!panel || !manage) return null;
  let back = null;
  const close = () => { panel.hidden = true; back?.focus?.(); };
  const open = () => {
    const have = [...new Set([...doc.querySelectorAll('iframe[data-src], iframe[data-cookie-kind]')].map((f) => f.dataset.cookieKind || kindOf(f.dataset.src)))];
    const now = keptChoices(kept());
    back = doc.activeElement;
    panel.querySelector('.fe-cookie-list').innerHTML = choicesPanelHtml(have);
    for (const box of panel.querySelectorAll('[data-kind]')) box.checked = now[box.dataset.kind];
    panel.querySelector('[data-cookie="save"]').addEventListener('click', () => {
      const next = { ...now };
      for (const box of panel.querySelectorAll('[data-kind]')) next[box.dataset.kind] = box.checked;
      close(); choose(next);
    });
    panel.hidden = false;
    panel.querySelector('input, button').focus();
  };
  manage.addEventListener('click', open);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...panel.querySelectorAll('input, button')], at = all.indexOf(doc.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  return open;
}

// The page script's own copies of the above, for Export HTML (render.js), which has no modules.
export const COOKIE_CHOICES_SCRIPT = `const KINDS = ${JSON.stringify(KINDS)}; const kindOf = ${kindOf}; const keptChoices = ${keptChoices}; const allowed = ${allowed}; const choicesPanelHtml = ${choicesPanelHtml}; const bindChoices = ${bindChoices};`;
