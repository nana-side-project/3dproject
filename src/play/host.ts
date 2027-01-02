// The page's side of the trial (?play=1 only; main.ts brings this file in by import() when the island is there). It makes the isle, lets its time run
// in steps, tells it the page's weather, and shows it: the figure, the pieces, the dry ground, the camera. What is true is the isle's (src/isle); nothing is
// decided here. Who moves the body is set from outside (ride): an Actor, and where it looks. Whatever makes three.js objects does it inside quietly()
// (core/quietly.ts): they draw their ids from the residents' chance.
import * as THREE from 'three';
import { makeWorld, hold, opening, STAND_IN, STEPS, MOST } from '../isle';
import type { Actor, Door, PieceId, Pose, V3, World } from '../isle/types';
import { BODIES, type Who } from '../actors/bodies';
import { habit } from '../actors/habit';
import { quietly } from '../core/quietly';
import { U } from '../render/common';
import type { Weather } from '../time/weather';
import { SITE, GUEST, asSolids, landOf } from './land';
import { bulkOf } from './bulk';
import { makeLook, type Logs, type Look } from './look';
import { makeFigure, type Figure } from './figure';
import { handsOf, makeEyeCam } from './eye-cam';
import { makeHours, hoursReady, skyOf, type Call } from './hours';
import { makeDry, type Dry } from './dry';
import { isleSave } from './own-save';
import { makeRider } from './asker';

/** Where the one who steers looks, and what it offers to a place. yaw: a heading, as the body's. touches false: drawn pale. */
export interface Sight { yaw: number; pitch: number; aim: { id: PieceId; pose: Pose; touches: boolean } | null; at: PieceId | null }
/** Whoever moves the body. Without a sight (a habit, a script) the camera follows by itself. */
export interface Rider extends Actor { readonly sight?: Sight; /** once a picture, when the camera is set */ frame?(dt: number): void }
interface Page { canvas: HTMLCanvasElement; group: THREE.Group; weather: () => Weather; again: () => void; /** for looking only: the light of midday, or of the hour it is; and whether it is dark now */ light: (day: boolean) => void; lit: () => 'dark' | 'light'; ghosts: () => { cut(eye: THREE.Vector3, ask: (() => THREE.Vector3[]) | null): void } | undefined }
const BESIDE = 'beside';
type Hours = ReturnType<typeof makeHours>;
export interface Host {
  world: World; door: Door; standIn: typeof STAND_IN; readonly hours: Hours; /** in the body: the camera is its */ on: boolean; readonly who: Who; readonly look: Look | null; readonly figure: Figure | null; readonly dry: Dry | null; rider: Rider | null;
  ride(r: Rider | null): void; /** an hour of the record, for three minutes */ call(c: Call | null): void;
  /** The other one, who makes itself a dry place by a habit (actors/habit.ts), beside whoever steers: same door, same numbers, same stock. Called, and sent to rest. */ beside(on: boolean): void; readonly other: { readonly says: string; readonly on: boolean } | null;
  /** The light of day whatever the hour, or the hour's own. */ light(on: boolean): void; lit(): 'dark' | 'light';
  /** From the camera through a point of the screen (-1..1, y up). */ ray(nx: number, ny: number): { from: V3; way: V3 };
  /** Before the page's own camera is moved; camera: null, it is not ours now. */ frame(dt: number, camera: THREE.PerspectiveCamera | null): void; marks: () => THREE.Vector3[];
}
/** ?body= one of the five; the newcomer without it. Each has its own row in the isle, so that one kept there is not taken for another. */
const asked = (): Who => { const w = new URLSearchParams(location.search).get('body'); return w && Object.hasOwn(BODIES, w) ? w as Who : 'newcomer'; };
export function makeHost(T: Parameters<typeof landOf>[0] & { logs?: Logs }, sea: (x: number, z: number) => number, page: Page, who: Who = asked()): Host {
  const me = who === 'newcomer' ? GUEST : `${GUEST}-${who}`, land = landOf(T, sea), world = makeWorld(land, hold, isleSave.read() ?? { seed: 1, opening: opening(land, SITE.x, SITE.z) }), door = world.enter(me, BODIES[who], [SITE.x, 0, SITE.z]), isle = world.isle; T.solids?.source(asSolids(isle, land.h));
  const hours = makeHours(), eyes = makeEyeCam(land), last = quietly(() => ({ cam: new THREE.PerspectiveCamera(), p: new THREE.Vector3() })); let from = 0, owed = 0, look: Look | null = null, figure: Figure | null = null, dry: Dry | null = null, was: V3 = [...isle.bodies[me].p], now = was, h0 = isle.bodies[me].head, h1 = h0;
  bulkOf((b) => quietly(() => { look = makeLook(page.group, b, land, T.logs ?? null); look.stepped(isle); figure = makeFigure(page.group, b, land, who); dry = makeDry(page.group, land, hold.felt); }));
  void hoursReady;
  // (the one beside: kept in the isle as anyone, its habit not: after a page is opened again it looks about and begins anew)
  let next: { door: Door; mind: ReturnType<typeof habit>; on: boolean; figure: Figure | null; p: [V3, V3]; h: [number, number]; face: number } | null = null;
  const beside = (on: boolean) => {
    if (next) { if (on && !next.on) next.mind = habit({ wind: () => from }); next.on = on; return; } if (!on) return;
    const d = world.enter(BESIDE, BODIES.newcomer, [SITE.x, 0, SITE.z]), b = isle.bodies[BESIDE], n = next = { door: d, mind: habit({ wind: () => from }), on, figure: null as Figure | null, p: [[...b.p], [...b.p]] as [V3, V3], h: [b.head, b.head] as [number, number], face: b.head };
    bulkOf((b) => quietly(() => { n.figure = makeFigure(page.group, b, land, 'newcomer'); }));
  };
  if (isle.bodies[BESIDE]) beside(true);
  const host: Host = {
    world, door, standIn: STAND_IN, hours, on: true, who, rider: null, get look() { return look; }, get figure() { return figure; }, get dry() { return dry; },
    beside, get other() { return next && { says: next.mind.says, on: next.on }; }, ride(r) { host.rider = r; }, call(c) { hours.call(c); page.again(); }, light: page.light, lit: page.lit,
    ray(nx, ny) { const c = last.cam, v = last.p.set(nx, ny, 0.5).unproject(c).sub(c.position).normalize(); return { from: [c.position.x, c.position.y, c.position.z], way: [v.x, v.y, v.z] }; },
    marks: () => figure?.marks() ?? [],
    frame(dt, camera) {
      if (hours.tick(dt)) page.again();
      const sun = U.uAirSun.value as THREE.Vector3, sky = skyOf(page.weather(), [sun.x, sun.y, sun.z]); owed += Math.min(dt, MOST); from = sky.from;
      while (owed >= 1 / STEPS) { owed -= 1 / STEPS; host.rider?.step(door, 1 / STEPS); if (next) { if (next.on) next.mind.step(next.door, 1 / STEPS); else next.door.drive({ go: isle.bodies[BESIDE].head, pace: 0, keep: false }); } world.step(sky); if (next) { const q = isle.bodies[BESIDE]; next.p = [next.p[1], [...q.p]]; next.h = [next.h[1], q.head]; } const b = isle.bodies[me]; was = now; now = [...b.p]; h0 = h1; h1 = b.head; look?.stepped(isle); }
      const k = owed * STEPS, b = isle.bodies[me], p: V3 = [was[0] + (now[0] - was[0]) * k, was[1] + (now[1] - was[1]) * k, was[2] + (now[2] - was[2]) * k], turn = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)), head = h0 + turn * k, sight = host.rider?.sight ?? null;
      quietly(() => { if (!look || !figure) return; look.offer(sight?.aim ?? null); face += Math.atan2(Math.sin(head - face), Math.cos(head - face)) * (1 - Math.exp(-dt * 9)); figure.draw(b, p, face, dt, isle, me, look, k);
        if (next?.figure) { const n = next, [o, w] = n.p; n.face += Math.atan2(Math.sin(n.h[1] - n.face), Math.cos(n.h[1] - n.face)) * (1 - Math.exp(-dt * 9)); next.figure.draw(isle.bodies[BESIDE], [o[0] + (w[0] - o[0]) * k, o[1] + (w[1] - o[1]) * k, o[2] + (w[2] - o[2]) * k], n.face, dt, isle, BESIDE, look, k); }
        look.draw(isle, k); dry?.tick(dt, isle, sky); });
      if (camera) { const x = isle.pieces[b.hold ?? b.drags ?? '']; eyes.put(camera, p, b.lies ? b.spec.low : b.spec.tall, head, x?.len ?? 0, Math.min(1, Math.hypot(now[0] - was[0], now[2] - was[2]) * STEPS / b.spec.walk), sight, isle, dt, handsOf(isle, me)); camera.updateMatrixWorld(); last.cam.copy(camera); }
      host.rider?.frame?.(dt);
    },
  };
  // (the one at the keys: src/play/asker.ts. Into the body at once; its camera is there before its figure is)
  let face = h0; const rider = makeRider(host, page.canvas, who); rider.look(h0); host.ride(rider); rider.enter(); return host;
}
