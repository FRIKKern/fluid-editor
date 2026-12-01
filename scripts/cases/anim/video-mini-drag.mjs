// The published video's corner player moves to any corner (app/src/video-mini-drag.js): the nearest corner to a point,
// a corner's place 16 px in and clear of the bars, the Alt+arrow moves, and the page script that carries them.
import { nearestCorner, cornerPlace, cornerAfterKey } from '../../../app/src/video-mini-drag.js';
import { VIDEO_MINI_SCRIPT } from '../../../app/src/video-mini.js';

export default function videoMiniDrag({ is }) {
  is(`nearestCorner(100, 80, 1280, 800) is 'top-left' (${nearestCorner(100, 80, 1280, 800)})`, nearestCorner(100, 80, 1280, 800) === 'top-left');
  is(`nearestCorner(1200, 700, 1280, 800) is 'bottom-right' (${nearestCorner(1200, 700, 1280, 800)})`, nearestCorner(1200, 700, 1280, 800) === 'bottom-right');
  const p = cornerPlace('bottom-right', { w: 320, h: 180 }, { w: 1280, h: 800 }, { bottom: 60 });
  is(`cornerPlace('bottom-right', 320x180, 1280x800, { bottom: 60 }) is { x: 944, y: 544 } (${JSON.stringify(p)})`, p.x === 944 && p.y === 544);
  const tl = cornerPlace('top-left', { w: 320, h: 180 }, { w: 1280, h: 800 }, { top: 40 });
  is(`cornerPlace('top-left', …, { top: 40 }) is { x: 16, y: 56 } (${JSON.stringify(tl)})`, tl.x === 16 && tl.y === 56);
  is(`the Alt+ArrowUp move from 'bottom-left' is 'top-left' (${cornerAfterKey('bottom-left', 'ArrowUp')})`, cornerAfterKey('bottom-left', 'ArrowUp') === 'top-left');
  is(`the Alt+ArrowRight move from 'top-left' is 'top-right' (${cornerAfterKey('top-left', 'ArrowRight')})`, cornerAfterKey('top-left', 'ArrowRight') === 'top-right');
  is('VIDEO_MINI_SCRIPT parses and holds bindMiniDrag', (() => { try { new Function(VIDEO_MINI_SCRIPT); return VIDEO_MINI_SCRIPT.includes('function bindMiniDrag') && VIDEO_MINI_SCRIPT.includes('function nearestCorner'); } catch { return false; } })());
}
