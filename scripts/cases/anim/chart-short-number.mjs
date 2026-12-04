// Chart numbers under 1,000 (chart-numbers.js shortNumber): a sum such as a donut's total reads without a float tail,
// 0.1 + 0.2 is 0.3 in the hole (pie-center.js centerMarks), and whole numbers and the shortened 1,000 and up read as before.
import { shortNumber } from '../../../app/src/chart-numbers.js';
import { centerMarks } from '../../../app/src/pie-center.js';

export default function chartShortNumber({ is }) {
  is(`Chart short number: shortNumber(0.1 + 0.2) is 0.3 (${shortNumber(0.1 + 0.2)})`, shortNumber(0.1 + 0.2) === '0.3');
  is(`Chart short number: shortNumber(550) is 550 (${shortNumber(550)})`, shortNumber(550) === '550');
  is(`Chart short number: shortNumber(2.75) is 2.75 (${shortNumber(2.75)})`, shortNumber(2.75) === '2.75');
  is(`Chart short number: shortNumber(2500) is 2.5K (${shortNumber(2500)})`, shortNumber(2500) === '2.5K');
  const html = centerMarks({ type: 'Pie Chart', hole: 0.5 }, [0.1, 0.2]);
  is(`Chart short number: a donut of 0.1 and 0.2 writes 0.3 in its middle (${html})`, html.includes('>0.3<') && !html.includes('0000000'));
}
