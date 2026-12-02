// The corner video player moves (video-mini-drag.js, ours): let go, it snaps to the nearest corner; a corner sits 16 px
// in from the window's edges and past a bar at the window's foot; Alt+arrow keys step corner to corner. The page's
// script hands the mover to the player, still parses, and never names the Cookie Banner's class (every page holds it).
import { CORNERS, nearestCorner, cornerPlace, cornerStep } from '../../../app/src/video-mini-drag.js';
import { VIDEO_MINI_SCRIPT } from '../../../app/src/video-mini.js';

export default function videoMiniDrag({ is }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  is('Corner player: four corners', same(CORNERS, ['top-left', 'top-right', 'bottom-left', 'bottom-right']));
  for (const [x, y, want] of [[100, 80, 'top-left'], [1200, 700, 'bottom-right'], [1200, 80, 'top-right'], [100, 700, 'bottom-left']]) {
    const got = nearestCorner(x, y, 1280, 800);
    is(`Corner player: nearestCorner(${x}, ${y}, 1280, 800) is ${want} (${got})`, got === want);
  }
  const at = cornerPlace('bottom-right', { w: 320, h: 180 }, { w: 1280, h: 800 }, { bottom: 60 });
  is(`Corner player: bottom-right with 60 px kept clear at the foot is { x: 944, y: 544 } (${JSON.stringify(at)})`, same(at, { x: 944, y: 544 }));
  const tl = cornerPlace('top-left', { w: 320, h: 180 }, { w: 1280, h: 800 }, { top: 40 });
  is(`Corner player: top-left with a 40 px bar at the top is { x: 16, y: 56 } (${JSON.stringify(tl)})`, same(tl, { x: 16, y: 56 }));
  for (const [from, key, want] of [['bottom-left', 'ArrowUp', 'top-left'], ['top-left', 'ArrowRight', 'top-right'], ['top-right', 'ArrowDown', 'bottom-right'], ['bottom-right', 'ArrowLeft', 'bottom-left'], ['top-left', 'ArrowUp', 'top-left'], ['top-left', 'Enter', null]]) {
    const got = cornerStep(from, key);
    is(`Corner player: Alt+${key} from ${from} is ${want} (${got})`, got === want);
  }
  is('Corner player: the page script names no Cookie Banner class, so a page without one holds none', !VIDEO_MINI_SCRIPT.includes('fe-cookie-banner'));
  is('Corner player: the page script parses and hands the player to the mover', (() => { try { new Function(VIDEO_MINI_SCRIPT); return VIDEO_MINI_SCRIPT.includes('bindMiniDrag') && VIDEO_MINI_SCRIPT.includes('fe-video-corner'); } catch { return false; } })());
}
