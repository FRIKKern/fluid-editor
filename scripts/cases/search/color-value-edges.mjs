import { brightness, clampByte, contrast, hexOf, hexToRgb, hslToRgb, hsvToRgb, hueAria, mapAria, rgbToHex, rgbToHsl, rgbToHsv } from '../../../app/src/color-math.js';
import { colorFromText, namedHex } from '../../../app/src/color-names.js';
import { addRecentColor, recentColors, recentRowHtml } from '../../../app/src/color-recent.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default ({ query }) => {
  query(same(hslToRgb('0,150%,50%'), [255, 0, 0]), 'HSL saturation above 100% stays inside the RGB gamut');
  query(hexOf('240,100%,200%') === '#FFFFFF' && brightness('0,0%,-40%') === 0,
    'out-of-range lightness clips for hex and brightness');
  query(same(hslToRgb('bad,100%,50%'), [255, 0, 0]) && same(hslToRgb('120'), [0, 0, 0]),
    'missing and nonnumeric HSL components produce finite bytes');
  query(same(hsvToRgb(-60, 1, 1), [255, 0, 255]) && same(hsvToRgb(420, 2, 1.5), [255, 255, 0]),
    'HSV wraps hue and clamps saturation and brightness');
  query(same(hsvToRgb(NaN, NaN, 1), [255, 255, 255]), 'nonfinite HSV input cannot create a NaN color');
  query(rgbToHex([NaN, 127.5, 300, 0.5]) === '#0080FF' && clampByte(NaN) === 0,
    'RGB hex formatting rounds, clamps and emits exactly three channels');
  query(rgbToHsl([-12, 300, NaN]) === '120,100%,50%' && same(rgbToHsv([-12, 300, NaN]), [120, 1, 1]),
    'HSL and HSV both interpret out-of-range RGB channels as clipped sRGB');
  query(rgbToHsl([255, 255, 254.99999999999997]) === '60,100%,100%',
    'an almost-white fractional RGB channel cannot produce infinite HSL saturation');
  const white = '0,0%,100%', dark = '0,0%,-60%';
  query(contrast(white, dark) === 21 && contrast(dark, white) === 21,
    'contrast for clipped lightness stays symmetric and within the WCAG scale');
  query(mapAria(1.5, NaN).includes('Saturation 100%, Brightness 0%') && hueAria(Infinity).includes('aria-valuenow="360"'),
    'slider accessibility values stay within the advertised bounds');

  query(namedHex(['navy']) === null && colorFromText(['#123']) === null && hexToRgb(['#123456']) === null,
    'color lookups reject arrays that only become a valid color through string coercion');
  let malformed;
  try { malformed = colorFromText(Object.create(null)); } catch (error) { malformed = error; }
  query(malformed === null, 'color lookups treat an object without string methods as invalid input');

  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let stored = JSON.stringify(['#00aaFF', '#00AAFF', '#112233', 7, '#112233', '#445566', '#778899', '#ABCDEF', '#012345']);
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: () => stored, setItem: (_, value) => { stored = value; },
    } });
    query(same(recentColors(), ['#00AAFF', '#112233', '#445566', '#778899', '#ABCDEF', '#012345']),
      'recent colors normalize casing and remove duplicates before applying the six-color limit');
    addRecentColor(['#FF0000']);
    query(!JSON.parse(stored).includes('#FF0000'), 'recent colors ignore picks that are not strings');
    addRecentColor(' #112233 ');
    query(same(JSON.parse(stored), ['#112233', '#00AAFF', '#445566', '#778899', '#ABCDEF', '#012345']),
      'picking a recent color moves it to the front and repairs the stored list');
    const row = recentRowHtml('sample', ['#00aaff', '#00AAFF', '#112233', 'bad']);
    query(same([...row.matchAll(/data-recent-color="([^"]+)"/g)].map((m) => m[1]), ['#00AAFF', '#112233']),
      'a recent swatch row renders only valid, distinct colors');
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved); else delete globalThis.localStorage;
  }
};
