import * as THREE from 'three';
let n = 0; const m = Math.random; Math.random = () => { n++; return m(); };
const { Post } = await import('../src/render/post'); const { TIERS, TIER_ORDER } = await import('../src/quality'); const { SplitView } = await import('../src/render/split');
const c = (f: () => unknown) => { const a = n; f(); return n - a; };
console.log('generateUUID', c(() => THREE.MathUtils.generateUUID()), 'WebGLRenderTarget', c(() => new THREE.WebGLRenderTarget(4, 4)), 'DepthTexture', c(() => new THREE.DepthTexture(4, 4)), 'WebGLRenderTarget+depth', c(() => { const t = new THREE.WebGLRenderTarget(4, 4); t.depthTexture = new THREE.DepthTexture(4, 4); }), 'rt.setSize changed', (() => { const t = new THREE.WebGLRenderTarget(4, 4); return c(() => t.setSize(8, 8)); })(), 'Mesh', c(() => new THREE.Mesh()), 'Mesh(shared geo,mat)', (() => { const g = new THREE.BufferGeometry(), ma = new THREE.MeshBasicMaterial(); return c(() => new THREE.Mesh(g, ma)); })(), 'Group', c(() => new THREE.Group()), 'BoxGeometry', c(() => new THREE.BoxGeometry()));
for (const t of TIER_ORDER) { const p: any = new Post(TIERS[t]);
  console.log(t, 'bloom', TIERS[t].bloom, 'msaa', TIERS[t].msaa, 'setSize new', c(() => p.setSize(1280, 720)), 'setSize same', c(() => p.setSize(1280, 720)), 'setTier same', c(() => p.setTier(TIERS[t])), 'depthTexture kept', !!p.main.depthTexture); }
for (const a of TIER_ORDER) for (const b of TIER_ORDER) if (a !== b) { const p: any = new Post(TIERS[a]); p.setSize(1280, 720); console.log(a, '->', b, 'setTier', c(() => p.setTier(TIERS[b])), 'then resize()', c(() => p.setSize(1280, 720))); }
const pip = new Post({ ...TIERS.low, vol: 0, bloom: 0, ao: 0 }); console.log('pip setSize', c(() => pip.setSize(300, 200)));
const s = new SplitView(); console.log('split setSize', c(() => s.setSize(300, 200)));
