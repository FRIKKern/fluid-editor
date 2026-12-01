// The keyboard in a Video block's player, published and in Preview (ours, J14: not read on the oracle). One table of
// key to action. Space or K plays and pauses (Space on another button keeps its own press), M mutes, F goes full
// screen; ArrowLeft and ArrowRight seek 5 s, J and L 10 s; 0 to 9 jump to that tenth of the clip, Home and End to
// its start and end; ArrowUp and ArrowDown change the volume by 5% (Up unmutes); < and > step the speed along the
// Settings list, its mark and the Speed row's text following as a press there does. Seek and Volume keep their own
// arrows, Home and End. VIDEO_SCRIPT passes this function's own text, so it names nothing outside itself.
// Returns true when the key was taken. RATES is that Speed list, which the Audio player's Speed menu shares
// (audio-block.js); videoKey keeps its own copy because its text runs alone.
export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
// The same keys in words, for the page's ? sheet (page-keys.js): change a key in KEYS below and change its row here.
export const VIDEO_KEY_ROWS = [
  ['Space or K', 'Play or pause'], ['J and L', 'Back or on 10 seconds'], ['Left and Right', 'Back or on 5 seconds'],
  ['0 to 9', 'Jump to that tenth of the video'], ['Home and End', 'Go to the start or the end'], ['Up and Down', 'Volume up or down'],
  ['< and >', 'Slower or faster'], ['F', 'Full screen'], ['M', 'Mute or unmute'],
];
export function videoKey(e, p, foc, document) {
  const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const v = p.querySelector('video'), range = foc.matches('input[type="range"]'), btn = foc.closest('button');
  // A trimmed video's keys stay in its part (video-trim.js): Home is Start at, End is End at, 0 to 9 tenths of the part.
  const a = Number(v.dataset.trimStart) || 0, z = Number(v.dataset.trimEnd), b = Math.min(z > a ? z : Infinity, v.duration);
  const len = () => (Number.isFinite(b) ? b - a : null);
  const to = (t) => { v.currentTime = Math.max(a, Math.min(len() === null ? Infinity : a + len(), t)); };
  const play = () => { if (v.paused) v.play(); else v.pause(); };
  const volume = (d) => { if (d > 0) v.muted = false; v.volume = Math.max(0, Math.min(1, Math.round((v.volume + d) * 100) / 100)); };
  const speed = (up) => {
    const now = v.playbackRate, r = up ? RATES.find((x) => x > now + 1e-9) ?? RATES[RATES.length - 1] : [...RATES].reverse().find((x) => x < now - 1e-9) ?? RATES[0];
    v.playbackRate = r;
    const rows = [...p.querySelectorAll('[data-vp-rate]')], row = rows.find((x) => Number(x.dataset.vpRate) === r);
    rows.forEach((x) => x.setAttribute('aria-checked', String(x === row)));
    const shown = p.querySelector('.vp-now'); if (shown && row) shown.textContent = row.textContent;
  };
  const free = (f) => () => (range ? false : (f(), true));
  const KEYS = {
    ' ': () => ((!btn || btn.dataset.vp === 'play') ? (play(), true) : false),
    k: play,
    m: () => { v.muted = !v.muted; },
    f: () => { if (document.fullscreenElement === p) document.exitFullscreen?.(); else p.requestFullscreen?.(); },
    j: () => to(v.currentTime - 10),
    l: () => to(v.currentTime + 10),
    ArrowLeft: free(() => to(v.currentTime - 5)),
    ArrowRight: free(() => to(v.currentTime + 5)),
    Home: free(() => to(a)),
    End: free(() => { if (len() !== null) to(a + len()); }),
    ArrowUp: free(() => volume(0.05)),
    ArrowDown: free(() => volume(-0.05)),
    '<': () => speed(false),
    '>': () => speed(true),
  };
  for (let n = 0; n <= 9; n++) KEYS[n] = () => { if (len() !== null) to(a + len() * n / 10); };
  // Shift with comma or period, on a layout whose key there is not < or >.
  const code = e.shiftKey && e.code === 'Comma' ? '<' : e.shiftKey && e.code === 'Period' ? '>' : null;
  const has = (k) => Object.hasOwn(KEYS, k);
  const key = has(e.key) ? e.key : e.key.length === 1 && has(e.key.toLowerCase()) ? e.key.toLowerCase() : code;
  const act = key && KEYS[key];
  return !!act && act() !== false;
}
