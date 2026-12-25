import './node-land';
const { loadLand } = await import('../src/ocean/land'); const { DOTWORLD } = await import('../src/data/locations'); const loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
for (const [x, z] of [[73, -88], [43, -105], [64, -147], [59, -84], [123, -70], [75, -81], [71, -80]]) console.log(x, z, loc.f(x, z).toFixed(2));
// lowest barrier transect from hut to south sea
for (let z = -147; z < -60; z += 6) console.log('x64', z, loc.f(64, z).toFixed(2)); process.exit(0);
