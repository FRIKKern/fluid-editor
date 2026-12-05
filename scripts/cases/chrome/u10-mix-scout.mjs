// scripts/cases/chrome/u10-mix-scout.mjs: View Layouts on the five mixes the scout read (CAP-U10MIXSCOUT.json, the typed
// block added last). Accordion + Image and Scrolling + Text are on with the read tile counts, every tile faded (null
// height, not built: its pick is not read); Chart + Button, Calendar + Image and Menu + Button stay off, as read.
import { readFileSync } from 'node:fs';
import { MIX_TILES, MIX_LAYOUTS, MIX_PICKS } from '../../../app/src/section-layouts-types.js';
import { mixTiles } from '../../../app/src/section-layouts.js';

export default ({ errors }) => {
  const reads = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-U10MIXSCOUT.json', import.meta.url))).reads;
  const ON = [['Accordion+Image', 'Accordion+Image'], ['Scrolling+Text', 'Scrolling+Text']];
  const OFF = [['Chart+Button', 'Button+Chart'], ['Calendar+Image', 'Calendar+Image'], ['Menu+Button', 'Button+Menu']];
  let on = 0, off = 0;
  for (const [read, key] of ON) {
    const r = reads[`S ${read} open`]?.tiles;
    if (!r?.open || !r.tiles.length) { errors.push(`CAP-U10MIXSCOUT ${read}: no open gallery read`); continue; }
    const row = MIX_TILES[key], list = mixTiles(key);
    if (!row || row.length !== r.tiles.length) { errors.push(`View Layouts ${key}: ${row ? row.length : 'no'} tiles, ${r.tiles.length} read`); continue; }
    if (row.some((t) => t !== null)) errors.push(`View Layouts ${key}: a tile height not null, none read`);
    if (MIX_LAYOUTS[key] || MIX_PICKS[key]) errors.push(`View Layouts ${key}: picks built, none read`);
    if (!list || list.length !== r.tiles.length || !list.every((t) => t.unbuilt)) errors.push(`View Layouts ${key}: its tiles are not all faded (not built)`);
    on++;
  }
  for (const [read, key] of OFF) {
    const r = reads[`S ${read} open`]?.tiles;
    if (!r || r.open || r.tiles.length) { errors.push(`CAP-U10MIXSCOUT ${read}: not read off`); continue; }
    if (MIX_TILES[key] || MIX_LAYOUTS[key] || mixTiles(key)) errors.push(`View Layouts ${key}: on, read off`);
    off++;
  }
  if (on !== 2 || off !== 3) errors.push(`View Layouts scout mixes: ${on} on and ${off} off checked, 2 and 3 read`);
};
