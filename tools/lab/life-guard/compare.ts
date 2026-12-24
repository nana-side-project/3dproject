// Does this change of look leave the residents' lives exactly as they were? Lives the same hours on the code as it was
// (a commit, checked out beside) and on the code as it stands here (uncommitted changes and all), and compares:
//   1 a new island's first minute (tools/lab/firewood-fixture.ts, as before)
//   2 an island well on: house, pots, pier, field, kiln, lamp (fingerprint.ts here)
// Usage: node --import tsx tools/lab/life-guard/compare.ts [BASE]      (BASE: origin/main)
//   The base's result is kept in check-results/life-guard/, so only the first comparison lives both.
// Ends with 1 when they part, and says in which minute and who was where.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parting } from './life';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..'), out = path.join(root, 'check-results/life-guard');
const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const sha = git('rev-parse', '--verify', `${process.argv[2] ?? 'origin/main'}^{commit}`);
// (the same measure on both sides: this directory's, copied over the base's)
const measure = createHash('sha256'); for (const f of ['fingerprint.ts', 'life.ts', 'node-world.ts', 'start.json.gz']) measure.update(fs.readFileSync(path.join(here, f)));
const key = `${sha.slice(0, 12)}-${measure.digest('hex').slice(0, 8)}-node${process.versions.node}`, kept = path.join(out, `base-${key}`), now = path.join(out, 'now');

const node = (cwd: string, ...a: string[]) => new Promise<void>((ok, no) => {
  const p = spawn(process.execPath, ['--import', 'tsx', '--import', './scripts/node-assets.mjs', ...a], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }); let said = '';
  p.stdout.on('data', (d) => { said += d; }); p.stderr.on('data', (d) => { said += d; });
  p.on('exit', (c) => (c === 0 ? ok() : no(Error(`${a[0]} in ${cwd} ended with ${c}\n${said.slice(-3000)}`))));
});
const both = async (cwd: string, to: string) => {
  fs.rmSync(to, { recursive: true, force: true }); const tmp = to + '.part'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  await Promise.all([node(cwd, 'tools/lab/life-guard/fingerprint.ts', path.join(tmp, 'life.json')), node(cwd, 'tools/lab/firewood-fixture.ts', path.join(tmp, 'new'))]);
  fs.renameSync(tmp, to);
};
if (!fs.existsSync(kept)) {
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'life-guard-')); console.log(`living on ${sha.slice(0, 9)} (kept for next time) …`);
  try {
    git('worktree', 'add', '--detach', '--force', tree, sha);
    fs.cpSync(here, path.join(tree, 'tools/lab/life-guard'), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tree, 'node_modules'));
    await both(tree, kept);
  } finally { git('worktree', 'remove', '--force', tree); }
}
console.log('living on the code as it stands here …');
await both(root, now);
const read = (d: string, f: string) => fs.readFileSync(path.join(d, f), 'utf8');
let bad = 0;
const a0 = read(kept, 'new/fingerprint.json'), b0 = read(now, 'new/fingerprint.json');
if (a0 !== b0) { bad++; const x = JSON.parse(a0), y = JSON.parse(b0); console.log(`FAIL new island: ${Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).join(', ')} differ (build draws ${x.buildRandom.draws} / ${y.buildRandom.draws})`); } else console.log('ok   new island, 60 s: the same to the byte');
const p = parting(JSON.parse(read(kept, 'life.json')), JSON.parse(read(now, 'life.json')), 'before', 'now');
if (p) { bad++; console.log(`FAIL island well on: ${p}`); } else console.log('ok   island well on, 5.5 h: residents, world and save the same');
console.log(bad ? 'FAIL: this change alters the residents\' lives' : 'PASS'); process.exit(bad ? 1 : 0);
