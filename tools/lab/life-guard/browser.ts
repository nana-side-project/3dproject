// What the two browser checks share: a server of the source as it stands in a directory, and the browser.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { build, createServer, preview } from 'vite';

/** Every package the source names (three.js by its parts). */
const packages = (root: string) => { const got = new Set(['three']); for (const f of fs.readdirSync(path.join(root, 'src'), { recursive: true }) as string[]) if (f.endsWith('.ts')) for (const m of fs.readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/(?:from|import) ?\(?['"]([a-z@][^'"]*)['"]/g)) if (!/^(node:|vite)/.test(m[1])) got.add(m[1]); return [...got].sort(); };
export async function serve(root: string, cacheDir: string, answer: (url: string, res: any) => boolean = () => false) {
  const server = await createServer({
    root, configFile: false, logLevel: 'error', cacheDir, define: { __BUILD__: '"check"' },
    // (every package the app names, three.js by its parts, bundled together before the first page: found one by one, the first page would
    // get three.js twice over, and draw its ids twice)
    optimizeDeps: { noDiscovery: true, include: packages(root) },
    server: { port: Number(process.env.PORT ?? 4391), strictPort: false, host: '127.0.0.1', hmr: false, watch: null, fs: { allow: [root, cacheDir, fs.realpathSync(path.join(root, 'node_modules'))] } },
    plugins: [{ name: 'files', configureServer(s: any) { s.middlewares.use((q: any, res: any, next: any) => { if (!answer(q.url.split('?')[0], res)) next(); }); } }],
  });
  await server.listen();
  return { base: `http://127.0.0.1:${(server.httpServer!.address() as any).port}`, close: () => server.close() };
}
/** The page as it is published: built and minified as `npm run build` does it, into `outDir`, and served from there. */
export async function serveBuilt(root: string, outDir: string) {
  await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
  const server = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: Number(process.env.PORT ?? 4391), strictPort: false, host: '127.0.0.1' } });
  return { base: `http://127.0.0.1:${(server.httpServer.address() as any).port}`, close: () => new Promise<void>((ok) => { server.httpServer.close(() => ok()); (server.httpServer as any).closeAllConnections?.(); }) };
}
export async function openBrowser() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  return chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}
/** No one outside is asked anything. */
export const alone = (ctx: any, base: string) => ctx.route('**/*', (r: any) => (new URL(r.request().url()).origin === base || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
