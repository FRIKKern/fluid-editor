// scripts/cases/chrome/scout11-phone.mjs: Mobile View is never a dead end for blocks (scout 11 on main 58ce356a, slices 9 and
// 13; ours: the oracle's phone view has no Add Block, CAP-T14PLACE.json).
// - A blank section's note offers Switch to Desktop View to add blocks, in a window that fits Desktop View and in one that
//   doesn't; in the narrow one the words say how to get it, the width named. No Pick a Layout.
// - The phone card has Switch to Desktop View to add blocks under Remove, before Fold, so the controls read on the oracle
//   keep their places (CAP-PHONE.json), with the Desktop View button's reason read with it; the footer's card has none.
// - With view-fit.js's note strip shown (32 tall over the canvas), a section's top at the canvas's top puts its top Add Section
//   whole 4 below the strip, and Layers and the card 4 below that; so does a section scrolled above it, whose top Add Section
//   sticks at the canvas's top; a section lower down keeps it on its edge.
import { phoneEmptyHtml, deskHow } from '../../../app/src/phone-empty.js';
import { sectionChromeHtml, sectionChromeLayout } from '../../../app/src/section-chrome.js';

export default ({ errors }) => {
  const wide = phoneEmptyHtml('add', { desk: true, need: 1100 }), narrow = phoneEmptyHtml('add', { desk: false, need: 1100 });
  const btn = (html) => [...html.matchAll(/<button[^>]*data-phone-empty-act="([\w-]+)"[^>]*>([^<]*)<\/button>/g)].map((m) => `${m[1]}:${m[2]}`);
  if (JSON.stringify(btn(wide)) !== '["desktop:Switch to Desktop View to add blocks"]') errors.push(`scout11: the wide note's button is ${JSON.stringify(btn(wide))}`);
  if (JSON.stringify(btn(narrow)) !== '["desktop:Switch to Desktop View to add blocks"]') errors.push(`scout11: the narrow note's button is ${JSON.stringify(btn(narrow))}, want Switch to Desktop View to add blocks only`);
  if (!narrow.includes(`Blocks are added in Desktop view. ${deskHow(1100)}`) || deskHow(1100) !== 'To add blocks, zoom out or widen the window to at least 1100 px.') errors.push(`scout11: the narrow note's words are ${narrow}`);
  if (/Pick a Layout/.test(narrow)) errors.push('scout11: the narrow note still offers Pick a Layout');
  if (btn(phoneEmptyHtml('add', { desk: false, editable: false })).length) errors.push('scout11: a section that cannot take blocks now still gets a button');

  const card = sectionChromeHtml({ first: false, last: false, phone: true });
  const desk = (card.match(/<button[^>]*data-sc="desktop"[^>]*>.*?<\/button>/) || [''])[0];
  if (!desk.includes('<span>Switch to Desktop View to add blocks</span>') || !desk.includes('aria-describedby="bp-desktop-why"')) errors.push(`scout11: the phone card's desktop button is ${desk || 'missing'}`);
  const order = [...card.matchAll(/data-sc="([\w-]+)"/g)].map((m) => m[1]).join(' ');
  if (!order.includes('edit duplicate save up down remove desktop fold')) errors.push(`scout11: the phone card's order is ${order}, want Switch to Desktop View between Remove and Fold`);
  if (/data-sc="desktop"/.test(sectionChromeHtml({ first: false, last: false }))) errors.push('scout11: the desktop card has Switch to Desktop View');
  if (/data-sc="desktop"/.test(sectionChromeHtml({ first: false, last: false, phone: true, footer: true }))) errors.push("scout11: the footer's phone card has Switch to Desktop View");

  // A 390 stage with the strip (32 tall, stage padding 32), the canvas the stage's width, a 300 tall section; the chip inside.
  const stage = { left: 0, top: 50, width: 390, height: 700 }, frame = { left: 0, top: 82, width: 390, height: 668 };
  const sec = (top) => ({ left: 0, right: 390, width: 390, top, bottom: top + 300, height: 300 });
  const chip = { left: 8, right: 70, top: 8, bottom: 30 };
  const lay = (top, note) => sectionChromeLayout(sec(top), frame, stage, 0, true, null, [0, 0], { floor: 38, chip, note });
  const at0 = lay(0, 32);
  if (at0['add-top'].top !== 36) errors.push(`scout11: the top Add Section with the strip shown and the section at the canvas top is at ${at0['add-top'].top}, want 36 (4 below the strip)`);
  if (at0.card.top < 36 + 36 + 4 || at0.layers.top !== at0.card.top) errors.push(`scout11: with the top Add Section lifted the card is at ${at0.card.top}, Layers ${at0.layers.top}, want both 76 or lower`);
  if (lay(0, 0)['add-top'].top !== 32 - 18) errors.push(`scout11: no strip, the top Add Section moved: ${lay(0, 0)['add-top'].top}`);
  // Scrolled 60 above, the top Add Section sticks at the canvas's top (as on the desktop, SECTIONBAR.json), so below the strip.
  if (lay(-60, 32)['add-top'].top !== 36) errors.push(`scout11: a section scrolled 60 above the canvas top put its top Add Section at ${lay(-60, 32)['add-top'].top}, want 36`);
  if (lay(120, 32)['add-top'].top !== 32 + 120 - 18) errors.push(`scout11: a section 120 under the canvas top moved its top Add Section: ${lay(120, 32)['add-top'].top}`);
};
