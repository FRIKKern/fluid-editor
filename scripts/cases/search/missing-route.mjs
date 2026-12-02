// scripts/cases/search/missing-route.mjs: Export Site's single file's Page Not Found reads the #/address typed (missing-route.js; ours).
import { routeName } from '../../../app/src/missing-route.js';
import { missingSearchHtml } from '../../../app/src/missing-search.js';

export default ({ query }) => {
  for (const [hash, want] of [['#/abuot', 'abuot'], ['#/opening-hours', 'opening hours'], ['#/12', ''], ['', ''], ['#page', '']]) {
    query(routeName(hash) === want, `routeName(${JSON.stringify(hash)}) is ${JSON.stringify(want)}, got ${JSON.stringify(routeName(hash))}`);
  }
  const pages = [{ name: null, title: 'Home' }, { name: 'about', title: 'About' }];
  const on = missingSearchHtml('', pages, false, { routes: true }), off = missingSearchHtml('', pages, false);
  query(on.includes('href="#/about"') && on.includes('href="#/"') && on.includes('bindMissingRoute'), "missingSearchHtml with routes holds '#/about' and '#/' links and the route handler");
  query(!off.includes('#/') && !off.includes('bindMissingRoute') && !off.includes('<script'), 'missingSearchHtml without routes holds neither');
  query(!/on(input|submit)="[^"]*[<>]/.test(on), 'with routes the box handlers hold no raw < or > (the email guard)');
  const body = /<script>([\s\S]*)<\/script>/.exec(on)?.[1] || '';
  let parses = false;
  try { new Function(body); parses = true; } catch {}
  query(parses && !body.includes('</'), 'the route script parses and closes no tag');
};
