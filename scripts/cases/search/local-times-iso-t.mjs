// scripts/cases/search/local-times-iso-t.mjs: a date and time in the machine form '2026-12-24T18:00 UTC' gets the
// same local time note as '2026-12-24 18:00 UTC' (local-times.js findTimes; ours). A T form with no zone is no hit.
import { findTimes } from '../../../app/src/local-times.js';

export default ({ query }) => {
  const t = findTimes('Opens 2026-12-24T18:00 UTC');
  const one = t.length === 1 ? t[0] : {};
  query(t.length === 1, `'Opens 2026-12-24T18:00 UTC' gives one hit (got ${t.length})`);
  query(one.date === '2026-12-24' && one.h === 18 && one.m === 0 && one.zone === 'UTC',
    `'2026-12-24T18:00 UTC' is 2026-12-24 18:00 UTC (got ${JSON.stringify(one)})`);
  query(one.text === '2026-12-24T18:00 UTC' && one.start === 6, `'2026-12-24T18:00 UTC' is one span (got ${JSON.stringify(one.text)})`);
  query(findTimes('Opens 2026-12-24T18:00Z').length === 0, "'2026-12-24T18:00Z' adds no stray hit");
  const sp = findTimes('Opens 2026-12-24 18:00 UTC');
  query(sp.length === 1 && sp[0].text === '2026-12-24 18:00 UTC' && sp[0].date === '2026-12-24' && sp[0].h === 18,
    "the space form '2026-12-24 18:00 UTC' is unchanged");
  query(findTimes('Costs 18.00 kr').length === 0, "'Costs 18.00 kr' is no time");
};
