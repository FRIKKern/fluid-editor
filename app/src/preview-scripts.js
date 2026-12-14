// Preview runs the published page's own scripts (page.html), so the page in Preview does what the published page does
// (J13): a Menu block's names switch its menus, a Search Field finds words, a chart's legend and keys work, code gets its
// Copy button, a form names what is missing, a #form-<id> link opens its popup, the collapsed header's button opens
// the phone menu, a Quick preview Search Field lists its matches, a Drop down Archive shows the picked group's posts, a
// video's Seek bar names the time under the pointer, a moving Image Effect gets its Pause button, and a video opening on black shows a clear frame (video-poster.js), and a picture in a Markdown or Text block opens in the lightbox (lightbox-inline.js), and a block whose words would lie on the words of a block it starts inside moves down (word-room.js, docs/decisions/0010). The first Preview runs each once in the canvas. Every listener they add while they run, on the
// document, the window or an element, and every MutationObserver they make, goes through a guard that ignores it while
// the editor is not previewing (as page.html's add wrapper lets a redraw drop the header's), so editing is untouched.
// Leaving Preview closes the phone menu and the editor draws the canvas again, which puts the rest away.
import { MENU_SCRIPT } from './render.js';
import { MENU_TABS_SCRIPT } from './menu-tabs.js';
import { SEARCH_FIND_SCRIPT } from './search-find.js';
import { CHART_LEGEND_SCRIPT } from './chart-legend.js';
import { CHART_KEYS_SCRIPT } from './chart-keys.js';
import { CHART_MOTION_SCRIPT } from './chart-motion.js';
import { BG_VIDEO_SCRIPT } from './bg-video.js';
import { BG_SLIDES_SCRIPT } from './section-bg-slides.js';
import { BG_ZOOM_SCRIPT } from './section-bg-kenburns.js';
import { CODE_COPY_SCRIPT } from './code-copy.js';
import { FORM_ERRORS_SCRIPT } from './form-errors.js';
import { FORM_POPUP_LINK_SCRIPT } from './form-popup-link.js';
import { SEARCH_PREVIEW_SCRIPT } from './search-preview.js';
import { ARCHIVE_PICKER_SCRIPT } from './archive-tile.js';
import { VIDEO_SEEK_SCRIPT } from './video-seek.js';
import { IMAGE_EFFECT_PAUSE_SCRIPT } from './image-effect-pause.js';
import { VIDEO_POSTER_SCRIPT } from './video-poster.js';
import { INLINE_LIGHTBOX_SCRIPT } from './lightbox-inline.js';
import { backToTopHtml, BACK_TO_TOP_SCRIPT } from './back-to-top.js';
import { bindHeadingLinks, headingSlug, anchorHeadings } from './heading-links.js';
import { WORD_ROOM_SCRIPT } from './word-room.js';

export const PREVIEW_SCRIPTS = [MENU_TABS_SCRIPT, SEARCH_FIND_SCRIPT, CHART_LEGEND_SCRIPT, CHART_KEYS_SCRIPT, CHART_MOTION_SCRIPT, BG_VIDEO_SCRIPT, BG_SLIDES_SCRIPT, BG_ZOOM_SCRIPT, CODE_COPY_SCRIPT, FORM_ERRORS_SCRIPT, FORM_POPUP_LINK_SCRIPT, SEARCH_PREVIEW_SCRIPT,
  ARCHIVE_PICKER_SCRIPT, VIDEO_SEEK_SCRIPT, IMAGE_EFFECT_PAUSE_SCRIPT, BACK_TO_TOP_SCRIPT, VIDEO_POSTER_SCRIPT, INLINE_LIGHTBOX_SCRIPT, WORD_ROOM_SCRIPT];

// win: the canvas's window; live: true while the editor is previewing.
export function bindPreviewScripts(win, live, publishedHref) {
  const doc = win.document, wakes = [];
  let ran = false, inside = false, header = null, off = null;
  const guard = (fn) => (typeof fn === 'function' ? function (...a) { if (live()) return fn.apply(this, a); } : fn && typeof fn.handleEvent === 'function' ? function (e) { if (live()) return fn.handleEvent(e); } : fn);
  // A script run with every listener it adds and observer it makes behind the guard; an observer's callback is kept,
  // so the next Preview can bring a canvas drawn while editing up to date.
  const run = (src, names = [], values = []) => {
    const proto = win.EventTarget.prototype, add = proto.addEventListener, MO = win.MutationObserver;
    proto.addEventListener = function (type, fn, o) { return add.call(this, type, guard(fn), o); };
    win.MutationObserver = class extends MO { constructor(cb) { super((r, o) => { if (live()) cb(r, o); }); wakes.push(() => cb([], this)); } };
    try { if (typeof src === 'function') src(); else new win.Function(...names, src)(...values); } finally { proto.addEventListener = add; win.MutationObserver = MO; }
  };
  return {
    enter(styles) {
      inside = true;
      doc.querySelector('.fe-top-ui')?.remove(); doc.body.insertAdjacentHTML('beforeend', backToTopHtml(styles)); // Back to Top (back-to-top.js)
      // The canvas keeps a Search Field's box inert; Preview's takes typing and says what it found, as published.
      for (const i of doc.querySelectorAll('.search-block .search-input[readonly]')) {
        i.removeAttribute('readonly'); i.removeAttribute('tabindex');
        if (!i.nextElementSibling?.matches('.search-status')) i.insertAdjacentHTML('afterend', '<div class="search-status" role="status" aria-live="polite"></div>');
      }
      // A Drop down Archive's box is out of reach on the canvas; Preview's picks a group, as published.
      for (const sel of doc.querySelectorAll('.archive-layout-dropdown .archive-select[tabindex="-1"]')) { sel.removeAttribute('tabindex'); sel.style.pointerEvents = ''; }
      if (ran) for (const w of wakes) w();
      else {
        ran = true;
        // As on the published page, place each heading's # before word room measures it.
        run(() => bindHeadingLinks(doc, headingSlug, anchorHeadings, publishedHref));
        for (const s of PREVIEW_SCRIPTS) run(s);
      }
      // The header's menu binds to the header it finds; a header drawn again since gets it anew, the old one's window
      // listeners let go (page.html's add).
      const h = doc.getElementById('header');
      if (h && h !== header) {
        header = h; off?.abort(); off = new win.AbortController();
        const signal = off.signal;
        run(MENU_SCRIPT, ['addEventListener'], [(type, fn, o) => win.addEventListener(type, fn, { ...(typeof o === 'object' ? o : { capture: !!o }), signal })]);
      }
    },
    // Called while still previewing; true when the canvas wants drawing again once Preview is off.
    leave() {
      if (!inside) return false;
      inside = false;
      doc.querySelector('.fe-top-ui')?.remove();
      for (const b of doc.querySelectorAll('.fe-room')) { b.classList.remove('fe-room'); b.style.marginTop = ''; } // the canvas keeps the stored layout (word-room.js)
      const h = doc.getElementById('header');
      if (h?.classList.contains('is-menu-open')) h.querySelector('.header-burger')?.click(); // MENU_SCRIPT's own close
      return ran;
    },
  };
}
