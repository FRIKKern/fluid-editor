// scripts/cases/chrome/info-bar-past-midnight.mjs: the Mobile Information Bar's Hours sheet reads Open now in the early
// hours after a day whose span runs past midnight (Friday '18-02' is open at 01:00 on Saturday), as the Map card's line
// says (map-hours.js hoursLine); a span that ends by midnight, or a whole day '0-0', does not reach the next day. A long
// run of spaces in a line is read in one pass.
import { openNow } from '../../../app/src/info-bar.js';
import { hoursLine } from '../../../app/src/map-hours.js';

// Monday 7 December 2026 at h:mm on this machine's clock, plus d days.
const at = (d, h, mm = 0) => new Date(2026, 11, 7 + d, h, mm);
const week = (fri, sat = '', sun = '') => ['', '', '', '', fri, sat, sun];

export default ({ errors }) => {
  const say = (what) => errors.push(`info bar past midnight: ${what}`);
  const is = (what, got, want) => { if (got !== want) say(`${what}: openNow is ${got}, not ${want}`); };

  is('Fri 18-02 at Sat 01:00', openNow(week('18-02'), at(5, 1)), true);
  is('Fri 18-02 at Sat 01:59', openNow(week('18-02'), at(5, 1, 59)), true);
  is('Fri 18-02 at Sat 02:00', openNow(week('18-02'), at(5, 2)), false);
  is('Fri 18-02 at Fri 23:00', openNow(week('18-02'), at(4, 23)), true);
  is('Fri 18-02 at Fri 17:59', openNow(week('18-02'), at(4, 17, 59)), false);
  is('Fri 6pm-2am at Sat 01:00', openNow(week('6pm-2am'), at(5, 1)), true);
  is('Fri "6 pm - 2 am" at Sat 01:00', openNow(week('6 pm - 2 am'), at(5, 1)), true);
  is('Fri "Fri 9-17, 22:30-01:30" at Sat 01:00', openNow(week('Fri 9-17, 22:30-01:30'), at(5, 1)), true);
  is('Sun 22-02 at Mon 01:30 (the week wraps)', openNow(week('', '', '22-02'), at(0, 1, 30)), true);
  is('Fri 9-17 at Sat 01:00', openNow(week('9-17'), at(5, 1)), false);
  is('Fri 0-0 (all day) at Sat 01:00', openNow(week('0-0'), at(5, 1)), false);
  is('Fri 0-0 (all day) at Fri 13:00', openNow(week('0-0'), at(4, 13)), true);
  is('Sat 18-02 at Sat 01:00 (tonight, not now)', openNow(week('', '18-02'), at(5, 1)), false);
  is('no hours', openNow(undefined, at(5, 1)), false);
  is('blank lines', openNow(['', ' ', '\t', '', '', '', ''], at(5, 1)), false);

  // The sheet and the Map card agree at every half hour of the week, for weeks with and without late spans.
  const weeks = [
    ['9-17', '9-17', '9-17', '9-17', '9-17, 18-02', '12-03', 'Closed'],
    ['Mon 11pm-1am', '', '0-0', '7:30am-12pm, 1pm-5:30pm', '20-20', '23-05', '22–02'],
    ['', '', '', '', '', '', ''],
  ];
  for (const w of weeks) {
    for (let k = 0; k < 7 * 48; k++) {
      const when = at(0, 0, k * 30), card = hoursLine(w, when, '', '').startsWith('Open now');
      if (openNow(w, when) !== card) { say(`${JSON.stringify(w)} at ${when.toString().slice(0, 21)}: the sheet says ${openNow(w, when) ? 'Open now' : 'Closed'}, the Map card ${card ? 'Open now' : 'not'}`); break; }
    }
  }

  // Seven lines of a digit and 200k spaces: one linear pass each (it took seconds when the spaces were tried twice).
  const long = `1${' '.repeat(200000)}x`, t = performance.now();
  is('a long line of spaces', openNow(Array(7).fill(long), at(5, 1)), false);
  if (performance.now() - t > 1000) say('seven lines of 200k spaces took over a second');
};
