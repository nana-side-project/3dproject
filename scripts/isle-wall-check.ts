// The wall between those who ask and the world (redesign/world/world-build.md 2). In src/isle: nobody's name, no "player", no three.js, no DOM,
// no science, no clock and no chance of the page's, nothing brought in from outside. In src/actors: of the isle only its types and its chance.
// src/isle is also compiled strictly by itself with no DOM at all. Each rule is first shown to catch a planted line.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { check, end } from './isle-kit';

const root = path.resolve(import.meta.dirname, '..');
const files = (dir: string): string[] => fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir), { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(dir, f)) : [];
const ISLE: [string, RegExp][] = [
  // (a small "dot" alone may be the product of two arrows; in quotes it is he)
  ['a name of one who lives here', /\b(?:Dot|[Rr]akko|[Kk]ame(?:maru)?|[Ll]antern|newcomer|guest)\b|['"`]dot['"`]|ドット|ラッコ|カメマル|ランタン/], ['"player"', /\bplayers?\b/i],
  ['the page', /\b(?:document|window|localStorage|sessionStorage|navigator|location|performance|requestAnimationFrame)\s*[.(\[]/], ['a clock', /\bDate\s*[.(]|\bnew Date\b|\bsetTimeout\b|\bsetInterval\b/], ['the page\'s chance', /\bMath\s*\.\s*random\s*\(|\bcrypto\s*\./]];
const importsOf = (text: string) => ts.preProcessFile(text, true, true).importedFiles.map((i) => i.fileName);
/** What is wrong with a file of the isle. */
function inIsle(text: string) { return [...ISLE.filter(([, re]) => re.test(text)).map(([n, re]) => `${n} (${re.exec(text)![0]})`), ...importsOf(text).filter((f) => !/^\.\/[\w-]+$/.test(f)).map((f) => `brings in ${f}`)]; }
/** What is wrong with a file of the actors. */
const inActors = (text: string) => importsOf(text).filter((f) => /(^|\/)isle(\/|$)/.test(f) && !/\/isle\/(types|chance)$/.test(f)).map((f) => `brings in ${f}`);

for (const [what, text] of [['a name', 'if (id === "rakko") r = 1;'], ['a name in quotes', "who === 'dot'"], ['player', 'const playerReach = 2; // the player'], ['three.js', "import * as THREE from 'three';"], ['the lab', "import { x } from '../science/chem';"], ['a late import', "const m = await import('../core/math');"], ['chance', 'const a = Math.random();'], ['a clock', 'const t = Date.now();'], ['the page', 'localStorage.setItem("a", "b")']]) check(`a planted line is caught: ${what}`, inIsle(text).length > 0);
check('a product of arrows is no name', !inIsle('const d = dot(a, b);').length);
check('an actor that brings in the hold is caught', inActors("import { hold } from '../isle/hold';").length === 1 && !inActors("import type { Act } from '../isle/types';").length);

const isle = files('src/isle'), actors = files('src/actors'), play = files('src/play');
check('there is an isle', isle.length > 0, `${isle.length} files`);
for (const f of isle) { const w = inIsle(fs.readFileSync(path.join(root, f), 'utf8')); check(f, !w.length, w.join('; ')); }
for (const f of actors) { const w = inActors(fs.readFileSync(path.join(root, f), 'utf8')); check(f, !w.length, w.join('; ')); }
// (the page reads the isle; it must not reach past the door's types to change it: World.isle is Readonly, so a cast is the way to cheat)
for (const f of play) { const t = fs.readFileSync(path.join(root, f), 'utf8'); check(f, !/\.isle\s+as\s/.test(t), 'casts the isle to write on it'.repeat(+/\.isle\s+as\s/.test(t))); }
const long = [...isle, ...actors, ...play].map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8').split('\n').length] as const).filter(([, n]) => n > 400);
check('no file over 400 lines', !long.length, long.map(([f, n]) => `${f} ${n}`).join(', '));
{
  const p = ts.createProgram(isle.map((f) => path.join(root, f)), { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts'], types: [], skipLibCheck: true });
  const d = ts.getPreEmitDiagnostics(p).map((e) => `${e.file ? path.relative(root, e.file.fileName) + ':' + (e.file.getLineAndCharacterOfPosition(e.start!).line + 1) + ' ' : ''}${ts.flattenDiagnosticMessageText(e.messageText, ' ')}`);
  check('the isle compiles strictly, with no DOM', !d.length, d.slice(0, 5).join('\n     '));
}
end();
