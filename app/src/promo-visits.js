// Who a Promotional Pop-up waits for (ours, as marketing pop-ups target engaged visitors; promo-popup.js). Beside After
// seconds and After scrolling, the Trigger can be On a return visit (not the first visit; a visit ends after 30 minutes
// with no page seen) or After N pages viewed (2 to 10, across the site's pages in this browser); each then waits its
// seconds. 'Not for visitors who signed up' leaves out anyone whose sign-up a Newsletter or the pop-up's own form keeps
// (newsletter-post.js's fe-newsletter-signed: marks). Counts live in this browser and start again after Show again after's
// period. No imports: promo-popup.js loads inside the render.js cycle. visitsOf, qualifies and countVisit run on the page
// as written, stringified into Export HTML ahead of bindPromoPopup, so they read nothing from this module.

// The trigger's visit terms, kept as { returning } or { pages }, and { notSigned }; {} with none.
export const visitTerms = (t) => ({
  ...(t?.returning ? { returning: true } : t?.pages ? { pages: Math.min(10, Math.max(2, Math.round(+t.pages) || 3)) } : {}),
  ...(t?.notSigned ? { notSigned: true } : {}),
});

// { sessions, pages, at, last, signed } as kept in store; counts older than age ms (when age > 0) start again.
export function visitsOf(store, now, age) {
  let v = null, signed = false;
  try { v = JSON.parse(store.getItem('fluid-editor:promo-visits:v1')); } catch (e) {}
  if (!v || typeof v !== 'object' || (age > 0 && now - (+v.at || 0) >= age)) v = { sessions: 0, pages: 0, at: now, last: 0 };
  try { for (let i = 0; i < store.length; i++) if (String(store.key(i)).indexOf('fe-newsletter-signed:') === 0) signed = true; } catch (e) {}
  return { sessions: +v.sessions || 0, pages: +v.pages || 0, at: +v.at || now, last: +v.last || 0, signed: signed };
}

// Whether visits meet the trigger's terms.
export function qualifies(trigger, visits) {
  const t = trigger || {}, v = visits || {};
  return !(t.returning && (v.sessions || 0) < 2) && !(t.pages && (v.pages || 0) < t.pages) && !(t.notSigned && v.signed);
}

// One page seen at now: a new session when the last page was over 30 minutes ago. Returns the visits after it.
export function countVisit(store, now, age) {
  const v = visitsOf(store, now, age), next = { sessions: v.sessions + (!v.last || now - v.last > 18e5 ? 1 : 0), pages: v.pages + 1, at: v.at, last: now };
  try { store.setItem('fluid-editor:promo-visits:v1', JSON.stringify(next)); } catch (e) {}
  return { sessions: next.sessions, pages: next.pages, at: next.at, last: now, signed: v.signed };
}

// The dialog (promo-popup.js openPromoPopup): the Trigger's two more choices, the trigger's choice among them, its rows.
export const VISIT_WHENS = [['return', 'On a return visit'], ['pages', 'After a number of pages viewed']];
export const visitWhenOf = (t) => (t?.returning ? 'return' : t?.pages ? 'pages' : '');
export const visitRowsHtml = (t) => `<label class="ps-label" data-for="views">Pages viewed (2 to 10)<input type="number" class="ps-title" data-k="views" value="${t?.pages || 3}" min="2" max="10" autocomplete="off"></label>`
  + `<label class="ps-switch"><input type="checkbox" data-k="notSigned" role="switch"${t?.notSigned ? ' checked' : ''}>Not for visitors who signed up</label>`;
// Shows Pages viewed only for its choice; terms(): the rows' terms for the draft.
export function bindVisitRows(host) {
  const when = host.querySelector('[data-k="when"]'), row = host.querySelector('[data-for="views"]');
  const shown = () => { row.style.display = when.value === 'pages' ? '' : 'none'; };
  when.addEventListener('change', shown); shown();
  return () => visitTerms({ returning: when.value === 'return', pages: when.value === 'pages' && (host.querySelector('[data-k="views"]').value || 3), notSigned: host.querySelector('[data-k="notSigned"]').checked });
}
