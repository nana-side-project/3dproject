// Weather on call, for the trial: three recorded hours of Ishigaki, 2024 (src/data/weather/kayama-2024.json, rain and wind measured; gusts from the
// reanalysis there), for three minutes each and then, by degrees, the day's own again. The page's sky and the isle have the same hour.
//   shower 14 April 10:00, 5 mm/h    blow 26 July 15:00, gusts 23 m/s    storm 24 July 12:00, gusts 43 m/s
import type { Weather } from '../time/weather';
import type { Sky, V3 } from '../isle/types';

export type Call = 'shower' | 'blow' | 'storm';
const DAY0 = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], AT: Record<Call, [month: number, day: number, hour: number]> = { shower: [4, 14, 10], blow: [7, 26, 15], storm: [7, 24, 12] };
/** s: how long a called hour lasts, how long it takes to go, and to come. */
const LAST = 180, FADE = 40, COME = 6;
let rows: { rows: number[]; fields?: string[]; na?: number } | null = null;
export const hoursReady = import('../data/weather/kayama-2024.json').then((m) => { rows = (m.default ?? m) as typeof rows; });
function hour(c: Call): Partial<Weather> | null {
  if (!rows) return null; const F = rows.fields?.length ?? 8, [m, d, h] = AT[c], i = ((DAY0[m - 1] + d - 1) * 24 + h) * F, v = (k: number, s: number) => rows!.rows[i + k] / s, rain = v(2, 10), gust = v(6, 10), wind = v(4, 10), storm = gust >= 25;
  return { ok: true, rain, wind, gust, windDir: rows.rows[i + 5] * 2, cloud: v(7, 100), air: v(0, 10), humidity: v(1, 100), code: storm && rain >= 3 ? 95 : rain >= 4 ? 65 : rain >= 1 ? 63 : 61 };
}
export function makeHours() {
  let on: Call | null = null, t = 0, from = 0, k = 0;   // (k: how much of the called hour there is)
  return {
    get on() { return on; }, get share() { return k; },
    call(c: Call | null) { if (c) { on = c; t = 0; from = k; } else if (on) t = Math.max(t, LAST); },
    /** true: the page's weather has to be asked again. */
    tick(dt: number) { if (!on) return false; t += dt; const was = k; k = t < COME ? Math.max(from, t / COME) : t < LAST ? 1 : Math.max(0, 1 - (t - LAST) / FADE); if (!k) on = null; return Math.floor(was * 20) !== Math.floor(k * 20) || (was > 0) !== (k > 0); },
    /** The day's own weather, as far as it is not the called hour's. */
    blend<W extends Weather>(own: W): W { const h = on && hour(on); if (!h || !k) return own; const m = (a: number, b: number) => a + (b - a) * k, turn = ((h.windDir! - own.windDir + 540) % 360) - 180; return { ...own, ok: true, rain: m(own.rain, h.rain!), wind: m(own.wind, h.wind!), gust: m(own.gust, h.gust!), cloud: m(own.cloud, h.cloud!), windDir: (own.windDir + turn * k + 360) % 360, code: k > 0.5 ? h.code! : own.code, air: own.air === undefined ? h.air : m(own.air, h.air!), humidity: h.humidity }; },
  };
}
/** What the isle is told of the page's weather: the hour as it is recorded. How much of that wind there is at a hut's height is the isle's to say. */
export const skyOf = (w: Weather, sun: V3): Sky => { const a = w.windDir * Math.PI / 180, r = (v: number, s: number) => Math.round(v * s) / s; return { rainMmH: r(w.rain, 10), windMs: r(w.wind, 10), gustMs: r(w.gust, 10), from: r(Math.atan2(Math.sin(a), -Math.cos(a)), 100), sun: [r(sun[0], 50), r(sun[1], 50), r(sun[2], 50)] }; };
