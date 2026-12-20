// Run with two trusted local Git revisions, e.g. node scripts/profile-layers-picked.mjs origin/main HEAD.
// No checkout or browser. Report both margins, only gate the candidate on the existing 10x bar.
// This measures layerRows with the case's stand-ins, not DOM work or end-to-end frame time.
import { execFileSync } from 'node:child_process';
import { profileLayers } from './cases/chrome/layers-picked-linear.mjs';

const git = (...args) => execFileSync('git', args, { cwd: new URL('../', import.meta.url), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
if (process.argv.length > 4) throw new Error('usage: node scripts/profile-layers-picked.mjs [base [head]]');
const [base = 'origin/main', head = 'HEAD'] = process.argv.slice(2);
const revisions = [];
for (const ref of [base, head]) {
  const sha = git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
  const read = file => git('show', `${sha}:app/src/${file}`);
  const group = read('group-has.js');
  const helpers = await import(`data:text/javascript,${encodeURIComponent(group)}#${sha}`);
  revisions.push({ ref, sha, editor: read('editor.js'), group, helpers });
}
const [a, b] = revisions;
if (a.sha === b.sha) throw new Error('choose two distinct revisions');
if (a.editor === b.editor && a.group === b.group) console.log('Identical editor and group sources: noise control only.');
const results = profileLayers(revisions);
results.forEach(({ report }, i) => console.log(`${revisions[i].ref} (${revisions[i].sha.slice(0, 12)}) ${report}`));
if (!results[1].ok) process.exitCode = 1;
