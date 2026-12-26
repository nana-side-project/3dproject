// The code as it was at a commit, checked out beside with this directory's own measure copied over it, for as long as f takes.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
export const shaOf = (rev = 'origin/main') => git('rev-parse', '--verify', `${rev}^{commit}`);
export async function withBase<T>(sha: string, f: (tree: string) => Promise<T>): Promise<T> {
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'life-guard-'));
  try {
    git('worktree', 'add', '--detach', '--force', tree, sha);
    fs.cpSync(here, path.join(tree, 'tools/lab/life-guard'), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tree, 'node_modules'));
    return await f(tree);
  } finally { git('worktree', 'remove', '--force', tree); }
}
