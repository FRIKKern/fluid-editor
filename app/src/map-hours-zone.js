// A published Map card's hours read at the place's clock (ours): the site's time zone from Page Settings
// (siteStyles.timeZone, form-timezone.js) rather than the visitor's. Self-contained, as map-hours.js puts both into the
// published page's script as text.

// The weekday (Monday 0) and minutes from midnight at the time in the zone; the given clock with no zone or one Intl
// does not know.
export function clockIn(zone, at = new Date()) {
  if (zone) {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(at).map((x) => [x.type, x.value]));
      const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday);
      if (day >= 0) return { day, minutes: (+p.hour % 24) * 60 + (+p.minute || 0) };
    } catch { /* a zone Intl does not know: the given clock */ }
  }
  return { day: (at.getDay() + 6) % 7, minutes: at.getHours() * 60 + at.getMinutes() };
}

// ' (Oslo time)' after the line when the visitor's zone is not the place's; '' otherwise.
export function zoneTag(zone, visitorZone) {
  return zone && visitorZone && zone !== visitorZone ? ` (${String(zone).split('/').pop().replace(/_/g, ' ')} time)` : '';
}
