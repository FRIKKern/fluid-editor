// T10: a YouTube or Vimeo link's start time plays in the Embed block and in the Video block a pasted link makes, as it
// already does in a published link's lightbox (video-link.js) and a section's linked background (section-bg-video-link.js).
// Ours, not read on the oracle. YouTube's Share > Start at gives youtu.be/<id>?t=42; watch links take t=1m30s, Vimeo #t=30s.
import { hashTime } from './video-chapters.js';

// 't=42', 't=1m30s', 't=1h2m3s', 't=1:30' or 'start=42', in the query or the hash: whole seconds, or 0.
export function linkStart(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return 0; }
  const hash = new URLSearchParams(u.hash.slice(1));
  return Math.floor(hashTime(u.searchParams.get('t')) ?? hashTime(u.searchParams.get('start'))
    ?? hashTime(hash.get('t')) ?? hashTime(hash.get('start')) ?? 0);
}

// One more query parameter on a player address, ahead of its hash (a Vimeo #t= time stays last).
export function withParam(player, param) {
  const [base, ...hash] = String(player).split('#');
  return `${base}${base.includes('?') ? '&' : '?'}${param}${hash.length ? `#${hash.join('#')}` : ''}`;
}

// embedVideo's player address for a link, starting at the link's time: YouTube's player takes start=, Vimeo's #t=<s>s.
export function playerAt(player, url) {
  const at = player && linkStart(url);
  if (!at) return player;
  return player.startsWith('https://player.vimeo.com/') ? `${player.split('#')[0]}#t=${at}s` : withParam(player, `start=${at}`);
}
