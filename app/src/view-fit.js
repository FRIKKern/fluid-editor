// Desktop View in a window too narrow for it (ours, not read on the oracle). The canvas is drawn 1:1 at the stage's width,
// never scaled (G8: the oracle's frame is as wide as its window, transform identity), and the page's own CSS draws the phone
// layout under 768 px. So a Desktop View narrower than that would show the phone layout while the rings, the handles, a drag
// and a resize read and wrote the desktop one. Instead the editor shows Mobile View on its own, with a note in a strip over the
// canvas, and goes back to Desktop View when the stage is wide enough again. Meanwhile the Desktop View button stays in the
// Device group, greyed, its reason read with it (aria-describedby) and shown in its tip; a press on it shows the note again.
// A press on Mobile View makes the phone the person's own pick: it is kept, and a wider window no longer leaves it.
export const DESK_MIN = 768;

// The window width at which the stage is w wide: what the side panels and the inspector take stays as it is now.
export function windowFor(w, stage) {
  return Math.ceil(w + Math.max(0, window.innerWidth - stage.clientWidth));
}
export const needsWindow = (w, stage) => `Needs a window at least ${windowFor(w, stage)} px wide`;

// view(): the view shown now. show(next, auto): shows that view; auto marks a change the window made, not the person.
// changed(fits): once Desktop View can be shown, or no longer can (phone-empty.js's note changes its words then).
export function bindViewFit({ stage, button, view, show, changed = () => {} }) {
  let had = null;
  let auto = false;
  const note = document.createElement('div');
  note.className = 'view-fit-note';
  note.id = 'view-fit-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  stage.prepend(note);
  // The button's reason, read with it while it is greyed.
  const why = document.createElement('span');
  why.id = 'bp-desktop-why';
  why.className = 'view-fit-why';
  why.hidden = true;
  button.after(why);
  const tip = button.dataset.tip;

  const fits = () => stage.clientWidth >= DESK_MIN;
  const draw = () => {
    const narrow = !fits(), reason = needsWindow(DESK_MIN, stage);
    if (narrow !== had) { const first = had === null; had = narrow; if (!first) changed(!narrow); }
    button.setAttribute('aria-disabled', String(narrow));
    button.classList.toggle('is-off', narrow);
    if (narrow) { why.textContent = `Desktop View: ${reason.toLowerCase()}`; button.setAttribute('aria-describedby', why.id); button.dataset.tip = `Desktop View: ${reason.toLowerCase()}`; }
    else { why.textContent = ''; button.removeAttribute('aria-describedby'); button.dataset.tip = tip; }
    const on = auto && view() === 'mobile';
    note.hidden = !on;
    note.textContent = on ? `Mobile View. Desktop View needs a window at least ${windowFor(DESK_MIN, stage)} px wide.` : '';
    stage.classList.toggle('has-fit-note', on);
  };
  const sync = () => {
    if (!fits() && view() === 'desktop') { auto = true; show('mobile', true); }
    else if (fits() && auto && view() === 'mobile') { auto = false; show('desktop', true); }
    draw();
  };
  let queued = false;
  new window.ResizeObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sync(); }); }).observe(stage);
  return {
    fits,
    sync,
    // A press on Desktop View, Alt+Shift+M or the checks' fe.setBp: false while the stage is too narrow, and the note shows.
    // how(need): other words for the note after 'Mobile View.', saying how to get Desktop View (phone-empty.js deskHow).
    allow(next, how = null) {
      if (next !== 'desktop' || fits()) return true;
      if (view() === 'mobile') auto = true;
      draw();
      // The status is read again on each refused press: emptied, then its words put back a frame later.
      const words = how && !note.hidden ? `Mobile View. ${how(windowFor(DESK_MIN, stage))}` : note.textContent;
      note.textContent = '';
      requestAnimationFrame(() => { if (!note.hidden) note.textContent = words; });
      return false;
    },
    // The person picked Mobile View: theirs now, kept as the view to reopen.
    chose(next) { if (next === 'mobile') auto = false; draw(); },
    get auto() { return auto; },
  };
}
