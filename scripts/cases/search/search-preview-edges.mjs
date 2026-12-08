import { SEARCH_PREVIEW_SCRIPT } from '../../../app/src/search-preview.js';

const element = () => ({
  children: [],
  setAttribute() {},
  addEventListener() {},
  appendChild(child) { this.children.push(child); },
  append(...children) { this.children.push(...children); },
});

export default ({ query }) => {
  const handlers = {}, input = { ...element(), value: 'match', matches: () => true };
  const text = '😀'.repeat(20) + 'amatch' + 'a' + '😀'.repeat(20);
  const previous = { contains: () => false, compareDocumentPosition: () => 4, textContent: 'Previous heading' };
  const heading = { contains: () => true, textContent: 'Current heading' };
  const section = { querySelectorAll: () => [previous, heading] };
  const node = { nodeValue: text, parentElement: { closest: () => section } };
  const doc = {
    defaultView: { Node: { DOCUMENT_POSITION_FOLLOWING: 4 }, __searchFind: { matches: () => [{ node, at: 41, length: 5 }] } },
    createElement: element,
    addEventListener(type, handler) { handlers[type] = handler; },
  };
  let list;
  input.after = (node) => { list = node; };
  new Function('document', SEARCH_PREVIEW_SCRIPT)(doc);
  handlers.input({ target: input });
  const [snippet, place] = list.children[0].children;
  const [before, bold, after] = snippet.children;
  query(before.isWellFormed() && after.isWellFormed() && bold.textContent === 'match', 'Quick preview does not cut a surrogate pair at either edge of the snippet');
  query(place.textContent === 'Current heading', 'A match inside a heading uses that heading as its location');
};
