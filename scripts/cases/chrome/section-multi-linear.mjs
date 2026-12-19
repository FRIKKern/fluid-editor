// scripts/cases/chrome/section-multi-linear.mjs: sections picked together (section-multi.js) are read in one pass. Each
// section asked ids.includes, so moving or duplicating a long pick in a long page scanned the pick once per section;
// Duplicate also found each picked one's place with indexOf and gave copy() a new list of the page per copy, Remove
// spliced the picked ones out one by one, and each Shift+press asked every picked id of every section. 20,000 picked of
// 40,000 took seconds on each path, and time grew with the square of the length. Every move, copy, removal and error
// reads as before.
import { movePicked, duplicatePicked, bindSectionMulti, pickChip } from '../../../app/src/section-multi.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`section multi linear: ${what}: got ${JSON.stringify(got).slice(0, 200)}, want ${JSON.stringify(want).slice(0, 200)}`); };
  const fast = (what, budget, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > budget) errors.push(`section multi linear: ${what} took ${Math.round(ms)} ms (budget ${budget} ms)`);
    return got;
  };
  const page = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}` }));
  const every2 = (n) => Array.from({ length: n / 2 }, (_, i) => `s${2 * i}`);
  const idsOf = (list) => list.map((s) => s.id).join(',');

  // Move: the even ones of 60,000 one place down, then up.
  {
    const secs = page(60000), ids = every2(60000);
    const down = fast('moving 30,000 picked of 60,000 down', 800, () => movePicked(secs, ids, 1));
    const want = []; for (let i = 0; i < 60000; i += 2) want.push(`s${i + 1}`, `s${i}`);
    same('30,000 picked one place down', idsOf(down.order), want.join(','));
    same('nothing held', down.held, false);
    const up = fast('moving 30,000 picked of 60,000 up', 800, () => movePicked(secs, ids, -1));
    const wantUp = ['s0']; for (let i = 2; i < 60000; i += 2) wantUp.push(`s${i}`, `s${i - 1}`); wantUp.push('s59999');
    same('the first picked stays at the top, the rest go up one', idsOf(up.order), wantUp.join(','));
  }
  // Duplicate: 20,000 copies of the even ones, after the last of them; each copy sees the page and the copies before it.
  {
    const secs = page(40000), ids = every2(40000), seen = [];
    const copies = fast('duplicating 20,000 picked of 40,000', 1000, () => duplicatePicked(secs, ids, (s, all) => { seen.push(all.length); return { id: `${s.id}c` }; }));
    same('20,000 copies', copies.length, 20000);
    same('copies after the last picked', idsOf(secs.slice(39998, 40002)), 's39998,s0c,s2c,s4c');
    same('the page grows by the copies', secs.length, 60000);
    same('the last section stays last', secs[59999].id, 's39999');
    same('each copy sees the page and the copies before it', seen[0] === 40000 && seen[19999] === 59999 && seen.every((n, i) => n === 40000 + i), true);
  }
  // The editor's side: 2,000 picked of 4,000 one by one (each press reads the page once), Paste Style's targets, a Remove.
  {
    const model = { sections: page(4000) }, gone = [], said = [];
    const api = bindSectionMulti({
      model: () => model, can: () => true, change: (label, fn) => { said.push(label); fn(model); }, copy: (s) => ({ ...s }),
      gone: (s) => gone.push(s.id), held: () => said.push('held'), removed: (n) => said.push(`removed ${n}`),
      sectionEl: () => null, card: () => null, redraw: () => {},
    });
    const ids = every2(4000);
    fast('picking 2,000 of 4,000 one by one', 3000, () => { for (const id of ids.slice(0, 2000)) api.toggle(id); });
    same('2,000 picked', api.ids().length, 2000);
    fast('Paste Style on 2,000 picked', 300, () => api.pasteTargets(model.sections[0]));
    same('Paste Style reaches each picked one', idsOf(api.pasteTargets(model.sections[0])), ids.slice(0, 2000).join(','));
    same('a section not picked is its own target', idsOf(api.pasteTargets(model.sections[1])), 's1');
    same('Remove taken', fast('removing 2,000 picked of 4,000', 300, () => api.act('remove', 's0')), true);
    same('removed in one step', said.join('|'), 'Removed 2000 sections|removed 2000');
    same('each let go in order', gone.join(','), ids.slice(0, 2000).join(','));
    same('the rest stay in order', idsOf(model.sections.slice(0, 4)), 's1,s3,s5,s7');
    same('the page is shorter by 2,000', model.sections.length, 2000);
    same('the pick is cleared', api.ids().length, 0);
  }

  // A section can disappear between presses. Check the pick before ids() gets a chance to refresh it.
  {
    const model = { sections: page(2) };
    const api = bindSectionMulti({
      model: () => model, can: () => true, sectionEl: () => null, card: () => null, redraw: () => {},
    });
    api.toggle('s0');
    model.sections.shift();
    // One read to refresh the pick, one to draw the surviving section. A second refresh also passes has().
    let reads = 0;
    model.sections[0] = { get id() { reads++; return 's1'; } };
    api.toggle('s1');
    if (reads > 2) errors.push(`section multi linear: toggle read the surviving id ${reads} times, at most 2 expected`);
    same('toggle drops the vanished section even without a card', api.has('s0'), false);
    same('toggle picks the remaining section', api.has('s1'), true);
    api.toggle('s1');
    same('toggle releases the remaining section', api.has('s1'), false);
  }

  // As before: small pages, locks, odd ids, and errors.
  const ref = (s) => s.map((x) => x.id).join('');
  const abc = () => [{ id: 'a' }, { id: 'b', locked: true }, { id: 'c' }, { id: 'd' }];
  same('a lock holds the move', JSON.stringify(movePicked(abc(), ['c'], -1).held), 'true');
  same('a pick behind a held one stays', ref(movePicked(abc(), ['c', 'd'], -1).order), 'abcd');
  same('a free move', ref(movePicked(abc(), ['d'], -1).order), 'abdc');
  same('NaN ids match NaN', ref(movePicked([{ id: 'x' }, { id: NaN }], [NaN], -1).order), 'NaNx');
  same('a string of ids reads by includes, as before', ref(movePicked([{ id: 'x' }, { id: 'b' }], 'abc', -1).order), 'bx');
  same('a String of ids reads by includes, as before', ref(movePicked([{ id: 'x' }, { id: 'b' }], new String('abc'), -1).order), 'bx');
  same('nothing picked copies nothing', duplicatePicked(abc(), [], () => { throw new Error('no'); }).length, 0);
  {
    const a = { id: 'a' }, list = [a, { id: 'b' }, a];
    duplicatePicked(list, ['a'], (s, all) => ({ id: `${s.id}${all.length}` }));
    same('the same section twice copies twice, after its first place (indexOf)', ref(list), 'aa3a4ba');
  }
  const thrown = (run) => { try { run(); return 'none'; } catch (e) { return `${e.constructor.name}: ${e.message}`; } };
  same('null ids throw as before', thrown(() => movePicked([{ id: 'a' }], null, 1)), "TypeError: Cannot read properties of null (reading 'includes')");
  same('null ids on an empty page do not throw', thrown(() => movePicked([], null, 1)), 'none');
  same('a missing section throws as before', thrown(() => duplicatePicked([undefined], ['a'], () => {})), "TypeError: Cannot read properties of undefined (reading 'id')");
  same('a throwing copy leaves the page as it was', (() => { const p = abc(); thrown(() => duplicatePicked(p, ['a', 'c'], () => { throw new Error('x'); })); return ref(p); })(), 'abcd');
  same('the chip', [pickChip(1), pickChip(2)].join('|'), '1 section|2 sections');
  {
    const model = { sections: abc() }, gone = [];
    const api = bindSectionMulti({ model: () => model, can: () => true, change: (l, fn) => fn(model), copy: (s) => s, gone: (s) => { if (s.id === 'd') throw new Error('g'); gone.push(s.id); }, held: () => {}, removed: () => {}, sectionEl: () => null, card: () => null, redraw: () => {} });
    api.toggle('a'); api.toggle('c'); api.toggle('d');
    same('a throwing gone() stops the removal there', thrown(() => api.act('remove', 'a')), 'Error: g');
    same('the ones let go before it are removed', ref(model.sections) + gone.join(''), 'bdac');
  }
};
