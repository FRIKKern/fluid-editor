// scripts/cases/search/inline-marks-more.mjs: ==words== and `words` typed in a Text (inline-marks-more.js; ours, not read).
import { moreMark } from '../../../app/src/inline-marks-more.js';
import { inlineMark } from '../../../app/src/text-inlinemark.js';

export default ({ query }) => {
  for (const [before, want] of [
    ['see ==this==', { kind: 'highlight', words: 'this' }],
    ['run `npm i`', { kind: 'code', words: 'npm i' }],
    ['(==two words==', { kind: 'highlight', words: 'two words' }],
    ['a == b ==', null],
    ['==  x==', null],
    ['x==y==', null],
    ['it costs a ` b`', null],
    ['see ==this=', null],
  ]) {
    const got = moreMark(before);
    query(JSON.stringify(got) === JSON.stringify(want), `moreMark(${JSON.stringify(before)}): want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  const bold = inlineMark('**bold**');
  query(bold?.name === 'bold' && bold.words === 'bold', `inlineMark('**bold**') still Bold: got ${JSON.stringify(bold)}`);
  query(inlineMark('see ==this==') === null, `inlineMark('see ==this==') is not a ** mark: got ${JSON.stringify(inlineMark('see ==this=='))}`);
};
