// scripts/cases/search/code-file-name.mjs: a code fence's Download file name is a safe file name (code-download.js
// codeFileName; ours). A writer's ```js app.js keeps app.js, but a program, a script for another shell, a reserved device
// name, a hidden or dash-led name or an overlong one falls back to code.<ending>.
import { codeFileName, extOfMode } from '../../../app/src/code-download.js';

export default ({ query }) => {
  const is = (args, want) => {
    const got = codeFileName(args, extOfMode);
    query(got === want, `codeFileName(${JSON.stringify(args)}) is ${want}, got ${got}`);
  };
  // A code ending the writer named stays.
  is({ file: 'app.js' }, 'app.js');
  is({ lang: 'js', file: 'app.js' }, 'app.js');
  is({ lang: 'python', file: 'my_script-2.py' }, 'my_script-2.py');
  is({ file: 'notes.txt' }, 'notes.txt');
  is({ file: 'Main.Java' }, 'Main.Java');
  is({ lang: 'app.js' }, 'app.js');
  // No program or foreign script: the language's ending, or txt.
  is({ file: 'setup.exe' }, 'code.txt');
  is({ lang: 'js', file: 'setup.exe' }, 'code.js');
  is({ lang: 'bash', file: 'run.bat' }, 'code.sh');
  is({ file: 'run.bat' }, 'code.txt');
  is({ file: 'a.cmd' }, 'code.txt');
  is({ file: 'x.ps1' }, 'code.txt');
  is({ lang: 'setup.exe' }, 'code.txt');
  // Reserved device names, whatever the case or the ending.
  is({ file: 'con.js' }, 'code.txt');
  is({ lang: 'js', file: 'CON.js' }, 'code.js');
  is({ lang: 'text', file: 'nul.txt' }, 'code.txt');
  is({ lang: 'python', file: 'com1.py' }, 'code.py');
  is({ file: 'lpt9.tar.md' }, 'code.txt');
  is({ file: 'aux.c' }, 'code.txt');
  is({ file: 'console.js' }, 'console.js');
  // Longer than 80 letters falls back; 80 stays.
  is({ lang: 'js', file: `${'a'.repeat(117)}.js` }, 'code.js');
  is({ file: `${'a'.repeat(77)}.js` }, `${'a'.repeat(77)}.js`);
  is({ file: `${'a'.repeat(78)}.js` }, 'code.txt');
  // No leading dot or dash, no trailing dots.
  is({ lang: 'python', file: '-x.py' }, 'code.py');
  is({ file: '.env.js' }, 'code.txt');
  is({ file: 'app.js.' }, 'code.txt');
  is({ file: 'app.js...' }, 'code.txt');
  // A language alone names the ending, as before.
  is({ lang: 'python' }, 'code.py');
  is({ lang: 'c++' }, 'code.cpp');
  is({ lang: '' }, 'code.txt');
  is({}, 'code.txt');
};
