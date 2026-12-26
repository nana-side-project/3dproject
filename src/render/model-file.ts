// Model files (.glb) for the look, loaded without touching the residents' lives. three.js draws four Math.randoms for the
// id of every object, geometry, material and texture it makes, and a file arrives whenever the network lets it: loaded
// plainly, it would take those draws out of the middle of the residents' own and change their days (CLAUDE.md: a change of
// look never changes who they are or what they do). Checked by tools/lab/life-guard/glb-check.ts.
//
// So: the file is fetched and its pictures decoded first (that waits on the network and makes nothing of three's); then
// the whole of it is built in one go, before any other work of the page can come in, with a stream of chance of its own
// lent to Math.random and the world's handed back untouched.
//
// For files with their geometry inside, plain or meshopt-packed, and their pictures (PNG, JPEG, WebP or AVIF) inside too or
// named in tex/ beside them, where each is kept once for all files (art/kit/share.mjs): those are fetched and decoded before
// the building begins, once for the page, whoever names them. One that needs a worker to unpack (Draco, KTX2), or any other
// file beside it (or written into it as a data: address), cannot be built in one go: it is refused before anything is
// built, as GLTFLoader once begun goes on by itself and would draw from the world's chance.
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mulberry32 } from '../core/math';

const own = mulberry32(0x676c62);   // ('glb')
/** Make things of three.js (a clone, a material) without drawing from the world's Math.random. Nothing asynchronous in f. */
export function quietly<T>(f: () => T): T {
  const keep = Math.random; Math.random = own;
  try { return f(); } finally { Math.random = keep; }
}

/** Draws n of the world's chance, for things that are no longer made or are made elsewhere. The numbers are kept: a bare
 *  `Math.random();` is thrown out by the build's minifier, which holds it to do nothing, and the published
 *  page then parts from the source. (The two such loops in shore.ts and forest.ts are older than the new look and drop out of both looks alike: left as they are.) */
export function spend(n: number) { let k = 0; for (let i = 0; i < n; i++) k += Math.random(); if (k < 0) throw Error('chance below nothing'); }

const TURNS = 20000;   // (how many turns of the microtask queue a build may take: a large file takes some hundreds)

interface Parts { buf: ArrayBuffer; pictures: ImageBitmap[] }
const ahead = new Map<string, Promise<Parts>>();
/** A file and its pictures fetched beforehand, nothing built: the next loadModelFile of the same address takes it. Fails if it could not be had (whoever asks next asks anew). */
export async function fetchAhead(url: string): Promise<void> { let p = ahead.get(url); if (!p) ahead.set(url, p = partsOf(url)); try { await p; } catch (x) { if (ahead.get(url) === p) ahead.delete(url); throw x; } }

export async function loadModelFile(url: string): Promise<GLTF> {
  const had = ahead.get(url); ahead.delete(url); const { buf, pictures } = await (had?.catch(() => partsOf(url)) ?? partsOf(url));
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  await MeshoptDecoder.ready;
  // (a turn of its own: nothing of the world's is waiting in this one. By a message and not a timer: under app-check.ts's
  // clock timers and frames share a turn, and a step of the island's building in it would draw from the stream lent here)
  await new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });
  const keep = Math.random; let got: GLTF | undefined, bad: unknown;
  Math.random = own;
  try {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    // (first in line: three's own WebP reader would wait for its picture to decode)
    (loader as any).pluginCallbacks.unshift((parser: any) => ({ name: 'pictures-already-decoded', loadTexture: (i: number) => {
      const s = pictureIn(parser.json.textures[i])!;
      return parser.loadTextureImage(i, s, { isImageBitmapLoader: true, manager: loader.manager, load: (_: string, onLoad: (b: ImageBitmap) => void) => onLoad(pictures[s]) });
    } }));
    loader.parseAsync(buf, '').then((g) => { got = g; }, (e) => { bad = e ?? Error('unreadable'); });
    // (only promises already kept are gone through here: no frame, timer or reply from the network can come between)
    for (let k = 0; k < TURNS && !got && !bad; k++) await null;
    if (bad) for (let k = 0; k < TURNS; k++) await null;   // (one part of it wrong: the others are still being built)
  } finally { Math.random = keep; }
  if (bad) throw bad;
  if (!got) throw Error(`${url}: not built in one go — see src/render/model-file.ts`);
  return got;
}

async function bytesOf(url: string): Promise<ArrayBuffer> { const res = await fetch(url, { signal: AbortSignal.timeout(120e3) }); if (!res.ok) throw Error(`${url}: ${res.status}`); return res.arrayBuffer(); }
async function partsOf(url: string): Promise<Parts> {
  const buf = await bytesOf(url), json = contents(buf), why = cannot(json); if (why) throw Error(`${url}: ${why} — it cannot be built in one go (src/render/model-file.ts)`);
  return { buf, pictures: await picturesOf(buf, json, url) };
}
const pictureIn = (t: any): number | undefined => t.extensions?.EXT_texture_webp?.source ?? t.extensions?.EXT_texture_avif?.source ?? t.source;
/** What the .glb says is in it. */
function contents(buf: ArrayBuffer): any {
  const v = new DataView(buf); if (buf.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) throw Error('not a .glb file');
  return JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, v.getUint32(12, true))));
}
/** The one form a picture outside the .glb may have (art/kit/share.mjs writes it). */
const BESIDE = /^tex\/[\w-]+\.[0-9a-f]{8}\.(webp|png|jpg|avif)$/;
/** Why a file cannot be built in one go, if it cannot. */
function cannot(json: any): string | null {
  if ((json.extensionsUsed ?? []).includes('KHR_draco_mesh_compression')) return 'its geometry is packed with Draco (use meshopt)';
  if ((json.buffers ?? []).some((b: any) => b.uri !== undefined)) return 'its geometry is not inside the .glb itself';
  if ((json.images ?? []).some((m: any) => (m.bufferView === undefined ? !BESIDE.test(m.uri) : m.uri !== undefined))) return 'its pictures are neither inside the .glb itself nor in tex/ beside it';
  if ((json.images ?? []).some((m: any) => m.mimeType === 'image/ktx2') || (json.textures ?? []).some((t: any) => pictureIn(t) === undefined)) return 'its pictures are of a kind not read here (use PNG, JPEG or WebP)';
  return null;
}
const decoded = (bytes: BlobPart, type: string) => createImageBitmap(new Blob([bytes], { type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
/** The pictures of tex/ by their address: one name, one picture, decoded once. Do not close them: others draw with them. */
const kept = new Map<string, Promise<ImageBitmap>>();
function beside(url: string, type: string): Promise<ImageBitmap> {
  let p = kept.get(url); if (!p) { kept.set(url, p = bytesOf(url).then((b) => decoded(b, type))); p.catch(() => kept.delete(url)); } return p;
}
/** The pictures of a .glb, decoded as GLTFLoader would. */
function picturesOf(buf: ArrayBuffer, json: any, url: string): Promise<ImageBitmap[]> {
  const at = 20 + new DataView(buf).getUint32(12, true) + 8;
  return Promise.all((json.images ?? []).map((im: any) => {
    if (im.uri !== undefined) return beside(url.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + im.uri, im.mimeType);
    const b = json.bufferViews[im.bufferView]; return decoded(new Uint8Array(buf, at + (b.byteOffset ?? 0), b.byteLength), im.mimeType);
  }));
}
