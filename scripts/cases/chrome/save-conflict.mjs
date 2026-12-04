// scripts/cases/chrome/save-conflict.mjs: Y3 revision conflicts (save-conflict.js): revisionOf reads a stored ':rev' value,
// isNewer says when another tab saved since; a tab's own revision is never newer than itself.
import { revisionOf, isNewer, revKey } from '../../../app/src/save-conflict.js';

export default ({ errors }) => {
  const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  is('revisionOf text', revisionOf('{"n":3,"at":100,"by":"a"}'), { n: 3, at: 100, by: 'a' });
  is('revisionOf object', revisionOf({ n: 1 }), { n: 1, at: 0, by: '' });
  for (const bad of [null, '', 'not json', '{"n":0}', '{"n":1.5}', '"3"', '{}']) is(`revisionOf(${JSON.stringify(bad)})`, revisionOf(bad), null);
  const mine = { n: 2, at: 100, by: 'a' };
  is('isNewer: none stored', isNewer(mine, null), false);
  is('isNewer: the same revision', isNewer(mine, { ...mine }), false);
  is('isNewer: an older one', isNewer(mine, { n: 1, at: 50, by: 'b' }), false);
  is('isNewer: one on', isNewer(mine, { n: 3, at: 200, by: 'b' }), true);
  is('isNewer: same count from another tab', isNewer(mine, { n: 2, at: 100, by: 'b' }), true);
  is('isNewer: none of mine, one stored', isNewer(null, { n: 1, at: 1, by: 'b' }), true);
  is('revKey', revKey('fluid-editor:model:v2'), 'fluid-editor:model:v2:rev');
};
