import { hexOf } from '../../../app/src/color-math.js';
import { paletteFromText, pickScreenColor, fromColor } from '../../../app/src/site-palette.js';

export default async ({ query }) => {
  for (const [text, want] of [
    ['#fff8 #00000000', '#FFFFFF,#000000'],
    ['#1234 #FEDCBA98', '#FEDCBA,#112233'],
    ['rgb(100% 50% 0% / .5) #000', '#FF8000,#000000'],
    ['rgba(100%, 50%, 0%, 25%) #000', '#FF8000,#000000'],
    ['rgb(-5 2.6e2 +127.5) #000', '#00FF80,#000000'],
    ['hsl(-.5turn 150% 50% / 25%) #000', '#00FFFF,#000000'],
    ['hsla(200grad, 100%, 50%, 1) #000', '#00FFFF,#000000'],
    ['hsl(3.141592653589793rad 100% 50%) #000', '#00FFFF,#000000'],
    ['https://coolors.co/fedcba-112233', '#FEDCBA,#112233'],
    ['white, tomato, navy', '#FFFFFF,#000080,#FF6347'],
  ]) {
    const got = Object.values(paletteFromText(text) || {}).map(hexOf).join();
    query(got === want, `${text} gives ${want}, got ${got}`);
  }
  for (const text of [
    'rgb(255, 0, 0junk) #fff', 'rgb(255, 0, 0, nope) #fff', 'rgb(255, 0, 0, 1, 2) #fff',
    'rgb(255, 0%, 0) #fff', 'rgb(255 0 0 /) #fff', 'rgb(1e999 0 0) #fff',
    'rgb(NaN 0 0) #fff', 'hsl(180 100 50%) #fff', '#abcd123 #fff',
  ]) query(paletteFromText(text) === null, `${text} contains only one valid colour`);

  query(fromColor('-765,100%,50%', 0).lightAccent === '315,40%,94%', 'From Color wraps hues below a negative turn');

  const previous = globalThis.EyeDropper;
  try {
    for (const [sRGBHex, want] of [['#1234', '17,34,51'], ['rgb(255, 0, 0junk)', undefined]]) {
      globalThis.EyeDropper = class { async open() { return { sRGBHex }; } };
      query((await pickScreenColor())?.join() === want, `eyedropper validates ${sRGBHex} as a complete colour`);
    }
  } finally {
    if (previous === undefined) delete globalThis.EyeDropper;
    else globalThis.EyeDropper = previous;
  }
};
