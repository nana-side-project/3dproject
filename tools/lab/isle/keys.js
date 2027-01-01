// Records the keys and the mouse on an open page, for tools/lab/isle/page.cjs KEYS=. Paste into the browser's console, play, then call keysDone():
// the recording is saved as keys.json. Each row: { t: seconds since the start, type, code, key, button, shiftKey, movementX, movementY, deltaY, x, y }
// (x, y: where, 0..1 of the page). By hand it can be written as short as [{"t":0,"type":"keydown","code":"KeyW"},{"t":2,"type":"keyup","code":"KeyW"}].
(() => {
  const t0 = performance.now(), rows = [], r3 = (v) => Math.round(v * 1000) / 1000, kinds = ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'contextmenu', 'wheel'];
  const on = (e) => { if (e.repeat) return; const o = { t: r3((performance.now() - t0) / 1000), type: e.type }; for (const k of ['code', 'key', 'button', 'buttons', 'shiftKey', 'movementX', 'movementY', 'deltaX', 'deltaY']) if (e[k]) o[k] = e[k]; if (e.clientX !== undefined) { o.x = r3(e.clientX / innerWidth); o.y = r3(e.clientY / innerHeight); } rows.push(o); };
  for (const k of kinds) addEventListener(k, on, { capture: true, passive: true });
  window.keysDone = () => { for (const k of kinds) removeEventListener(k, on, { capture: true }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(rows)], { type: 'application/json' })); a.download = 'keys.json'; a.click(); return rows.length; };
})();
