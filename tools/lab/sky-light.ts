// LAB: how much light the island's sky gives the land (render/light2.ts), old sky against new (render/sky2.ts), by the
// sun's height, the moon and the weather: the light straight down, as luminance, and its hue (r/g, b/g).
// Usage: LOOK=2 npx tsx --import ./scripts/node-assets.mjs tools/lab/sky-light.ts
import { U } from '../../src/render/common';
import { S2U, S2WX, sky2Colours } from '../../src/render/sky2';
import { land2Sky, L2U, skyE } from '../../src/render/light2';
const D = Math.PI / 180, sm = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const dir = (v: any, el: number, az: number) => v.set(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
const lum = (v: any) => v.x * 0.3 + v.y * 0.55 + v.z * 0.15;
const row = (name: string, el: number, cloud = 0.043, rain = 0, mel = -30) => {
  dir(U.uAirSun.value, el, 240); dir(U.uAirMoon.value, mel, 120); const s = U.uAirSun.value.y, mi = sm(-0.02, 0.2, U.uAirMoon.value.y);
  U.uMoonI.value = mi; U.uNight.value = 1 - sm(-0.2, -0.02, s); U.uCloud.value = cloud; U.uRain.value = rain;
  S2WX.cloud = cloud; S2WX.rain = rain;
  const out: string[] = []; const L: number[] = [];
  for (const on of [0, 1]) { S2U.uS2On.value = on; if (on) sky2Colours({ sun: U.uAirSun.value, moon: U.uAirMoon.value, moonI: mi, moonVeil: 0, cloud, rain }); U.uFlash.value = on * 1e-3; land2Sky();
    const e = skyE(0, 1, 0).clone(); L.push(lum(e)); out.push(`${on ? 'new' : 'old'} ${lum(e).toFixed(4)} (${(e.x / e.y).toFixed(2)}, ${(e.z / e.y).toFixed(2)})`); }
  console.log(name.padEnd(12), out.join('   '), `  x${(L[1] / L[0]).toFixed(2)}`, ' fill', lum(L2U.uL2Fill.value).toFixed(4), 'sun', lum(L2U.uL2Sun.value).toFixed(3), 'moon', lum(L2U.uL2Moon.value).toFixed(3));
};
for (const e of [60, 42, 25, 14, 8, 4, 1, -2, -5, -9, -14, -30]) row(`sun ${e}`, e);
row('full moon', -40, 0.043, 0, 50); row('cloudy', 42, 0.68); row('rain', 42, 0.95, 1); row('storm', 42, 1, 1); row('cloudy dusk', 1, 0.68); row('storm night', -40, 1, 1);

// and what level ground gets in all (sun, sky and fill), by the sun's height: overcast never brighter than clear, and both falling with the sun
console.log('\nlevel ground   clear  cloud .7   cloud 1   rain');
const all = (el: number, cloud: number, rain: number) => { dir(U.uAirSun.value, el, 240); dir(U.uAirMoon.value, -30, 120); const s = U.uAirSun.value.y; U.uMoonI.value = 0; U.uNight.value = 1 - sm(-0.2, -0.02, s); S2U.uS2On.value = 1; S2WX.cloud = cloud; S2WX.rain = rain; U.uCloud.value = cloud; sky2Colours({ sun: U.uAirSun.value, moon: U.uAirMoon.value, moonI: 0, moonVeil: 0, cloud, rain }); land2Sky();
  return lum(L2U.uL2Sun.value) * Math.max(s, 0) + lum(skyE(0, 1, 0)) + lum(L2U.uL2Fill.value); };
let bad = 0; for (const e of [60, 42, 25, 18, 12, 8, 4, 1, -2, -5, -9]) { const r = [all(e, 0.05, 0), all(e, 0.7, 0), all(e, 1, 0), all(e, 1, 1)]; if (e > -3 && (r[2] > r[0] || r[3] > r[0])) bad++; console.log(`sun ${e}`.padEnd(12), r.map((v) => v.toFixed(3).padStart(8)).join('  ')); }
console.log(bad ? `FAIL: overcast brighter than clear at ${bad} heights` : 'PASS');
