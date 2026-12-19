// scripts/cases/chrome/embed-maps-regional.mjs: a Google Maps link copied from a regional Google site
// (www.google.co.uk/maps, google.no/maps, www.google.com.au/maps) plays in the Embed block as the same place on
// google.com does, instead of being marked invalid. The regional list is the one maps.google.<region> already uses
// (google.com/supported_domains); a lookalike host, a regional page that is not Maps, and a bad escape stay refused.
import { embedPlayer } from '../../../app/src/embed-players.js';

export default function embedMapsRegional({ errors }) {
  const say = (what, got) => errors.push(`embed maps regional: ${what}, got ${JSON.stringify(got)}`);
  const q = (place) => `https://maps.google.com/maps?q=${encodeURIComponent(place)}&output=embed`;
  for (const [url, place] of [
    ['https://www.google.com/maps/place/Big+Ben', 'Big Ben'],
    ['https://www.google.co.uk/maps/place/Big+Ben', 'Big Ben'],
    ['https://www.google.no/maps/place/Oslo+r%C3%A5dhus', 'Oslo rådhus'],
    ['https://google.de/maps/search/Brandenburger+Tor', 'Brandenburger Tor'],
    ['https://www.google.com.au/maps?q=Sydney+Opera+House', 'Sydney Opera House'],
    ['https://m.google.fr/maps/place/Tour+Eiffel/@48.85,2.29,17z', 'Tour Eiffel'],
    ['https://maps.google.co.uk/maps?q=Big+Ben', 'Big Ben'],
  ]) {
    const got = embedPlayer(url);
    if (got?.src !== q(place) || got.kind !== 'map' || got.height !== null) say(`${url} does not play as the map of ${place}`, got);
  }
  const embed = 'https://www.google.co.uk/maps/embed?pb=!1m18!1m12';
  if (embedPlayer(embed)?.src !== embed) say('a regional Maps embed link does not stay as it is', embedPlayer(embed));
  for (const url of [
    'https://www.google.co.uk/search?q=Big+Ben',
    'https://www.google.co.uk/maps',
    'https://google.co.uk.example.org/maps/place/Big+Ben',
    'https://www.google.example/maps/place/Big+Ben',
    'https://notgoogle.no/maps/place/Oslo',
    'https://www.google.no/maps/place/%ZZ',
  ]) {
    let got;
    try { got = embedPlayer(url); } catch { got = 'threw'; }
    if (got !== null) say(`${url} is not refused`, got);
  }
}
