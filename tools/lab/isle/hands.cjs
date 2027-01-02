// LAB: serves tools/lab/isle/hands.ts as a page of its own (bundled in memory), for trying keys and fingers without the island.
//   node tools/lab/isle/hands.cjs            http://localhost:4396/?play=1   (&byhand: no clock; window.live.step(n))
//   require('./hands.cjs').serve(port)       for a script
const http = require('http'), path = require('path'), root = path.join(__dirname, '../../..'), esbuild = require(path.join(root, 'node_modules/esbuild'));
exports.serve = async (port = 0) => {
  const js = esbuild.buildSync({ entryPoints: [path.join(__dirname, 'hands.ts')], bundle: true, write: false, format: 'esm', define: { 'import.meta.env': '{}' } }).outputFiles[0].text;
  const srv = http.createServer((q, a) => { a.writeHead(200, { 'content-type': 'text/html' }); a.end(`<!doctype html><meta charset=utf8><meta name=viewport content="width=device-width"><style>html,body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh;touch-action:none}[hidden]{display:none!important}:root{--f-body:"Noto Sans JP","Hiragino Sans",sans-serif;--f-mono:monospace}</style><body><canvas id=scene></canvas><script type=module>${js.replace(/<\/script/g, '<\\/script')}</script>`); });
  await new Promise((ok) => srv.listen(port, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${srv.address().port}/?play=1`, close: () => { srv.close(); srv.closeAllConnections?.(); } };
};
if (require.main === module) exports.serve(4396).then((s) => console.log(s.url));
