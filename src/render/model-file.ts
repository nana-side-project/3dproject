// Model files (.glb) for the look, loaded without touching the residents' lives. three.js draws four Math.randoms for the
// id of every object, geometry, material and texture it makes, and a file arrives whenever the network lets it: loaded
// plainly, it would take those draws out of the middle of the residents' own and change their days (CLAUDE.md: a change of
// look never changes who they are or what they do). Checked by tools/lab/life-guard/glb-check.mjs.
//
// So: the file is fetched and its pictures decoded first (that waits on the network and makes nothing of three's); then
// the whole of it is built in one go, before any other work of the page can come in, with a stream of chance of its own
// lent to Math.random and the world's handed back untouched.
//
// For files with their pictures inside as PNG, JPEG or WebP and plain or meshopt-packed geometry. One that needs a worker to
// unpack (Draco, KTX2) cannot be built in one go and is refused, rather than let its draws leak.
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mulberry32 } from '../core/math';

const own = mulberry32(0x676c62);   // ('glb')
/** Make things of three.js (a clone, a material) without drawing from the world's Math.random. Nothing asynchronous in f. */
export function quietly<T>(f: () => T): T {
  const keep = Math.random; Math.random = own;
  try { return f(); } finally { Math.random = keep; }
}

const TURNS = 20000;   // (how many turns of the microtask queue a build may take: a large file takes some hundreds)

export async function loadModelFile(url: string): Promise<GLTF> {
  const res = await fetch(url); if (!res.ok) throw Error(`${url}: ${res.status}`);
  const buf = await res.arrayBuffer();
  const pictures = await picturesOf(buf);
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  await MeshoptDecoder.ready;
  await new Promise((ok) => setTimeout(ok));   // (a turn of its own: nothing of the world's is waiting in this one)
  const keep = Math.random; let got: GLTF | undefined, bad: unknown;
  Math.random = own;
  try {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    // (first in line: three's own WebP reader would wait for its picture to decode)
    (loader as any).pluginCallbacks.unshift((parser: any) => ({ name: 'pictures-already-decoded', loadTexture: (i: number) => {
      const t = parser.json.textures[i], s = t.source ?? t.extensions?.EXT_texture_webp?.source;
      if (s === undefined || !pictures[s]) return null;
      return parser.loadTextureImage(i, s, { isImageBitmapLoader: true, manager: loader.manager, load: (_: string, onLoad: (b: ImageBitmap) => void) => onLoad(pictures[s]!) });
    } }));
    loader.parseAsync(buf, '').then((g) => { got = g; }, (e) => { bad = e ?? Error('unreadable'); });
    // (only promises already kept are gone through here: no frame, timer or reply from the network can come between)
    for (let k = 0; k < TURNS && !got && !bad; k++) await null;
  } finally { Math.random = keep; }
  if (bad) throw bad;
  if (!got) throw Error(`${url}: not built in one go (does it need a worker or another file?) — see src/render/model-file.ts`);
  return got;
}

/** The pictures inside a .glb, decoded as GLTFLoader would. */
async function picturesOf(buf: ArrayBuffer): Promise<(ImageBitmap | undefined)[]> {
  const v = new DataView(buf); if (v.getUint32(0, true) !== 0x46546c67) throw Error('not a .glb file');
  const jl = v.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), at = 20 + jl + 8;
  return Promise.all((json.images ?? []).map(async (im: any) => {
    if (im.bufferView === undefined || im.mimeType === 'image/ktx2') return undefined;
    const b = json.bufferViews[im.bufferView];
    return createImageBitmap(new Blob([new Uint8Array(buf, at + (b.byteOffset ?? 0), b.byteLength)], { type: im.mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  }));
}
