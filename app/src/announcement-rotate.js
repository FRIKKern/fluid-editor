// Announcement Bar messages that take turns (ours, as stores' rotating promo bars; announcement-bar.js). The bar keeps its
// first message in message and href and up to four more in messages; Change every is 3 to 15 seconds (6 by default). With
// two or more, the page shows one at a time, the next sliding in from the right (a fade with less motion), with Previous,
// Pause and Next beside Close. It holds still while pointed at, focused, paused or in a hidden tab; turns on their own are
// silent to screen readers (aria-live off), a press or a swipe makes the region polite. On phones a sideways swipe turns
// it too (announcement-swipe.js, which imports nothing): no loop with the bar.
import { swipeStep, bindBarSwipe } from './announcement-swipe.js';
export const MAX_MESSAGES = 5;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Every message with words, the first one first, five at most.
export function messagesOf(a) {
  const all = [{ message: a?.message, href: a?.href }, ...(Array.isArray(a?.messages) ? a.messages : [])];
  return all.map((m) => ({ message: String(m?.message ?? '').trim(), href: String(m?.href ?? '').trim() })).filter((m) => m.message).slice(0, MAX_MESSAGES);
}

// The message step after i among n, wrapping both ways. Stringified into the page script.
export function nextIndex(i, n, step) { return (((i + step) % n) + n) % n; }

// Change every, in whole seconds from 3 to 15; 6 when it is not a number.
export const changeEvery = (s) => { const n = Math.round(Number(s)); return Number.isFinite(n) && String(s ?? '').trim() !== '' ? Math.min(15, Math.max(3, n)) : 6; };

const CSS = `.fe-announcement:has(.fe-announcement-turn){padding:8px 132px}
.fe-announcement:has(.fe-announcement-turn){touch-action:pan-y}.fe-announcement-track{min-width:0}.fe-announcement-left{margin:0}
.fe-announcement-in{animation:fe-ab-in .45s ease both}.fe-announcement-back{animation:fe-ab-back .45s ease both}
@keyframes fe-ab-in{from{opacity:0;transform:translateX(40px)}}@keyframes fe-ab-back{from{opacity:0;transform:translateX(-40px)}}
@keyframes fe-ab-fade{from{opacity:0}}@media (prefers-reduced-motion:reduce){.fe-announcement-in,.fe-announcement-back{animation-name:fe-ab-fade}}
.fe-announcement-turn{position:absolute;right:44px;top:50%;transform:translateY(-50%);display:flex;gap:2px}
.fe-announcement-turn button{width:28px;height:28px;padding:0;border:0;background:none;color:inherit;font:14px/1 sans-serif;cursor:pointer}
@media (max-width:640px){.fe-announcement:has(.fe-announcement-turn){padding:8px 132px 8px 12px;text-align:left}}`;

// The turning messages (inners: each message's drawn words, two or more) and the countdown after them; the buttons follow.
export function messagesHtml(a, inners, after = '') {
  const items = inners.map((h, i) => `<p class="fe-announcement-words"${i ? ' hidden' : ''}>${h}</p>`).join('');
  return `<style>${CSS}</style><div class="fe-announcement-track" aria-live="off" data-every="${changeEvery(a?.every)}">${items}</div>${after ? `<p class="fe-announcement-left">${after}</p>` : ''}<div class="fe-announcement-turn"><button type="button" class="fe-announcement-prev" aria-label="Previous announcement">‹</button><button type="button" class="fe-announcement-pause" aria-label="Pause announcements" aria-pressed="false">❚❚</button><button type="button" class="fe-announcement-next" aria-label="Next announcement">›</button></div>`;
}

// On the page (stringified, with next as nextIndex, swipe as bindBarSwipe and dir as swipeStep): turns the bar's messages. A redraw stops the last bar's turning.
export function bindRotation(bar, { next, swipe, dir }) {
  const doc = bar.ownerDocument, win = doc.defaultView || globalThis, track = bar.querySelector('.fe-announcement-track');
  win.feRotateStop?.abort();
  if (!track) return;
  const items = [...track.querySelectorAll('.fe-announcement-words')], every = Number(track.dataset.every) * 1000 || 6000;
  const stop = new AbortController(), on = { signal: stop.signal }, pause = bar.querySelector('.fe-announcement-pause');
  win.feRotateStop = stop;
  let at = 0, waited = 0, paused = false, pointed = false, focused = false, held = false;
  const show = (step, pressed) => {
    track.setAttribute('aria-live', pressed ? 'polite' : 'off');
    items[at].hidden = true; at = next(at, items.length, step); waited = 0;
    items[at].className = `fe-announcement-words ${step < 0 ? 'fe-announcement-back' : 'fe-announcement-in'}`;
    items[at].hidden = false;
    win.dispatchEvent(new Event('resize')); // a message on two lines moves the header
  };
  bar.querySelector('.fe-announcement-prev').addEventListener('click', () => show(-1, true), on);
  bar.querySelector('.fe-announcement-next').addEventListener('click', () => show(1, true), on);
  pause.addEventListener('click', () => {
    paused = !paused; pause.setAttribute('aria-pressed', String(paused)); pause.textContent = paused ? '▶' : '❚❚';
  }, on);
  bar.addEventListener('mouseenter', () => { pointed = true; }, on);
  bar.addEventListener('mouseleave', () => { pointed = false; }, on);
  bar.addEventListener('focusin', () => { focused = true; }, on);
  bar.addEventListener('focusout', (e) => { focused = bar.contains(e.relatedTarget); }, on);
  swipe(bar, (step) => show(step, true), (h) => { held = h; }, dir, on); // a swipe never unpauses
  const timer = setInterval(() => {
    if (!bar.isConnected) { stop.abort(); return; }
    if (paused || pointed || focused || held || doc.hidden || bar.hidden) return;
    waited += 250;
    if (waited >= every) show(1, false);
  }, 250);
  stop.signal.addEventListener('abort', () => clearInterval(timer));
}
export const turnBar = (bar) => bindRotation(bar, { next: nextIndex, swipe: bindBarSwipe, dir: swipeStep });
export const TURN_SCRIPT = `(bar) => (${bindRotation})(bar, { next: ${nextIndex}, swipe: ${bindBarSwipe}, dir: ${swipeStep} })`;

// The dialog's messages: each with its Message and Link, Move up, Move down and Remove, Add message up to five, and Change
// every. messageRows draws them; bindMessages wires them and gives read(), which Save calls for message, href, messages, every.
const PLACE = 'Bold with &lt;b&gt;, italic with &lt;i&gt;, links with &lt;a href&gt;';
const rowsHtml = (list) => list.map((m, i) => {
  const n = list.length > 1 ? ` ${i + 1}` : '';
  const tools = list.length < 2 ? '' : `<div class="ps-row"><button type="button" data-ab="up" data-i="${i}" aria-label="Move message${n} up"${i ? '' : ' disabled'}>Move up</button><button type="button" data-ab="down" data-i="${i}" aria-label="Move message${n} down"${i < list.length - 1 ? '' : ' disabled'}>Move down</button><button type="button" data-ab="remove" data-i="${i}" aria-label="Remove message${n}">Remove</button></div>`;
  return `<div data-ab-msg><label class="ps-label">Message${n}<textarea class="ps-desc" data-m="message" rows="${list.length > 1 ? 2 : 3}" placeholder="${PLACE}">${esc(m.message)}</textarea></label>
<label class="ps-label">Link${n}<input type="text" class="ps-title" data-m="href" value="${esc(m.href)}" placeholder="/shop or https://" autocomplete="off"></label>${tools}</div>`;
}).join('');
const listOf = (a) => { const all = [{ message: a.message || '', href: a.href || '' }, ...(Array.isArray(a.messages) ? a.messages : [])]; return all.slice(0, MAX_MESSAGES).map((m) => ({ message: m?.message || '', href: m?.href || '' })); };
export const messageRows = (a) => `<div class="ab-messages">${rowsHtml(listOf(a))}</div>
<div class="ps-row" style="justify-content:flex-start"><button type="button" data-ab="add"${listOf(a).length >= MAX_MESSAGES ? ' disabled' : ''}>Add message</button></div>
<label class="ps-label">Change every (seconds)<input type="number" class="ps-title" data-ab-every min="3" max="15" step="1" value="${changeEvery(a.every)}"></label>`;

export function bindMessages(host) {
  const box = host.querySelector('.ab-messages'), add = host.querySelector('[data-ab="add"]');
  const list = () => [...box.querySelectorAll('[data-ab-msg]')].map((r) => ({ message: r.querySelector('[data-m="message"]').value, href: r.querySelector('[data-m="href"]').value }));
  const draw = (l, ...focus) => { box.innerHTML = rowsHtml(l); add.disabled = l.length >= MAX_MESSAGES; (focus.map((f) => box.querySelector(f)).find(Boolean) || add).focus(); };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ab]');
    if (!b || b.disabled) return;
    const l = list(), i = Number(b.dataset.i), to = b.dataset.ab === 'up' ? i - 1 : i + 1;
    if (b.dataset.ab === 'add') { l.push({ message: '', href: '' }); draw(l, `[data-ab-msg]:nth-child(${l.length}) textarea`); }
    if (b.dataset.ab === 'remove') { l.splice(i, 1); draw(l, `[data-ab-msg]:nth-child(${Math.min(i, l.length - 1) + 1}) textarea`); }
    if (b.dataset.ab === 'up' || b.dataset.ab === 'down') { [l[i], l[to]] = [l[to], l[i]]; draw(l, `[data-ab="${b.dataset.ab}"][data-i="${to}"]:not(:disabled)`, `[data-ab-msg]:nth-child(${to + 1}) textarea`); }
  });
  return () => {
    const l = list().map((m) => ({ message: m.message.trim(), href: m.href.trim() })), [first = l[0] || { message: '', href: '' }, ...rest] = l.filter((m) => m.message);
    return { message: first.message, href: first.href, messages: rest, every: changeEvery(host.querySelector('[data-ab-every]').value) };
  };
}
