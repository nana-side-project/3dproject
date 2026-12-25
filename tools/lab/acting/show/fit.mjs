// A film brought under a size (two passes; the picture stays 1280x720, 30 a second).
//   node tools/lab/acting/show/fit.mjs <folder of masters> <folder of finished films> [MB, 2.8] [name ...]
// Needs ffmpeg. show.mjs --film writes the masters (large); a film with a moving camera over sand needs most of the room.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const [from, to, mb = '2.8', ...names] = process.argv.slice(2); if (!to) { console.error('fit.mjs <masters> <finished> [MB] [name ...]'); process.exit(1) }
fs.mkdirSync(to, { recursive: true })
const run = a => new Promise((ok, no) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }).on('close', c => c ? no(Error('ffmpeg ' + c)) : ok()))
const one = async f => {
  const i = path.join(from, f), o = path.join(to, f), s = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', i]).stdout, log = path.join(os.tmpdir(), `fit-${process.pid}-${f}`)
  const k = Math.min(4500, Math.floor(+mb * 8000 / s)), v = ['-i', i, '-an', '-c:v', 'libx264', '-b:v', k + 'k', '-preset', 'slower', '-pix_fmt', 'yuv420p', '-r', '30', '-passlogfile', log]
  await run([...v, '-pass', '1', '-f', 'null', '-']); await run([...v, '-pass', '2', '-movflags', '+faststart', o]); for (const x of fs.readdirSync(os.tmpdir())) if (x.startsWith(path.basename(log))) fs.rmSync(path.join(os.tmpdir(), x))
  console.log(f, s.toFixed(1) + ' s', k + ' kbit/s', (fs.statSync(o).size / 1e6).toFixed(2) + ' MB')
}
const todo = fs.readdirSync(from).filter(f => f.endsWith('.mp4') && (!names.length || names.includes(f.slice(0, -4))))
await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await one(todo.shift()) }))
