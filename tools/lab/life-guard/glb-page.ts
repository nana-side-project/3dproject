// The page of glb-check.ts: the island well on in its life lived for a while in a real browser, with no model file
// (?load=none), with one loaded the app's way in the middle of it (?load=app), with one that has to be refused
// (?load=refused), or loaded plainly (?load=plain).
// The model is really fetched, decoded, built and drawn (on the canvas), while the residents live on.
import { seedWorld, ownStorage, live, type Start } from './life';

const q = new URLSearchParams(location.search), mode = q.get('load') ?? 'none', url = q.get('glb') ?? '/tools/lab/life-guard/test-model.glb', hours = Number(q.get('hours') ?? 0.5);
const real = { now: Date.now.bind(Date), perf: performance.now.bind(performance) };
const done = (v: any) => { (window as any).__life = v; };
(async () => {
  const gz = await (await fetch('/tools/lab/life-guard/start.bin')).arrayBuffer();
  const start: Start = JSON.parse(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  const w = seedWorld(start.sim), store = ownStorage(start);
  // (everything the three kinds of run need is imported in all three, in this order: importing draws chance too)
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  const { loadModelFile, quietly } = await import('../../../src/render/model-file');
  const { loadLand } = await import('../../../src/ocean/land');
  const { DOTWORLD } = await import('../../../src/data/locations');
  const { loadIslandWeather, islandWeather } = await import('../../../src/world/island-time');
  const loc: any = DOTWORLD;
  await loadLand('kayama', loc.land.half, loc.land.far); await loadIslandWeather();
  const { buildOcean } = await import('../../../src/ocean/build');
  const { getStream } = await import('../../../src/core/math');
  // (the small stage the model is drawn on, there in every run)
  const canvas = document.getElementById('shelf') as HTMLCanvasElement, gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  const stage = new THREE.Scene(), eye = new THREE.PerspectiveCamera(35, 1, 0.1, 20); stage.background = new THREE.Color(0x26343a);
  stage.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.2)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.5); sun.position.set(2, 3, 4); stage.add(sun); eye.position.set(1.4, 1.5, 3.2); eye.lookAt(0, 0.8, 0);
  // the world's stream is settled here, whatever the browser was still fetching while the modules came in
  const loads: { from: number; to: number; meshes: number }[] = []; let waiting = 0, n = 0; const bad: string[] = [];
  const bring = () => {
    waiting++; const from = n;
    (mode !== 'plain' ? loadModelFile(url) : new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).then((g) => {
      const show = () => { const m = g.scene.clone(); let k = 0; m.traverse((o: any) => { if (o.isMesh) k++; }); stage.clear(); stage.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.2), sun, m); loads.push({ from, to: n, meshes: k }); };
      // (the first standard material drawn makes three.js a table of its own, ids and all: the drawing is quiet too)
      if (mode === 'app') quietly(() => { show(); gl.render(stage, eye); }); else { show(); gl.render(stage, eye); }
    }).catch((e) => bad.push(String(e?.stack ?? e))).finally(() => { waiting--; });
  };
  const t0 = real.perf(), total = hours * 3600 / 0.5, at = new Set([0.1, 0.4, 0.7].map((k) => Math.round(total * k)));
  const print = await live(w, store, { buildOcean, loc, islandWeather, Vector3: THREE.Vector3 as any, placementNext: () => getStream()() }, {
    phases: [{ name: 'evening', closedH: 0, hours }],
    breathe: () => new Promise((ok) => setTimeout(ok)),
    step: (k) => { n = k; if (mode !== 'none' && at.has(k)) bring(); },
  });
  while (waiting) await new Promise((ok) => setTimeout(ok, 50));
  done({ mode, print, loads, bad, seconds: (real.perf() - t0) / 1000 });
})().catch((e) => done({ mode, error: String(e?.stack ?? e) }));
