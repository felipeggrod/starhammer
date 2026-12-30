// Puts the built demo on the gh-pages branch, which GitHub Pages serves.
// Run it with: npm run deploy
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const here = import.meta.dirname;
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const setting = name => git(here, 'config', name);
const dir = mkdtempSync(join(tmpdir(), 'starhammer-pages-'));
try {
  cpSync(join(here, 'dist'), dir, { recursive: true });
  writeFileSync(join(dir, '.nojekyll'), '');
  git(dir, 'init', '-q', '-b', 'gh-pages');
  git(dir, 'add', '-A');
  git(dir, '-c', `user.name=${setting('user.name')}`, '-c', `user.email=${setting('user.email')}`, 'commit', '-q', '-m', `Publish demo from ${git(here, 'rev-parse', '--short', 'HEAD')}`);
  // The branch only ever holds the latest build, so it is replaced each time.
  git(dir, 'push', '-q', '--force', setting('remote.origin.url'), 'gh-pages');
  console.log('Published. The page updates in a minute or two.');
} catch (e) {
  // Remote addresses can contain a token, so never print them.
  console.error(String(e.stderr || 'Publishing failed.').replace(/\/\/[^@/\s]*@/g, '//'));
  process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
