import './node-land';
const { loadIslandWeather, islandWeather, setIslandEpoch, islandDate, ISLAND_RATE } = await import('../src/world/island-time');
const t0 = Date.parse('2026-11-12T08:00:00+09:00'); if (process.argv[2]) setIslandEpoch(t0); await loadIslandWeather();
let storms: any[] = [], cur: any = null; const waves: number[] = [];
for (let ms = t0; ms < t0 + 84 * 864e5; ms += 3.6e6 / 13) { const w: any = islandWeather(ms); if (!w) continue; if (w.wave !== undefined) waves.push(w.wave);
  if (w.typhoon) { if (!cur) storms.push(cur = { h: (ms - t0) / 3.6e6, d: islandDate(ms).label, wave: 0, per: 0, swell: 0, wind: 0, dir: 0, p: 2000, end: 0 }); cur.end = (ms - t0) / 3.6e6; if ((w.wave ?? 0) > cur.wave) { cur.wave = w.wave; cur.per = w.swellPeriod; } if (w.wind > cur.wind) { cur.wind = w.wind; cur.dir = w.windDir; } cur.p = Math.min(cur.p, w.pressure); } else cur = null; }
waves.sort((a, b) => a - b); console.log('waves n', waves.length, 'median', waves[waves.length >> 1], 'p99', waves[Math.floor(waves.length * .99)], 'max', waves.at(-1), 'share>1.5', waves.filter((x) => x > 1.5).length / waves.length, '>2.5', waves.filter((x) => x > 2.5).length / waves.length);
for (const s of storms) console.log(JSON.stringify(s)); process.exit(0);
