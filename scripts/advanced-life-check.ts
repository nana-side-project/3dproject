// Headless check: the measure used for every change of look (tools/lab/life-guard) can be trusted. Two runs of the island
// well on in its life, in processes of their own, come out the same to the byte; and the saved start still opens with the
// late things a new island has not got — the house, the pots, the pier, the field, the kiln, the lamp — and lives on among them.
// Usage: npx tsx --import ./scripts/node-assets.mjs scripts/advanced-life-check.ts
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parting, type LifePrint } from '../tools/lab/life-guard/life';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'advanced-life-')), root = new URL('..', import.meta.url);
const one = (f: string) => new Promise<string>((ok, no) => { const p = spawn(process.execPath, ['--import', 'tsx', '--import', './scripts/node-assets.mjs', 'tools/lab/life-guard/fingerprint.ts', f], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }); p.on('exit', (c) => (c === 0 ? ok(fs.readFileSync(f, 'utf8')) : no(Error(`run ended with ${c}`)))); });
const [a, b] = await Promise.all([one(path.join(dir, 'a.json')), one(path.join(dir, 'b.json'))]);
fs.rmSync(dir, { recursive: true });
let bad = 0; const want = (what: string, ok: boolean, got = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${got ? ': ' + got : ''}`); };
const A: LifePrint = JSON.parse(a);
want('two runs are the same to the byte', a === b, a === b ? '' : parting(A, JSON.parse(b)) ?? 'only in what was touched');
const s: any = A.touched.state, kinds = new Set(Object.values(A.touched.tasks).flatMap((t) => Object.keys(t)));
want('the house and the hut stand', s.house >= 40 && s.hut >= 24, `${s.house}, ${s.hut}`);
want('the pier is built', s.pier === 'done' && s.deck === 8, `${s.pier}, ${s.deck} planks`);
want('the field is sown', s.plots.some((p: number) => p === 2), s.plots.join(' '));
want('cook pot, lamp dish, firing place and tar kiln stand', ['eq:cook_pot', 'eq:lamp_dish', 'eq:open_fire_pit', 'eq:tar_retort'].every((e) => s.equipment.includes(e)));
want('they live among them', ['fire', 'harvest', 'plant', 'craft', 'sail-work', 'husk-beat'].every((k) => kinds.has(k)), [...kinds].join(' '));
console.log(bad ? `FAIL (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
