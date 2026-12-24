// LAB: how much light the island's sky gives the land (render/light2.ts), old sky against new (render/sky2.ts), by the
// sun's height, the moon and the weather: the light straight down, as luminance, and its hue (r/g, b/g).
// Usage: LOOK=2 npx tsx --import ./scripts/node-assets.mjs tools/lab/sky-light.ts
import { U } from '../../src/render/common';
import { S2U, sky2Colours } from '../../src/render/sky2';
import { land2Sky, L2U, skyE } from '../../src/render/light2';
const D = Math.PI / 180, sm = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const dir = (v: any, el: number, az: number) => v.set(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
const lum = (v: any) => v.x * 0.3 + v.y * 0.55 + v.z * 0.15;
const row = (name: string, el: number, cloud = 0.043, rain = 0, mel = -30) => {
  dir(U.uAirSun.value, el, 240); dir(U.uAirMoon.value, mel, 120); const s = U.uAirSun.value.y, mi = sm(-0.02, 0.2, U.uAirMoon.value.y);
  U.uMoonI.value = mi; U.uNight.value = 1 - sm(-0.2, -0.02, s); U.uCloud.value = cloud; U.uRain.value = rain;
  const out: string[] = []; const L: number[] = [];
  for (const on of [0, 1]) { S2U.uS2On.value = on; if (on) sky2Colours({ sun: U.uAirSun.value, moon: U.uAirMoon.value, moonI: mi, moonVeil: 0, cloud, rain }); U.uFlash.value = on * 1e-3; land2Sky();
    const e = skyE(0, 1, 0).clone(); L.push(lum(e)); out.push(`${on ? 'new' : 'old'} ${lum(e).toFixed(4)} (${(e.x / e.y).toFixed(2)}, ${(e.z / e.y).toFixed(2)})`); }
  console.log(name.padEnd(12), out.join('   '), `  x${(L[1] / L[0]).toFixed(2)}`, ' fill', lum(L2U.uL2Fill.value).toFixed(4), 'sun', lum(L2U.uL2Sun.value).toFixed(3), 'moon', lum(L2U.uL2Moon.value).toFixed(3));
};
for (const e of [60, 42, 25, 14, 8, 4, 1, -2, -5, -9, -14, -30]) row(`sun ${e}`, e);
row('full moon', -40, 0.043, 0, 50); row('cloudy', 42, 0.68); row('rain', 42, 0.95, 1); row('storm', 42, 1, 1); row('cloudy dusk', 1, 0.68); row('storm night', -40, 1, 1);
