// animation names: a row's own name in place of its trigger's (anim-name.js), one undo step per change, empty goes back.
import { newAnimation } from '../../../app/src/animations.js';
import { rowName, setRowName, nameBoxHtml } from '../../../app/src/anim-name.js';

export default function ({ is }) {
  const row = newAnimation('hover');
  is("animation names: rowName(newAnimation('hover')) is 'On Hover'", rowName(row) === 'On Hover');
  is("animation names: setRowName(row, 'Logo spin') is 'Renamed animation'", setRowName(row, 'Logo spin') === 'Renamed animation');
  is("animation names: rowName(row) is then 'Logo spin'", rowName(row) === 'Logo spin');
  is("animation names: setRowName(row, 'Logo spin') again is null", setRowName(row, 'Logo spin') === null);
  const box = nameBoxHtml(row);
  is('animation names: nameBoxHtml(row) holds an input whose value is the name', box.startsWith('<input') && box.includes('value="Logo spin"'));
  is("animation names: setRowName(row, '  ') gives the trigger name back", setRowName(row, '  ') === 'Renamed animation' && rowName(row) === 'On Hover' && !('name' in row));
  is('animation names: a name with quotes is escaped in the box', nameBoxHtml({ trigger: 'loop', name: 'A "b" <c>' }).includes('value="A &quot;b&quot; &lt;c&gt;"'));
}
