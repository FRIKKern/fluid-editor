// scripts/cases/chrome/contact-hours-midnight.mjs: Save contact's hours note (contact-extras.js weekHours) wrote a span
// that ends at midnight as closing at 0, so a place open all day saved "NOTE:Mon-Sun 0-0" and one open 9-24 saved
// "9-0". A span ending at midnight now closes at 24; one running past midnight still closes at its hour the next day.
import { weekHours, hoursNote } from '../../../app/src/contact-extras.js';
import { vcard } from '../../../app/src/contact-card.js';

export default ({ errors }) => {
  const note = (lines) => hoursNote(weekHours(lines));
  const every = (line) => Array(7).fill(line);
  const same = (what, got, want) => { if (got !== want) errors.push(`contact hours midnight: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

  // Ends at midnight: closes at 24.
  for (const [line, want] of [['0-24', 'Mon-Sun 0-24'], ['00:00-24:00', 'Mon-Sun 0-24'], ['12am-12am', 'Mon-Sun 0-24'], ['0-0', 'Mon-Sun 0-24'],
    ['9-24', 'Mon-Sun 9-24'], ['9am-12am', 'Mon-Sun 9-24'], ['18-0', 'Mon-Sun 18-24'], ['22:30-24:00', 'Mon-Sun 22:30-24']]) same(line, note(every(line)), want);
  same('two spans, the second to midnight', note(every('9-17, 20-24')), 'Mon-Sun 9-17, Mon-Sun 20-24');
  same('open all day on weekends only', note(['9-17', '9-17', '9-17', '9-17', '9-17', '0-24', '0-24']), 'Mon-Fri 9-17, Sat-Sun 0-24');
  same('the stored close', JSON.stringify(weekHours(['0-24'])), '[{"days":"Mon","open":"00:00","close":"24:00"}]');

  // Unchanged: past midnight, before midnight, from midnight, and none.
  for (const [line, want] of [['22-6', 'Mon-Sun 22-6'], ['18-2', 'Mon-Sun 18-2'], ['0-2', 'Mon-Sun 0-2'], ['0:00-23:59', 'Mon-Sun 0-23:59'],
    ['9-17', 'Mon-Sun 9-17'], ['9:30-17:45', 'Mon-Sun 9:30-17:45']]) same(line, note(every(line)), want);
  same('the site week', note(['9am-5pm', '9am-5pm', '9am-5pm', '9am-5pm', '9am-5pm', '10am-2pm', 'Closed']), 'Mon-Fri 9-17, Sat 10-14');
  for (const lines of [[], every(''), every('   '), every('Closed'), every('Open 24 hours'), undefined]) same(`no hours (${JSON.stringify(lines)})`, note(lines), '');

  // The saved card carries it.
  const vc = vcard({ name: 'Kafe', hours: weekHours(['9-17', '9-17', '9-17', '9-17', '9-17', '0-24', '0-24']) });
  if (!vc.includes('\r\nNOTE:Mon-Fri 9-17\\, Sat-Sun 0-24\r\n')) errors.push(`contact hours midnight: vcard: want NOTE:Mon-Fri 9-17\\, Sat-Sun 0-24, got ${JSON.stringify(vc)}`);

  // Long lines still read in linear time.
  for (const line of ['0-24' + ' '.repeat(40000), '0-24, '.repeat(8000), `9-24 ${'😀'.repeat(20000)}`]) {
    const t = performance.now();
    weekHours(every(line));
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`contact hours midnight: a ${line.length}-character line took ${Math.round(ms)} ms`);
  }
};
