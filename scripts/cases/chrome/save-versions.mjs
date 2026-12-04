// scripts/cases/chrome/save-versions.mjs: Save's earlier saves list (save-versions.js), in plain Node with a stub local
// storage. The SAVES_KEPT newest per page, newest first; the same page saved again only takes the new time, its name and
// pin kept; a full store drops the oldest unpinned first; rows read 'Today 14:32, 6 sections' and '2 sections, 5 blocks changed'.
import { SAVES_KEPT, keepVersion, markSave, dropOldestVersion, saveName, changesOf } from '../../../app/src/save-versions.js';

export default async ({ errors }) => {
  const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`save-versions: ${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  try {
    is('SAVES_KEPT', SAVES_KEPT, 10);
    const KEY = 'case:save-versions', SK = `${KEY}:saves`;
    const kept = () => JSON.parse(store.get(SK) || '[]');
    const page = (n) => ({ title: 'Home', sections: [{ id: 's1', blocks: [{ id: 'b1', text: `v${n}` }] }] });

    // 12 saves of different pages keep the 10 newest, newest first.
    for (let n = 1; n <= 12; n++) keepVersion(KEY, JSON.stringify(page(n)), 1000 + n);
    is('12 saves: times kept', kept().map((v) => v.at), [1012, 1011, 1010, 1009, 1008, 1007, 1006, 1005, 1004, 1003]);
    is('12 saves: the newest page on top', kept()[0].model, page(12));

    // The same page as the newest save: one row, the new time, its name and pin kept.
    is('name the newest', markSave(KEY, 1012, { name: 'Launch' }), true);
    is('pin the newest', markSave(KEY, 1012, { pin: true }), true);
    keepVersion(KEY, JSON.stringify(page(12)), 2000);
    const top = kept()[0];
    is('same page again: still 10 rows', kept().length, 10);
    is('same page again: the new time', top.at, 2000);
    is('same page again: name kept', top.name, 'Launch');
    is('same page again: pin kept', top.pin, true);
    is('same page again: the old time gone', kept().some((v) => v.at === 1012), false);
    is('a save gone cannot be marked', markSave(KEY, 1012, { name: 'x' }), false);

    // A full store: the oldest unpinned goes first, a pinned one last.
    store.delete(SK);
    keepVersion(KEY, JSON.stringify(page(1)), 1); keepVersion(KEY, JSON.stringify(page(2)), 2); keepVersion(KEY, JSON.stringify(page(3)), 3);
    markSave(KEY, 1, { pin: true });
    is('drop: oldest unpinned', [dropOldestVersion(KEY), kept().map((v) => v.at)], [true, [3, 1]]);
    is('drop: next unpinned', [dropOldestVersion(KEY), kept().map((v) => v.at)], [true, [1]]);
    is('drop: the pinned one last', [dropOldestVersion(KEY), store.has(SK)], [true, false]);
    is('drop: none left', dropOldestVersion(KEY), false);

    // Row names: the day word with a fixed now, the clock, one or more sections.
    const now = new Date(2026, 11, 4, 18, 0).getTime();
    is('saveName today', saveName(new Date(2026, 11, 4, 14, 32).getTime(), 6, now), 'Today 14:32, 6 sections');
    is('saveName yesterday', saveName(new Date(2026, 11, 3, 9, 5).getTime(), 1, now), 'Yesterday 09:05, 1 section');
    is('saveName a date', saveName(new Date(2026, 10, 20, 8, 7).getTime(), 2, now), 'Nov 20 08:07, 2 sections');

    // What differs from the page now.
    const a = { sections: [{ id: 's1', blocks: [{ id: 'b1', text: 'a' }, { id: 'b2', text: 'b' }] }, { id: 's2', blocks: [{ id: 'b3', text: 'c' }] }] };
    const b = JSON.parse(JSON.stringify(a)); b.sections[0].blocks[1].text = 'B';
    is('changesOf same', changesOf(a, JSON.parse(JSON.stringify(a))), 'Same as the page');
    is('changesOf one block', changesOf(a, b), '1 section, 1 block changed');
    const c = JSON.parse(JSON.stringify(b)); c.sections[1].blocks[0].text = 'C';
    is('changesOf two sections', changesOf(a, c), '2 sections, 2 blocks changed');
    is('changesOf page details', changesOf({ ...a, title: 'x' }, a), 'Page details changed');
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved); else delete globalThis.localStorage;
  }
};
