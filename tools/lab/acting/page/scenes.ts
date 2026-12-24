// The scenes that can be filmed. A scene sets up its island and its residents' steps and says how to look at it.
import * as THREE from 'three';
import type { Id, Snap } from '../../../../src/robots/acting/types';
import { Life, type Isle } from './isle';
import type { Part } from './mini';
import { stickDoer } from './stick';
import { geo, house, hutParts, lib, mats } from './world';
import { carry, forkRaise, ropeRaise, type Doer } from '../../../../src/robots/acting/jobs';
import { spot } from '../../../../src/robots/acting/props';

export interface Built { lives: { life: Life; part: Part }[]; dur: number; look: () => { x: number; y: number; z: number }; yaw: number; wide?: [number, number]; frames?: number[]; high?: number }
export interface SceneDef { name: string; who: Id | 'all'; about: string; make(isle: Isle): Built }
const q = (o: THREE.Object3D) => { const w = new THREE.Quaternion(); o.getWorldQuaternion(w); return { x: w.x, y: w.y, z: w.z, w: w.w }; };
const pos = (o: THREE.Object3D) => { const w = new THREE.Vector3(); o.getWorldPosition(w); return { x: w.x, y: w.y, z: w.z }; };

export const SCENES: SceneDef[] = [];
const add = (d: SceneDef) => SCENES.push(d);

/* ---------- the rehearsals of 3.4: fork, rope ---------- */
add({ name: 'fork', who: 'dot', about: 'Dot fits a beam of the hut with the folding fork (place, 7 s)', make(isle) {
  const parts = hutParts(), g = new THREE.Group(); g.add(...parts); isle.group.add(g); for (let k = 0; k < 6; k++) parts[k].visible = true; g.updateMatrixWorld(true);
  const slot = parts[6], P = pos(slot), Q = q(slot), life = new Life('dot', 0.9, 4.6, Math.PI, [
    { kind: 'place', act: 'hammer', dur: 7, to: [0, 1.6], holds: 'piece', gets: '', end: () => { slot.visible = true; } }, { kind: 'wander', act: 'idle', dur: 1.2 }, { kind: 'gather', act: 'pick', dur: 4, to: [-3, 4.5] }], isle, 'piece');
  const d = stickDoer('dot', lib);
  return { lives: [{ life, part: { doer: d, stand: (s) => s.kind === 'place' ? { x: 0, z: P.z + 0.74, head: Math.PI, cap: 1.3 } : null, play(s, c, h, p) { if (s.kind === 'place' && s.arrived) forkRaise(d, s, c, h, p, { shape: 'piece', size: 1, place: spot('world', P, Q), half: 0.045, tail: true }, 0); else carry(d, s, c, h, p); } } }], dur: 14.5, look: () => ({ x: 0, y: 0.95, z: 1.1 }), yaw: 0.9, high: 1.6, frames: [2.5, 5.2, 5.9, 6.6, 7.3, 8.1, 8.8, 9.4, 9.9, 10.6, 11.3, 12.2] };
} });
add({ name: 'rope', who: 'dot', about: 'Dot hoists a rafter of the house by a rope over the ridge (the last 18 s of a job of 40)', make(isle) {
  const H = house(); isle.group.add(H.group); for (let k = 0; k < 16; k++) H.parts[k].visible = true; H.group.updateMatrixWorld(true);
  const slot = H.parts[20], a = { x: -1.85, y: 1.6, z: 0 }, b = { x: 0, y: 3.45, z: 0 };
  const life = new Life('dot', 2.9, 0.4, -Math.PI / 2, [{ kind: 'house', act: 'work', dur: 40, from: 22.4, gets: '', end: () => { slot.visible = true; } }, { kind: 'wander', act: 'idle', dur: 2 }], isle, ''); life.s.rate = 1;
  const d = stickDoer('dot', lib), len = Math.hypot(1.85, 1.85);
  return { lives: [{ life, part: { doer: d, stand: () => ({ x: 2.75, z: 0.4, head: Math.atan2(-2.75, -0.4), cap: 1.3 }), play(s, c, h, p) { if (s.kind === 'house') ropeRaise(d, s, c, h, p, { shape: 'long', size: 1, a, b, lie: { a: { x: -1.75 - len * 0.98, y: 0.035, z: 0.1 }, b: { x: -1.75, y: 0.04, z: 0 } }, over: { x: 0, y: 3.5, z: 0.02 } }, 0); } } }], dur: 19, look: () => ({ x: 0.6, y: 1.6, z: 0 }), yaw: 0.35, high: 1.6, wide: [900, 520], frames: [0.4, 1.6, 3, 4.6, 6, 7.4, 8.8, 10.2, 11.6, 13, 15, 17] };
} });
export type { Doer, Snap }; void geo; void mats;
