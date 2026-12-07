// scripts/cases/chrome/p3-panel-reopen-clamp.mjs: P3 custom-height reopen returns the 476 px dialog top
// (oracle 421 px body top less the 55 px tab bar) and clamps it within [0, H - 476] so reopening never clips
// below the viewport or hides the Custom Height field (e.g. 1280x800 and 1600x1000 at Custom Height 190).
import { sectionPanelTop } from '../../../app/src/section-chrome.js';

export default ({ errors }) => {
  const cases = [
    ['1600x1000 160 reopen', { edit: 211.6, H: 1000, secTop: 55, secBottom: 55 + 1512, reopenFrame: 945 }, 466],
    ['1600x1000 190 reopen clamped to H - 476', { edit: 211.6, H: 1000, secTop: 55, secBottom: 55 + 1795.5, reopenFrame: 945 }, 524],
    ['1600x1000 225 scrolled reopen', { edit: 73, H: 1000, secTop: -525, secBottom: -525 + 2126.3, reopenFrame: 945 }, 122],
    ['1280x800 190 reopen stays in viewport', { edit: 185, H: 800, secTop: 55, secBottom: 55 + 1415.5, reopenFrame: 745 }, 324],
    ['short 500px window clamps within viewport', { edit: 150, H: 500, secTop: 55, secBottom: 55 + 800, reopenFrame: 445 }, 24],
    ['base open path (reopenFrame 0) unchanged', { edit: 211.6, H: 1000, secTop: 55, secBottom: 55 + 1795.5 }, 261],
  ];
  for (const [label, args, want] of cases) {
    const got = sectionPanelTop(args);
    if (got !== want) errors.push(`p3-panel-reopen-clamp ${label}: got ${got}, want ${want}`);
    if (args.reopenFrame > 0 && (got < 0 || got + 476 > args.H)) {
      errors.push(`p3-panel-reopen-clamp ${label}: dialog ${got}..${got + 476} clips outside 0..${args.H}`);
    }
  }
};
