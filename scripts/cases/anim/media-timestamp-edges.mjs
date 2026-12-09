import { embedVideo, VIDEO_SCRIPT } from '../../../app/src/render.js';
import { AUDIO_TIME_LINK_SCRIPT, audioTimeAt, timeAt } from '../../../app/src/audio-time-link.js';
import { VIDEO_CHAPTERS_SCRIPT, chapterTimes, hashTime } from '../../../app/src/video-chapters.js';
import { VIDEO_LINK_SCRIPT } from '../../../app/src/video-link.js';
import { bindVideoSeek, vpTime } from '../../../app/src/video-seek.js';
import { timeLink } from '../../../app/src/video-time-link.js';
import { bindTrimRows, bindVideoTrim, formatTime, parseTime, trimAttrs } from '../../../app/src/video-trim.js';

function trimPanel() {
  const video = { src: 'clip.mp4', length: '1:00' }, changes = [];
  const panel = { addEventListener: (type, run) => { if (type === 'change') changes.push(run); }, querySelector: () => null };
  bindTrimRows(panel, () => video, (set) => set(video));
  const change = (key, value) => {
    const box = { dataset: { videoTrim: key }, value };
    for (const run of changes) run({ target: { closest: (q) => q === '[data-video-trim]' ? box : null }, stopImmediatePropagation() {} });
    return box.value;
  };
  return { video, change };
}

function clickVideoLink(href) {
  const frame = {}, close = { focus() {} }, handlers = new Map();
  const document = {
    defaultView: { frameElement: {}, innerWidth: 800, addEventListener() {} },
    documentElement: { clientWidth: 800, style: {} },
    querySelector: () => null,
    addEventListener: (name, run) => handlers.set(name, run),
    createElement: () => ({ style: {}, setAttribute() {}, querySelector: (q) => q === 'iframe' ? frame : close }),
    body: { append() {} },
  };
  new Function('document', VIDEO_LINK_SCRIPT)(document);
  const link = { href, hasAttribute: () => false };
  let prevented = false;
  handlers.get('click')({ button: 0, target: { closest: () => link }, preventDefault() { prevented = true; } });
  return { src: frame.src, prevented };
}

const lightboxSource = (href) => clickVideoLink(href).src;

function savedTrim(start, end) {
  const handlers = new Map(), time = {}, style = new Map(), tip = { dataset: {}, style: {} };
  const bar = { querySelector: () => tip };
  const seek = {
    dataset: { vp: 'seek' },
    style: { setProperty: (name, value) => style.set(name, value) },
    classList: { add() {} },
    closest: (q) => ({ '.native-video-player': player, '.vp-bar': bar, '.vp-seek': seek })[q],
    getBoundingClientRect: () => ({ left: 0, width: 100 }),
    offsetLeft: 0,
    offsetWidth: 100,
    setAttribute() {},
  };
  const video = {
    duration: 10, readyState: 1, currentTime: 0, paused: true, buffered: { length: 0 },
    dataset: { trimStart: String(start), trimEnd: String(end) },
    closest: () => player, matches: () => true, hasAttribute: () => false,
  };
  const player = { classList: { toggle() {} }, querySelector: (q) => ({ '.vp-seek': seek, '.vp-time': time, video })[q] };
  const focus = { matches: () => false, closest: (q) => q === '.native-video-player' ? player : null };
  const document = {
    activeElement: focus,
    querySelectorAll: () => [],
    addEventListener(type, run) { handlers.set(type, [...(handlers.get(type) ?? []), run]); },
  };
  new Function('document', VIDEO_SCRIPT)(document);
  bindVideoSeek(document, vpTime);
  bindVideoTrim(document);
  const fire = (type, event) => { for (const run of handlers.get(type) ?? []) run(event); };
  fire('loadedmetadata', { target: video });
  const still = video.currentTime;
  fire('pointermove', { target: seek, clientX: 50, pointerType: 'mouse' });
  seek.value = 50;
  fire('input', { target: seek });
  const midpoint = video.currentTime;
  fire('keydown', { key: 'End', preventDefault() {} });
  const last = video.currentTime;
  video.paused = false;
  fire('play', { target: video });
  return { still, time: time.textContent, hoverAt: tip.dataset.t, hover: tip.textContent, midpoint, last, restart: video.currentTime };
}

function openTimeLink(kind, id, hash) {
  const media = { readyState: 1, duration: 120, currentTime: 0, dataset: kind === 'video' ? { trimStart: '10' } : {} };
  let scrolled = false;
  const block = { id, querySelector: () => media, closest: () => block, scrollIntoView: () => { scrolled = true; } };
  const document = {
    readyState: 'complete',
    defaultView: { location: { hash }, addEventListener() {} },
    addEventListener() {},
    querySelectorAll: (q) => q === '.sqs-block-audio[id]' && kind === 'audio' ? [block] : [],
    getElementById: (key) => key === id ? block : null,
  };
  const script = kind === 'audio' ? AUDIO_TIME_LINK_SCRIPT : VIDEO_CHAPTERS_SCRIPT;
  new Function('document', script)(document);
  return { scrolled, time: media.currentTime };
}

export default function mediaTimestampEdges({ is }) {
  const overflow = '9'.repeat(309);
  for (const raw of [overflow, `${overflow}h`, '9007199254740992', '-1', 'NaN']) {
    is(`Media timestamp rejects ${raw.length > 20 ? 'overflow' : raw}`, hashTime(raw) === null);
  }
  is('Media timestamps retain fractional seconds and clock notation', hashTime('90.5') === 90.5 && hashTime('1:30') === 90);
  is('Trim ignores a time outside the safe integer range', Number.isNaN(parseTime(overflow)) && Number.isNaN(parseTime('9007199254740992')));
  is('Trim retains single-digit fields and empty input', parseTime('1:2:5') === 3725 && parseTime(' ') === null && Number.isNaN(parseTime('-1')));
  for (const t of [NaN, Infinity, -1]) is(`An unavailable trim time ${t} formats as 0:00`, formatTime(t) === '0:00');
  is('Trim formats numeric strings and hours', formatTime('3725.9') === '1:02:05');

  const emptyEnd = trimPanel();
  is('End at 0 cannot make an empty trim', emptyEnd.change('end', '0') === '' && emptyEnd.video.end === undefined);
  const { video, change } = trimPanel();
  is('Start at the duration cannot make an empty trim', change('start', '1:00') === '' && video.start === undefined);
  change('end', '1:00');
  is('End at the duration is allowed', video.end === 60);
  change('start', '0:30');
  is('A reversed trim restores the previous end', change('end', '0:20') === '1:00' && video.end === 60 && video.start === 30);
  is('Stored reversed or non-finite trim bounds do not reach the player', trimAttrs({ start: 30, end: 20 }) === ' data-trim-start="30"' && trimAttrs({ start: Infinity, end: Infinity }) === '');
  const pastStart = savedTrim(60, 90);
  is('An out-of-range saved start does not seek past the clip on load', pastStart.still === 0);
  is('An out-of-range saved start leaves the full clip on the seek bar', pastStart.hover === '0:05' && pastStart.hoverAt === 5 && pastStart.midpoint === 5);
  is('The time display and End key use the real duration with an invalid saved start', pastStart.time === '0:00 / 0:10' && pastStart.last === 10);
  const pastEnd = savedTrim(2, 90);
  is('An out-of-range saved end uses the media end and replays from the saved start', pastEnd.still === 2 && pastEnd.last === 10 && pastEnd.restart === 2);

  const captions = '1:30 Chorus\n0:00 Intro\n-1:00 Negative\nNaN Missing\nSee (0:40] and [0:41) then [0:42] or (0:43).';
  is('Only matching brackets make chapter buttons, and the caption keeps its order', chapterTimes(captions).map(({ t }) => t).join() === '90,0,42,43');

  const id = 'block-part & 100%';
  const base = 'https://example.test/watch?view=full&lang=en';
  const link = timeLink(`${base}#previous&t=12`, id, 33.5, 10);
  const want = '#block-part%20%26%20100%25&t=23';
  is('Time links keep the page query and encode the block id separately', link === base + want);
  is('Invalid playhead and trim times cannot generate an invalid timestamp', timeLink(base, 'block-x', Infinity, 0) === `${base}#block-x` && timeLink(base, 'block-x', 10, -30) === `${base}#block-x&t=10`);
  is('Audio parses a timestamp without decoding an encoded delimiter into a new parameter', audioTimeAt('#block-x&label=no%26t%3D8&t=1%3A30', ['block-x'])?.t === 90);
  is('Audio ignores an unrelated malformed hash parameter', audioTimeAt('#x&label=%zz&t=25', ['block-x'])?.t === 25);
  is('A block anchor without a timestamp stays a plain anchor', timeAt('#block-x', ['block-x'], Number) === null);
  for (const [kind, seconds] of [['audio', 23], ['video', 33]]) {
    const got = openTimeLink(kind, id, want);
    is(`Published ${kind} opens an encoded block id at the right time`, got.scrolled && got.time === seconds);
  }

  const yt = 'https://www.youtube-nocookie.com/embed/abcdef?autoplay=1';
  const vimeo = 'https://player.vimeo.com/video/123456?autoplay=1';
  is('A YouTube embed falls back to start when query t is invalid', lightboxSource('https://youtu.be/abcdef?t=-1&start=42#t=17s') === `${yt}&start=42`);
  is('A Vimeo fragment timestamp can be percent-encoded', lightboxSource('https://vimeo.com/123456#extra=1&t=1%3Am30') === vimeo
    && lightboxSource('https://vimeo.com/123456#extra=1&t=1%3A30') === `${vimeo}#t=90s`);
  is('A valid zero query timestamp takes precedence over the fragment', lightboxSource('https://vimeo.com/123456?t=0#t=9s') === vimeo);
  is('The lightbox does not write an infinite start', lightboxSource(`https://youtu.be/abcdef?t=${overflow}`) === yt);
  is('A YouTube ID that contains vimeo still uses a YouTube start parameter', lightboxSource('https://youtu.be/hasvimeo9?t=18') === 'https://www.youtube-nocookie.com/embed/hasvimeo9?autoplay=1&start=18');
  const ftp = 'ftp://www.youtube.com/watch?v=abcdef';
  const ftpClick = clickVideoLink(ftp);
  is('A YouTube host under FTP leaves the original click alone', !ftpClick.prevented && !ftpClick.src);
  is('Provider matching accepts HTTP and HTTPS and rejects other schemes', embedVideo(ftp) === null
    && embedVideo('http://youtu.be/abcdef') === 'https://www.youtube-nocookie.com/embed/abcdef'
    && embedVideo('https://vimeo.com/123456') === 'https://player.vimeo.com/video/123456');
}
