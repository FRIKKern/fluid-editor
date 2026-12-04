// scripts/cases/chrome/form-limit-say.mjs: a form field's Character Limit status line (form-limit.js) speaks when the
// count crosses to 20 or fewer left, even when a paste jumps past 20, and once at the limit.
import { bindFormLimit } from '../../../app/src/form-limit.js';

export default ({ errors }) => {
  let handler = null;
  const doc = { defaultView: {}, addEventListener: (type, fn) => { if (type === 'input') handler = fn; } };
  bindFormLimit(doc);
  if (!handler) { errors.push('form limit: bindFormLimit added no input listener'); return; }
  const say = { dataset: {}, textContent: '' };
  const count = { dataset: { limit: '50' }, textContent: '0 / 50', nextElementSibling: say };
  const item = { querySelector: (sel) => (sel === ':scope > .form-count' ? count : null) };
  const field = { value: '', matches: () => true, closest: (sel) => (sel === '.form-item' ? item : null) };
  const type = (n, type = 'input') => { field.value = 'x'.repeat(n); handler({ type, target: field }); return say.textContent; };

  if (type(20) !== '') errors.push(`form limit: 30 left said '${say.textContent}', want nothing`);
  if (type(45) !== '5 characters left') errors.push(`form limit: a paste from 30 left to 5 left said '${say.textContent}', want '5 characters left'`);
  if (type(50) !== 'Character limit reached') errors.push(`form limit: 0 left said '${say.textContent}', want 'Character limit reached'`);
  say.textContent = '';
  if (type(50, 'change') !== '') errors.push('form limit: the same count, seen again, was said twice');
  type(10);
  if (type(30) !== '20 characters left') errors.push(`form limit: 40 left to 20 left said '${say.textContent}', want '20 characters left'`);
  if (count.textContent !== '30 / 50') errors.push(`form limit: the visible count reads '${count.textContent}', want '30 / 50'`);
  say.textContent = '';
  if (type(35) !== '') errors.push(`form limit: 20 left to 15 left said '${say.textContent}', want nothing (already said)`);
};
