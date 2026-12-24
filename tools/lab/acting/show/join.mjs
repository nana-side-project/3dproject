// The joined film: the best moments of the twelve, one resident after another, with nothing on them but the name (Japanese).
//   node tools/lab/acting/show/join.mjs <folder of the twelve films, best the masters> [out.mp4]
// Needs ffmpeg with drawtext, and a Japanese font (FONT=...; IPA Gothic by default).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const [dir, out = path.join(dir ?? '.', 'all.mp4')] = process.argv.slice(2), font = process.env.FONT ?? '/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'
if (!dir) { console.error('join.mjs <folder> [out.mp4]'); process.exit(1) }
// (film, from, upto: seconds of the film as it is shown)
const PARTS = [
  ['ドット', [['dot-log', .8, 7], ['dot-bench', 3.6, 8.2], ['dot-think', 5.4, 11.4]]],
  ['ランタン', [['lantern-probe', .2, 4.4], ['lantern-cairn', 1.2, 4.4], ['lantern-cairn', 5.7, 10.2], ['lantern-meet', 1, 5]]],
  ['ラッコ', [['rakko-shell', .2, 1.6], ['rakko-shell', 3.2, 7.6], ['rakko-sea', 9.2, 13.4], ['rakko-give', .8, 5.8]]],
  ['カメマル', [['kame-crawl', 0, 4], ['kame-coconut', 4.8, 10.2], ['kame-glad', 1.6, 6.2]]],
]
const FADE = .4, args = ['-y', '-loglevel', 'error'], f = [], ends = []; let n = 0, all = 0
PARTS.forEach(([name, clips], k) => {
  const len = clips.reduce((s, [, a, b]) => s + b - a, 0), tags = clips.map(([film, a, b]) => { args.push('-i', path.join(dir, film + '.mp4')); f.push(`[${n}:v]trim=${a}:${b},setpts=PTS-STARTPTS[c${n}]`); return `[c${n++}]` }), t = `if(lt(t,.5),0,if(lt(t,1.1),(t-.5)/.6,if(lt(t,3.4),1,max(0,(4-t)/.6))))`
  f.push(`${tags.join('')}concat=n=${tags.length}:v=1,drawtext=fontfile=${font}:text='${name}':fontsize=46:fontcolor=0x2b3a42:x=64:y=h-th-58:alpha='${t}',fade=t=in:d=${FADE}:color=0xf3f1ec,fade=t=out:st=${(len - FADE).toFixed(3)}:d=${FADE}:color=0xf3f1ec[p${k}]`); ends.push(`[p${k}]`); all += len
})
f.push(`${ends.join('')}concat=n=${ends.length}:v=1[v]`)
const crf = process.env.CRF ?? '24', r = spawnSync('ffmpeg', [...args, '-filter_complex', f.join(';'), '-map', '[v]', '-r', '30', '-c:v', 'libx264', '-crf', crf, '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (r.status) process.exit(1)
console.log(out, all.toFixed(1) + ' s', (fs.statSync(out).size / 1e6).toFixed(2) + ' MB')
