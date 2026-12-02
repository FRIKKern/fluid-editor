// Preview phone bars (preview-bars.js, ours): upright, the phone's own status and home bars; turned with Rotate, a notch
// phone's notch band on the left and a shorter home bar, an older phone none; the Preview drawing has no amber ring.
import { previewBarsOf, previewBarsHtml } from '../../../app/src/preview-bars.js';

export default function previewBars({ is }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [w, turned, want] of [
    [390, false, { top: 47, bottom: 34, side: 0 }],
    [375, false, { top: 20, bottom: 0, side: 0 }],
    [390, true, { top: 0, bottom: 21, side: 47 }],
    [360, true, { top: 0, bottom: 0, side: 0 }],
  ]) {
    const got = previewBarsOf(w, turned);
    is(`Preview phone bars: previewBarsOf(${w}, ${turned}) is ${JSON.stringify(want)} (${JSON.stringify(got)})`, same(got, want));
  }
  const html = previewBarsHtml(previewBarsOf(390, false), { left: 0, top: 0, width: 390, height: 844 });
  is(`Preview phone bars: at 390 upright a pb-status box 47 px high (${html})`, /class="pb-status" style="[^"]*height:47px/.test(html));
  is('Preview phone bars: at 390 upright no pb-ring', !html.includes('pb-ring'));
  const side = previewBarsHtml(previewBarsOf(390, true), { left: 0, top: 0, width: 844, height: 390 });
  is(`Preview phone bars: at 390 turned a 47 px pb-side band and no pb-status (${side})`, /class="pb-side" style="[^"]*width:47px/.test(side) && !side.includes('pb-status'));
}
