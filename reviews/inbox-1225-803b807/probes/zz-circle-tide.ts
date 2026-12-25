const { seaLevel } = await import('../src/time/sea-level'); const { DOTWORLD } = await import('../src/data/locations');
const S = (d: number, h: number) => seaLevel(Date.UTC(2026, 9, 1) + d * 864e5 + (h - 9) * 3.6e6, DOTWORLD as any);
let mx = -9; const rows: string[] = []; let ev = [0, 0, 0], mo = [0, 0, 0];
for (let d = 0; d < 365; d++) { const e = Math.max(...[18.9, 19.5, 20, 20.5, 21].map((h) => S(d, h))), e0 = S(d, 18.9), m0 = S(d, 8.85); for (let h = 0; h < 24; h += .25) mx = Math.max(mx, S(d, h)); [0.7, 0.8, 0.9].forEach((t, i) => { if (e0 > t) ev[i]++; if (m0 > t) mo[i]++; }); if ((e0 > 0.8 || m0 > .8) && d < 120) rows.push(`${new Date(Date.UTC(2026, 9, 1) + d * 864e5).toISOString().slice(5, 10)} e${e0.toFixed(2)} m${m0.toFixed(2)}`); }
console.log('max', mx.toFixed(2), 'days/yr at 18.9h sea>.7,.8,.9', ev, 'at 8.85h', mo); console.log(rows.join(' | '));
