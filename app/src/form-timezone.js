// A form's Time field names the site's time zone under it (ours, not read on the oracle): 'in Pacific Time', the zone's
// long generic name from Intl in the page's language. The site keeps its zone as siteStyles.timeZone, set from the
// browser's own zone the first time a Time field is added, and Page Settings' Time zone list changes it. A site with no
// zone keeps the trial site's own line, 'in Central European Time'.
export const DEFAULT_ZONE_LINE = 'in Central European Time';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DAY = Date.UTC(2026, 0, 1); // one fixed day, so a page draws the same caption all year

// The zone's long generic name ('Central European Time'), or '' for a zone Intl does not know.
export function zoneName(zone, lang = 'en') {
  for (const timeZoneName of ['longGeneric', 'long']) {
    try {
      const part = new Intl.DateTimeFormat(lang, { timeZone: zone, timeZoneName }).formatToParts(DAY).find((p) => p.type === 'timeZoneName');
      if (part?.value) return part.value;
    } catch { if (timeZoneName === 'long') return ''; }
  }
  return '';
}

// The site's zone: siteStyles.timeZone when Intl knows it, else ''.
export const siteZone = (styles) => (typeof styles?.timeZone === 'string' && styles.timeZone && zoneName(styles.timeZone) ? styles.timeZone : '');
// The line under a Time field.
export const zoneLine = (styles, lang = 'en') => { const z = siteZone(styles); return z ? `in ${zoneName(z, lang)}` : DEFAULT_ZONE_LINE; };
// The browser's own zone, for the first Time field.
export const browserZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };
// The first Time field sets the site's zone; a zone already set stays.
export const seedZone = (styles = {}) => (siteZone(styles) || !browserZone() ? styles : { ...styles, timeZone: browserZone() });

const FALLBACK = ['UTC', 'Europe/London', 'Europe/Berlin', 'Europe/Oslo', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Sydney'];
const allZones = () => { try { return Intl.supportedValuesOf('timeZone'); } catch { return FALLBACK; } };
const cityOf = (z) => z.split('/').pop().replace(/_/g, ' ');

// Page Settings' Time zone row: a search box over a list grouped by region, each zone named by its city.
export function zoneRowHtml(zone = '') {
  const zones = allZones().includes(zone) || !zone ? allZones() : [...allZones(), zone];
  const groups = new Map();
  for (const z of zones) { const r = z.includes('/') ? z.split('/')[0] : 'Other'; if (!groups.has(r)) groups.set(r, []); groups.get(r).push(z); }
  const opt = (z) => `<option value="${esc(z)}" data-find="${esc(`${z} ${cityOf(z)}`.toLowerCase())}"${z === zone ? ' selected' : ''}>${esc(cityOf(z))}</option>`;
  const lists = [...groups].map(([r, zs]) => `<optgroup label="${esc(r)}">${zs.map(opt).join('')}</optgroup>`).join('');
  return `<div class="ps-label ps-tz-row"><span id="ps-tz-head">Time zone</span><input type="search" class="ps-tz-find" placeholder="Search by city" aria-label="Search time zones by city" spellcheck="false" autocomplete="off"><select class="ps-tz" aria-labelledby="ps-tz-head"><option value=""${zone ? '' : ' selected'}>Not set (Central European Time)</option>${lists}</select></div>`;
}

// Typing in the search box keeps the zones whose city or name holds it, and picks the first when the pick is hidden.
export function bindZoneRow(host) {
  const find = host.querySelector('.ps-tz-find'), list = host.querySelector('.ps-tz');
  find?.addEventListener('input', () => {
    const q = find.value.trim().toLowerCase();
    for (const g of list.querySelectorAll('optgroup')) {
      let any = false;
      for (const o of g.children) { o.hidden = !!q && !o.dataset.find.includes(q); any ||= !o.hidden; }
      g.hidden = !any;
    }
    const shown = list.querySelector('optgroup option:not([hidden])');
    if (q && shown && (!list.value || list.selectedOptions[0]?.hidden)) list.value = shown.value;
  });
}
