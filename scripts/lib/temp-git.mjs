// For case files that run a script in a throwaway git repo. Inside a git hook GIT_DIR and GIT_INDEX_FILE name the real
// repo, and GitHub Actions sets a job summary file: clean() is the env with neither. git(cwd, ...args) runs git there with
// a fixed author, no signing and no hooks, and throws on failure. Spawn scripts with process.execPath, the Node running
// this check, never 'node' by name.
import { spawnSync } from 'node:child_process';

export const clean = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'GITHUB_STEP_SUMMARY'));
export const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd, env: clean(), encoding: 'utf8' });
  if (r.status) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
