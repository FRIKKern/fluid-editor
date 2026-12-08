// Revision conflicts (Y3, ours: two tabs on one page are not read on the oracle). Each Save of a page writes a revision
// beside it, under the page's key with ':rev': { n, at, by }, n one on from the newest stored or this tab's own, at the
// time, by a mark of the tab that saved. A tab keeps the revision it opened from or last saved. When another tab saves the
// same page (the storage event), or Save finds a newer revision stored, the top bar says 'Saved in another tab' and Save
// asks first, in a modal question: Save mine (saves, one revision on), Open theirs (the editor's open(): the stored page
// as one undo step, marked saved) or Cancel (nothing changes). A page removed in another tab offers Save mine only.
// Escape and the veil are Cancel; Tab goes round the buttons; closing gives the focus back to Save, as Exit's question does.
// A tab's own Save is never another tab's: the browser sends the storage event only to the others, and the revision is mine.
export const revKey = (key) => `${key}:rev`;

// The revision a stored ':rev' value (its text or the object) names, else null: none, not JSON, not a revision.
export function revisionOf(stored) {
  let r = stored;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch { return null; } }
  if (!r || typeof r !== 'object' || !Number.isInteger(r.n) || r.n < 1) return null;
  return { n: r.n, at: Number.isFinite(r.at) ? r.at : 0, by: typeof r.by === 'string' ? r.by : '' };
}

// True when the stored revision is one this tab has not seen: another tab saved since. None stored is never newer.
export const isNewer = (mine, stored) => !!stored && (!mine || stored.n > mine.n || (stored.n === mine.n && (stored.at !== mine.at || stored.by !== mine.by)));

const TEXT = {
  saved: ['Saved in another tab', 'This page was saved in another tab after you opened it. Saving now replaces those changes.'],
  removed: ['Removed in another tab', 'This page was removed in another tab after you opened it. Saving now keeps it again.'],
};

// save(): Save's own path, true when kept. open(): loads the stored page, false when there is none. status(): the top bar
// draws note() again. back: the Save button. Returns save() for every Save (true or false as kept, null when not saved:
// Cancel or Open theirs), stale() and note().
export function bindSaveConflict({ win, key, save, open, status, back }) {
  const doc = win.document;
  const read = (k) => { try { return win.localStorage.getItem(k); } catch { return undefined; } };
  const by = Math.random().toString(36).slice(2, 10);
  let mine = revisionOf(read(revKey(key))), had = read(key) != null, state = '', busy = false;
  // A Save can run before the storage event arrives. A failed read is distinct from a missing page.
  const look = () => {
    const stored = read(key);
    if (stored === undefined) return;
    if (stored === null) state = had ? 'removed' : '';
    else {
      had = true;
      state = isNewer(mine, revisionOf(read(revKey(key)))) ? 'saved' : '';
    }
  };
  const refresh = () => { const was = state; look(); if (state !== was) status(); };
  win.addEventListener('storage', (e) => {
    let local = null; try { local = win.localStorage; } catch {}
    if (e.storageArea !== local || (e.key !== null && e.key !== key && e.key !== revKey(key))) return;
    refresh();
  });

  const veil = doc.createElement('div'); veil.className = 'exit-overlay'; veil.hidden = true;
  const box = doc.createElement('div'); box.className = 'exit-dialog'; box.id = 'conflict-dialog'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'conflict-title'); box.setAttribute('aria-describedby', 'conflict-body');
  box.innerHTML = '<p class="exit-title" id="conflict-title"></p><p id="conflict-body"></p><div class="exit-row"><button type="button" data-pick="mine">Save mine</button><button type="button" data-pick="theirs">Open theirs</button><button type="button" data-pick="cancel">Cancel</button></div>';
  doc.body.append(veil, box);
  const buttons = () => [...box.querySelectorAll('button')].filter((b) => !b.hidden);
  let done = null;
  const close = (pick) => { if (!done) return; const d = done; done = null; box.hidden = veil.hidden = true; back?.focus(); d(pick); };
  veil.addEventListener('click', () => close('cancel'));
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) close(b.dataset.pick); });
  // The question is modal: no key reaches the editor behind it. Enter and Space press the focused button.
  win.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    e.stopImmediatePropagation();
    const all = buttons(), at = all.indexOf(doc.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close('cancel'); return; }
    if (e.key === 'Tab') { if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } return; }
    if ((e.key === 'Enter' || e.key === ' ') && at >= 0) return;
    if (e.metaKey || e.ctrlKey || e.key.startsWith('Arrow') || e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter' || e.key === ' ') e.preventDefault();
  }, true);
  const ask = (why) => new Promise((res) => {
    const [title, body] = TEXT[why];
    box.querySelector('#conflict-title').textContent = title;
    box.querySelector('#conflict-body').textContent = body;
    box.querySelector('[data-pick="theirs"]').hidden = why === 'removed';
    done = res; box.hidden = veil.hidden = false;
    buttons()[0].focus();
  });

  const keep = async () => {
    const kept = await save();
    if (kept) {
      const next = { n: Math.max(mine?.n || 0, revisionOf(read(revKey(key)))?.n || 0) + 1, at: Date.now(), by };
      try { win.localStorage.setItem(revKey(key), JSON.stringify(next)); } catch {}
      mine = next; had = true; look(); status();
    }
    return kept;
  };
  return {
    note: () => (state ? TEXT[state][0] : ''),
    stale: () => !!state,
    async save() {
      if (busy) return null;
      busy = true;
      try {
        refresh();
        if (state) {
          const pick = await ask(state);
          if (pick === 'cancel') return null;
          if (pick === 'theirs') {
            const theirs = revisionOf(read(revKey(key)));
            if ((await open()) !== false) { mine = theirs; had = true; }
            look(); status();
            return null;
          }
        }
        return await keep();
      } finally { busy = false; }
    },
  };
}
