// What a headless run needs before any of the app is imported: the land's files, a stand-in document, no network.
import '../../../scripts/node-land';
export function headless() {
  const local = globalThis.fetch;
  globalThis.fetch = ((u: any, i: any) => (typeof u === 'string' && u.startsWith('/') ? local(u, i) : Promise.reject(Error('no network in this check')))) as any;
}
/** After the land is loaded (its reader has a document of its own while it works). */
export function fakeDocument() {
  const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {}, width: 64, height: 64 });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
}
