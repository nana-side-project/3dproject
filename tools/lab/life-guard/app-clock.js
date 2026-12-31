// Put into the page of app-check.ts before anything of the app's: time, frames, timers and chance under the check's own
// hand, so that the app's real page (index.html, src/main.ts) can be gone through twice the same. Time goes on only when
// the check says so, and only when nothing real (a file, a picture being decoded) is still on its way.
(() => {
  const real = { setTimeout: window.setTimeout.bind(window), now: performance.now.bind(performance), Date };
  const G = (window.__guard = { pending: 0, started: false, errors: [], real: real.now });   // (real: the true time, for the lab to measure by)
  // --- chance (mulberry32, as core/math.ts), every draw counted and hashed
  let a = 11, draws = 0, h = 2166136261;
  Math.random = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const v = (t ^ (t >>> 14)) >>> 0; draws++; h = Math.imul(h ^ v, 16777619) >>> 0; return v / 4294967296;
  };
  G.chance = () => ({ draws, stream: h.toString(16) });
  // --- time
  const start = window.__start; let el = 0; G.late = 0;   // (G.late: so many frames held back, while timers go on: a page slower to load)
  window.Date = class extends real.Date { constructor(...x) { if (x.length) super(...x); else super(start.sim + el); } static now() { return start.sim + el; } };
  performance.now = () => el;
  let id = 1, frames = new Map(); const timers = new Map();
  window.requestAnimationFrame = (f) => { frames.set(++id, f); return id; };
  window.cancelAnimationFrame = (i) => { frames.delete(i); };
  window.setTimeout = (f, ms = 0, ...x) => { timers.set(++id, { f, x, at: el + Math.max(0, +ms || 0) }); return id; };
  window.setInterval = (f, ms = 0, ...x) => { const every = Math.max(1, +ms || 0); timers.set(++id, { f, x, at: el + every, every }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestIdleCallback = undefined;
  const run = (f, x) => { try { typeof f === 'function' ? f(...x) : 0; } catch (e) { G.errors.push(String(e?.stack ?? e)); } };
  // --- what is really on its way
  const waitFor = (p) => { G.pending++; const end = () => real.setTimeout(() => G.pending--, 0); p.then(end, end); return p; };
  const f0 = window.fetch.bind(window); window.fetch = (...x) => waitFor(f0(...x));
  for (const k of ['arrayBuffer', 'blob', 'json', 'text']) { const m = Response.prototype[k]; Response.prototype[k] = function () { return waitFor(m.call(this)); }; }
  const cib = window.createImageBitmap.bind(window); window.createImageBitmap = (...x) => waitFor(cib(...x));
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { waitFor(new Promise((ok) => { this.addEventListener('load', ok, { once: true }); this.addEventListener('error', ok, { once: true }); })); src.set.call(this, v); } });
  // --- the drawing: all of three.js's own work is done every frame, but the software renderer paints only when asked
  G.paint = !!window.__paint;
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer']) { const m = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...x) { if (G.paint) m.apply(this, x); }; }
  // (shaders are asked about until ready, a number of times that depends on the machine: without this they simply are)
  const ext = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? null : ext.call(this, n); };
  // --- a storage of its own, begun from the saved island
  localStorage.clear(); for (const [k, v] of start.store) localStorage.setItem(k, v);
  G.settle = async () => { let still = 0; while (still < 3) { await new Promise((ok) => real.setTimeout(ok, 0)); still = G.pending ? 0 : still + 1; } };
  /** Time passes with no frame of the app: what is due is called at the next one (film/page.cjs, hours of life run ahead). */
  G.pass = (ms) => { el += ms; };
  /** One frame of the app, ms later. */
  G.step = async (ms) => {
    el += ms;
    for (const [i, t] of [...timers].filter(([, t]) => t.at <= el).sort((x, y) => x[1].at - y[1].at || x[0] - y[0])) { if (!timers.has(i)) continue; if (t.every) t.at = el + t.every; else timers.delete(i); run(t.f, t.x); }
    if (G.late > 0) { G.late--; await G.settle(); return; }
    const now = frames; frames = new Map(); for (const f of now.values()) run(f, [el]);
    await G.settle();
  };
  addEventListener('error', (e) => G.errors.push(e.message)); addEventListener('unhandledrejection', (e) => G.errors.push(String(e.reason?.stack ?? e.reason)));
})();
