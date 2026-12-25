// LAB: the day's light in steps of half a degree of the sun: the sky (toward the sun, away from it, high up), sunlit and shaded
// sand, as the screen shows them after the finish (render/post.ts film2). Says the widest step between two neighbours and
// where the sky is violet (red and blue both well over green). The camera's own exposure (main.ts) is put at 1.25.
// Usage: LOOK=2 npx tsx --import ./scripts/node-assets.mjs tools/lab/sky-steps.ts [cloud] [rain]
import * as THREE from 'three';
import { U } from '../../src/render/common';
import { S2U, S2WX, sky2Colours, sky2Cpu } from '../../src/render/sky2';
import { land2Sky, L2U, skyE } from '../../src/render/light2';
const D = Math.PI / 180, cloud = +(process.argv[2] ?? 0.045), rain = +(process.argv[3] ?? 0);
const A = new THREE.Matrix3().fromArray([0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104]);
const B = new THREE.Matrix3().fromArray([1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116]);
const film = (c: number[]) => { const F = S2U.uS2Fin.value, v = new THREE.Vector3(...c as [number, number, number]).multiplyScalar(1.25 * F.x).applyMatrix3(A), k = (y: number) => { const x = Math.min(1, Math.max(0, (Math.log2(Math.max(y, 1e-6)) + 12.47393) / 16.5)), x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
  v.set(k(v.x), k(v.y), k(v.z)).applyMatrix3(B); const a = v.toArray().map((x) => { x = Math.min(1, Math.max(0, x)); return x + F.z * (x * x * (3 - 2 * x) - x); }), l = a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722, t = [0.05, 0.012, -0.055];
  return a.map((x, i) => Math.round(255 * Math.min(1, Math.max(0, (l + (x - l) * F.w) * (1 + (l - 0.35) * t[i]))))); };
const lin = (c: number[]) => c.map((x) => Math.pow(Math.max(x, 0), 2.2)), sm = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const SAND = [0.72, 0.515, 0.36]; let was: number[][] | null = null, worst = [0, 0], violet: number[] = [];
S2U.uS2On.value = 1; U.uAirMoon.value.set(0, -0.6, 0.8); U.uMoonI.value = 0; U.uCloud.value = S2WX.cloud = cloud; U.uRain.value = S2WX.rain = rain;
for (let el = 30; el >= -16; el -= 0.5) {
  const s = U.uAirSun.value; s.set(Math.cos(el * D), Math.sin(el * D), 0); U.uNight.value = 1 - sm(-0.2, -0.02, s.y);
  sky2Colours({ sun: s, moon: U.uAirMoon.value, moonI: 0, moonVeil: 0, cloud, rain }); land2Sky();
  const at = (x: number, y: number, z: number) => film(lin(sky2Cpu(new THREE.Vector3(x, y, z).normalize().toArray() as any, [0, 0, 0])));
  const up = skyE(0, 1, 0).clone().add(L2U.uL2Fill.value), S = L2U.uL2Sun.value, lit = [S.x, S.y, S.z].map((v) => v * Math.max(s.y, 0));
  const row = [at(1, 0.12, 0.7), at(-1, 0.12, 0.3), at(0, 0.7, 0.7), film(up.toArray().map((v, i) => SAND[i] * (v + lit[i]))), film(up.toArray().map((v, i) => SAND[i] * v))];
  if (was) { const d = Math.max(...row.flatMap((c, i) => c.map((v, k) => Math.abs(v - was![i][k])))); if (d > worst[0]) worst = [d, el]; }
  if (row.slice(0, 3).some((c) => Math.min(c[0], c[2]) > c[1] + 12)) violet.push(el);
  if (el % 2 === 0) console.log(`sun ${el}`.padEnd(9), row.map((c) => c.join(' ').padEnd(13)).join('| '), S2U.uS2Fin.value.x.toFixed(2)); was = row;
}
console.log('          (toward the sun | away | high up | sunlit sand | shaded sand | how open)'); console.log(`widest step in half a degree: ${worst[0]} of 255, at ${worst[1]}`, violet.length ? `violet at ${violet.join(', ')}` : 'no violet');
