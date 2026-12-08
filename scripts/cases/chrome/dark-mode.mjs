// scripts/cases/chrome/dark-mode.mjs: Site Styles > Dark Mode (ss-dark-mode.js) in plain Node. Off writes no keys and
// no script; Follow visitor maps each light theme to its dark one, a user map beats the default, a theme mapped to
// nothing stays, Light 1's '' attribute gets the same key; the script parses; bindDarkMode on a stub page switches
// data-section-theme to dark and back, and the footer switch beats the system.
import { darkKeys, darkTheme, darkModeScript, bindDarkMode, FOLLOW } from '../../../app/src/ss-dark-mode.js';

// A stub page: sections are plain attribute bags; only what bindDarkMode reads is here.
function stubPage({ matches, themes }) {
  const el = (attrs = {}) => {
    const a = new Map(Object.entries(attrs));
    return {
      getAttribute: (k) => (a.has(k) ? a.get(k) : null), setAttribute: (k, v) => a.set(k, String(v)), removeAttribute: (k) => a.delete(k),
      toggleAttribute: (k, on) => (on ? a.set(k, '') : a.delete(k)), hasAttribute: (k) => a.has(k),
      style: {}, querySelectorAll: () => [], append() {}, remove() {},
    };
  };
  const sections = themes.map((t) => el({ 'data-section-theme': t }));
  const store = new Map(), listeners = {};
  const win = {
    matchMedia: () => ({ matches, addEventListener() {} }),
    sessionStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) },
    MutationObserver: class { observe() {} },
  };
  const doc = {
    defaultView: win, documentElement: el(), body: el(),
    querySelectorAll: (s) => (s === '[data-section-theme]' ? sections : []),
    querySelector: () => null, getElementById: () => null, createElement: () => el(),
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  const click = (scheme) => listeners.click({ target: { closest: () => ({ dataset: { feScheme: scheme } }) } });
  return { doc, sections, click, themes: () => sections.map((s) => s.getAttribute('data-section-theme')) };
}

export default ({ errors }) => {
  const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) errors.push(`dark-mode: ${what}: got ${g}, want ${w}`); };
  const on = (map) => ({ darkMode: { follow: FOLLOW, ...(map ? { map } : {}) } });

  is('darkKeys is null when Off', darkKeys({ darkMode: { follow: 'Off' } }), null);
  is('darkKeys is null with no styles', darkKeys(undefined), null);
  is('darkModeScript is empty when Off', darkModeScript({}), '');

  const keys = darkKeys(on());
  is('default map: Lightest 1 to Darkest 1', keys?.white, 'black');
  is('default map: Lightest 2 to Darkest 2', keys?.['white-bold'], 'black-bold');
  is('default map: Light 1 to Dark 1', keys?.light, 'dark');
  is('default map: Light 2 to Dark 2', keys?.['light-bold'], 'dark-bold');
  is("Light 1's '' attribute gets the same key", keys?.[''], 'dark');
  is('a theme the map leaves out stays (Bright 1)', keys?.['bright-inverse'], undefined);
  is('a user map beats the default', darkKeys(on({ 'Lightest 1': 'Dark 2' }))?.white, 'dark-bold');
  is("darkTheme('Light 1', {'Light 1': 'Nope'}) stays", darkTheme('Light 1', { 'Light 1': 'Nope' }), 'Light 1');
  is('a theme mapped to nothing has no key', darkKeys(on({ 'Light 1': 'Nope' }))?.light, undefined);
  is("and then '' has none either", darkKeys(on({ 'Light 1': 'Nope' }))?.[''], undefined);
  is('an inherited property is not a dark theme', darkTheme('Light 1', { 'Light 1': 'constructor' }), 'Light 1');
  is('an array cannot stand for a theme name', darkTheme('Light 1', { 'Light 1': ['Dark 1'] }), 'Light 1');

  const script = darkModeScript(on());
  is('darkModeScript is written when on', script.length > 0, true);
  try { new Function(script); } catch (e) { errors.push(`dark-mode: darkModeScript does not parse: ${e.message}`); }
  is('the script carries the keys', script.includes(JSON.stringify(keys)), true);

  // The system asks for dark: each mapped section takes its dark theme, an unmapped one stays.
  const p = stubPage({ matches: true, themes: ['white', '', 'bright'] });
  bindDarkMode(p.doc, keys);
  is('system dark sets the dark themes', p.themes(), ['black', 'dark', 'bright']);
  is('the page is marked dark', p.doc.documentElement.hasAttribute('data-fe-dark'), true);
  bindDarkMode(p.doc, keys, { force: 'light' });
  is("force:'light' puts the light themes back", p.themes(), ['white', '', 'bright']);
  is('and the dark mark goes', p.doc.documentElement.hasAttribute('data-fe-dark'), false);
  is('no dark bookkeeping is left', p.sections[0].getAttribute('data-dark-set'), null);
  bindDarkMode(p.doc, null, { force: 'dark' });
  is('keys null keeps light even when forced dark', p.themes(), ['white', '', 'bright']);

  // The footer switch beats the system, both ways.
  const s = stubPage({ matches: true, themes: ['light-bold'] });
  bindDarkMode(s.doc, keys, { toggle: true });
  is('toggle on, system dark', s.themes(), ['dark-bold']);
  s.click('light');
  is('the footer Light beats a dark system', s.themes(), ['light-bold']);
  s.click('dark');
  is('the footer Dark switches back', s.themes(), ['dark-bold']);
  const unknown = stubPage({ matches: true, themes: ['constructor', 'toString', 'custom'] });
  bindDarkMode(unknown.doc, keys);
  is('unmapped attributes stay as they are', unknown.themes(), ['constructor', 'toString', 'custom']);
  const l = stubPage({ matches: false, themes: ['white'] });
  bindDarkMode(l.doc, keys, { toggle: true });
  is('system light stays light', l.themes(), ['white']);
  l.click('dark');
  is('the footer Dark beats a light system', l.themes(), ['black']);
};
