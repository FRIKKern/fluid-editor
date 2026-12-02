// Cookie Banner choices per kind (ours, as consent banners with categories do). With the dialog's Manage choices on, the
// published banner shows Manage beside Accept and Decline; it opens a small panel listing only the kinds the page's waiting
// frames have, each with its switch. The kept choice is 'accept' (all), 'decline' (none) or { videos: true, ... }; older
// pages read 'accept' as all, so a panel saved with every kind on keeps 'accept'.
// kindOf, allowed, keptChoices and bindChoices run on the published page too: COOKIE_BANNER_SCRIPT (cookie-banner.js) writes
// them, with KINDS, ahead of bindCookieBanner, so each reads nothing but KINDS and its own arguments.
export const KINDS = [
  { id: 'videos', name: 'Videos', note: 'Players from YouTube, Vimeo and Loom.', match: 'youtube|youtu\\.be|vimeo|loom\\.com' },
  { id: 'music', name: 'Music', note: 'Players from Spotify and SoundCloud.', match: 'spotify|soundcloud' },
  { id: 'maps', name: 'Maps', note: 'Maps from Google Maps.', match: 'maps\\.google|google\\.[a-z.]+/maps' },
  { id: 'other', name: 'Other content', note: 'Any other frame from another site.', match: '' },
];

// The kind of a frame's address: the first kind whose match it holds, else 'other'.
export function kindOf(src) {
  const s = String(src || '').toLowerCase();
  return (KINDS.find((k) => k.match && new RegExp(k.match).test(s)) || KINDS[KINDS.length - 1]).id;
}

// A kept choice allows a kind: 'accept' allows all, 'decline' or nothing none, an object the kinds it marks.
export function allowed(choice, kind) {
  return choice === 'accept' || (!!choice && typeof choice === 'object' && !!choice[kind]);
}

// Every kind's switch for a kept choice, as the panel shows it.
export function keptChoices(raw) {
  return Object.fromEntries(KINDS.map((k) => [k.id, allowed(raw, k.id)]));
}

const CSS = `.fe-cookie-panel{position:fixed;z-index:9001;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:20px;background:#fff;color:#111;font:400 14px/1.4 sans-serif;box-shadow:0 4px 32px rgba(0,0,0,.3)}
.fe-cookie-panel[hidden],.fe-cookie-panel [hidden]{display:none}.fe-cookie-panel h2{margin:0 0 12px;font-size:18px}.fe-cookie-panel p{margin:0 0 12px}
.fe-cookie-kind{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;cursor:pointer}.fe-cookie-kind input{margin:3px 0 0}.fe-cookie-kind small{display:block;opacity:.75}
.fe-cookie-panel .fe-cookie-buttons{justify-content:flex-end}.fe-cookie-panel button{padding:8px 16px;border:1px solid #111;background:#fff;color:#111;font:inherit;cursor:pointer}.fe-cookie-panel [data-cookie=save]{background:#111;color:#fff}`;

// The panel, hidden: a switch per kind named (bindChoices hides the kinds the page has no frame of), Cancel and Save choices.
export function choicesPanelHtml(kinds) {
  const rows = KINDS.filter((k) => kinds.includes(k.id)).map((k) => `<label class="fe-cookie-kind"><input type="checkbox" role="switch" data-kind="${k.id}"><span><b>${k.name}</b><small>${k.note}</small></span></label>`).join('');
  return `<style>${CSS}</style><div class="fe-cookie-panel" role="dialog" aria-modal="true" aria-labelledby="fe-cookie-panel-head" hidden><h2 id="fe-cookie-panel-head">Cookie choices</h2><p class="fe-cookie-none" hidden>This page loads nothing from other sites.</p>${rows}<div class="fe-cookie-buttons"><button type="button" data-cookie="cancel">Cancel</button><button type="button" data-cookie="save">Save choices</button></div></div>`;
}

// Wires the panel: open(choices) shows it with those switches and holds the focus; Save choices hands save the switches,
// Cancel and Escape close it. Kinds no frame on the page has (data-cookie-kind, set by bindCookieBanner) stay hidden. null with no panel.
export function bindChoices(doc, save) {
  const panel = doc.querySelector('.fe-cookie-panel');
  if (!panel) return null;
  const here = new Set([...doc.querySelectorAll('iframe[data-cookie-kind]')].map((f) => f.dataset.cookieKind));
  const rows = [...panel.querySelectorAll('input[data-kind]')];
  for (const r of rows) r.closest('.fe-cookie-kind').hidden = !here.has(r.dataset.kind);
  panel.querySelector('.fe-cookie-none').hidden = rows.some((r) => here.has(r.dataset.kind));
  let back = null;
  const close = () => { panel.hidden = true; back?.focus?.(); };
  const shown = () => [...panel.querySelectorAll('input, button')].filter((el) => !el.closest('[hidden]'));
  panel.querySelector('[data-cookie="cancel"]').addEventListener('click', close);
  panel.querySelector('[data-cookie="save"]').addEventListener('click', () => { const next = Object.fromEntries(rows.map((r) => [r.dataset.kind, r.checked])); close(); save(next); });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const all = shown(), at = all.indexOf(doc.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  return { open(choices) { back = doc.activeElement; for (const r of rows) r.checked = !!choices[r.dataset.kind]; panel.hidden = false; shown()[0].focus(); } };
}
