// A Menu block's Price Leaders (ours, not read on the oracle): on, each priced item's name, a leader and its price share one
// row, the leader on the name's last line from the name's box to the price, in the item's text colour at 40 per cent
// (site.css .menu-leader). Dots, Dashes or Line. An item with no price draws none. The rows sit in the Menu's Design tab
// (standin-panels.js); menuHtml (standin-tiles.js) writes the markup, so the canvas, Preview, the published page and Export
// draw the same, in both layouts and on a phone. Each row is one undo step (editor.js setStandinValue).
export const LEADER_STYLES = [['dots', 'Dots'], ['dashes', 'Dashes'], ['line', 'Line']];
export const leadersOn = (v) => v.mnLeaders === true;
const styleOf = (v) => (LEADER_STYLES.some(([k]) => k === v.mnLeaderStyle) ? v.mnLeaderStyle : 'dots');
// The class on the menu: none while off.
export const leaderClass = (v) => (leadersOn(v) ? ` menu-leaders menu-leaders-${styleOf(v)}` : '');
// The panel's rows, from its own row kinds: the switch, and while on its style.
export const leaderRows = ({ toggle, seg, when }) => [toggle('mnLeaders', 'Price Leaders'), when(leadersOn, seg('mnLeaderStyle', 'Leader Style', LEADER_STYLES, 'dots'))];
// An item's name and price joined by its leader, when leaders are on and it has a price; else null.
export const leaderHead = (v, title, price) => (leadersOn(v) && price ? `<div class="menu-item-head">${title}<span class="menu-leader" aria-hidden="true"></span>${price}</div>` : null);
