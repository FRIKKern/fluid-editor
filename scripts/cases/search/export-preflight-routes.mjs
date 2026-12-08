import { exportProblems } from '../../../app/src/export-check.js';

export default async ({ query }) => {
  const section = (id, blocks, anchor) => ({ id, blocks, anchor });
  const button = (id, href) => ({ id, href, type: 'button' });
  const page = (name, sections) => ({ name, model: { sections } });
  const read = async () => null;
  const site = [
    page(null, [section('start', [button('root', '/#start'), button('home', '/home#house'), button('tea', '/about#café')], 'start')]),
    page('home', [section('home', [], 'house')]),
    page('about', [section('about', [{ id: 'tea', type: 'text', html: '<p id="caf&#xE9;">Tea</p>' }], 'team')]),
  ];
  const linked = await exportProblems(site, read);
  query(!linked.length, 'Export preflight distinguishes the root and /home, and reads escaped anchor IDs');
  const duplicate = await exportProblems([
    page('about', [section('first', [button('first-bad', '/missing')])]),
    page('about', [section('second', [button('second-bad', '/missing')])]),
  ], read, ['about', 'about']);
  query(duplicate.map((row) => row.bid).join(',') === 'first-bad,second-bad', 'Export preflight checks both pages that share a route, once each');
  let malformed;
  try {
    malformed = await exportProblems([null, page('empty', {}), page('partial', [null, section('valid', [null, button('bad', '/missing')])])], read);
  } catch {}
  query(malformed?.map((row) => row.bid).join(',') === 'bad', 'Export preflight reaches valid blocks after malformed pages, sections and blocks');
};
