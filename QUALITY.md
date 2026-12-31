# Quality

## The gates

| Gate | Compares | Passes when |
|---|---|---|
| A | Captured section CSS against our render of the same model | Equal after collapsing whitespace, for every fixture |
| B | Every `.fe-block` box on the oracle page against our page | Within 1px at 375, 767, 768, 1280 and 1920px |
| C | A gesture recorded on the oracle against the same gesture in our editor | Same `grid-area`, z-index and row count for every block afterwards |

These checks run beside the gates:

| Check | Compares | Passes when |
|---|---|---|
| `npm run colors -- --path <page>` | Section background, heading, paragraph and button colors on each oracle page against ours | Equal for every section, at least one color compared |
| `npm run section-check` | Each Edit Section option measured on the oracle (`parity/findings/SETTINGS.json`, `VALIGN-TOP.json`, `FILL-SCREEN.json`) against our section with the same setting | Section height, wrapper padding and grid height within 1px, theme colors equal |
| `npm run text-check` | The HTML of each text toolbar action on the oracle (`parity/findings/TEXTOPS.json`), the Custom color tab and the look of quotes, lists and monospace (`parity/findings/TEXTCOLOR.json`) and, with real keys and presses, a caret, nesting, Clear Formatting, undo steps by time and an empty Text's hint (`CAP-E4*.json`, `CAP-TEXTEMPTY.json`, `CAP-T3EMPTY*.json`, all of them with `npm run text-check -- --full`, about 7 min; the default run has CAP-E4CARET and CAP-TEXTEMPTY and is under 2 min) against the same action in our editor | Equal after dropping a bare `white-space: pre-wrap` style |
| `npm run neworder-check` | The phone order and desktop areas of sections built here against the oracle's reads, by real mouse and keys: a sample of 23 sections including the g4 and g5 phone drags, every named miss listed (`parity/neworder-known.json`); `-- --full` replays all 1035 reads, about 25 min. `npm run textpush-check` replays the 207 reads of text that grows or shrinks, about 13 min | Same blocks, order and rows; only named misses differ |
| `npm run paste-check` | The HTML the oracle keeps from 16 pasted samples (`parity/findings/PASTE.json`) against our paste of the same samples, and pastes into a paragraph and a heading; `-- --full` adds a list item, a quote, monospace and a selection | Equal after dropping a bare `white-space: pre-wrap` style |
| `npm run row-check` | A Layers row held by the real mouse against the oracle's reads, each px and frame: `parity/findings/CAP-Z3SCORE-EV.json` and its later sessions (`-EV2` ...), five holds left out, under 2 min, writes nothing; `-- --full` replays every hold and adds `CAP-Z3WALK`, `CAP-Z3PATH-EV`, `CAP-Z3PATH2-EV` and their sessions, about 9 min, and writes `parity/row-check.json` | Same place, rows and ghost at each px; same jump or slide, a slide within 60 ms |
| `npm run autoscroll-check` | The oracle's auto-scroll total for 29 held pointer positions (`parity/findings/AUTOSCROLL.json`) against the same holds in our editor | Within one 10px step |
| `npm run near-check` | Which blocks the oracle flags near a held drag (`parity/findings/NEAR.json`) against our flags for the same holds | Equal for every block |
| `npm run mid-check` | What the blocks say while held in each recorded drag and resize (`traces/`, mid state), the target ring, center line and center snap (`parity/findings/GUIDES.json`), group handles (`parity/findings/GROUPRESIZE.json`) the marquee (`parity/findings/X13.json`), Layers rows (`parity/findings/LAYERS.json`) and where a held block sits (`parity/findings/HOLD.json`), against the same holds in our editor | Same flags on every block, grid shown in one section, same target area, ring and block size within 1px, same line style |
| `npm run snap-check` | Where a held drag and resize change target, walked 1px at a time on the oracle (`parity/findings/SNAP.json`), against the same walks in our editor | Same targets, each within 1px |
| `npm run chrome-check` | The oracle's block toolbar and selection rings for 5 selected blocks (`parity/findings/TOOLBARGEO.json`) against ours on the same blocks; Move Forward and Backward with real presses (`CAP-U4ZPRESS.json`, `CAP-U4ZSTACK.json`, `CAP-U4ZPIN.json`) | Toolbar, button and separator boxes within 1px, same labels, same ring colors |
| `node scripts/check-findings.mjs` (in `npm run check`) | Raw captures under `fixtures/raw/` in Git (O3), conflict markers in text files Git tracks or would add; every finding for bad JSON, the trial site's host and SVG path strings; `UNREAD.json`'s counts against its rows, and each row's items in `parity/items.json`, its state (read, notPressed, open) and its safeRead (yes or no) | None of them |
| `node scripts/check-chrome.mjs` (in `npm run check`) | The section buttons we draw when hovering, on phones and with a block selected; the disabled and open states of the Move and menu buttons; each Layers row's icon against its Add Block tile's for the types both oracle runs agree on (`parity/findings/CAP-U9ICONS.json`); each built View Layouts tile's height against its rows; a Saved entry with no section; a theme given as its class name | The list the oracle shows in each view; `aria-disabled` and `aria-expanded` set; the same icon, on 12 types or more; every tile tall enough; a panel, no throw; theme-dark turns bright as dark does |
| `node scripts/check-markdown.mjs` (in `npm run check`) | Our Markdown parser against the oracle's HTML for 19 samples (`parity/findings/CAP-T10MD.json`), 25 more (`CAP-T10MD9.json`) and 4 on an empty block and rules (`CAP-93MDEMBED.json`), 38 unsafe inputs, and a four-tick fence holding a three-tick line and a definition-shaped line | Equal HTML, no script, handler or script link left, both lines kept as code |
| `node scripts/check-design.mjs` (in `npm run check`) | The 111 block design rules of the corpus (`fixtures/design.json`) against our render of the same values | Equal after collapsing white space |
| `npm run design-edit-check` | The styles 10 Edit > Design values gave on the oracle (`parity/findings/DESIGN.json`) against the same values set in our editor | Equal computed opacity, transform, backdrop filter and background |
| `npm run image-check` | Where the picture sits for Fit, Fill and Shape on the oracle (`parity/findings/IMAGEMODES.json`) against the same buttons in our editor | Picture box within 1px of the measured rule, block size unchanged, one undo step |
| `npm run image-design-check` | Focal point, Corner, Overlay, Lightbox and Stretch on a new image with a picture, through real presses, against `parity/findings/IMAGEDESIGN.json`: card and row positions, what the canvas draws, the lightbox in preview | Boxes within 1.5px, rows within 2px, one undo step each |
| `npm run image-effect-check` | Image Effect on a new image with a picture, through real presses, against `parity/findings/IMAGEEFFECT.json`: the tiles, each effect's rows, presets, Interaction, what a seg, slider and field do, the canvas on the picture, the saved page | Boxes within 1.5px, row tops within 3px, names, ranges and defaults exact, one undo step each |
| `npm run image-editor-check` | The Edit menu and the full-screen image editor on a new image, through real presses, against `parity/findings/IMAGEEDITOR.json`: bar, rows, frames at each ratio, drags, flips, turns, Filter order and Strength, Cancel and Save; the filter curves and slider rules against the measured pixel values | Boxes within 1.5 to 3px, filters within 4 levels on average, one undo step each |
| `npm run image-import-check` | What the importer takes from an image on a page, against `parity/findings/IMAGEIMPORT.json`: each field from the oracle's reads, then all 15 saved images on the imported pages by picture box, corner, mode and clip | Same fields, boxes within 1.5px, every row in `parity/image-import-check.json` |
| `npm run image-shape-check` | An image's Shape picker (`parity/findings/IMAGESHAPES.json`) against a new image with a picture in our editor, with real presses | Equal names, order and boxes, the clip follows the pick, one undo step, a new image opens on Fit |
| `npm run site-styles-check` | What each style pack and Base Size press set on the oracle's page, its popovers and the five disclosure views (`parity/findings/SITESTYLES2.json`) against the same controls in our editor | Same page values for all 38 packs and each Base Size press, popover boxes equal, view labels within 3px, one undo step |
| `npm run marks-check` | Small marks of the editor chrome as read on the oracle (`parity/findings/MARKS.json`): where a dragged block panel can go, how the grid is drawn, hover, handles, pill, layers, the custom height's field and held slider (`parity/findings/CAP-P3FIELD.json`) | The same limits, the panel back at its first place after Escape, the grid's box, tile, cell and look at 1600, 1280 and on phones; rings, pill, handle boxes and z values in every state |
| `npm run accordion-check` | The accordion's markup, sizes, icon and padding choices, rows after add, delete and expand (`parity/findings/ACCORDION.json`) against a new accordion in our editor, with real keys | Equal boxes and rows, one undo step |
| `npm run accordion-styles-check` | An accordion's Icon, Title, Description, Dividers, more buttons and reorder grip (`parity/findings/ACCORDIONSTYLES.json`) against a new accordion in our editor, with real presses | Equal row tops, styles and boxes, one undo step |
| `npm run button-check` | A new button through the menu: Design tab rows, Fit, Fill and Alignment boxes, the style list, pulls with the mouse, the phone's own container and least width, against `parity/findings/BUTTONDESIGN.json`, `CAP-T5HANDLES.json` and `CAP-T5PHONE.json` | Boxes within 1px, same classes and grid areas |
| `npm run shape-check` | A new shape through the menu: the rows, all 29 Shape styles, Stretch off boxes, Individual corners, Color with its custom picker, Stroke, against `parity/findings/SHAPESTYLES.json` and `CAP-SHAPEWIDE.json`. Curves are ours (O2) and not compared | Boxes within 1px, same names, proportions and values, one undo step |
| `npm run anim-check` | The Animation tab on a new Text block through real clicks: list, picker, every preset's values, Timing rows, scrub, Reset, Preview frames and On Hover, On Press in preview mode against `parity/findings/ANIMFLOW.json` | Boxes within 1px, same values and labels, Preview curves within .08 (`parity/anim-check.json`) |
| `npm run block-design-check` | A new text block through the menu: Stroke, Stroke Color, Thickness, Background, Background Color, Corner, Padding, Blur and More actions in the oracle's order, with the rows they add, against `parity/findings/BLOCKDESIGN.json`; no row under the panel's tabs after Tab, Shift+Tab or a scroll | Heights and paddings within 0.6px, same rows, areas and values, one undo step |
| `npm run t11-check` | A new Line, Map and Social Links through the menu: boxes, classes, sizes, borders, styles, rows, labels, the grip, the list and its dialog, the Map fields, styles, Zoom ladder, typed Zoom and switches, how narrow Social Links goes, its Thickness field, each on a phone too, against `parity/findings/T11.json`, `CAP-T11ZOOM.json` and `CAP-T11SOCIAL.json` | Boxes within 1px, same words and values, every row in `parity/t11-check.json` |
| `npm run scrolling-check` | A new Scrolling block on a headless Chrome whose scrollbars take no width, with real mouse and keys: the Design rows walk (`parity/findings/CAP-ROWSSCROLLING2.json`) with Cmd+Z back each step, the wave path, the Link rows, Escape and undo, then the row modules it imports (`scripts/scrolling-blocks.mjs`, `-follow`, `-views`, `-drag`, `-keys`, `-pause`, `-falls`, `-below`, `-jumps`, `-refit`, `-layouts`, `-stop`) for Wave Intensity presses, drags, arrow keys and falls on the desktop and phone, and the moving words in Preview, the saved and the exported page, against `parity/findings/CAP-T12*.json`. Runs as 6 shards in browser-checks (`-- --shard k-of-N`); writes `parity/scrolling-check.json` | Same areas, rows and orders, word and block boxes within 1px (most within 0.15px), path length within 0.6px, 2017 of 2017 |
| `npm run video-check` | A video from a real file picked in the panel (nothing uploaded): the markup, Content rows, Aspect ratio, Lazy Loading, the three buttons, Player controls, Align Vertically, Corner, Remove and the published player against `parity/findings/VIDEOPLAYER.json` and `CAP-T7*.json` (ORDER, THICK4, SCRUB3, CORNERS, CORNERS2, RESET) | Same rows, labels, boxes and values, every row in `parity/video-check.json` |
| `npm run resize-check` | Each block type we build, added through the menu and pulled by three handles with the mouse, and a picture in Fit, Fill and Shape, against `parity/findings/BLOCKTYPES.json` | Equal grid areas |
| `npm run x6-check` | Pulls per type against the oracle's reads, with width floors on both layouts (`parity/findings/CAP-X6*.json`) | Equal grid areas, rows named where a stand-in has no content |
| `npm run standin-check` | Quote, Chart, SoundCloud, Flickr and Instagram: boxes inside, the least rows at each width, rows after widening, against `parity/findings/STANDINS.json` | Boxes within 1.5px, same rows, every row in `parity/standin-check.json` |
| `npm run dialog-check` | The nine older dialogs (Instagram, Flickr, Tag Cloud, Chart, Calendar, Page Link, RSS, SoundCloud, Bandsintown) from Edit on a new block: the box by the block's edge, title, tabs and every read row's box; Escape and a press on the block leave it open, a press beside closes it and lets the block go; Aspect Ratio, Crop Images, Show Title, Open Links in New Window, Tags and Chart's rows with one undo step each, the 14 palettes' colours, the first control's focus ring, against `CAP-DIALOGS.json`, `CAP-T12D*.json` and `CAP-ROWS*.json` | Boxes within 1px, words within 1.5px, same rows, every row in `parity/dialog-check.json` |
| `npm run tiles-check` | What the plain stand-in tiles draw inside: each run of the oracle's press reads played again on the tile's panel (switches and buttons pressed, menus picked by value), then the leaf boxes of the drawn parts after each press (words by their centres; a word's width and the description's height, which follow the font, left out), against `parity/findings/CAP-T12PRESS-*.json`, and a second run's boxes for Menu and Archive (`CAP-ROWSMENU.json`, `CAP-ROWSARCHIVE.json`) | Boxes within 1.5px, every row in `parity/tiles-check.json` |
| `npm run menu-check` | The block menu on each of the 37 tiles, alone in a section: Copy Properties and Paste Properties or not, the menu's height, a grey Arrange; with a second block Arrange opens, on the top block Move forward and Move to front are grey, and on the bottom block (inferred) Move backward and Move to back, against `CAP-MENUS.json` | Same rows and greys on every tile, height within 1px, every row in `parity/menu-check.json` |
| `npm run form-check` | Add Block > Form through the menu: its area, every field's box and look, the panel's rows, Form Name and Button Text, a submit with a required field empty held, against `parity/findings/FORMADD.json`, `parity/findings/FORMFIELDS.json` (field kinds, lightbox, follow-up rows) and `parity/findings/CAP-L6MENU.json` (phone overrides) | Boxes within 1.5px, same words and values |
| `npm run code-check` | What each code mode, Display Source Code and Embed data wrote on the oracle (`parity/findings/CODEEMBED.json`), and the rows after each step of the `CAP-T10*.json` walks, with 31 sequences read after their predictions were pushed (`CAP-T10FRESH.json`), against the same input in our editor, with real keys. Default under 2 min; `-- --full` also replays the row walks, every read edit and Link press, the last score and its named misses, tips and the phone chains, 10 to 12 min, and writes the result file | Equal HTML, same rows and panel size, one undo step |
| `npm run fold-check` | Folding in the Code and Markdown editors, with real keys and presses, against `parity/findings/CAP-T10FOLD*.json`: which lines take a chevron in each Mode, what a fold shows, the line numbers it skips, what keys and presses beside it do. Writes `parity/fold-check.json` | Every row matches; no rows fails |
| `npm run rows-fit-check` | A block rising and falling among others, replayed from `parity/findings/CAP-T10ROWS2.json` to `CAP-T10ROWS6.json`: every block's area and the section's rows after each change. Writes `parity/rows-fit-check.json` | Every row matches; no rows fails |

The rest of `npm run check`, each a `node scripts/check-*.mjs` in plain Node:

- `check-render`: Gate A on the captured corpus, each fixture's sha256 against `fixtures/index.json`, and the alignment wrapper on Shape and an image that is not empty, on no other type; an empty corpus fails. Fixtures past 30 days are listed, never failed.
- `check-start-chrome`: starting Chrome never leaves one running when it throws, and refuses before it starts anything on a machine marked no-browser (`scripts/lib/no-browser.mjs`).
- `check-viewport`: the cdp viewport op leaves the page at the inner size asked for, or fails.
- `check-cdp-one-connection`: a run keeps one connection to each Chrome, each call has a page session of its own that ends with it, a Chrome that dies or goes quiet fails the call in time, and a wait given a function calls it.
- `check-items`: `parity/items.json` has rows, unique ids, known statuses, milestones in `docs/ROADMAP.md`, a title and an area, evidence on every done item, every finding or trace file the evidence cites, and a decision for each out-of-scope part that names the item.
- `check-oracle-site`: only `scripts/lib/oracle-site.mjs` names the trial site, in `scripts`, README.md and QUALITY.md; it reads `FLUID_ORACLE_SITE` in each accepted form and refuses the rest; `oracle-setup-check`, offline, lists what a new trial misses (site, bases with the flag that stores each, profile, `CDP_PORT` against `ORACLE_SURFACE`, a bad `--since`, `--live` with no site); each `oracle-readback` store sets today's `capturedAt`; and `themeStore` stores a read back or recolored theme and stores nothing for a renamed, dropped or unread row or palette value.
- `check-claims`: every "<name>-check N of M", "Gate A N of M" and "Gate C N of M" claim in `parity/items.json` says what the stored run (`parity/<name>-check.json`, `gate-a.json`, `gate-c.json`) says now. A past count is written pinned, "at <sha>: <name>-check N of M", and passes only when <sha> names one commit, is on main, and the file there says exactly that (the lead's ruling, 2026-12-06: history is never a present-tense claim). A file that doesn't parse fails. A bare claim on a check with no file, or a file with no count, is listed; a pinned claim whose file is missing at <sha> fails, and in CI a pinned claim with no history fails.
- `check-claims-test`: cases for check-claims, a squash merge included.
- `check-gate-c`: `parity/gate-c.json` claims what its rows say, has one row for each trace in `traces/` and none for another, and was written by `scripts/replay.mjs` for the traces there are now (its `inputs.tracesSha`); stale or hand-edited fails. The replay itself runs on main as browser-checks' `gate-c` job, red when it finds other than the stored file.
- `check-ci-count`: cases for `scripts/ci-count.mjs`, which turns each browser-checks job red or green.
- `check-ci-checks`: cases for `scripts/ci-checks.mjs`, which lists the browser checks browser-checks runs and picks the ones a PR runs (pr-browser-checks): chrome-check, t11-check and each check the PR edits; and when the macOS jobs run (main at most every 6 h, always for a train merge, a tag or `force_macos`, `train/*`; elsewhere only the checks a run by hand names).
- `check-ci-shards`: cases for `scripts/ci-shards.mjs`, which adds up a sharded check's jobs.
- `check-stitch-shards`: cases for `scripts/stitch-shards.mjs`, which puts a sharded check's hosted rows back in its parts order as `parity/<name>.json` (browser-checks uploads it as "stitched <name>"), so a PR that adds rows commits its stored file and CASES from a hosted run.
- `check-cpu-throttle`: a Chrome session that closes or goes quiet fails the throttle, never hangs it.
- `check-traces`: every `traces/*.json` has the trace format, names known items and a journey in `JOURNEYS.md`; no traces fails. Traces past 30 days are listed, never failed.
- `check-press-names`: the row walker presses by name and never guesses.
- `check-readback`: the read-back comparison can't pass a narrowed read.
- `check-clip-guard`: which keys the clipboard guard stops, and when it lets one go.
- `check-press-stop`: oracle-capture ends the run at the first step that fails.
- `check-capture-labels`: oracle-capture refuses a recipe that reads into one label twice.
- `check-fresh`: a finding that scores a fresh round names predictions committed before the capture, and two agreeing reads per case.
- `check-stored-cases`: on a pull request, a check whose file, only-imported module or case files change also updates its stored result (even if missing on the base), or a line `Stored <check>: <reason>` (in a commit or the PR description) says why; every stored-result add, edit, delete, or rename says why too.
- `check-sample`: the behaviour sample's score can't pass what differs.
- `check-neworder` rejects reversed DOM order in both SHRINKWHY captures. Only the recorded order of the repeat qualifies for either named w2 miss.
- `check-search`: Add Block's search shows the oracle's tiles, in menu order, for every query read.
- `check-cases-total`: a check that counts its own cases stores that many rows.
- `check-anim`: every ease gives a number at each frame with Bounce 0 and 1, a 0s Duration runs 0 ms and an empty one 400 ms, and each Animation editor field has a name, Opacity and Scale X among them.
- `check-chart`: a Line Chart's value axis ends and spans its values in even steps (rows 30 and 120, 3 and 12), a Pie's legend names its slices in their colours with Flip off and on, a Chart with no rows renders, and a cell holding a comma or a quote survives Import/Export; a render that never ends fails after 10 s.
- `check-place-import`: `scripts/place-import.mjs` turns every captured section and the demo page into a place section with the wide frame as reference and the compact frame pinned, areas in content columns and blocks in wide reading order; a demo heading imports as a level 1 heading with its words, strong, em and links become marks, and an empty fixtures index exits 1.
- `check-app-modules`: every module under `app/src` and every module script of an `app/*.html` page parses (a name declared twice fails), each import names a file that is there and a name it exports, and each page's modules, and the app modules each `scripts/` file imports, run once in that order, in a sandbox where every browser global is a stand-in, with no binding read before its module ran (an import cycle entered at the wrong module); other throws there are notes, never fails, and import cycles are counted.
- `check-names`: every name the code under `app/src` and each `app/*.html` inline module reads or assigns is declared in its scope (hoisting, parameters, catch and destructuring included), imported, or a language or listed browser global, so a call to a name nothing declares fails naming file and line, though the function never ran (#981 and #984 left editor.js calling an undefined boxOf); property names, labels and the operand of typeof are not references. It parses with the acorn inside Node, installing nothing.
- `check-readme` checks that the status counts match the stored gate reports and items, the three generated heroes match `npm run hero`, each README picture has a dark and light source and alt text, local paths resolve, and the text has no placeholders, model names or home paths. It uses the Python 3 standard library to parse each linked SVG before checking its 830 px viewBox, accessible text, self-contained resources, integer steps and reduced-motion frame.
- `check-docs`: README at or under 80 lines, relative links resolve, each `#anchor` into Markdown has its heading, each table row and delimiter has the header's cell count, the generated pictures and `docs/PARITY.md` match `parity/items.json` (on a push to main that drift only warns; housekeeping refreshes them), every `scripts/check-*.mjs` runs in `npm run check` and is named here, and README's plain-Node guard count equals the checks `npm run check` runs.
- `check-modules`: every `app/src` module parses as ESM (`node --check`), so an import named twice or a name both imported and declared fails naming the file; nothing runs, and no module to check fails.

The dev server (`npm run dev`, scripts/serve.mjs) sends `Cache-Control: no-store`. Set `FLUID_PORT` to run a checkout on its own port (default 5178), and `CDP_PORT` to give it its own headless Chrome: `FLUID_PORT=5201 CDP_PORT=9341`. Under python's http.server a WebKit tab kept old modules, so a check could measure code older than the checkout. The checks need `FLUID_CHECKS=1` on that server: Exit's `page.html?saved` is otherwise a shell around a sandboxed frame (app/src/published-seal.js), and the checks read the page in place. Give the checks a server of their own (`FLUID_PORT=5201 FLUID_CHECKS=1`) and never browse with it: with the flag, a page file someone else made runs its scripts with that server's origin. scripts/cases/chrome/checks-flag-local.mjs keeps the flag to that server.

Geometry is compared inside one engine, because WebKit draws a scrollbar that takes 15 or 17px of the canvas and headless Chrome draws none (docs/decisions/0006). Each finding says which engine read it, and Gate B, chrome-check, section-check, design-edit-check and the inventory refuse a mix. The stored geometry readings are from Chrome, so these run on a headless Chrome: `node scripts/headless.mjs -- npm run chrome-check` sets `FLUID_SURFACE=cdp:9333` for the command and closes its Chrome when the command finishes. Set `CDP_PORT` to choose another port. Gate C replays grid units and runs on either. Every `npm run` check in the table above runs on a headless Chrome too. The exceptions are the `node scripts/check-*.mjs` rows and list of `npm run check`, which run in plain Node with no browser. Gate B: `node scripts/box-diff.mjs --surface cdp:<ours> --oracle-frame cdp:<oracle> --oracle-path /how-fluid-engine-works --ours http://127.0.0.1:<port>/page.html`.

For cmux tabs, run `eval "$(npm run -s surfaces)"` first: it finds or opens the oracle and editor tabs and exports `ORACLE_SURFACE` and `FLUID_SURFACE`.

The oracle also runs in headless Chrome, one per lane, in edit mode at the same time (docs/decisions/0006): `CDP_PORT=<port> node scripts/oracle-headless.mjs -- "$SHELL"` copies the login from a cmux tab and gives the shell `ORACLE_SURFACE=cdp:<port>`. Exit that shell to close its Chrome.

A new case for `check-chrome`, `check-search`, `check-anim` or `check-chart` goes in its own file, `scripts/cases/<chrome|search|anim|chart>/<feature>.mjs`, never at the end of the check: every feature used to append to those files, so most open PRs conflicted with each other there. `scripts/lib/case-files.mjs` loads each folder in file-name order and says which helpers each check hands its case files; a file that does not export a default function stops the check.

## M6 checklist

M6 (docs/ROADMAP.md) passes when each row's proof holds. Each item's status is in `parity/items.json`.

| Area | Item | Proof |
|---|---|---|
| History | Y1 one undo step per gesture | Gate C undo pass (`parity/gate-c.json`, every trace); `npm run mid-check` on `CAP-82UNDO.json` |
| History | Y2 undo grouping while typing | `npm run text-check -- --full` on `TEXTUNDO.json`, `CAP-Y2*.json` |
| Save and publish | Y3 Save, Exit and the exit question | `parity/findings/EXIT.json` against ours |
| Save and publish | Y5 published page has no layout JavaScript | Scripted cmux run on the prototype, 2026-11-03; no stored trace |
| Save and publish | J13 published page equals the preview | Gate B |
| Copy | Y4 copy and paste | `npm run mid-check` on `CAP-COPYPASTE.json`, `CAP-SYNTHCLIP.json`; `KEYS.json`, `KEYS2.json` |
| Accessibility | A1 ARIA roles grid and gridcell | Scripted cmux run on the prototype, 2026-11-03; no stored trace |
| Accessibility | A3 Tab order, arrow moves, resize with keys | `parity/findings/KEYS.json`, `KEYS2.json` against ours |
| Accessibility | J14 every journey with the keyboard alone | recording |
| DOM order | A2 DOM order of blocks | `node scripts/corpus-order.mjs` (`A2-CORPUS.json`); `parity/findings/CAP-ORDER.json` |

## Finding what is missing

The gates check what we built. The inventory finds what we did not think of:

```
ORACLE_DEMO_WRITES=1 npm run inventory -- --shots <dir>
                                      drive the oracle and ours through the same editor states,
                                      list every visible control and label, keep what ours lacks
npm run visual-diff -- --shots <dir>  per state, the canvas pixels that differ, and an
                                      oracle | ours | difference image for the paper
npm run missing                       docs/MISSING.md from parity/inventory.json
npm run publish-review -- --shots <dir>   the same, with screenshot pairs, as a Barkpark paper
FLUID_PORT=<port> FLUID_SURFACE=cdp:<port> npm run coverage-check -- [--store]
                                      panel names on the oracle and not ours, and ours and not the
                                      oracle, against parity/findings/CAP-COVERAGE.json; exit 1 when
                                      the list moved, --store writes it to parity/coverage-check.json
```

Two lanes may read at once (the lead's ruling, 2026-12-06): one Chrome each, Blocks Probe for one and Gestures Probe for the other, with `ORACLE_PACE_MS=2000` (at least 2 s between the steps that navigate or create; timed steps are never delayed) and a shared `ORACLE_STOP_FILE` that stops both before their next step. To ask the oracle one question, use one command. It never saves, and it leaves through Exit Without Saving:

```
ORACLE_SURFACE=cdp:<port> node scripts/oracle-capture.mjs --list     the questions in scripts/oracle/recipes.mjs
ORACLE_SURFACE=cdp:<port> node scripts/oracle-capture.mjs CAP-LINK   writes parity/findings/CAP-LINK.json
... --again to replace a finding, SHOTS=<dir> for screenshots, --name X --page '<probe page>' --steps '[...]' for a new question
ORACLE_SURFACE=cdp:<port> node scripts/oracle-readback.mjs           after a probe: palette, theme rows, Fonts, Buttons, Forms against stored lists
```

`npm run review` runs all four in order. The inventory, and so the review, clicks in edit mode on the demo page and refuses without `ORACLE_DEMO_WRITES=1`; set it only when the lead asks for the run (docs/decisions/0006).

Every gap is matched against `parity/items.json`. An item lists the oracle labels it covers in `controls`; a gap no item lists or names is UNTRACKED, and a new item is due.

## The bar

| Rule | Check |
|---|---|
| An item is done only when its gate passes and its evidence is named in `parity/items.json` | `npm run check` |
| An item is done-known-miss only when each miss left is frozen and small, unsteady, or unreadable, with its size and read in `knownMisses` ([0008](docs/decisions/0008-known-misses.md)); counts always say both numbers and [docs/KNOWN-MISSES.md](docs/KNOWN-MISSES.md) lists every miss | `npm run check` (check-items) |
| An unknown item becomes buildable only after its trace or capture is stored | review |
| No check skips and passes. An empty corpus fails | each gate counts its cases |
| A fixture whose sha256 does not match `fixtures/index.json` fails | Gate A |
| Every fixture and trace records its capture date. Recapture before trusting one older than 30 days | review |
| A change that lowers a browser check's pass count, or drops rows from its result file, turns main's browser-checks job red once it merges (`scripts/ci-count.mjs`). text-check's Linux sample writes no result file, so rows it drops show only in the macOS `--full` job. scrolling-check runs as 6 shard jobs (`--shard k-of-6`); the "shards added up" job sums their rows against the stored total and turns red on a missing or failed shard (`scripts/ci-shards.mjs`). Lanes still store its result from one full local run. A PR runs chrome-check and t11-check the same way (`pr-browser-checks`, Linux), and with them each check it edits (`scripts/<name>-check.mjs`, or a module only that check imports; a scrolling part runs its shards), up to 6 more jobs (`scripts/ci-checks.mjs`), so a row a PR adds is red in that PR. A check with no Linux job (mid-check, marks-font-check, code-font-check, standin-font-check and text-check `--full`) and coverage-check run only on main, as does anything over the 6: the plan job's summary names them. Run one on the branch first: `gh workflow run browser-checks --ref <branch> -f checks=<name>` | browser-checks, on main; pr-browser-checks, on a PR |
| A journey is signed off by someone other than its builder, naming the sha | issue comment |

## Oracle rules

| # | Rule |
|---|---|
| O1 | Read state, do one gesture, read state, then leave with `exitWithoutSaving()` in `scripts/oracle/ui.mjs`, because undo can leave a page dirty. Social Links rows (Add, the Display Social Icon switch, Delete) are not page state: they write the live site with no Save, so a probe does not press them (`parity/findings/T11.json`). Never press Save on the trial site unless the milestone step or a step of A new trial says so. New experiments go on a new page, never an old one (docs/decisions/0006) |
| O2 | Black box only. No Squarespace JavaScript, CSS files, fonts or images are copied into this repo |
| O3 | Fixtures in git hold CSS only: ids and grid numbers. Raw pages with other people's content stay in `fixtures/raw/`, which git ignores |
| O4 | A Squarespace change that breaks a gate is a finding, not a failure to hide. Recapture and record it |

## A new trial

```
owner: cmux browser signed in to Squarespace (nothing else)
agent: Agaro trial ─► Poppins (0004) ─► two probe pages
lane:  FLUID_ORACLE_SITE ─► profile 9350 ─► oracle-setup-check ─► compare, then store the bases
```

1. Start a trial on the Agaro template (an agent may, owner 2026-11-18). The two start pages are `ACCOUNT` and `TEMPLATE` in `scripts/lib/oracle-site.mjs`: `node --input-type=module -e "const m = await import('./scripts/lib/oracle-site.mjs'); console.log(m.ACCOUNT, m.TEMPLATE)"`. Open `ACCOUNT` in the owner's cmux browser with `cmux browser open <ACCOUNT> --focus false`. A sign-in page there means stop and ask the owner: never sign in or sign up. In that tab, go to `TEMPLATE` and press START WITH THIS DESIGN. It lands on `<name>.squarespace.com/config/` with no form, terms or payment. Note `<name>` and the day. The old site was Agaro (its footer says "Agaro Collective", `parity/findings/CAP-FOOTER.json`). Another template brings another footer, other themes and other pages, so every stored base would differ.
2. `export FLUID_ORACLE_SITE=<name>.squarespace.com`. Every oracle script reads it from `scripts/lib/oracle-site.mjs`.
3. With `FLUID_ORACLE_SITE` set, `CDP_PORT=9350 node scripts/oracle-headless.mjs --from surface:N -- "$SHELL"` opens the new site's editor, N being the owner's signed-in cmux tab (any Squarespace page, the account dashboard too). The copied login is session-only: every fresh start of this Chrome needs `--from` again. Without a login, restart with `--from`. Chrome and its temporary profile belong to the shell command and are cleaned up when it ends.
4. Set Site Styles fonts to Poppins: headings, paragraphs, miscellaneous text and the three button styles (docs/decisions/0004). This saves site-wide, so only on a brand-new trial, before any probe. Site Styles (`Toggle Site Styles editing`) > `Open Fonts style disclosure`. For Headings, Paragraphs and Miscellaneous: press the family button, type Poppins in the search box, press the row just under it. Buttons has three family buttons (Primary, Secondary, Tertiary); each opens a new popover under the last, so pick Poppins in the newest popover's In Use list. Read all six back as Poppins, then Save (a press through `browser` needs `ORACLE_ALLOW_SAVE=1` for that one call), then Exit. Presses go through `evalJs` and `browser` in `scripts/lib/cmux.mjs` on `ORACLE_SURFACE`.
5. Make two blank pages under Not Linked, titled exactly `Blocks Probe` and `Gestures Probe` (`/blocks-probe`, `/gestures-probe`). Recipes open them by title. In Pages, press Not Linked's + (the button just before `Collapse the "Not Linked" navigation group`), then Add Blank, then Page. The focused name field holds "New Page": type the title, then Enter.
6. `node scripts/oracle-setup-check.mjs --since <day>` lists what is still missing. Add `--live` once `ORACLE_SURFACE` is set: login, pages, bases. `--live` runs the whole readback and prints only at the end, over 10 minutes.
7. `ORACLE_SURFACE=cdp:9350 node scripts/oracle-readback.mjs`, before storing anything. Each difference from the old site is a finding (O4).
8. Store the bases on the clean site, before any probe:
   - `CAP-FOOTER`: `oracle-readback.mjs --footer-only --store-footer`.
   - `CAP-STYLEROWS` and `CAP-THEMEROWS`, in one run so Forms > Colors and the theme rows agree: `oracle-readback.mjs --store --store-themes`. If a row name changed it stores neither file: record that, don't hand-edit the file.
9. `oracle-readback.mjs` again: exit 0. The demo page is not needed for probes; rebuilding it (`scripts/oracle-build.mjs`) saves a page that isn't a probe page, so that's the owner's call.

## Docs

- Picture first: README, docs and decisions open with a picture, a table or a diagram.
- README stays at or under 80 lines. `npm run check` enforces it and checks links.
- One fact, one home. Milestone status lives on the board, item status in `parity/items.json`, never in prose.
- Generated files are never edited by hand: `docs/images/roadmap.svg`, `docs/images/parity.svg`, `docs/PARITY.md`, `docs/MISSING.md` (`npm run missing`), and README's News with `docs/news/` (the daily news run).
- Plain words. Name the file, the number or the mechanism.
