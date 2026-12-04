// scripts/cases/search/md-raw-live.mjs: raw HTML in Markdown cannot make a live region (markdown.js KEPT_ATTR role and
// keptValue; ours). With role=alert or aria-live a screen reader reads the writer's words out as if the editor or the
// page announced them, on load and on every redraw. Plain roles and aria labels stay.
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ query }) => {
  const role = (html) => / role="/.test(html);
  const alert = markdownHtml('<div role="alert">x</div>');
  query(!role(alert) && />x<\/div>/.test(alert), `<div role="alert"> loses its role and keeps its words, got ${alert}`);
  for (const r of ['status', 'STATUS', ' alert ', 'log', 'marquee', 'timer', 'alertdialog']) {
    const html = markdownHtml(`<span role="${r}">x</span>`);
    query(!role(html), `raw role="${r}" is dropped, got ${html}`);
  }
  for (const a of ['aria-live="assertive"', 'aria-live="polite"', 'aria-atomic="true"', 'aria-relevant="all"', 'aria-busy="false"']) {
    const html = markdownHtml(`<div ${a}>x</div>`);
    query(!/ aria-(?:live|atomic|relevant|busy)=/.test(html), `raw ${a} is dropped, got ${html}`);
  }
  const kept = markdownHtml('<span role="note" aria-label="Note" aria-describedby="n1">n</span>');
  query(/ role="note"/.test(kept) && / aria-label="Note"/.test(kept) && / aria-describedby="n1"/.test(kept), `role="note" and aria labels stay, got ${kept}`);
  for (const r of ['logo', 'statusbar', 'timeline', 'region']) {
    const html = markdownHtml(`<span role="${r}">x</span>`);
    query(html.includes(` role="${r}"`), `a role that only starts like a live one (${r}) stays, got ${html}`);
  }
};
