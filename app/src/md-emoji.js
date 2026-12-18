// Emoji by name in a Markdown field (ours, not read on the oracle): ':' after a space or at a line's start, then two or
// more letters, opens a list under the caret of up to eight emoji whose names match, names that start with the letters
// first. ArrowUp and ArrowDown move, Enter or Tab or a press puts the emoji in place of ':name', Escape or a space shuts
// the list. A full ':smile:' becomes 😄 at once. Never in a code fence, a code span or a link address. A pick goes in
// through the field's own insertText, so one undo takes it back.
import { markdownLineKinds } from './markdown.js';

// name emoji pairs, the more common first, so a tie goes their way.
const LIST = `smile 😄 smiley 😃 grin 😁 joy 😂 rofl 🤣 laughing 😆 sweat_smile 😅 wink 😉 blush 😊 innocent 😇 slightly_smiling_face 🙂
upside_down_face 🙃 heart_eyes 😍 star_struck 🤩 kissing_heart 😘 yum 😋 stuck_out_tongue 😛 zany_face 🤪 hugs 🤗 thinking 🤔 shushing_face 🤫
zipper_mouth_face 🤐 raised_eyebrow 🤨 neutral_face 😐 expressionless 😑 no_mouth 😶 smirk 😏 unamused 😒 roll_eyes 🙄 grimacing 😬
relieved 😌 pensive 😔 sleepy 😪 sleeping 😴 mask 😷 nerd_face 🤓 sunglasses 😎 confused 😕 worried 😟 frowning 😦 open_mouth 😮
astonished 😲 flushed 😳 pleading_face 🥺 cry 😢 sob 😭 scream 😱 confounded 😖 disappointed 😞 sweat 😓 weary 😩 tired_face 😫
yawning_face 🥱 triumph 😤 rage 😡 angry 😠 cursing_face 🤬 skull 💀 poop 💩 clown_face 🤡 ghost 👻 alien 👽 robot 🤖 smiley_cat 😺
see_no_evil 🙈 hear_no_evil 🙉 speak_no_evil 🙊 partying_face 🥳 exploding_head 🤯 cold_face 🥶 hot_face 🥵 dizzy_face 😵 nauseated_face 🤢
thumbsup 👍 thumbsdown 👎 ok_hand 👌 wave 👋 clap 👏 raised_hands 🙌 pray 🙏 handshake 🤝 muscle 💪 point_up 👆 point_down 👇
point_left 👈 point_right 👉 v ✌️ crossed_fingers 🤞 metal 🤘 call_me_hand 🤙 raised_hand ✋ fist 👊 punch 👊 writing_hand ✍️ eyes 👀
eye 👁️ brain 🧠 baby 👶 man 👨 woman 👩 person 🧑 family 👪 runner 🏃 dancer 💃 heart ❤️ orange_heart 🧡 yellow_heart 💛
green_heart 💚 blue_heart 💙 purple_heart 💜 black_heart 🖤 white_heart 🤍 broken_heart 💔 two_hearts 💕 sparkling_heart 💖 heartbeat 💓
heartpulse 💗 cupid 💘 kiss 💋 love_letter 💌 fire 🔥 sparkles ✨ star ⭐ star2 🌟 dizzy 💫 boom 💥 collision 💥 zap ⚡ sunny ☀️
cloud ☁️ rainbow 🌈 umbrella ☔ snowflake ❄️ snowman ⛄ droplet 💧 ocean 🌊 tornado 🌪️ crescent_moon 🌙 full_moon 🌕 earth_americas 🌎
earth_africa 🌍 earth_asia 🌏 globe_with_meridians 🌐 sun_with_face 🌞 partly_sunny ⛅ cyclone 🌀 rose 🌹 tulip 🌷 sunflower 🌻
cherry_blossom 🌸 hibiscus 🌺 bouquet 💐 seedling 🌱 herb 🌿 four_leaf_clover 🍀 maple_leaf 🍁 fallen_leaf 🍂 evergreen_tree 🌲
deciduous_tree 🌳 palm_tree 🌴 cactus 🌵 mushroom 🍄 dog 🐶 cat 🐱 mouse 🐭 hamster 🐹 rabbit 🐰 fox_face 🦊 bear 🐻 panda_face 🐼
koala 🐨 tiger 🐯 lion 🦁 cow 🐮 pig 🐷 frog 🐸 monkey 🐒 chicken 🐔 penguin 🐧 bird 🐦 owl 🦉 eagle 🦅 duck 🦆 unicorn 🦄
horse 🐴 bee 🐝 bug 🐛 butterfly 🦋 snail 🐌 turtle 🐢 snake 🐍 octopus 🐙 fish 🐟 tropical_fish 🐠 dolphin 🐬 whale 🐳 shark 🦈
crab 🦀 elephant 🐘 giraffe 🦒 dragon 🐉 paw_prints 🐾 apple 🍎 green_apple 🍏 banana 🍌 grapes 🍇 strawberry 🍓 watermelon 🍉
lemon 🍋 orange 🍊 peach 🍑 cherries 🍒 pineapple 🍍 avocado 🥑 tomato 🍅 eggplant 🍆 carrot 🥕 corn 🌽 hot_pepper 🌶️ bread 🍞
cheese 🧀 egg 🥚 bacon 🥓 hamburger 🍔 fries 🍟 pizza 🍕 hotdog 🌭 taco 🌮 burrito 🌯 popcorn 🍿 sushi 🍣 ramen 🍜 spaghetti 🍝
rice 🍚 cookie 🍪 cake 🍰 birthday 🎂 doughnut 🍩 chocolate_bar 🍫 candy 🍬 lollipop 🍭 ice_cream 🍨 coffee ☕ tea 🍵 beer 🍺
beers 🍻 wine_glass 🍷 cocktail 🍸 champagne 🍾 clinking_glasses 🥂 milk_glass 🥛 tada 🎉 confetti_ball 🎊 balloon 🎈 gift 🎁
ribbon 🎀 christmas_tree 🎄 jack_o_lantern 🎃 fireworks 🎆 trophy 🏆 medal_sports 🏅 1st_place_medal 🥇 soccer ⚽ basketball 🏀
football 🏈 baseball ⚾ tennis 🎾 golf ⛳ dart 🎯 video_game 🎮 game_die 🎲 jigsaw 🧩 art 🎨 performing_arts 🎭 microphone 🎤
headphones 🎧 musical_note 🎵 notes 🎶 guitar 🎸 piano 🎹 movie_camera 🎥 clapper 🎬 camera 📷 tv 📺 radio 📻 computer 💻
desktop_computer 🖥️ keyboard ⌨️ iphone 📱 phone ☎️ battery 🔋 electric_plug 🔌 bulb 💡 flashlight 🔦 candle 🕯️ book 📖 books 📚
notebook 📓 memo 📝 pencil2 ✏️ pen 🖊️ paperclip 📎 pushpin 📌 round_pushpin 📍 scissors ✂️ straight_ruler 📏 calendar 📅 date 📆
clipboard 📋 file_folder 📁 open_file_folder 📂 page_facing_up 📄 bookmark 🔖 label 🏷️ email 📧 envelope ✉️ inbox_tray 📥
outbox_tray 📤 package 📦 mailbox 📫 newspaper 📰 chart_with_upwards_trend 📈 chart_with_downwards_trend 📉 bar_chart 📊
moneybag 💰 dollar 💵 euro 💶 credit_card 💳 gem 💎 shopping_cart 🛒 bell 🔔 no_bell 🔕 mega 📣 loudspeaker 📢 lock 🔒 unlock 🔓
key 🔑 hammer 🔨 wrench 🔧 gear ⚙️ link 🔗 magnet 🧲 mag 🔍 telescope 🔭 microscope 🔬 hourglass ⌛ alarm_clock ⏰ stopwatch ⏱️
watch ⌚ house 🏠 office 🏢 hospital 🏥 school 🏫 tent ⛺ mountain ⛰️ beach_umbrella 🏖️ car 🚗 taxi 🚕 bus 🚌 bike 🚲 train 🚆
airplane ✈️ rocket 🚀 ship 🚢 anchor ⚓ construction 🚧 vertical_traffic_light 🚦 world_map 🗺️ checkered_flag 🏁 triangular_flag_on_post 🚩
white_flag 🏳️ rainbow_flag 🏳️‍🌈 check ✔️ heavy_check_mark ✔️ white_check_mark ✅ ballot_box_with_check ☑️ x ❌ negative_squared_cross_mark ❎
heavy_multiplication_x ✖️ warning ⚠️ no_entry ⛔ no_entry_sign 🚫 stop_sign 🛑 exclamation ❗ question ❓ grey_exclamation ❕ grey_question ❔
bangbang ‼️ interrobang ⁉️ heavy_plus_sign ➕ heavy_minus_sign ➖ heavy_division_sign ➗ infinity ♾️ recycle ♻️ hundred 💯 100 💯
new 🆕 free 🆓 up 🆙 cool 🆒 ok 🆗 sos 🆘 information_source ℹ️ abc 🔤 1234 🔢 hash #️⃣ arrow_up ⬆️ arrow_down ⬇️ arrow_left ⬅️
arrow_right ➡️ arrow_forward ▶️ rewind ⏪ fast_forward ⏩ repeat 🔁 twisted_rightwards_arrows 🔀 arrows_counterclockwise 🔄 back 🔙
end 🔚 soon 🔜 top 🔝 red_circle 🔴 orange_circle 🟠 yellow_circle 🟡 green_circle 🟢 blue_circle 🔵 purple_circle 🟣 black_circle ⚫
white_circle ⚪ large_blue_diamond 🔷 small_red_triangle 🔺 pin 📌 speech_balloon 💬 thought_balloon 💭 zzz 💤 sweat_drops 💦
dash 💨 hole 🕳️ bomb 💣 crown 👑 tophat 🎩 eyeglasses 👓 dark_sunglasses 🕶️ necktie 👔 shirt 👕 jeans 👖 dress 👗 bikini 👙
handbag 👜 shoe 👞 high_heel 👠 lipstick 💄 ring 💍 moyai 🗿 world 🌍 flag_no 🇳🇴 flag_gb 🇬🇧 flag_us 🇺🇸 flag_eu 🇪🇺
ok_woman 🙆 no_good 🙅 shrug 🤷 facepalm 🤦 raising_hand 🙋 bow 🙇 sparkle ❇️ eight_spoked_asterisk ✳️`;
export const EMOJI = (() => {
  const t = LIST.split(/\s+/), out = [], seen = new Set();
  for (let k = 0; k + 1 < t.length; k += 2) if (!seen.has(t[k])) { seen.add(t[k]); out.push([t[k], t[k + 1]]); }
  return out;
})();
const BY_NAME = new Map(EMOJI);

// Up to eight [name, emoji] for what was typed after the colon, any case: names that start with it, then names that
// hold it, each in list order. Fewer than two letters give none.
export function emojiMatches(query) {
  const q = String(query || '').toLowerCase();
  if (q.length < 2) return [];
  const starts = EMOJI.filter(([n]) => n.startsWith(q)), holds = EMOJI.filter(([n]) => !n.startsWith(q) && n.includes(q));
  return [...starts, ...holds].slice(0, 8);
}

// The ':name' that ends at the caret: { start (at the colon), query }, or null. The colon has a space or a line's start
// before it; a fenced line, a code span (an odd number of backticks before it on its line) or a link address is no place.
// A link address is open when a ]( on the line has no ) after it: one look for the last ), one for a ]( past it.
const NAME = /(^|\s):([a-z0-9_+-]+)$/i;
const inAddress = (line) => line.indexOf('](', line.lastIndexOf(')') + 1) >= 0;
export function emojiAt(text, caret) {
  const v = String(text), before = v.slice(0, caret), m = NAME.exec(before);
  if (!m) return null;
  const start = caret - m[2].length - 1, lineStart = before.lastIndexOf('\n') + 1, line = before.slice(lineStart, start);
  if ((line.match(/`/g) || []).length % 2 || inAddress(line)) return null;
  const lines = v.slice(0, start).split('\n'), whole = v.split('\n').slice(0, lines.length);
  if (markdownLineKinds(whole)[lines.length - 1] === 'code') return null;
  return { start, query: m[2] };
}

const FIELD = '#block-panel textarea[data-content="markdown"], #code-modal textarea[data-content="markdown"]';
let open = null; // { f, at, rows, sel, box }

// Where the caret is on the screen: a copy of the field's text up to it, laid out like the field.
function caretXY(f, at) {
  const cs = getComputedStyle(f), r = f.getBoundingClientRect(), m = document.createElement('div');
  for (const p of ['font', 'letterSpacing', 'lineHeight', 'padding', 'border', 'boxSizing', 'whiteSpace', 'wordWrap', 'overflowWrap', 'tabSize', 'textIndent']) m.style[p] = cs[p];
  Object.assign(m.style, { position: 'fixed', visibility: 'hidden', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, whiteSpace: 'pre-wrap', overflow: 'hidden' });
  m.textContent = f.value.slice(0, at);
  const s = m.appendChild(document.createElement('span'));
  s.textContent = '​';
  document.body.append(m);
  const b = s.getBoundingClientRect();
  m.remove();
  return { x: b.left - f.scrollLeft, y: b.bottom - f.scrollTop };
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function shut() { open?.box.remove(); open = null; }
function paint() {
  open.box.innerHTML = open.rows.map(([n, e], k) => `<div class="md-emoji-row${k === open.sel ? ' is-on' : ''}" role="option" aria-selected="${k === open.sel}" data-md-emoji="${k}"><span class="md-emoji-ch">${e}</span> <span>${esc(n)}</span></div>`).join('');
}
function show(f, at, rows) {
  if (!open || open.f !== f) { shut(); const box = document.createElement('div'); box.className = 'md-emoji'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Emoji'); document.body.append(box); open = { f, box }; }
  Object.assign(open, { at, rows, sel: 0 });
  paint();
  const { x, y } = caretXY(f, f.selectionStart);
  Object.assign(open.box.style, { left: `${Math.min(x, innerWidth - 240)}px`, top: `${y + 4}px` });
}
// ':name' (and a typed closing colon, when there is one) gives way to the emoji, as one edit of the field.
function put(f, from, to, ch) {
  f.focus();
  f.setSelectionRange(from, to);
  if (!document.execCommand('insertText', false, ch)) f.setRangeText(ch, from, to, 'end');
}
function pick(k) {
  const { f, at, rows } = open, ch = rows[k]?.[1];
  shut();
  if (ch) put(f, at, f.selectionStart, ch);
}

if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    const f = e.target;
    if (!f.matches?.(FIELD)) return;
    if (f.selectionStart !== f.selectionEnd) { shut(); return; }
    const c = f.selectionStart;
    if (e.inputType === 'insertText' && e.data === ':') {
      const a = emojiAt(f.value, c - 1), ch = a && BY_NAME.get(a.query.toLowerCase());
      if (ch) { shut(); put(f, a.start, c, ch); return; }
    }
    const a = emojiAt(f.value, c), rows = a ? emojiMatches(a.query) : [];
    if (rows.length) show(f, a.start, rows); else shut();
  });
  // Before the field's own keys (Tab indents there), heard on the way down.
  document.addEventListener('keydown', (e) => {
    if (!open || e.target !== open.f || e.isComposing) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const n = open.rows.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); open.sel = (open.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; paint(); }
    else if ((e.key === 'Enter' || e.key === 'Tab') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) { stop(); pick(open.sel); }
    else if (e.key === 'Escape') { stop(); shut(); }
    else if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') shut();
  }, true);
  // A press on a row picks it; the field keeps the focus. A press anywhere else shuts the list.
  document.addEventListener('pointerdown', (e) => {
    if (!open) return;
    const row = e.target.closest?.('[data-md-emoji]');
    if (row && open.box.contains(row)) { e.preventDefault(); e.stopImmediatePropagation(); pick(Number(row.dataset.mdEmoji)); }
    else if (e.target !== open.f) shut();
  }, true);
  document.addEventListener('focusout', (e) => { if (open && e.target === open.f) setTimeout(() => { if (open && document.activeElement !== open.f) shut(); }); });
}
