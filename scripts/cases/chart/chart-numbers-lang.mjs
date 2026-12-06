// A published chart writes its numbers in the page's Language (chart-numbers.js, render.js chartHtml with pageLang): on a
// German page 1500 reads 1.500 in a bar's title, its Show Values label and the data table, 2.75 reads 2,75, and an axis
// tick under 1,000 takes the comma too (0,5). An English page reads 1,500, 1.5K and 2.75 as before.
import { fullNumber, shortNumber } from '../../../app/src/chart-numbers.js';
import { renderSection } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';

export default function chartNumbersLang({ is }) {
  is(`chart numbers lang: shortNumber(0.5, 'de') is 0,5 (${shortNumber(0.5, 'de')})`, shortNumber(0.5, 'de') === '0,5');
  is(`chart numbers lang: shortNumber(1500, 'de') is 1.500 (${shortNumber(1500, 'de')})`, shortNumber(1500, 'de') === '1.500');
  is(`chart numbers lang: fullNumber(1500000, 'de') is 1.500.000 (${fullNumber(1500000, 'de')})`, fullNumber(1500000, 'de') === '1.500.000');
  is(`chart numbers lang: shortNumber(0.5) is 0.5 and shortNumber(1500) 1.5K (${shortNumber(0.5)}, ${shortNumber(1500)})`, shortNumber(0.5) === '0.5' && shortNumber(1500) === '1.5K');
  const base = demoModel().sections[0], layout = base.blocks[0].layout;
  const block = { id: 'c', layout, type: 'shape', standin: 'chart', label: 'Chart', chartType: 'Bar Chart', chartValues: true, chartData: [['Label', 'Value'], ['A', '1500'], ['B', '2.75']] };
  const render = (lang) => renderSection({ ...base, blocks: [block] }, { sections: [], lang });
  const de = render('de'), en = render('en'), none = render(undefined);
  is('chart numbers lang: a German page\'s bar title reads A: 1.500', de.includes('<title>A: 1.500</title>'));
  is('chart numbers lang: a German page\'s Show Values label reads 1.500', /class="fe-chart-value" data-series="0"[^>]*>1\.500<\/text>/.test(de));
  is('chart numbers lang: a German page\'s data table reads 1.500 and 2,75', de.includes('<td>1.500</td>') && de.includes('<td>2,75</td>'));
  is('chart numbers lang: an English page reads 1,500, 1.5K and 2.75', en.includes('<title>A: 1,500</title>') && en.includes('>1.5K</text>') && en.includes('<td>2.75</td>'));
  is('chart numbers lang: a page with no Language set renders as an English one', none === en);
}
