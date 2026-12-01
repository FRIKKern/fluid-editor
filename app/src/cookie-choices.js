// Cookie choices per kind (ours, as consent banners with categories do). With the Cookie Banner's Manage choices on, the
// published banner has a Manage button: it opens a panel listing only the kinds of frames the page has, each with a switch
// and one line on what it loads; Save choices keeps them as the banner's Accept does. The kept choice is 'accept' (all),
// 'decline' (none) or one true or false per kind. Every function here is written into Export HTML as is (CHOICES_SCRIPT),
// so each reads only its arguments, KINDS and the other functions of this module.
export const KINDS = [
  { kind: 'videos', name: 'Videos', loads: 'Players from YouTube, Vimeo and Loom.', test: 'youtube|youtu\\.be|vimeo|loom\\.com' },
  { kind: 'music', name: 'Music', loads: 'Players from Spotify and SoundCloud.', test: 'spotify|soundcloud' },
  { kind: 'maps', name: 'Maps', loads: 'Maps from Google Maps.', test: 'maps\\.google\\.|google\\.[a-z.]+/maps' },
  { kind: 'other', name: 'Other content', loads: 'Any other frame from another site.', test: '' },
];

// A frame's kind from its address; anything not named is 'other'.
export function kindOf(src) {
  const s = String(src || '');
  return (KINDS.find((k) => k.test && new RegExp(k.test, 'i').test(s)) || KINDS[KINDS.length - 1]).kind;
}

// Whether a kept choice lets a kind load: 'accept' lets all, 'decline' and no choice none.
export function allowed(choice, kind) {
  return choice === 'accept' || (!!choice && typeof choice === 'object' && choice[kind] === true);
}

// A kept choice as one true or false per kind.
export function keptChoices(raw) {
  const out = {};
  for (const k of KINDS) out[k.kind] = allowed(raw, k.kind);
  return out;
}

// The panel's inside, for the kinds the page has, in KINDS order.
export function choicesPanelHtml(kinds) {
  const rows = KINDS.filter((k) => kinds.includes(k.kind)).map((k) => `<label class="fe-cookie-kind"><input type="checkbox" role="switch" data-kind="${k.kind}"><span><b>${k.name}</b><small>${k.loads}</small></span></label>`).join('');
  return `<h2 class="fe-cookie-panel-head" id="fe-cookie-panel-head">Cookie choices</h2>${rows}<div class="fe-cookie-buttons"><button type="button" data-choice="cancel">Cancel</button><button type="button" data-choice="save">Save choices</button></div>`;
}

// Binds the banner's panel (.fe-cookie-panel) for the kinds on the page; returns open(), or null with no panel or no kind.
// kept() reads the kept choice; save(choices) keeps and applies the new one. The panel holds the focus; Escape closes it.
export function bindChoices(doc, { kinds, kept, save }) {
  const panel = doc.querySelector('.fe-cookie-panel');
  if (!panel || !kinds.length) return null;
  let back = null;
  const close = () => { panel.hidden = true; back?.focus?.(); };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-choice]');
    if (!b) return;
    if (b.dataset.choice === 'save') {
      const next = keptChoices(kept());
      for (const i of panel.querySelectorAll('[data-kind]')) next[i.dataset.kind] = i.checked;
      save(next);
    }
    close();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = [...panel.querySelectorAll('input, button')], at = all.indexOf(doc.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  return () => {
    back = doc.activeElement;
    panel.innerHTML = choicesPanelHtml(kinds);
    const now = keptChoices(kept());
    for (const i of panel.querySelectorAll('[data-kind]')) i.checked = now[i.dataset.kind];
    panel.hidden = false;
    panel.querySelector('input').focus();
  };
}

// The module as a script for Export HTML: KINDS and each function under its own name.
export const CHOICES_SCRIPT = `const KINDS = ${JSON.stringify(KINDS)};\n${kindOf}\n${allowed}\n${keptChoices}\n${choicesPanelHtml}\n${bindChoices}`;
