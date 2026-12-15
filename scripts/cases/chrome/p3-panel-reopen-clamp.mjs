// U14: the wrapper's top in window coordinates is measured after the reopen scroll.
// CAP-P3PANELTOP2 reads the 421 px body, 55 px below the top of this 476 px dialog.
import { sectionPanelTop, sectionPanelReopenScroll } from '../../../app/src/section-chrome.js';

export default ({ errors }) => {
  for (const [height, frame, want] of [[1890, 945, 0], [2126.25, 945, 580], [2576.25, 1145, 705], [2362.5, 945, 698]]) {
    const got = Math.round(sectionPanelReopenScroll(height, frame));
    if (got !== want) errors.push(`p3-panel-reopen-clamp: scroll at ${height} in ${frame} was ${got}, want ${want}`);
  }
  const cases = [
    ['1600x1000 90 opens below Edit Section', { edit: 222.64, H: 1000, secTop: 55, reopenLow: 247.6875 }, 272],
    ['1600x1000 105 reopen', { edit: 222.64, H: 1000, secTop: 55, reopenLow: 294.5625 }, 295],
    ['1600x1000 120 reopen', { edit: 222.64, H: 1000, secTop: 55, reopenLow: 341.4375 }, 341],
    ['1600x1000 160 reopen', { edit: 222.64, H: 1000, secTop: 55, reopenLow: 466.4375 }, 466],
    ['1600x1000 190 reopen clamped to H - 476', { edit: 222.64, H: 1000, secTop: 55, reopenLow: 560.1875 }, 524],
    ['1600x1000 225 scrolled reopen', { edit: 84, H: 1000, secTop: -525, reopenLow: 89.5625 }, 122],
    ['1600x1200 225 scrolled reopen', { edit: 84, H: 1200, secTop: -650, reopenLow: 189.5625 }, 190],
    ['1600x1200 130 reopen', { edit: 222.64, H: 1200, secTop: 55, reopenLow: 502.6875 }, 503],
    ['1280x800 190 reopen stays in viewport', { edit: 185, H: 800, secTop: 55, reopenLow: 405 }, 324],
    ['short 500px window clamps within viewport', { edit: 150, H: 500, secTop: 55, reopenLow: 140 }, 24],
    ['base open path unchanged', { edit: 211.6, H: 1000, secTop: 55, secBottom: 55 + 1795.5 }, 261],
  ];
  for (const [label, args, want] of cases) {
    const got = sectionPanelTop(args);
    if (got !== want) errors.push(`p3-panel-reopen-clamp ${label}: got ${got}, want ${want}`);
    if (args.reopenLow != null && (got < 0 || got + 476 > args.H)) {
      errors.push(`p3-panel-reopen-clamp ${label}: dialog ${got}..${got + 476} clips outside 0..${args.H}`);
    }
  }
};
