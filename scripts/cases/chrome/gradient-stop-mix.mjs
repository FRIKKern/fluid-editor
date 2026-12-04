// scripts/cases/chrome/gradient-stop-mix.mjs: Add stop puts a third Shape gradient stop halfway, its colour between the two
// (shape-gradient-stops.js mix). The colour popup writes rgba() for a see-through colour, so the middle keeps its alpha;
// short hex like #fff is read too.
import { addStop } from '../../../app/src/shape-gradient-stops.js';

export default function ({ errors }) {
  const middle = (a, b) => addStop({ stops: [a, b], angle: 90, type: 'linear' }).stops[1];
  const cases = [
    ['rgba(0, 0, 0, 0.2)', 'rgba(255, 255, 255, 0.2)', 'rgba(128, 128, 128, 0.2)'],
    ['rgba(0, 0, 0, 0.2)', 'rgba(255, 255, 255, 0.6)', 'rgba(128, 128, 128, 0.4)'],
    ['#000', '#fff', 'rgb(128, 128, 128)'],
    ['rgb(0, 0, 0)', 'rgb(255, 255, 255)', 'rgb(128, 128, 128)'],
    ['#000000', 'rgba(255, 255, 255, 0)', 'rgba(128, 128, 128, 0.5)'],
  ];
  for (const [a, b, want] of cases) {
    const got = middle(a, b);
    if (got !== want) errors.push(`gradient-stop-mix: Add stop between ${a} and ${b} gives ${got}, wanted ${want}`);
  }
}
