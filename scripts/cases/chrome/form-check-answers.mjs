// scripts/cases/chrome/form-check-answers.mjs: a stepped form's Check your answers (form-check-step.js) lists each step's
// rows as its module comment says: choices joined, parts joined, no row for a field with neither label nor answer, no
// group for a step with no rows, 'Step n' for an untitled step, Not answered for an empty answer, and Change carrying
// the step and the field's place.
import { answerRows, checkStepHtml, CHECK_STEP_SCRIPT } from '../../../app/src/form-check-step.js';

export default ({ errors }) => {
  const groups = answerRows([
    { title: '', fields: [{ label: '', choices: [], parts: [''] }] },
    { title: '', fields: [
      { label: 'Colour', choices: ['Red', '', 'Blue'], parts: ['not read'] },
      { label: 'Name', choices: [], parts: ['Ada', '', 'Lovelace'] },
      { label: '', choices: [], parts: ['loose'] },
      { label: '', choices: [], parts: [''] },
      { label: 'Email', choices: [], parts: [] },
    ] },
    { title: 'About you', fields: [{ label: 'Note', parts: ['<b>bold</b>'] }] },
  ]);
  const want = [
    { step: 'Step 2', at: 1, rows: [['Colour', 'Red, Blue', 0], ['Name', 'Ada Lovelace', 1], ['Field', 'loose', 2], ['Email', '', 4]] },
    { step: 'About you', at: 2, rows: [['Note', '<b>bold</b>', 0]] },
  ];
  if (JSON.stringify(groups) !== JSON.stringify(want)) errors.push(`form check answers: answerRows gave ${JSON.stringify(groups)}, want ${JSON.stringify(want)}`);
  if (answerRows().length !== 0) errors.push('form check answers: answerRows of nothing is not an empty list');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const html = checkStepHtml(groups, esc);
  const has = (s, what) => { if (!html.includes(s)) errors.push(`form check answers: checkStepHtml lacks ${what} (${s})`); };
  has('<h3 class="form-check-title" tabindex="-1">Check your answers</h3>', 'the title');
  has('<h4 class="form-check-step-title">Step 2</h4>', "the untitled step's name");
  has('<dd class="form-check-value">&lt;b&gt;bold&lt;/b&gt;</dd>', 'the escaped answer');
  if (html.includes('<b>bold')) errors.push('form check answers: checkStepHtml let <b> through unescaped');
  has('<dt>Email</dt><dd class="form-check-value"><span class="form-check-none">Not answered</span></dd>', 'Not answered for an empty answer');
  has('data-step="1" data-item="4" aria-label="Change Email">Change</button>', "Email's Change with its step and place");
  has('data-step="2" data-item="0" aria-label="Change Note">Change</button>', "Note's Change in the third step");
  if ((html.match(/class="form-check-change"/g) || []).length !== 5) errors.push('form check answers: checkStepHtml does not draw one Change per row (5)');

  try { new Function(CHECK_STEP_SCRIPT); } catch (e) { errors.push(`form check answers: CHECK_STEP_SCRIPT does not parse: ${e.message}`); }
};
