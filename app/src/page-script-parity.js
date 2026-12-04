// The published page (page.html) builds its scripts itself; Export HTML (render.js exportPage) writes them into the file.
// A script the file writes and page.html never runs works only in the export (a Product's + and - once did). Ours.

// Scripts page.html does not run as written, and the name it uses in their place: the bind function it calls, or, starting
// with '!', a helper page.html must not call (it never adds what that script takes away).
export const PAGE_RUNS_INSTEAD = {
  EMAIL_GUARD_SCRIPT: 'restoreEmails',
  COOKIE_BANNER_SCRIPT: 'bindCookieBanner',
  SCHEDULE_SCRIPT: 'bindSchedule',
  LISTEN_SCRIPT: 'listenPage',
  SITE_ANIM_SCRIPT: 'playSiteAnim',
  ANNOUNCEMENT_SCRIPT: 'bindAnnouncement',
  NATIVE_CONTROLS_OFF_SCRIPT: '!nativeControls', // page.html draws videos without the scripts-off controls
};

const named = (src, name) => new RegExp(`\\b${name}\\b`).test(src);
const runs = (src, name) => new RegExp(`new Function\\(\\s*(?:'[^']*'\\s*,\\s*)?${name}\\s*\\)`).test(src);

// Every ${X_SCRIPT} in exportPage's body (the whole source when it has none) that page.html neither runs with
// new Function(X_SCRIPT) nor covers by its PAGE_RUNS_INSTEAD name, in the order written.
export function pageScriptGaps(renderSource, pageSource) {
  const render = String(renderSource), page = String(pageSource);
  const at = render.search(/^function exportPage\(/m);
  const body = at < 0 ? render : render.slice(at, (render.indexOf('\n}\n', at) + 1 || render.length + 1) - 1);
  const written = [...new Set([...body.matchAll(/\$\{([A-Z][A-Z0-9_]*_SCRIPT)\}/g)].map((m) => m[1]))];
  return written.filter((name) => {
    if (runs(page, name)) return false;
    const instead = PAGE_RUNS_INSTEAD[name];
    if (!instead) return true;
    return instead.startsWith('!') ? named(page, instead.slice(1)) : !named(page, instead);
  });
}
