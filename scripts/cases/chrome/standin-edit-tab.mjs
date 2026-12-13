// scripts/cases/chrome/standin-edit-tab.mjs: the tab Edit opens on (dblclick-edit.js editTab) is one the block's panel has.
// Scout 15: every panel stand-in (Donation, Menu, Scheduling, Search Field…) is a shape with no standin field, so the tab
// was kept under 'shape' for all of them, and after Menu's Formatting Help or Donation's Design an Edit on Search Field
// or Scheduling opened a tab they don't have: nothing drew and the page threw. Now a panel stand-in keeps its tab under
// its own name, and a kept tab its panel lacks (a map from before, or a tab of another kind) gives its first tab.
import { editTab, tabKey } from '../../../app/src/dblclick-edit.js';
import { STANDIN_PANELS, standinPanelOf, standinTabs } from '../../../app/src/standin-panels.js';

export default ({ errors }) => {
  const shape = (label) => ({ type: 'shape', label });
  const names = Object.keys(STANDIN_PANELS);
  if (names.length < 12) errors.push(`standin-edit-tab: only ${names.length} stand-in panels read`);
  // Every other stand-in's every tab, kept under the old shared key and under the stand-in's own name: Edit opens on a tab it has.
  for (const name of names) {
    const have = standinTabs(name), b = shape(name);
    if (tabKey(b, standinPanelOf) !== name) errors.push(`tabKey(${name}): want its name, got ${tabKey(b, standinPanelOf)}`);
    for (const other of names) for (const t of standinTabs(other)) for (const key of ['shape', name]) {
      const got = editTab(b, new Map([[key, t]]), standinPanelOf);
      if (!have.includes(got)) errors.push(`editTab(${name}) with ${other}'s ${t} kept under '${key}': ${got}, not one of ${have.join(', ')}`);
    }
    // A tab it has, kept under its own name, is still the one it opens on (CAP-T15EDITTAB.json).
    for (const t of have) { const got = editTab(b, new Map([[name, t]]), standinPanelOf); if (got !== t) errors.push(`editTab(${name}) with its own ${t} kept: got ${got}`); }
  }
  // The scout's two cases by name.
  const help = editTab(shape('Search Field'), new Map([['shape', 'Formatting Help']]), standinPanelOf);
  if (!standinTabs('Search Field').includes(help)) errors.push(`editTab(Search Field) after Menu's Formatting Help: ${help}`);
  const design = editTab(shape('Scheduling'), new Map([['shape', 'Design']]), standinPanelOf);
  if (design !== 'Content') errors.push(`editTab(Scheduling) after Donation's Design: want Content, got ${design}`);
  // Menu's tab no longer reaches Search Field: each keeps its own.
  const last = new Map([[tabKey(shape('Menu'), standinPanelOf), 'Formatting Help']]);
  if (editTab(shape('Menu'), last, standinPanelOf) !== 'Formatting Help') errors.push('editTab(Menu): its own Formatting Help is not kept');
  if (editTab(shape('Search Field'), last, standinPanelOf) !== 'Content') errors.push(`editTab(Search Field) with Menu's tab kept: want Content, got ${editTab(shape('Search Field'), last, standinPanelOf)}`);
  // The other kinds keep their type key, as before.
  if (tabKey({ type: 'image' }, standinPanelOf) !== 'image' || tabKey({ type: 'shape', standin: 'quote', label: 'Quote' }, standinPanelOf) !== 'quote') errors.push('tabKey: a plain kind or a standin field is no longer its key');
  if (editTab({ type: 'image' }, new Map([['image', 'Animation']]), standinPanelOf) !== 'Animation') errors.push('editTab(image): its kept Animation is not used');
};
