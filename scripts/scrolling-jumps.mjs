// scrolling-check's rows for which blocks follow a Scrolling block's foot on the desktop when its Wave Intensity falls by
// two steps or more, by a press or by a drag that jumps there in one move (CAP-T12DRAGJUMP.json, R2; R1 read alike), and as
// it grows past rows made by hand (CAP-T12GROWSHORT.json, R2; R1 read alike). One new section per plan, as the oracle's
// section was at the plan's last 'open' read: the Scrolling block and a Text block or two, their desktop and phone areas,
// the section's rows and the Scrolling block's Wave Intensity. Then Edit, Design, the plan's steps (a number is a press on
// Wave Intensity; a drag moves the pointer one value at a time, 300 ms apart, with a row 80 ms after each move, read in the
// drag's own DevTools session as the oracle's were), a let go, and each Cmd+Z the oracle's section had to take back, a row
// after each. Each row checks every block's desktop and phone areas, the section's rows, the line and Undo and Redo.
// J plans, the first Text block as added (1/2/3/10, under the foot at 3/2/5/10 after 90) and the second at 8/2/10/10: a block
// that starts above the old foot stays while it starts on or above the new foot, and goes up by the fall once the new foot
// is above its top, by a press or a drag alike. JA a drag 90 out to 180 and back to 90 in one move (the first Text block
// from 5/2/7/10 to 2/2/4/10); JB back to 120 in one move (it stays) and out to 180 again; JD 90 out to 150 and back to 90 in
// one move (it stays at 4/2/6/10); JE presses 90, 180, 120 (it stays); JF 90, 180, 90 (it goes up). JH and JI: after 180
// the first Text block placed at 3/2/5/10 (JH, a press on 90: it stays) or 6/2/8/10 (JI, a press on 120: it goes up to
// 4/2/6/10); JJ is JI by a drag 180 to 120 in one move. G plans, the Scrolling block made 1/2/5/26 by hand and a Text block
// that ends above its foot (Ga as added, 1/2/3/10; Gb and Gc at 2/2/4/10): it stays as 180 (a press; Gc a drag from 0)
// takes the Scrolling block to 1/2/7/26; the Cmd+Z gives 1/2/2/26, the fall rule from the rows made by hand (X plans).
// JC (a drag 180 to 0 in one move) and JG (presses 90, 180, 0): the first Text block lands on the foot and the second goes up
// by the first's move, not by the foot's. K1 and K2 (CAP-T12FALLZERO.json, R2; R1 read alike), as JG with the second Text
// block in other columns (K1, placed at 8/14/10/20) or a third one under it (K2, 11/2/13/10): every block goes up by the
// first's move.
// M plans (CAP-T12RANGEKEYS.json, R2; R1 read alike), JG's layout: a key on the range moves it at once and the blocks as a
// press there: M1 Home from 180 (to 0, as JG), M2 End from 90 (to 180), M3 PageDown from 180 (150, one step: the first Text
// block stays on the new foot), M4 PageUp from 90 (120: no area moves). The key's rows also check the range's value, its
// focus and Undo and Redo 60 ms and 1.2 s after it, read in the key's own DevTools session. N plans (CAP-T12SIZEFALL.json,
// R2; R1 read alike): Text Size Medium to Small with a Text block placed at 2/2/12/10, between the top and the new foot: it
// stays as the foot comes up (N4 at Wave 0 to 1/2/2/26, N5 at 30 and N6 at 60 to 1/2/3/26). Each N plan starts from the
// section as added: real presses on Wave Intensity (N5 30, N6 60) and on Medium, a row after each, go, then the Text block
// placed in the model. N7 (CAP-T12SIZEUNDO2.json, R2; R1 read alike; CAP-T12SIZEUNDO.json read the first Cmd+Z the same):
// from the section as added, presses on 30 and Medium, go and two Cmd+Z: Medium is its own undo step, so the first gives
// back the 30 line and the section as built (1/2/3/26), and the second the Wave press (the 34 line), Undo still on.
// L plans (CAP-T12HANDFALL.json, R2; R1 read alike): a one-step fall, 180 to 150, on the Scrolling block
// made 1/2/12/26 by hand (its line needs 1/2/7/26) takes one row, to 1/2/11/26, and a Text block placed at 8/2/13/10 (L1),
// 8/2/12/10 (L2) or 6/2/12/10 (L3) stays.
// A and B plans (CAP-T12HANDSTEPS.json, R2; R1 read alike): L's block made 1/2/12/26 by hand at 180, then 180 down to 0 one
// step at a time: a drag one value at a time (A1, B1), six ArrowLeft keys 1.2 s apart (A2, B2; a row 60 ms and 1.2 s after
// each, read in the keys' own DevTools session), six presses (A3) or one press (A4). Each step takes one row, to 1/2/6/26,
// where one press 180 to 0 leaves 1/2/7/26. A has the Text block in other columns (1/14/3/20); B has it at 8/2/13/10: it
// stays until the foot is above its top, then goes up with it, to 6/2/11/10.
// E1 (CAP-T12SNUGFALL.json, R2; R1 read alike), at a 1100 window (rows 21.75 px, pitch 32.75): presses 180 down to 0 one
// step at a time on the block as added, snug: a one-step fall moves the foot up by the line's fall, snapped to the pitch,
// as a bigger fall does (150 leaves 1/2/6/26 for a line that needs 1/2/7/26). Then each Cmd+Z until as built: one that
// gives back a line that ran over refits the rows up to it (60's 92 px line at 1/2/5/26, 150's at 1/2/7/26).
// S plans (CAP-T12SNUGSTEPS.json, R2; R1 read alike), at E1's 1100 window on the block as added: 180, then 180 down to 0
// one step at a time by a drag one value at a time (S1) or six ArrowLeft keys 1.2 s apart (S2). Each step takes E1's
// rows, by the foot rule: 1/2/6/26, 6, 6, 1/2/4/26, 4, 1/2/2/26, while held and after each key alike. S1's Cmd+Z takes
// back the drag in one step; S2's each key, refitted as E1's.
// C plans (CAP-T12HANDFOOT.json, R2; R1 read alike): L's one-step fall with the Text block starting between the new and the
// old foot: on the new foot (C1, 11/2/13/10) it stays; on the old foot (C2, 12/2/14/10) it goes up with the foot, to
// 11/2/13/10, and the section from 13 rows to 12.
// D plans (CAP-T12DRAGKEPT.json, R2; R1 read alike): a drag that falls two steps or more in one move keeps a 2-row block's
// rows as presses do (CAP-T12SHORT H): D1 150, 60, a drag 60 to 0 (1/2/3/26 stays, the Text block at 3/2/5/10); D2 the same
// with a second Scrolling block (the phone stack turns, the second first, already while held); D3 150, a drag 150 to 60 to
// 0. Each Cmd+Z until as built: D1's and D2's back to 60 refits its 94 px line up to 1/2/4/26 (D2's second block
// stretched with it); D3's back to 150 finds a line that fits.
// D2 and D3 have no 'open' row (noOpen): in the oracle's session the
// Cmd+Z of the plan before them left Redo on there.
// X, Ya, Yb, Bb and Bd plans (CAP-T12HANDUNDO.json, R2; R1 read X alike, R2 read Ya and Yb twice; Bb and Bd from R3, read
// twice there): a desktop Cmd+Z that takes back a Wave growth on a block made taller by hand takes the fall rule from the
// stored rows: its foot goes up by the line's fall, snapped down to the pitch. X1 as added (the Text block made 1/2/2/10)
// keeps 1/2/3/26 after 150; X2 (both Scrolling blocks made 1/2/4/26) and X6 (a Text block at 8/2/10/10) 1/2/2/26 after
// 150, X2's second block staying 1/2/4/26 and X6's Text block going up to 6/2/8/10; X4 and X5 (60, made 1/2/5/26 or
// 1/2/6/26) 1/2/2/26 after 180, the 94 px line running over; Ya (60, made back to 1/2/4/26) keeps it; Yb (120, made
// 1/2/8/26) 1/2/6/26; Bb (made 1/2/5/26, a second Scrolling block) and Bd (made 1/2/4/26, a Text block) 1/2/2/26.
// Na, Nb and Nd (CAP-T12NARROWFALL.json, R5, two rounds alike), at a 950 window (rows 18.78 px, pitch 29.78, under the
// 30.6 where a one-step fall from a line over its rows could take the foot rule's other reading): from the block as added,
// a fall of two steps or more leaves the line over its rows (Na 180 to 90: 1/2/5/26 for a 120 px line), and a one-step
// fall from there keeps them (90 to 60, 1/2/5/26; Nb 180, 120, 90 at 1/2/6/26; Nd 150, 60, 30 at 1/2/4/26). Each Cmd+Z until
// as built: the first refits the line that ran over up to its rows (Na 1/2/6/26), as at 1600 and 1100.
// WJ and WK (CAP-T12UNDOOVER.json, R2; R1 read alike), at a 1100 window, where 90's 122 px line is 4.061 rows (the oracle's
// Wave Intensity lands on steps of 30, so at 1600 no wave's line runs over by 0.03 to 0.10 of a row): 180, the block made
// 1/2/9/26 by hand, the Text block placed at 1/14/3/20 (out of the foot's way), 90 (the foot rule leaves 1/2/5/26, the line
// 0.061 over), then 0 (WJ) or 60 (WK). The Cmd+Z back up to 90 refits it to 1/2/6/26: a desktop Cmd+Z up gives a growth's
// 0.02 of a row, not the phone's 0.13. WH and WI are the same with the Text block left where 180 took it, 6/2/8/10, ending
// above the foot made by hand: the 90 takes it up by the foot's fall, to 2/2/4/10, as a block that starts above the old foot
// goes up once the new foot is above its top. WL, WN and WP (CAP-T12HANDTEXT.json, R2; R1 read alike, and WH again): WL is
// WH's 90 by a drag 180 to 90 in one move, with two Text blocks at 6/2/8/10 (both go up to 2/2/4/10, already while held);
// in WN the Text block placed at 5/2/7/10 first, on the new foot, stays; in WP placed at 7/2/9/10, ending on the old foot,
// it goes up by the same 4 rows, to 3/2/5/10. WQ (CAP-T12HANDLOW.json, R2; R1 read alike) is WN with a second Text block at
// 10/2/12/10, under the old foot: the first stays, the second goes up by 3, to 7/2/9/10 just under it, not by the foot's 4,
// the section 10 rows (a first block that followed would land on the foot and leave the second where it was). XA
// (CAP-T12HANDSPREAD.json, R2; R1 read alike) is WQ with a third Text block at 10/14/12/22, outside the first's columns:
// it goes up by the same 3, to 7/14/9/22, not by the foot's 4 (the block that stays holds back every follower).
// XB and XC (CAP-T12HANDEDGE.json, R2; R1 read alike): the second Text block at 7/2/9/10, its top on the first's end, is
// not held back, it goes up by the foot's 4 to 3/2/5/10; at 8/2/10/10, a row lower, it goes up by 1 only, to 7/2/9/10.
// XD, XE and XF (CAP-T12TWINEDGE.json, R2; R1 read alike): the first Text block a twin on the top row ending at the old foot
// (XD 1/2/9/10), or ending there from lower down (XE 5/2/9/10), or a twin ending above it (XF 1/2/7/10), the second on its
// end (9/2/11/10; XF 7/2/9/10): 90 leaves both, as the foot's fall would take the second into the first.
// XG (CAP-T12HANDGAP.json, R2; R1 read alike): a one-row block that stays at 5/2/6/10 and a follower at 6/2/8/10: 90 takes
// the follower up by the foot's 4, to 2/2/4/10, wholly over that block with row 4 between; the section 13 rows to 10.
// XH, XK, XI and XJ (CAP-T12HANDPASS.json, R2; R1 read alike): two blocks that stay, 2/2/4/6 and 4/6/6/10 (XK added the
// other way round), the follower at 6/2/8/10 (XI 7/2/8/10): the foot's 4 would take it into 2/2/4/6, so 90 takes it up by 2
// (XI 3), to 4/2/6/10 (XI 4/2/5/10), right over 4/6/6/10: the smaller move is not worked out again. XJ: followers at 7/2/9/10
// (over a one-row block at 5/2/6/10) and 6/14/8/22 (under one at 2/14/4/22) both go up by 2, to 5/2/7/10 and 4/14/6/22.
// XL to XR (CAP-T12HANDHOLD.json, R2; R1 read alike), at 1100: the hold rule off its first ground. XL and XM: a block that
// stays in other columns (4/14/6/22; XM 4/10/6/18, a column line shared) holds none: the follower at 6/2/8/10 goes up by the
// foot's 4. XN (XH's 90 by a drag 180>90 in one move), XO (XH's blocks, the Scrolling block made 1/2/9/26 at 90, then 180
// and the Cmd+Z back) and XQ (Large, made 1/2/9/26, blocks that stay at 3/2/5/6 and 6/6/8/10, the follower at 7/2/9/10, then
// Medium: up 2, not by the foot's 3) take the rule as a press does. XR, in the phone view: 1/2/9/10 at 180, a block that
// stays at 5/2/7/10, 90 takes the foot up by 3 and the follower at 9/2/11/10 up by 2, to 7/2/9/10, under it.
// XS to XV (CAP-T12PHONEHOLD.json, R2; R1 read alike), at 1100 in the phone view: the hold off XR's ground. XS: a Text
// block on the Scrolling block made 1/2/9/10 (a top-row twin), the follower at 9/2/11/10: 90 leaves it there, held on the
// twin's end. XT: the Scrolling block made 1/2/9/6, a block that stays at 5/6/7/10 (outside its columns, inside the
// follower's): 90 takes the follower up by 2, to 7/2/9/10, under it. XU: XR by a drag 180>90 in one move, held and let go
// alike. XV: Large (1/2/5/10), a block that stays at 2/2/4/10, the follower at 5/2/7/10: Medium (1/2/3/10) takes it up by 1,
// to 4/2/6/10, under it.
// K plans (CAP-T12PHONESIZE.json, R2; R1 read alike), at 1100 in the phone view: the other phone Text Size falls, a Text
// block under the Scrolling block. KM Medium (1/2/4/10) to Small and KL Large (1/2/5/10) to Small leave 1/2/2/10; KC Large,
// Medium (a line over its 2 rows), Small keeps 1/2/3/10; KF Medium, placed where it is, Small; KT a twin at 1/2/5/10 holds
// the follower at 5/2/7/10; KD (a drag) and KP (a press): Large, 90 (1/2/8/10), Small leaves 1/2/4/10, 3 rows for a 120 px
// line. KH: Medium, made 1/2/6/10 by hand, a Text block at 4/2/6/10, Small takes the foot to 1/2/4/10 and the Text block
// stays. KA, KB, KE (CAP-T12PHONETOP.json, R2; R1 read alike): 180, the Text block placed at 6/2/8/10, 120 (foot 6) leaves
// it, 0 (foot 2) takes it onto the foot at 2/2/4/10; placed at 4/2/6/10 (ending above the foot), 0 takes it there too.
// Y plans (CAP-T12PHONESHARE.json, R2; R1 read alike), in the phone view, built there: two Text blocks under the Scrolling
// block, the first one row up (Y1, Y3, Y4: 2/2/4/10) or on the top row made 1/2/3/6 with the second at 5/6/7/10 (Y2). When
// the fall takes the first onto the foot, the second goes up by its move, not by the foot's: Y1 and Y2 150 then 0, Y3 90,
// 180, 0, Y4 90 and a drag 90 out to 180 and 180 to 0 in one move. Each row checks the phone rows and areas.
import { readFileSync } from 'node:fs';
import { viewport } from './lib/cmux.mjs';

const runs = (f) => JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url))).runs.R2;
const STEPS = runs('CAP-T12HANDSTEPS');
const SNUG = runs('CAP-T12SNUGFALL');
const SNUGSTEPS = runs('CAP-T12SNUGSTEPS');
const SIZEUNDO2 = runs('CAP-T12SIZEUNDO2');
const UNDOOVER = runs('CAP-T12UNDOOVER');
const HANDTEXT = runs('CAP-T12HANDTEXT');
const HANDLOW = runs('CAP-T12HANDLOW');
const SPREAD = runs('CAP-T12HANDSPREAD');
const EDGE = runs('CAP-T12HANDEDGE');
const TWINEDGE = runs('CAP-T12TWINEDGE');
const GAP = runs('CAP-T12HANDGAP');
const PASS = runs('CAP-T12HANDPASS');
const HOLD = runs('CAP-T12HANDHOLD');
const PHONEHOLD = runs('CAP-T12PHONEHOLD');
const PHONESIZE = runs('CAP-T12PHONESIZE');
const PHONETOP = runs('CAP-T12PHONETOP');
const FOOT = runs('CAP-T12HANDFOOT');
// CAP-T12HANDUNDO's R2, with R3's Bb and Bd under R2's names.
const UNDO = (() => { const r = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12HANDUNDO.json', import.meta.url))).runs; return { reads: { ...r.R2.reads, ...Object.fromEntries(Object.entries(r.R3.reads).filter(([k]) => /^R3 B[bd] /.test(k)).map(([k, v]) => [k.replace(/^R3 /, 'R2 '), v])) } }; })();
// CAP-T12NARROWFALL's one session, R5, under R2's names.
const NARROW = { reads: Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12NARROWFALL.json', import.meta.url))).runs.R5.reads).map(([k, v]) => [k.replace(/^R5 /, 'R2 '), v])) };
// CAP-T12SIZERANGE's one session, R6, under R2's names.
const SIZERANGE = { reads: Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SIZERANGE.json', import.meta.url))).runs.R6.reads).map(([k, v]) => [k.replace(/^R6 /, 'R2 '), v])) };
const JUMP = runs('CAP-T12DRAGJUMP'), GROW = runs('CAP-T12GROWSHORT'), ZERO = runs('CAP-T12FALLZERO'), KEYS = runs('CAP-T12RANGEKEYS'), SIZE = runs('CAP-T12SIZEFALL'), HAND = runs('CAP-T12HANDFALL'), KEPT = runs('CAP-T12DRAGKEPT'), SHARE = runs('CAP-T12PHONESHARE');
const OUT = [90, 120, 150, 180];
const R0 = [0, 30, 60, 90, 120, 150, 180];
// pre: the oracle's steps before the last 'open'; wave: the Wave Intensity the build sets (there, or with first at the first
// 'open'); steps: a press value or [drag name, values].
const J = 'place 2 8/2/10/10>';
const L = (t) => `open>180>go>place 0 1/2/12/26>place 1 ${t}>`;
const KC = { PageUp: 33, PageDown: 34, End: 35, Home: 36, ArrowLeft: 37 };
const PLANS = {
  JA: { pre: J, wave: 0, steps: [90, ['jump 180>90', [...OUT, 90]]], z: 2 },
  JB: { pre: J, wave: 0, steps: [90, ['jump 180>120 out', [...OUT, 120, 180]]], z: 2 },
  JD: { pre: J, wave: 0, steps: [90, ['jump 150>90', [90, 120, 150, 90]]], z: 2 },
  JC: { pre: J, wave: 0, steps: [90, ['jump 180>0', [...OUT, 0]]], z: 2 },
  JE: { pre: J, wave: 0, steps: [90, 180, 120], z: 3 },
  JG: { pre: J, wave: 0, steps: [90, 180, 0], z: 3 },
  JF: { pre: J, wave: 0, steps: [90, 180, 90], z: 3 },
  JH: { pre: `${J}open>180>go>place 1 3/2/5/10>`, wave: 180, steps: [90], z: 1 },
  JI: { pre: `${J}open>180>go>place 1 6/2/8/10>`, wave: 180, steps: [120], z: 1 },
  JJ: { pre: `${J}open>180>go>place 1 6/2/8/10>`, wave: 180, steps: [['jump 180>120', [180, 120]]], z: 1 },
  Ga: { pre: 'place 0 1/2/5/26>', wave: 0, steps: [180], z: 1, grow: true },
  Gb: { pre: 'place 0 1/2/5/26>place 1 2/2/4/10>', wave: 0, steps: [180], z: 1, grow: true },
  Gc: { pre: 'place 0 1/2/5/26>place 1 2/2/4/10>', wave: 0, steps: [['out 0>180', R0]], z: 1, grow: true },
  K1: { pre: 'place 2 8/14/10/20>', wave: 0, steps: [90, 180, 0], z: 3, src: ZERO },
  K2: { pre: 'place 2 8/2/10/10>place 3 11/2/13/10>', wave: 0, steps: [90, 180, 0], z: 3, src: ZERO },
  M1: { pre: J, wave: 0, steps: [180, ['key', 'Home']], z: 2, src: KEYS },
  M2: { pre: J, wave: 0, steps: [90, ['key', 'End']], z: 2, src: KEYS },
  M3: { pre: J, wave: 0, steps: [180, ['key', 'PageDown']], z: 2, src: KEYS },
  M4: { pre: J, wave: 0, steps: [90, ['key', 'PageUp']], z: 2, src: KEYS },
  // first: the presses from the section as added (its first 'open' read) before the place; place: [block, desktop area].
  N4: { pre: 'open>Medium text size>go>place 1 2/2/12/10>', first: ['Medium text size'], place: [1, '2/2/12/10'], wave: 0, steps: ['Small text size'], z: 1, src: SIZE },
  N5: { pre: 'open>30>Medium text size>go>place 1 2/2/12/10>', first: [30, 'Medium text size'], place: [1, '2/2/12/10'], wave: 0, steps: ['Small text size'], z: 1, src: SIZE },
  N6: { pre: 'open>60>Medium text size>go>place 1 2/2/12/10>', first: [60, 'Medium text size'], place: [1, '2/2/12/10'], wave: 0, steps: ['Small text size'], z: 1, src: SIZE },
  N7: { pre: '', wave: 0, steps: [30, 'Medium text size'], z: 2, src: SIZEUNDO2 },
  L1: { pre: L('8/2/13/10'), wave: 180, steps: [150], z: 1, src: HAND },
  L2: { pre: L('8/2/12/10'), wave: 180, steps: [150], z: 1, src: HAND },
  L3: { pre: L('6/2/12/10'), wave: 180, steps: [150], z: 1, src: HAND },
  A1: { pre: L('1/14/3/20'), wave: 180, steps: [['slow 180>0', [180, 150, 120, 90, 60, 30, 0]]], z: 1, src: STEPS },
  A2: { pre: L('1/14/3/20'), wave: 180, steps: [['keys', 'ArrowLeft', 6]], z: 6, src: STEPS },
  A3: { pre: L('1/14/3/20'), wave: 180, steps: [150, 120, 90, 60, 30, 0], z: 6, src: STEPS },
  A4: { pre: L('1/14/3/20'), wave: 180, steps: [0], z: 1, src: STEPS },
  B1: { pre: L('8/2/13/10'), wave: 180, steps: [['slow 180>0', [180, 150, 120, 90, 60, 30, 0]]], z: 1, src: STEPS },
  B2: { pre: L('8/2/13/10'), wave: 180, steps: [['keys', 'ArrowLeft', 6]], z: 6, src: STEPS },
  E1: { pre: '', wave: 0, steps: [180, 150, 120, 90, 60, 30, 0], z: 7, src: SNUG, win: 1100 },
  S1: { pre: '', wave: 0, steps: [180, ['slow 180>0', [180, 150, 120, 90, 60, 30, 0]]], z: 2, src: SNUGSTEPS, win: 1100 },
  // redo (S2, Nb, Nd, TB): the build leaves Redo on, as the oracle's first 'open' read has it.
  S2: { pre: '', wave: 0, steps: [180, ['keys', 'ArrowLeft', 6]], z: 7, src: SNUGSTEPS, win: 1100, redo: true },
  C1: { pre: L('11/2/13/10'), wave: 180, steps: [150], z: 1, src: FOOT },
  C2: { pre: L('12/2/14/10'), wave: 180, steps: [150], z: 1, src: FOOT },
  D1: { pre: '', wave: 0, steps: [150, 60, ['jump 60>0', [60, 0]]], z: 3, src: KEPT },
  D2: { pre: '', wave: 0, steps: [150, 60, ['jump 60>0', [60, 0]]], z: 3, src: KEPT, second: 'Scrolling', noOpen: true },
  D3: { pre: '', wave: 0, steps: [150, ['jump 150>60>0', [150, 60, 0]]], z: 2, src: KEPT, noOpen: true },
  // X, Ya, Yb, Bb and Bd (CAP-T12HANDUNDO.json): a Cmd+Z of a growth on a block made taller by hand.
  X1: { pre: 'place 1 1/2/2/10>', wave: 0, steps: [150], z: 1, src: UNDO },
  X2: { pre: 'place 0 1/2/4/26>place 1 1/2/4/26>', wave: 0, steps: [150], z: 1, src: UNDO, second: 'Scrolling' },
  X4: { pre: 'place 1 1/2/2/10>open>60>go>place 0 1/2/5/26>', wave: 60, steps: [180], z: 1, src: UNDO },
  X5: { pre: 'place 1 1/2/2/10>open>60>go>place 0 1/2/6/26>', wave: 60, steps: [180], z: 1, src: UNDO },
  X6: { pre: 'place 0 1/2/4/26>place 1 8/2/10/10>', wave: 0, steps: [150], z: 1, src: UNDO },
  Ya: { pre: 'place 1 1/2/2/10>open>60>go>place 0 1/2/5/26>place 0 1/2/4/26>', wave: 60, steps: [180], z: 1, src: UNDO },
  Yb: { pre: 'place 1 1/2/2/10>open>120>go>place 0 1/2/8/26>', wave: 120, steps: [180], z: 1, src: UNDO },
  Bb: { pre: 'place 0 1/2/5/26>', wave: 0, steps: [150], z: 1, src: UNDO, second: 'Scrolling' },
  Bd: { pre: 'place 0 1/2/4/26>', wave: 0, steps: [150], z: 1, src: UNDO },
  // Na, Nb, Nd (CAP-T12NARROWFALL.json) at a 950 window: a one-step fall from a line over its rows keeps them. Nb and Nd
  // start with Redo on, as the oracle's 'open' read has it after the plan before them.
  Na: { pre: '', wave: 0, steps: [180, 90, 60], z: 3, src: NARROW, win: 950 },
  Nb: { pre: '', wave: 0, steps: [180, 120, 90], z: 3, src: NARROW, win: 950, redo: true },
  Nd: { pre: '', wave: 0, steps: [150, 60, 30], z: 3, src: NARROW, win: 950, redo: true },
  // TA, TB (CAP-T12SIZERANGE.json): Large at 150, Text Size's more, two falls in rem (TA typed in the field, TB pressed on the
  // range), each Cmd+Z: the first, back to a size whose line ran over, refits it up to its rows (TB).
  TA: { pre: '', wave: 0, steps: [150, 'Large text size', 'more', 'sf:5', 'sf:3'], z: 4, src: SIZERANGE },
  TB: { pre: '', wave: 0, steps: [150, 'Large text size', 'more', 'sr:5', 'sr:3'], z: 4, src: SIZERANGE, redo: true },
  // WJ, WK (CAP-T12UNDOOVER.json) at 1100: a Cmd+Z back up to a line 0.061 of a row over its stored rows refits it.
  WJ: { pre: 'open>180>go>place 0 1/2/9/26>place 1 1/14/3/20>', wave: 180, steps: [90, 0], z: 2, src: UNDOOVER, win: 1100 },
  WK: { pre: 'open>180>go>place 0 1/2/9/26>place 1 1/14/3/20>', wave: 180, steps: [90, 60], z: 2, src: UNDOOVER, win: 1100 },
  // WH, WI (CAP-T12UNDOOVER.json): the Text block at 6/2/8/10, inside the rows made by hand, goes up with the foot's fall.
  WH: { pre: 'open>180>go>place 0 1/2/9/26>', wave: 180, steps: [90, 0], z: 2, src: UNDOOVER, win: 1100 },
  WI: { pre: 'open>180>go>place 0 1/2/9/26>', wave: 180, steps: [90, 60], z: 2, src: UNDOOVER, win: 1100 },
  // WL, WN, WP (CAP-T12HANDTEXT.json): WH's fall by a drag (two Text blocks), and the Text block placed on the new foot or
  // ending on the old foot.
  WL: { pre: 'open>180>go>place 0 1/2/9/26>', wave: 180, steps: [['jump 180>90', [180, 90]]], z: 1, src: HANDTEXT, win: 1100 },
  WN: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/7/10>', wave: 180, steps: [90], z: 1, src: HANDTEXT, win: 1100 },
  WP: { pre: 'open>180>go>place 0 1/2/9/26>place 1 7/2/9/10>', wave: 180, steps: [90], z: 1, src: HANDTEXT, win: 1100 },
  // WQ (CAP-T12HANDLOW.json): WN with a second Text block under the old foot.
  WQ: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/7/10>place 2 10/2/12/10>', wave: 180, steps: [90], z: 1, src: HANDLOW, win: 1100 },
  // XA (CAP-T12HANDSPREAD.json): WQ with a third Text block in other columns, under the old foot.
  XA: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/7/10>place 2 10/2/12/10>place 3 10/14/12/22>', wave: 180, steps: [90], z: 1, src: SPREAD, win: 1100 },
  // XB, XC (CAP-T12HANDEDGE.json): the second Text block's top on the first's end, or a row under it.
  XB: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/7/10>place 2 7/2/9/10>', wave: 180, steps: [90], z: 1, src: EDGE, win: 1100 },
  XC: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/7/10>place 2 8/2/10/10>', wave: 180, steps: [90], z: 1, src: EDGE, win: 1100 },
  // XD, XE, XF (CAP-T12TWINEDGE.json): the second Text block's top on the end of a first that stays, a top-row twin or not.
  XD: { pre: 'open>180>go>place 0 1/2/9/26>place 1 1/2/9/10>place 2 9/2/11/10>', wave: 180, steps: [90], z: 1, src: TWINEDGE, win: 1100 },
  XE: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/9/10>place 2 9/2/11/10>', wave: 180, steps: [90], z: 1, src: TWINEDGE, win: 1100 },
  XF: { pre: 'open>180>go>place 0 1/2/9/26>place 1 1/2/7/10>place 2 7/2/9/10>', wave: 180, steps: [90], z: 1, src: TWINEDGE, win: 1100 },
  // XG (CAP-T12HANDGAP.json): the foot's fall takes the follower wholly over a block that stays, with a row between.
  XG: { pre: 'open>180>go>place 0 1/2/9/26>place 1 5/2/6/10>place 2 6/2/8/10>', wave: 180, steps: [90], z: 1, src: GAP, win: 1100 },
  // XH, XK, XI, XJ (CAP-T12HANDPASS.json): a move held by one block that stays takes a follower into another; not worked out again.
  XH: { pre: 'open>180>go>place 0 1/2/9/26>place 1 4/6/6/10>place 2 2/2/4/6>place 3 6/2/8/10>', wave: 180, steps: [90], z: 1, src: PASS, win: 1100 },
  XK: { pre: 'open>180>go>place 0 1/2/9/26>place 1 2/2/4/6>place 2 4/6/6/10>place 3 6/2/8/10>', wave: 180, steps: [90], z: 1, src: PASS, win: 1100 },
  XI: { pre: 'open>180>go>place 0 1/2/9/26>place 1 4/6/6/10>place 2 2/2/4/6>place 3 7/2/8/10>', wave: 180, steps: [90], z: 1, src: PASS, win: 1100 },
  XJ: { pre: 'open>180>go>place 0 1/2/9/26>place 1 7/2/9/10>place 2 5/2/6/10>place 3 6/14/8/22>place 4 2/14/4/22>', wave: 180, steps: [90], z: 1, src: PASS, win: 1100 },
  // Y plans, in the phone view (CAP-T12PHONESHARE.json, R2; R1 read alike): the blocks under one that lands on the foot go up
  // by its move, as on the desktop.
  Y1: { pre: 'mobile>arr ArrowUp>', wave: 0, steps: [150, 0], z: 2, src: SHARE, phone: true },
  Y2: { pre: 'mobile>arr ArrowUp ArrowUp>place 1 1/2/3/6>place 2 5/2/7/6>place 2 5/6/7/10>', wave: 0, steps: [150, 0], z: 2, src: SHARE, phone: true },
  Y3: { pre: 'mobile>arr ArrowUp>', wave: 0, steps: [90, 180, 0], z: 3, src: SHARE, phone: true },
  Y4: { pre: 'mobile>arr ArrowUp>', wave: 0, steps: [90, ['jump 180>0', [...OUT, 0]]], z: 2, src: SHARE, phone: true },
  // XL to XR (CAP-T12HANDHOLD.json): blocks that stay in other columns; a drag's, a Cmd+Z's and a Text Size fall (size: the
  // Text Size the build sets, Large) with blocks that hold; the phone view's fall.
  XL: { pre: 'open>180>go>place 0 1/2/9/26>place 1 4/14/6/22>place 2 6/2/8/10>', wave: 180, steps: [90], z: 1, src: HOLD, win: 1100 },
  XM: { pre: 'open>180>go>place 0 1/2/9/26>place 1 4/10/6/18>place 2 6/2/8/10>', wave: 180, steps: [90], z: 1, src: HOLD, win: 1100 },
  XN: { pre: 'open>180>go>place 0 1/2/9/26>place 1 4/6/6/10>place 2 2/2/4/6>place 3 6/2/8/10>', wave: 180, steps: [['jump 180>90', [180, 90]]], z: 1, src: HOLD, win: 1100 },
  XO: { pre: 'open>90>go>place 0 1/2/9/26>place 1 4/6/6/10>place 2 2/2/4/6>place 3 6/2/8/10>', wave: 90, steps: [180], z: 1, src: HOLD, win: 1100 },
  XQ: { pre: 'open>Large text size>go>place 0 1/2/9/26>place 1 6/6/8/10>place 2 3/2/5/6>place 3 7/2/9/10>', wave: 0, size: 8, steps: ['Medium text size'], z: 1, src: HOLD, win: 1100 },
  XR: { pre: 'mobile>open>180>go>place 0 1/2/9/10>place 1 5/2/7/10>place 2 9/2/11/10>', wave: 180, steps: [90], z: 1, src: HOLD, win: 1100, phone: true },
  // XS to XV (CAP-T12PHONEHOLD.json): the phone fall's hold for a top-row twin, a block that stays outside the Scrolling
  // block's columns, a phone drag and a phone Text Size fall (size: Large).
  XS: { pre: 'mobile>open>180>go>place 0 1/2/9/10>place 1 1/2/9/10>place 2 9/2/11/10>', wave: 180, steps: [90], z: 1, src: PHONEHOLD, win: 1100, phone: true },
  XT: { pre: 'mobile>open>180>go>place 0 1/2/9/6>place 1 5/2/7/6>place 1 5/6/7/10>place 2 9/2/11/10>', wave: 180, steps: [90], z: 1, src: PHONEHOLD, win: 1100, phone: true },
  XU: { pre: 'mobile>open>180>go>place 0 1/2/9/10>place 1 5/2/7/10>place 2 9/2/11/10>', wave: 180, steps: [['jump 180>90', [180, 90]]], z: 1, src: PHONEHOLD, win: 1100, phone: true },
  XV: { pre: 'mobile>open>Large text size>go>place 1 2/2/4/10>place 2 5/2/7/10>', wave: 0, size: 8, steps: ['Medium text size'], z: 1, src: PHONEHOLD, win: 1100, phone: true },
  // K plans (CAP-T12PHONESIZE.json): the other phone Text Size falls (size: the Text Size the build sets, Medium 4, Large 8).
  KM: { pre: 'mobile>', wave: 0, steps: ['Medium text size', 'Small text size'], z: 2, src: PHONESIZE, win: 1100, phone: true },
  KL: { pre: 'mobile>', wave: 0, steps: ['Large text size', 'Small text size'], z: 2, src: PHONESIZE, win: 1100, phone: true },
  KC: { pre: 'mobile>', wave: 0, steps: ['Large text size', 'Medium text size', 'Small text size'], z: 0, src: PHONESIZE, win: 1100, phone: true },
  KF: { pre: 'mobile>open>Medium text size>go>place 0 1/2/4/10>', wave: 0, size: 4, steps: ['Small text size'], z: 1, src: PHONESIZE, win: 1100, phone: true },
  KT: { pre: 'mobile>open>Large text size>go>place 1 1/2/5/10>place 2 5/2/7/10>', wave: 0, size: 8, steps: ['Small text size'], z: 1, src: PHONESIZE, win: 1100, phone: true },
  KD: { pre: 'mobile>', wave: 0, steps: ['Large text size', ['out 0>90', [0, 30, 60, 90]], 'Small text size'], z: 3, src: PHONESIZE, win: 1100, phone: true },
  KP: { pre: 'mobile>', wave: 0, steps: ['Large text size', 90, 'Small text size'], z: 3, src: PHONESIZE, win: 1100, phone: true },
  // KH, KA, KB, KE: a block that starts above the old foot stays while it starts on or above the new foot, in the phone view
  // as on the desktop (CAP-T12PHONESIZE.json KH, a Text Size fall; CAP-T12PHONETOP.json, Wave falls).
  KH: { pre: 'mobile>open>Medium text size>go>place 0 1/2/6/10>', wave: 0, size: 4, steps: ['Small text size'], z: 1, src: PHONESIZE, win: 1100, phone: true },
  KA: { pre: 'mobile>open>180>go>place 1 6/2/8/10>', wave: 180, steps: [120], z: 1, src: PHONETOP, win: 1100, phone: true },
  KB: { pre: 'mobile>open>180>go>place 1 6/2/8/10>', wave: 180, steps: [0], z: 1, src: PHONETOP, win: 1100, phone: true },
  KE: { pre: 'mobile>open>180>go>place 1 4/2/6/10>', wave: 180, steps: [0], z: 1, src: PHONETOP, win: 1100, phone: true },
};

async function session(S) {
  const port = Number(S.split(':')[1]);
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page' && !t.url.startsWith('chrome://'));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } };
  const send = (method, params) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  return { send, close: () => ws.close() };
}

// Two parts of scrolling-check run these plans, in PLANS order: jumps the plans before E1, jumps2 E1 and every plan after
// it (the snug, foot, kept, undo, narrow, Text Size range, hand-made and phone-share plans), so neither part nears the
// 15 min of rows a part may take on browser-checks (scripts/ci-shards.mjs). A new plan at the end lands in jumps2.
const NAMES = Object.keys(PLANS), CUT = NAMES.indexOf('E1');
if (CUT < 1) throw new Error('scrolling-jumps.mjs: no plan E1 to cut the jumps parts at');
export const jumpRows = (c) => planRows(c, NAMES.slice(0, CUT));
export const jumpRows2 = (c) => planRows(c, NAMES.slice(CUT));

async function planRows({ qs, press, add, pause, browser, mouse, S }, names) {
  const area = (t) => t.split('/').map(Number);
  const near1 = (a, b) => Math.abs(a - b) <= 1;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const src = (p) => p.src || (p.grow ? GROW : JUMP);
  const read = (P, k) => src(PLANS[P]).reads[`R2 ${P} ${k}`];
  // The section as the oracle's last 'open' read found it (with first, its first: the section as added); a blank section
  // after it leaves one undo step under the plan's. With first, a second blank section undone after it turns Redo on, as the
  // oracle's first 'open' read has it.
  const build = (P) => {
    const p = PLANS[P], o = read(P, p.first ? 'open' : `${p.pre}open`).layout, me = o.all.find((b) => b.me), others = o.all.filter((b) => !b.me);
    // A phone plan's 'open' read has the phone rows; the desktop's are the section's as built.
    const rows = p.phone ? { desktop: read(P, 'default').layout.rows, mobile: o.rows } : { desktop: o.rows, mobile: 4 };
    const spec = JSON.stringify({ rows, wave: p.wave, size: p.size, redo: !!(p.first || p.redo), second: p.second || 'Text', blocks: [me, ...others].map((b) => ({ desktop: area(b.desktop), mobile: area(b.phone) })) });
    return qs(`const W = ${spec}; const next = JSON.parse(JSON.stringify(fe.model)); next.sections = [next.sections[0]]; const s = next.sections[0]; s.rows = { ...W.rows }; s.blocks = []; s.phoneFollows = true; delete s.phoneStop; delete s.phoneEdited; fe.setBp('desktop'); fe.load(next); await sleep(300); fe.addBlock(s.id, 'Scrolling', true); await sleep(300); for (let k = 1; k < W.blocks.length; k++) { fe.addBlock(s.id, k === 1 ? W.second : 'Text', true); await sleep(300); } const m = JSON.parse(JSON.stringify(fe.model)), t = m.sections[0]; t.rows = { ...W.rows }; t.blocks.forEach((b, k) => { b.layout.desktop.area = W.blocks[k].desktop; b.layout.mobile.area = W.blocks[k].mobile; }); if (W.wave) t.blocks[0].wave = W.wave; if (W.size) t.blocks[0].size = W.size; fe.load(m); await sleep(300); fe.addSection(); await sleep(300); if (W.redo) { fe.addSection(); await sleep(300); fe.undo(); await sleep(300); } return JSON.stringify(t.blocks.map((b) => b.id));`);
  };
  let ids = [];
  const OURS = () => `const s = fe.model.sections[0], bs = ${JSON.stringify(ids)}.map((id) => s.blocks.find((b) => b.id === id)), d = document.getElementById('site-frame').contentDocument, el = d.getElementById('block-' + bs[0].id), r = (v) => Math.round(v * 10) / 10; return JSON.stringify({ rows: s.rows[fe.bp], areas: bs.map((b) => b.layout.desktop.area.join('/') + '|' + b.layout.mobile.area.join('/')), line: r(el.querySelector('.marquee').getBoundingClientRect().height), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled], wave: (() => { const p = document.getElementById('block-panel'), w = p.querySelector('[data-scr-range="wave"]'); return !p.hidden && w ? w.value : null; })(), size: (() => { const p = document.getElementById('block-panel'), z = p.querySelector('[data-scr-range="size"]'); return !p.hidden && z ? z.value : null; })() });`;
  const ours = () => qs(OURS());
  // Every block's areas in the order added, the section's rows, the line, Undo and Redo; on a step row the panel's value too.
  const same = (what, read, w = ours()) => {
    const o = read.layout, me = o.all.find((b) => b.me), want = [me, ...o.all.filter((b) => !b.me)].map((b) => `${b.desktop}|${b.phone}`);
    const wave = read.wave ? read.wave[0] : null, size = read.size?.find?.(([t]) => t === 'range')?.[1] ?? null;
    const ok = JSON.stringify(w.areas) === JSON.stringify(want) && w.rows === o.rows && near1(w.line, o.marquee[1]) && w.undo[0] === o.undo[0] && w.undo[1] === o.undo[1] && (wave == null || w.wave === wave) && (size == null || w.size === size);
    add(what, ok, `${JSON.stringify(w)} (oracle ${JSON.stringify({ rows: o.rows, areas: want, line: o.marquee[1], undo: o.undo, wave, size })})`);
  };
  const rangeX = (v) => qs(`const e = document.querySelector('#block-panel [data-scr-range="wave"]'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width * ${Math.min(0.995, Math.max(0.005, v / 180))}, r.top + r.height / 2]);`);
  // A press on Wave Intensity at a value, or on a Text Size button by its name, and a row after it. Text Size's more: 'more'
  // presses its fourth choice; 'sf:<rem>' types the value in its field (a press, Cmd+A, the digits, Enter); 'sr:<rem>' presses
  // its range where ours gives the value the oracle's press landed on (its read's size), ours' thumb 8 px wide.
  const step = async (P, k, v) => {
    if (typeof v === 'number') await press('#block-panel [data-scr-range="wave"]', v === 0 ? 0.005 : Math.min(0.995, v / 180));
    else if (v === 'more') await press('#block-panel [data-scr-set="size"][data-v="more"]');
    else if (/^sf:/.test(v)) {
      await press('#block-panel [data-scr-field="size"]');
      browser(S, 'press', 'Meta+a'); await pause(150);
      for (const ch of v.slice(3)) { browser(S, 'press', ch); await pause(100); }
      browser(S, 'press', 'Enter');
    } else if (/^sr:/.test(v)) {
      const want = Number(read(P, `${k}>${v}`).size.find(([t]) => t === 'range')[1]), w = Number(qs(`return JSON.stringify(document.querySelector('#block-panel [data-scr-range="size"]').getBoundingClientRect().width);`));
      await press('#block-panel [data-scr-range="size"]', (4 + (w - 8) * (want - 1) / 49) / w);
    } else await press(`#block-panel [aria-label="${v}"]`);
    await pause(1300);
    same(`Jump ${P}: ${k}>${v}`, read(P, `${k}>${v}`));
    return `${k}>${v}`;
  };
  for (const P of names) {
    const p = PLANS[P];
    // win: the plan's window width (the oracle's), back to 1600 after it.
    if (p.win) { viewport(S, p.win, 1000); await pause(1200); }
    ids = build(P);
    if (p.phone) qs(`fe.setBp('mobile'); await sleep(800); return 'true';`);
    const sid = qs(`return JSON.stringify(fe.model.sections[0].id);`);
    const open = async () => {
      qs(`fe.select(${JSON.stringify(sid)}, ${JSON.stringify(ids[0])}); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(600); return 'true';`);
      await press('#block-panel [data-btab="Design"]');
    };
    await open();
    if (p.first) {
      // From the section as added: the presses, a row after each, go, then the place (the block's desktop area, the section's
      // rows grown to hold it, a blank section after it as the build's), and Edit and Design again.
      let f = 'open';
      same(`Jump ${P}: ${f}`, read(P, f));
      for (const v of p.first) f = await step(P, f, v);
      qs(`fe.select(null); await sleep(300); return 'true';`);
      f += '>go'; same(`Jump ${P}: ${f}`, read(P, f));
      const [n, at] = p.place;
      qs(`const m = JSON.parse(JSON.stringify(fe.model)); m.sections = [m.sections[0]]; const t = m.sections[0], b = t.blocks.find((x) => x.id === ${JSON.stringify(ids[n])}), a = ${JSON.stringify(area(at))}; b.layout.desktop.area = a; t.rows = { ...t.rows, desktop: Math.max(t.rows.desktop, a[2] - 1) }; fe.load(m); await sleep(300); fe.addSection(); await sleep(300); return 'true';`);
      f += `>place ${n} ${at}`; same(`Jump ${P}: ${f}`, read(P, f));
      await open();
    }
    let k = `${p.pre}open`;
    if (!p.noOpen) same(`Jump ${P}: ${k}`, read(P, k));
    for (const v of p.steps) {
      if (typeof v !== 'object') { k = await step(P, k, v); continue; }
      // A key on the range: a press on its thumb at the value it shows, the key, the range's value, its focus and Undo and Redo
      // 1.2 s after the press, 60 ms after the key (the oracle's 'soon': the value has moved already) and 1.2 s after it, read
      // in one DevTools session as the oracle's were.
      if (v[0] === 'key') {
        const key = v[1], c = await session(S), [x, y] = rangeX(Number(ours().wave));
        const want = Object.fromEntries(src(p).keys[`R2 ${P} ${k}>${key} x1 1200`].states);
        const STATE = `(() => { const r = document.querySelector('#block-panel [data-scr-range="wave"]'); return JSON.stringify({ value: r.value, focus: document.activeElement === r, undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled] }); })()`;
        const st = async () => JSON.parse((await c.send('Runtime.evaluate', { expression: STATE, returnByValue: true })).result.result.value);
        const sameKey = (what, w, o) => add(what, w.value === o.value && w.focus === o.focus.isRange && w.undo.join() === o.undo.join(), `${JSON.stringify(w)} (oracle ${JSON.stringify({ value: o.value, focus: o.focus.isRange, undo: o.undo })})`);
        try {
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 }); await sleep(200);
          await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await sleep(80);
          await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); await sleep(1200);
          sameKey(`Jump ${P}: ${k}, the thumb pressed`, await st(), want.pressed);
          await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: KC[key], nativeVirtualKeyCode: KC[key] });
          await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: KC[key], nativeVirtualKeyCode: KC[key] });
          await sleep(60);
          sameKey(`Jump ${P}: ${k}, ${key} soon`, await st(), want[`${key} 1 soon`]);
          await sleep(1140);
          sameKey(`Jump ${P}: ${k}, ${key}`, await st(), want[`${key} 1`]);
        } finally { c.close(); }
        k += `>${key} x1 1200`; same(`Jump ${P}: ${k}`, read(P, k));
        continue;
      }
      // Keys on the range (A2, B2): a press on its thumb at the value it shows, then n keys 1.2 s apart, a row 60 ms and 1.2 s
      // after each (areas, rows, line, Undo and Redo, the range's value), read in one DevTools session as the oracle's were.
      if (v[0] === 'keys') {
        const [, key, n] = v, c = await session(S), [x, y] = rangeX(Number(ours().wave));
        const want = Object.fromEntries(src(p).keys[`R2 ${P} ${k}>${key} x${n} 1200`].states);
        const oursIn = async () => JSON.parse((await c.send('Runtime.evaluate', { expression: `(async () => { ${OURS()} })()`, awaitPromise: true, returnByValue: true })).result.result.value);
        const as = (q) => ({ layout: q.L, wave: [q.st.value] });
        try {
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 }); await sleep(200);
          await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await sleep(80);
          await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); await sleep(1200);
          same(`Jump ${P}: ${k}, the thumb pressed`, as(want.pressed), await oursIn());
          for (let i = 1; i <= n; i++) {
            await c.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: KC[key], nativeVirtualKeyCode: KC[key] });
            await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: KC[key], nativeVirtualKeyCode: KC[key] });
            await sleep(60);
            same(`Jump ${P}: ${k}, ${key} ${i} soon`, as(want[`${key} ${i} soon`]), await oursIn());
            await sleep(1140);
            same(`Jump ${P}: ${k}, ${key} ${i}`, as(want[`${key} ${i}`]), await oursIn());
          }
        } finally { c.close(); }
        k += `>${key} x${n} 1200`; same(`Jump ${P}: ${k}`, read(P, k));
        continue;
      }
      // A drag: pressed on its first value, a move to each next 300 ms apart, a row 80 ms after each, let go right after the last row.
      const [name, vals] = v, xs = vals.map((x) => rangeX(x)), y = xs[0][1], c = await session(S);
      const states = Object.fromEntries(src(p).inputs[`R2 ${P} ${k}>drag ${name}`].states);
      const oursIn = async () => JSON.parse((await c.send('Runtime.evaluate', { expression: `(async () => { ${OURS()} })()`, awaitPromise: true, returnByValue: true })).result.result.value);
      try {
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[0][0], y, button: 'none', buttons: 0 }); await sleep(200);
        await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xs[0][0], y, button: 'left', buttons: 1, clickCount: 1 });
        await sleep(300);
        for (let i = 1; i < xs.length; i++) {
          await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: xs[i][0], y, button: 'left', buttons: 1 });
          await sleep(80);
          // The range's value too (the oracle's st.value), as the key rows check it: a range left behind while held is a miss.
          const n = `held ${i} ${vals[i]} +80`;
          same(`Jump ${P}: ${k}>drag ${name} ${n}`, { layout: states[n].L, wave: [states[n].st.value] }, await oursIn());
          if (i < xs.length - 1) await sleep(220);
        }
        await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xs.at(-1)[0], y, button: 'left', buttons: 0, clickCount: 1 });
      } finally { c.close(); }
      await pause(600);
      k += `>drag ${name}`; same(`Jump ${P}: ${k}`, read(P, k));
    }
    qs(`fe.select(null); await sleep(300); return 'true';`);
    k += '>go'; same(`Jump ${P}: ${k}`, read(P, k));
    for (let i = 0; i < p.z; i++) {
      qs(`document.activeElement?.blur?.(); return 'true';`); mouse(S, 'move', 10, 10); browser(S, 'press', 'Meta+z'); await pause(400);
      k += '>Z'; same(`Jump ${P}: ${k}`, read(P, k));
    }
    if (p.win) { viewport(S, 1600, 1000); await pause(1200); }
  }
  qs(`fe.select(null); fe.setBp('desktop'); await sleep(400); return 'true';`);
}
