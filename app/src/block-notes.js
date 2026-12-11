// Notes for the people editing the page (ours, not read on the oracle): Alt+Shift+C on a selected block, or the Notes list's
// Add, opens a small box pinned to the block's corner; Enter keeps the words as the block's note (b.note), Shift+Enter is a new
// line, Escape closes. A block with a note has a yellow tab at its corner that opens the box on a press. The Notes button in
// the top bar lists every note on the page with its block's and section's names; a row scrolls to its block and opens the
// note, and Resolve removes it. A row's Done tick keeps the note but greys its tab and hides it until Show done is on
// (notes-done.js); Copy as text puts the open notes on the clipboard. The editor makes each change one undo step. The
// published page never reads b.note. A note's replies (note-replies.js) sit under it in its box, with a Reply box at the foot.
import { noteState, notesShown, notesCount, notesText } from './notes-done.js';
import { repliesOf, replyCount, repliesWord, addReply, editReply, repliesHtml } from './note-replies.js';
import { agoText } from './history-filter.js';
import { isNoteStepKey, nextNote, stepWords } from './notes-walk.js';
import { opened, listKey } from './notes-list-keys.js';

export const isNoteKey = (e) => e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyC';

// Pure: every note on the page, in page order (the footer's last), a stack's blocks after their stack.
export const notesOf = (model) => [...(model?.sections || []), ...(model?.footer || [])].flatMap((s) => (s.blocks || []).flatMap((b) => [b, ...(b.children || [])])
  .filter((b) => typeof b.note === 'string' && b.note.trim()).map((b) => ({ sid: s.id, bid: b.id, note: b.note, ...(b.noteDone ? { noteDone: true } : {}), ...(replyCount(b) ? { replies: repliesOf(b).map((r) => r.text) } : {}) })));

// Sets or clears (empty words) a block's note; returns the undo step's label, or null when nothing changes.
export function setNote(b, text) {
  const t = String(text || '').trim(), was = b.note || '';
  if (t === was) return null;
  if (t) b.note = t; else { delete b.note; delete b.noteDone; delete b.noteReplies; }
  return !t ? 'Resolved note' : was ? 'Edited note' : 'Added note';
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FONT = '12px/1.35 "Helvetica Neue", Helvetica, Arial, sans-serif';

// model(): the page; block(sid, bid); fe(sid): the section's grid element or null; area(b): the block's area in the view
// shown, or null; name(sid, bid) and sectionName(sid); selected(): {sid, bid} or null; change(sid, bid, text): the undo step;
// tick(sid, bid, on): the Done tick's undo step; reply(sid, bid, edit): edit(b) changes the replies and gives the step's
// label; reveal(sid, bid): selects and scrolls to it; preview(): the canvas is previewed; button: the top bar's Notes;
// say(text): the status line. step(by) goes to the next (1) or previous (-1) note shown (notes-walk.js).
export function bindNotes({ model, block, fe, area, name, sectionName, selected, change, tick, reply, reveal, preview, button, say }) {
  let open = null; // { sid, bid, draft }
  let stepAt = ''; // the list's count while stepping with Alt+] and Alt+[: 'Note 3 of 7'
  let showDone = false; // the list's Show done switch: off, done notes and their tabs hidden
  const list = document.createElement('div');
  list.className = 'notes-list'; list.id = 'notes-list'; list.hidden = true; list.setAttribute('role', 'dialog'); list.setAttribute('aria-label', 'Notes');
  Object.assign(list.style, { position: 'fixed', zIndex: '100000', width: '280px', maxHeight: '360px', overflow: 'auto', padding: '8px', background: '#fff', border: '1px solid #d4d4d4', borderRadius: '6px', boxShadow: '0 4px 16px rgba(0,0,0,.15)', font: FONT, color: '#0e0e0e' });
  document.body.append(list);
  button?.setAttribute('aria-expanded', 'false');

  function drawList() {
    if (list.hidden) return;
    const all = notesOf(model()), rows = notesShown(all, showDone);
    list.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b class="notes-count">${stepAt || `Notes${all.length ? `: ${notesCount(all)}` : ''}`}</b><button type="button" class="btn btn-compact btn-primary" data-note-add${selected() ? '' : ' disabled'}>Add</button></div>`
      + `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><label><input type="checkbox" role="switch" data-note-show-done${showDone ? ' checked' : ''}> Show done</label><button type="button" class="btn btn-compact" data-note-copy${all.some((r) => !r.noteDone) ? '' : ' disabled'}>Copy as text</button></div>`
      + (rows.length ? rows.map((r) => `<div class="notes-row${r.noteDone ? ' is-done' : ''}" data-sid="${esc(r.sid)}" data-bid="${esc(r.bid)}" style="display:flex;gap:6px;align-items:flex-start;padding:6px 0;border-top:1px solid #eee">`
        + `<button type="button" data-note-go style="flex:1;text-align:left;border:0;background:none;padding:0;font:inherit;cursor:pointer"><span class="notes-row-name" style="color:#666">${esc(name(r.sid, r.bid))} · ${esc(sectionName(r.sid))}</span><br><span class="notes-row-text"${r.noteDone ? ' style="text-decoration:line-through;color:#888"' : ''}>${esc(r.note)}</span>${r.replies ? `<br><span class="notes-row-replies" style="color:#666">Note \u00b7 ${repliesWord(r.replies.length)}</span>` : ''}</button>`
        + `<label style="white-space:nowrap"><input type="checkbox" data-note-tick${r.noteDone ? ' checked' : ''}> Done</label>`
        + '<button type="button" class="btn btn-compact" data-note-resolve>Resolve</button></div>').join('') : `<div style="color:#666;padding:6px 0">${all.length ? 'No open notes' : 'No notes on this page'}</div>`);
    // Opened (Cmd+K, a key) while the View menu (view-menu.js) is closed, Notes has no box: the list goes under View.
    const at = button?.getClientRects().length ? button : button?.closest('.bar-view')?.querySelector('.tb-view') || button;
    const r = at?.getBoundingClientRect();
    if (r) Object.assign(list.style, { left: `${Math.max(8, Math.min(r.left, innerWidth - 8 - 280))}px`, top: `${r.bottom + 6}px` });
  }
  const showList = (on) => { list.hidden = !on; button?.setAttribute('aria-expanded', String(on)); drawList(); };
  // Opened by a key (a click with no pointer, detail 0): the focus goes to its first control; Tab goes round it, Escape closes.
  button?.addEventListener('click', (e) => { showList(list.hidden); if (!list.hidden) opened(list, e.detail === 0); });
  list.addEventListener('keydown', (e) => listKey(e, { list, showList, button }));
  const redrawAll = () => { const m = model(); for (const s of [...(m?.sections || []), ...(m?.footer || [])]) draw(s.id); };
  list.addEventListener('change', (e) => {
    if (e.target.closest('[data-note-show-done]')) { showDone = e.target.checked; drawList(); redrawAll(); return; }
    const row = e.target.closest('[data-note-tick]') && e.target.closest('.notes-row');
    if (row) tick(row.dataset.sid, row.dataset.bid, e.target.checked);
  });
  list.addEventListener('click', (e) => {
    if (e.target.closest('[data-note-copy]')) {
      const text = notesText(notesOf(model()), (sid, bid) => `${sectionName(sid)}, ${name(sid, bid)}`), btn = e.target.closest('[data-note-copy]');
      navigator.clipboard?.writeText(text).then(() => { btn.textContent = 'Copied'; }, () => { btn.textContent = 'Copy failed'; });
      return;
    }
    if (e.target.closest('[data-note-add]')) { const s = selected(); if (s) { reveal(s.sid, s.bid); openNote(s.sid, s.bid); } return; }
    const row = e.target.closest('.notes-row');
    if (!row) return;
    const { sid, bid } = row.dataset;
    if (e.target.closest('[data-note-resolve]')) { if (open?.bid === bid) open = null; change(sid, bid, ''); return; }
    if (e.target.closest('[data-note-go]')) { reveal(sid, bid); openNote(sid, bid); }
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !button?.contains(e.target)) showList(false); }, true);

  // The tabs, and the open box, of one section's blocks.
  function draw(sid) {
    const host = fe(sid), m = model(), s = [...m.sections, ...(m.footer || [])].find((o) => o.id === sid);
    if (!host) return;
    for (const el of host.querySelectorAll(':scope > .fe-note-tab, :scope > .fe-note-box')) el.remove();
    if (!s || preview()) return;
    const d = host.ownerDocument;
    for (const b of s.blocks) {
      const a = area(b), isOpen = open?.sid === sid && open.bid === b.id;
      const state = noteState(b), tabbed = state === 'open' || (state === 'done' && showDone);
      if (!a || (!tabbed && !isOpen)) continue;
      if (tabbed) {
        const tab = d.createElement('button'), done = state === 'done';
        tab.type = 'button'; tab.className = `fe-note-tab${done ? ' is-done' : ''}`; tab.dataset.for = b.id; tab.title = b.note; tab.setAttribute('aria-label', `${done ? 'Done note' : 'Note'}: ${b.note}${replyCount(b) ? `, ${repliesWord(replyCount(b))}` : ''}`);
        if (done) tab.textContent = '\u2713'; else if (replyCount(b)) tab.textContent = String(replyCount(b));
        Object.assign(tab.style, { gridArea: a.join(' / '), position: 'absolute', top: '-8px', right: '-8px', zIndex: '1000001', width: '18px', height: '18px', padding: '0', border: `1px solid ${done ? '#999' : '#c9a400'}`, borderRadius: '3px 3px 3px 0', background: done ? '#d4d4d4' : '#ffd84d', color: '#444', font: '11px/16px sans-serif', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,.25)' });
        tab.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });
        tab.addEventListener('click', (e) => { e.stopPropagation(); if (isOpen) close(); else openNote(sid, b.id); });
        host.append(tab);
      }
      if (isOpen) host.append(boxFor(d, sid, b, a));
    }
  }
  function boxFor(d, sid, b, a) {
    const box = d.createElement('div');
    box.className = 'fe-note-box'; box.dataset.for = b.id;
    Object.assign(box.style, { gridArea: a.join(' / '), position: 'absolute', top: '14px', right: '-8px', zIndex: '1000002', width: '200px', padding: '6px', background: '#fff8d0', border: '1px solid #c9a400', borderRadius: '4px', boxShadow: '0 2px 8px rgba(0,0,0,.2)', font: FONT, color: '#0e0e0e' });
    box.innerHTML = '<textarea rows="3" aria-label="Note" placeholder="A note for the editors" style="box-sizing:border-box;width:100%;resize:vertical;font:inherit;border:1px solid #d4c060;border-radius:3px;padding:4px"></textarea>'
      + `<div style="display:flex;justify-content:flex-end;gap:6px;margin-top:4px">${b.note ? '<button type="button" class="btn btn-compact" data-note-resolve>Resolve</button>' : ''}<button type="button" class="btn btn-compact btn-primary" data-note-done>Done</button></div>`
      + (b.note ? `${repliesHtml(b, Date.now(), agoText)}<textarea class="fe-note-reply-box" rows="1" aria-label="Reply" placeholder="Reply" style="box-sizing:border-box;width:100%;margin-top:6px;resize:vertical;font:inherit;border:1px solid #d4c060;border-radius:3px;padding:4px"></textarea>` : '');
    const ta = box.querySelector('textarea'), rb = box.querySelector('.fe-note-reply-box');
    ta.value = open.draft ?? b.note ?? '';
    ta.addEventListener('input', () => { if (open) open.draft = ta.value; });
    // The box's keys are its own: Enter keeps the note, Escape closes, and nothing reaches the canvas.
    // Alt+] and Alt+[ go on to the next note, asking first when the words changed (notes-walk.js).
    const stepKey = (e) => {
      const by = isNoteStepKey(e);
      if (!by) return false;
      e.preventDefault();
      if ((ta.value.trim() === (b.note || '').trim() && !rb?.value.trim()) || window.confirm('Leave this note without keeping the change?')) step(by);
      return true;
    };
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (stepKey(e)) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); keep(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    // The Reply box: Enter adds the reply as its own step and the box stays open for the next, Escape closes.
    rb?.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (stepKey(e)) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const at = open, words = rb.value; if (words.trim()) { reply(at.sid, at.bid, (x) => addReply(x, words, Date.now())); focusReply(at.sid); } }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick']) box.addEventListener(t, (e) => e.stopPropagation());
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-note-done]')) keep();
      else if (e.target.closest('[data-reply-remove]')) { const i = Number(e.target.closest('[data-reply]').dataset.reply); reply(open.sid, open.bid, (x) => editReply(x, i, '')); }
      else if (e.target.closest('[data-note-resolve]')) { const at = open; open = null; change(at.sid, at.bid, ''); }
    });
    return box;
  }
  function openNote(sid, bid) {
    if (!block(sid, bid)) return;
    const was = open?.sid;
    open = { sid, bid, draft: null }; stepAt = '';
    if (was && was !== sid) draw(was);
    draw(sid);
    const ta = fe(sid)?.querySelector(':scope > .fe-note-box textarea');
    if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  function focusReply(sid) { fe(sid)?.querySelector(':scope > .fe-note-box .fe-note-reply-box')?.focus(); }
  function keep() {
    const at = open;
    if (!at) return;
    open = null; stepAt = '';
    const ta = fe(at.sid)?.querySelector(':scope > .fe-note-box textarea');
    draw(at.sid);
    change(at.sid, at.bid, ta ? ta.value : at.draft ?? '');
  }
  function close() { const at = open; open = null; stepAt = ''; if (at) draw(at.sid); }
  // The next (by 1) or previous (by -1) note in page order, of the blocks shown in this view and the list's rows (done ones
  // only with Show done), from the open note or the selected block: selected, scrolled to and opened. No undo step.
  function step(by) {
    const m = model(), shown = new Set();
    for (const s of [...(m?.sections || []), ...(m?.footer || [])]) for (const b of s.blocks || []) if (area(b)) for (const x of [b, ...(b.children || [])]) shown.add(`${s.id}/${x.id}`);
    const rows = notesShown(notesOf(m), showDone).filter((r) => shown.has(`${r.sid}/${r.bid}`)), here = open || selected();
    const to = nextNote(rows, here ? rows.findIndex((r) => r.sid === here.sid && r.bid === here.bid) : -1, by);
    if (!to) { say?.('No notes to step to'); return; }
    const r = rows[to.index];
    reveal(r.sid, r.bid); openNote(r.sid, r.bid);
    stepAt = stepWords(to.index, rows.length); drawList();
    if (to.wrapped) say?.(by > 0 ? 'First note' : 'Last note');
  }
  // After every step: the list follows, and a box whose block is gone closes.
  function refresh() {
    if (open && !block(open.sid, open.bid)) open = null;
    drawList();
  }
  return { draw, open: openNote, close, refresh, step, stepKey: isNoteStepKey, list: () => list, isOpen: () => open };
}
