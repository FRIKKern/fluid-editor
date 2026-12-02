// Announcement Bar swipe (announcement-swipe.js, ours): more than 40 px across, more across than down, turns the bar;
// left is the next message, right the previous; the page script carries the swipe and parses.
import { swipeStep } from '../../../app/src/announcement-swipe.js';
import { TURN_SCRIPT } from '../../../app/src/announcement-rotate.js';

export default function announcementSwipe({ is }) {
  for (const [dx, dy, want] of [[-60, 5, 1], [60, 5, -1], [-30, 0, 0], [-60, 80, 0]]) {
    is(`announcement swipe: swipeStep(${dx}, ${dy}) is ${want} (${swipeStep(dx, dy)})`, swipeStep(dx, dy) === want);
  }
  is('announcement swipe: TURN_SCRIPT holds bindBarSwipe', TURN_SCRIPT.includes('bindBarSwipe'));
  is('announcement swipe: TURN_SCRIPT parses as source', (() => { try { new Function('return ' + TURN_SCRIPT); return true; } catch { return false; } })());
}
