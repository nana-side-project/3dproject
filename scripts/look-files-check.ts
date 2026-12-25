// The made models' files as the page expects them (public/models): every picture once under tex/ and named by the .glb in the
// one form src/render/model-file.ts takes, nothing there that no file names, and the manifest and the objects' own notes
// saying the sizes the files have. A model remade or merged in from another branch: node art/kit/manifest.mjs --manifest.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), PUB = path.join(root, 'public/models'), read = (f: string) => { const b = fs.readFileSync(f); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
const list = spawnSync(process.execPath, [path.join(root, 'art/kit/manifest.mjs'), '--list'], { encoding: 'utf8' }); assert.equal(list.status, 0, (list.stdout ?? '').split('\n').filter((l) => /FAIL/.test(l)).join('\n') + list.stderr);
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'manifest.json'), 'utf8')), files = fs.readdirSync(PUB).filter((f) => f.endsWith('.glb')), form = /const BESIDE = \/(.+)\/;/.exec(fs.readFileSync(path.join(root, 'src/render/model-file.ts'), 'utf8')); assert(form, 'the form model-file.ts takes');
const beside = new RegExp(form[1].replace(/\\\//g, '/')); let names = 0, once = 0;
for (const f of files) {
  const id = f.slice(0, -4), e = manifest[id], j = read(path.join(PUB, f)); assert(e, `${id} is not in the manifest`); assert.equal(e.bytes, fs.statSync(path.join(PUB, f)).size, `${id}: the size in the manifest`); assert.equal(e.file, `models/${f}`);
  assert.equal(!!e.own, JSON.parse(fs.readFileSync(path.join(root, 'art/objects', id, 'object.json'), 'utf8')).bank === false, `${id}: read by the bank or by its own code`);
  for (const m of j.images ?? []) { names++; assert(m.bufferView === undefined && beside.test(m.uri), `${id}: ${m.name}`); }
}
assert.deepEqual(Object.keys(manifest).filter((id) => !files.includes(id + '.glb')), [], 'in the manifest and not there');
const size = (d: string) => fs.readdirSync(d).reduce((a, f) => { const s = fs.statSync(path.join(d, f)); if (s.isFile()) { once++; return a + s.size; } return a; }, 0), glb = files.reduce((a, f) => a + fs.statSync(path.join(PUB, f)).size, 0), tex = size(path.join(PUB, 'tex'));
console.log(`look-files: ok. ${files.length} files, ${(glb / 1e6).toFixed(1)} MB, name ${names} pictures; ${once} are kept, each once, ${(tex / 1e6).toFixed(1)} MB`);
