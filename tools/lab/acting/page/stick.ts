// Stick bodies for filming before the real ones are here: the joint and marker names of DESIGN.md 5, plain round parts,
// roughly the outline of each. Also how the shared channels turn those joints (Character.apply for a stick).
import * as THREE from 'three';
import type { Id, Joint, Rig, Snap, Timing, V3, Quat, Chan } from '../../../../src/robots/acting/types';
import { CORE, indexOf, type Carry, type Doer, type Index } from '../../../../src/robots/acting/jobs';
import { gripsOf, spot, turned, type Library } from '../../../../src/robots/acting/props';
import { L, R } from '../../../../src/robots/acting/hands';

const COL: Record<string, number> = { shell: 0xe9e1cf, dark: 0x2c3138, orange: 0xe07a3c, teal: 0x2f9c95, grey: 0x9aa0a2, glow: 0xaef4ff, fur: 0x9a7455, pale: 0xd9c3a2, scarf: 0x3f8f6a, green: 0x5f9a72, skin: 0x86a98a, eye: 0x15181c, white: 0xf4f1e8 };
type Part = ['ball', string, number, number, number, number, number, number] | ['rod', string, number, number, number, number, number, number, number] | ['box', string, number, number, number, number, number, number];
type Def = [name: string, parent: string, x: number, y: number, z: number, parts?: Part[]];
const both = (f: (s: number, n: string) => Def[]) => [...f(1, 'L'), ...f(-1, 'R')];

const DOT: Def[] = [
  ['JBody', '', 0, 0.36, 0, [['box', 'shell', 0, 0.02, 0, 0.2, 0.1, 0.16]]],
  ['JChest', 'JBody', 0, 0.08, 0, [['box', 'orange', 0, 0.0, 0, 0.22, 0.03, 0.17], ['box', 'shell', 0, 0.09, 0, 0.24, 0.17, 0.18], ['box', 'teal', 0, 0.09, -0.12, 0.17, 0.17, 0.08]]],
  ['JNeck', 'JChest', 0, 0.2, 0, [['rod', 'dark', 0, -0.02, 0, 0, 0.06, 0, 0.035]]],
  ['JHead', 'JNeck', 0, 0.05, 0.01, [['box', 'shell', 0, 0.2, 0, 0.46, 0.35, 0.3], ['box', 'dark', 0, 0.2, 0.14, 0.38, 0.27, 0.04], ['rod', 'grey', 0.12, 0.37, 0, 0.12, 0.45, 0, 0.008], ['ball', 'orange', 0.12, 0.47, 0, 0.022, 0.022, 0.022]]],
  ...both((s, n) => [
    ['JEye' + n, 'JHead', s * 0.09, 0.21, 0.165, [['ball', 'glow', 0, 0, 0, 0.034, 0.045, 0.012]]],
    ['JArm' + n, 'JChest', s * 0.155, 0.14, 0, [['ball', 'orange', 0, 0, 0, 0.042, 0.042, 0.042], ['rod', 'grey', 0, 0, 0, 0, -0.165, 0, 0.022]]],
    ['JFore' + n, 'JArm' + n, 0, -0.165, 0, [['ball', 'grey', 0, 0, 0, 0.027, 0.027, 0.027], ['rod', 'shell', 0, 0, 0, 0, -0.15, 0, 0.03], ['rod', 'teal', 0, -0.13, 0, 0, -0.16, 0, 0.034]]],
    ['JHand' + n, 'JFore' + n, 0, -0.165, 0, [['box', 'orange', 0, -0.035, 0, 0.022, 0.06, 0.05]]],
    ['JFingers' + n, 'JHand' + n, 0, -0.065, 0, [['box', 'orange', 0, -0.02, 0, 0.018, 0.05, 0.05]]],
    ['JThumb' + n, 'JHand' + n, 0, -0.03, 0.028, [['box', 'orange', 0, -0.012, 0.01, 0.016, 0.034, 0.018]]],
    ['JThigh' + n, 'JBody', s * 0.075, 0, 0, [['ball', 'orange', 0, 0, 0, 0.042, 0.042, 0.042], ['rod', 'grey', 0, 0, 0, 0, -0.16, 0, 0.027]]],
    ['JShin' + n, 'JThigh' + n, 0, -0.16, 0, [['rod', 'shell', 0, 0, 0, 0, -0.16, 0, 0.034]]],
    ['JFoot' + n, 'JShin' + n, 0, -0.16, 0, [['box', 'orange', 0, -0.045, 0.03, 0.09, 0.06, 0.16]]],
  ] as Def[]),
];
const LANTERN: Def[] = [
  ['JBody', '', 0, 0.44, 0, [['rod', 'grey', 0, 0, 0, 0, -0.14, 0, 0.1]]],
  ['JTop', 'JBody', 0, 0.05, 0, [['box', 'white', 0, 0.17, 0, 0.34, 0.32, 0.26], ['box', 'dark', 0, 0.17, 0.125, 0.3, 0.28, 0.02], ['box', 'grey', 0, 0.36, -0.02, 0.24, 0.02, 0.18]]],
  ['JRing', 'JTop', 0, 0.17, 0.14], ['JDot', 'JRing', 0, 0, 0.01, [['ball', 'glow', 0, 0, 0, 0.022, 0.022, 0.012]]],
  ['JTray', 'JBody', 0, -0.03, 0.22, [['box', 'grey', 0, 0, 0.04, 0.26, 0.012, 0.22]]],
  ...([['FL', 1, 1], ['FR', -1, 1], ['HL', 1, -1], ['HR', -1, -1]] as [string, number, number][]).flatMap(([n, s, f]) => [
    ['JHip' + n, 'JBody', s * 0.15, 0, f * 0.12, [['ball', 'orange', 0, 0, 0, 0.045, 0.045, 0.045]]],
    ['JThigh' + n, 'JHip' + n, s * 0.03, 0, f * 0.02, [['rod', 'grey', 0, 0, 0, s * 0.13, 0.17, f * 0.08, 0.018]]],
    ['JShin' + n, 'JThigh' + n, s * 0.13, 0.17, f * 0.08, [['ball', 'orange', 0, 0, 0, 0.027, 0.027, 0.027], ['rod', 'white', 0, 0, 0, s * 0.03, -0.55, f * 0.04, 0.02]]],
    ['JFoot' + n, 'JShin' + n, s * 0.03, -0.55, f * 0.04, [['ball', 'orange', 0, -0.03, 0, 0.045, 0.03, 0.045]]],
  ] as Def[]),
];
const RAKKO: Def[] = [
  ['JHip', '', 0, 0.2, 0, [['ball', 'fur', 0, 0, -0.02, 0.2, 0.2, 0.19]]],
  ['JWaist', 'JHip', 0, 0.16, 0.01, [['ball', 'fur', 0, 0, 0, 0.17, 0.17, 0.16], ['ball', 'pale', 0, 0, 0.05, 0.12, 0.17, 0.12]]],
  ['JChest', 'JWaist', 0, 0.16, 0, [['ball', 'fur', 0, 0.02, 0, 0.155, 0.15, 0.14], ['ball', 'scarf', 0, 0.1, 0, 0.15, 0.05, 0.14]]],
  ['JNeck', 'JChest', 0, 0.12, 0.01], ['JHead', 'JNeck', 0, 0.05, 0.02, [['ball', 'pale', 0, 0.1, 0, 0.16, 0.14, 0.15], ['ball', 'white', 0, 0.06, 0.12, 0.08, 0.055, 0.05], ['ball', 'eye', 0, 0.09, 0.17, 0.022, 0.016, 0.016]]],
  ['JTail', 'JHip', 0, -0.12, -0.18, [['rod', 'fur', 0, 0, 0, 0, -0.03, -0.24, 0.05]]],
  ...both((s, n) => [
    ['JEye' + n, 'JHead', s * 0.075, 0.12, 0.12, [['ball', 'eye', 0, 0, 0, 0.022, 0.026, 0.016]]],
    ['JArm' + n, 'JChest', s * 0.13, 0.04, 0.05, [['rod', 'fur', 0, 0, 0, 0, -0.12, 0.03, 0.05]]],
    ['JElbow' + n, 'JArm' + n, 0, -0.12, 0.03, [['rod', 'fur', 0, 0, 0, 0, -0.1, 0.05, 0.043]]],
    ['JPaw' + n, 'JElbow' + n, 0, -0.1, 0.05, [['ball', 'pale', 0, -0.02, 0.01, 0.04, 0.035, 0.045]]],
    ['JThigh' + n, 'JHip', s * 0.1, -0.06, 0.04, [['ball', 'fur', 0, -0.02, 0, 0.08, 0.08, 0.09]]],
    ['JKnee' + n, 'JThigh' + n, 0, -0.06, 0.04, [['rod', 'fur', 0, 0, 0, 0, -0.05, -0.03, 0.045]]],
    ['JFoot' + n, 'JKnee' + n, 0, -0.05, -0.03, [['ball', 'eye', 0, -0.01, 0.07, 0.055, 0.022, 0.1]]],
  ] as Def[]),
];
const KAME: Def[] = [
  ['JBody', '', 0, 0.22, 0, [['ball', 'green', 0, 0.05, 0, 0.36, 0.2, 0.42], ['ball', 'pale', 0, -0.06, 0, 0.32, 0.12, 0.38]]],
  ['JNeck', 'JBody', 0, 0.02, 0.36, [['rod', 'skin', 0, 0, 0, 0, 0.07, 0.17, 0.075]]],
  ['JHead', 'JNeck', 0, 0.09, 0.2, [['ball', 'skin', 0, 0.02, 0.05, 0.12, 0.11, 0.15], ['ball', 'eye', 0.1, 0.05, 0.08, 0.02, 0.026, 0.026], ['ball', 'eye', -0.1, 0.05, 0.08, 0.02, 0.026, 0.026]]],
  ['JSprout', 'JBody', 0, 0.25, -0.05, [['rod', 'green', 0, 0, 0, 0, 0.1, 0, 0.01], ['ball', 'scarf', 0.05, 0.12, 0, 0.055, 0.02, 0.035], ['ball', 'scarf', -0.05, 0.12, 0, 0.055, 0.02, 0.035]]],
  ...both((s, n) => [
    ['JFront' + n, 'JBody', s * 0.28, -0.03, 0.22, [['rod', 'skin', 0, 0, 0, s * 0.2, -0.08, 0.05, 0.05]]],
    ['JWrist' + n, 'JFront' + n, s * 0.2, -0.08, 0.05, [['ball', 'skin', s * 0.09, -0.03, 0, 0.13, 0.022, 0.08]]],
    ['JBack' + n, 'JBody', s * 0.2, -0.1, -0.32, [['ball', 'skin', s * 0.05, -0.05, -0.06, 0.09, 0.022, 0.1]]],
  ] as Def[]),
];
const DEFS: Record<Id, Def[]> = { dot: DOT, lantern: LANTERN, rakko: RAKKO, kame: KAME };
const two = (f: (s: number, n: string, l: string) => [string, string, V3, V3?][]) => [...f(1, 'L', 'l'), ...f(-1, 'R', 'r')];
const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
// marker, joint, place, turn (x y z)
const MARKS: Record<Id, [string, string, V3, V3?][]> = {
  dot: [['at_look', 'JHead', v(0, 0.21, 0.17)], ['at_carry', 'JChest', v(0, 0.06, 0.2)], ['at_chest', 'JChest', v(0, 0.08, 0.1)], ['at_shoulder', 'JChest', v(0.17, 0.2, 0.02)], ['at_stow', 'JChest', v(-0.03, 0.0, -0.17), v(0.12, 0, 0.35)], ['at_light', 'JHead', v(0.12, 0.47, 0)], ['at_chin', 'JHead', v(-0.12, 0.02, 0.19)],
    ...two((s, n, l) => [['at_hand_' + l, 'JHand' + n, v(0, -0.06, 0), v(0, -Math.PI / 2 * s, 0)], ['at_forearm_' + l, 'JFore' + n, v(0, -0.1, 0.03)], ['at_sole_' + l, 'JFoot' + n, v(0, -0.075, 0.03)]])],
  lantern: [['at_look', 'JTop', v(0, 0.17, 0.15)], ['at_tray', 'JTray', v(0, 0.01, 0.05)], ['at_carry', 'JTray', v(0, 0.01, 0.05)], ['at_chest', 'JTop', v(0, 0.02, 0.14)], ['at_stow', 'JTray', v(0, -0.02, 0)], ['at_light', 'JBody', v(0, -0.14, 0)], ['at_seat', 'JBody', v(0, -0.16, 0)],
    ...(['FL', 'FR', 'HL', 'HR'].flatMap((n) => [['at_sole_' + n.toLowerCase(), 'JFoot' + n, v(0, -0.06, 0)]]) as [string, string, V3][]), ['at_foot_fl', 'JFootFL', v(0, -0.06, 0)], ['at_foot_fr', 'JFootFR', v(0, -0.06, 0)]],
  rakko: [['at_look', 'JHead', v(0, 0.11, 0.15)], ['at_nose', 'JHead', v(0, 0.09, 0.185)], ['at_carry', 'JChest', v(0, -0.06, 0.24)], ['at_hug', 'JChest', v(0, -0.07, 0.25)], ['at_belly', 'JWaist', v(0, 0.05, 0.2)], ['at_pouch', 'JChest', v(0.13, -0.06, 0.02)], ['at_chest', 'JChest', v(0, 0, 0.14)], ['at_stow', 'JChest', v(0.13, -0.06, 0.02)], ['at_light', 'JChest', v(0, 0.05, 0.16)],
    ...two((s, n, l) => [['at_paw_' + l, 'JPaw' + n, v(0, -0.045, 0.02), v(0, -Math.PI / 2 * s, 0)], ['at_sole_' + l, 'JFoot' + n, v(0, -0.03, 0.07)]])],
  kame: [['at_look', 'JHead', v(0, 0.05, 0.18)], ['at_nose', 'JHead', v(0, 0.02, 0.2)], ['at_nape', 'JBody', v(0, 0.19, 0.3)], ['at_carry', 'JBody', v(0, 0.19, 0.3)], ['at_belly', 'JBody', v(0, -0.18, 0)], ['at_chin', 'JHead', v(0, -0.07, 0.05)], ['at_chest', 'JBody', v(0, 0, 0.4)], ['at_stow', 'JBody', v(0, 0, 0)], ['at_light', 'JHead', v(0, 0.05, 0.2)],
    ...two((s, n, l) => [['at_flip_' + l, 'JWrist' + n, v(s * 0.13, -0.045, 0)], ['at_sole_' + l, 'JWrist' + n, v(s * 0.13, -0.045, 0)]])],
};
const HEIGHT: Record<Id, number> = { dot: 1.18, lantern: 0.83, rakko: 0.93, kame: 0.5 };

export interface StickBody { root: THREE.Group; rig: Rig }
export function stickBody(id: Id, plain?: THREE.Material): StickBody {
  const root = new THREE.Group(), joints: Record<string, Joint> = {}, marks: Record<string, Joint> = {}, mats: Record<string, THREE.Material> = {};
  const mat = (c: string) => plain ?? (mats[c] ??= c === 'glow' ? new THREE.MeshBasicMaterial({ color: COL[c] }) : new THREE.MeshStandardMaterial({ color: COL[c], roughness: 0.75 }));
  const joint = (n: string, node: THREE.Object3D, table: Record<string, Joint>) => { node.name = n; table[n] = { name: n, node, rest: { p: v(node.position.x, node.position.y, node.position.z), q: { x: node.quaternion.x, y: node.quaternion.y, z: node.quaternion.z, w: node.quaternion.w } }, limit: null, pole: null }; };
  for (const [n, par, x, y, z, parts] of DEFS[id]) {
    const o = new THREE.Group(); o.position.set(x, y, z); (par ? joints[par].node as THREE.Object3D : root).add(o); joint(n, o, joints);
    for (const p of parts ?? []) {
      let m: THREE.Mesh;
      if (p[0] === 'ball') { m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat(p[1])); m.position.set(p[2], p[3], p[4]); m.scale.set(p[5], p[6], p[7]); }
      else if (p[0] === 'box') { m = new THREE.Mesh(new THREE.BoxGeometry(p[5], p[6], p[7]), mat(p[1])); m.position.set(p[2], p[3], p[4]); }
      else { const a = new THREE.Vector3(p[2], p[3], p[4]), b = new THREE.Vector3(p[5], p[6], p[7]), l = a.distanceTo(b); m = new THREE.Mesh(new THREE.CapsuleGeometry(p[8], l, 4, 10), mat(p[1])); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); }
      m.castShadow = m.receiveShadow = true; o.add(m);
    }
  }
  if (id === 'lantern') { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 32), new THREE.MeshBasicMaterial({ color: COL.glow })); (joints.JRing.node as THREE.Group).add(ring); ring.name = 'ring'; }
  for (const [n, j, p, r] of MARKS[id]) { const o = new THREE.Object3D(); o.position.set(p.x, p.y, p.z); if (r) o.rotation.set(r.x, r.y, r.z); (joints[j].node as THREE.Object3D).add(o); joint(n, o, marks); }
  root.updateMatrixWorld(true);
  return { root, rig: { id, joints, marks, soles: Object.keys(marks).filter((k) => k.startsWith('at_sole')).map((name) => ({ name, len: 0.15, wid: 0.08 })), height: HEIGHT[id] } };
}

/* ---------- the timing table of DESIGN.md 2, and a doer for each stick ---------- */
export const TIMING: Record<Id, Timing> = {
  dot: { delay: 0.15, half: { head: 0.09, chest: 0.13, arms: 0.08, body: 0.13 }, over: 0.12, hold: 0.3, pick: [0.12, 0.35, 0.45, 0.8], put: [0.15, 0.55, 0.7, 0.85], deeds: [40, 90], answer: 'line' },
  lantern: { delay: 0.35, half: { head: 0.18, chest: 0.22, arms: 0.14, body: 0.22 }, over: 0, hold: 0.8, pick: [0.18, 0.42, 0.52, 0.84], put: [0.2, 0.58, 0.74, 0.9], deeds: [90, 180], answer: 'line' },
  rakko: { delay: 0.08, half: { head: 0.06, chest: 0.1, arms: 0.05, body: 0.1 }, over: 0.05, hold: 0.15, pick: [0.06, 0.28, 0.36, 0.74], put: [0.06, 0.45, 0.58, 0.72], deeds: [40, 90], answer: 'line' },
  kame: { delay: 0.9, half: { head: 0.45, chest: 0.6, arms: 0.3, body: 0.6 }, over: 0, hold: 1.5, pick: [0.2, 0.45, 0.55, 0.88], put: [0.15, 0.6, 0.75, 0.9], deeds: [180, 360], answer: 'exchange' },
};
export const CH: Index = indexOf(CORE);
export function stickDoer(id: Id, lib: Library): Doer {
  const cache = new Map<string, Carry>();
  const mk = (kind: string): Carry => {
    const shape = kind === 'piece' ? 'piece' : kind === 'drift' ? 'coconut' : kind, s = lib.shape(shape), g = s ? s.grips ?? gripsOf(s.geo) : [];
    if (id === 'dot') {
      if (kind === 'piece') return { spot: spot('at_shoulder', v(0, 0.045, 0.1), turned(Math.PI / 2 - 0.06, 0.1, 0)), grips: [{ p: v(0, 0.16, -0.045), along: v(0, 1, 0), out: v(0, 0, -1), r: 0.045, as: 'bar' }], hands: 1, side: L, shape, size: 1 };
      if (kind === 'shell') return { spot: spot('at_hand_r', v(0, 0, 0.03)), grips: [], hands: 1, side: R, shape, size: 1 };
      return { spot: spot('at_carry', v(0, kind === 'wood' ? -0.02 : 0, 0)), grips: g, hands: 2, side: L, shape, size: 1 };
    }
    if (id === 'lantern') return { spot: spot('at_tray', v(0, 0.06, 0)), grips: g, hands: 1, side: R, shape, size: 1 };
    if (id === 'rakko') return { spot: spot('at_hug', v(0, 0, 0)), grips: g, hands: 2, side: L, shape, size: 1 };
    return { spot: spot('at_nape', v(0, 0, 0)), grips: g, hands: 1, side: L, shape, size: 1 };
  };
  const SIZE: Record<Id, Doer['size']> = {
    dot: { hip: 0.36, hipZ: -0.1, toChest: 0.08, toShoulder: 0.14, arm: 0.39, down: 0.17, bend: [0.62, 0.5], height: 1.18 },
    lantern: { hip: 0.44, hipZ: -0.05, toChest: 0, toShoulder: 0, arm: 0.61, down: 0.18, bend: [0.2, 0.2], height: 0.83 },
    rakko: { hip: 0.2, hipZ: -0.05, toChest: 0.32, toShoulder: 0.04, arm: 0.28, down: 0.05, bend: [0.5, 0.8], height: 0.93 },
    kame: { hip: 0.22, hipZ: 0, toChest: 0.1, toShoulder: 0, arm: 0.3, down: 0.05, bend: [0.1, 0], height: 0.5 },
  };
  return { id, ch: CH, timing: TIMING[id], size: SIZE[id], carry: (k: string, _s: Snap) => { let c = cache.get(k); if (!c) cache.set(k, c = mk(k)); return c; } };
}
const set = (rig: Rig, n: string, x: number, y: number, z: number) => { const j = rig.joints[n]; if (j) (j.node as THREE.Object3D).rotation.set(x, y, z); };
/** Channels to joints. */
export function stickApply(id: Id, c: Chan, rig: Rig) {
  const g = (k: string) => c[CH[k]], base = id === 'rakko' ? 'JHip' : 'JBody', b = rig.joints[base], n = b.node as THREE.Object3D;
  n.position.set(b.rest.p.x + g('hipX'), b.rest.p.y - g('drop'), b.rest.p.z + g('hipZ')); n.rotation.set(g('bodyX'), g('bodyY'), g('bodyZ'));
  if (id === 'dot') {
    set(rig, 'JChest', g('chestX'), g('chestY'), g('chestZ')); set(rig, 'JNeck', g('neckX'), g('neckY'), g('neckZ')); set(rig, 'JHead', g('headX'), g('headY'), g('headZ'));
    for (const [n2, s] of [['L', 1], ['R', -1]] as [string, number][]) { set(rig, 'JArm' + n2, g(`arm${n2}X`), 0, s * g(`arm${n2}Z`)); set(rig, 'JFore' + n2, -g('fore' + n2), 0, 0); const e = rig.joints['JEye' + n2].node as THREE.Object3D; e.position.x = s * 0.09 + 0.05 * g('eyeY'); e.position.y = 0.21 - 0.04 * g('eyeX'); e.scale.y = 1 - 0.92 * g('lids'); }
  } else if (id === 'lantern') { set(rig, 'JTop', g('chestX') + g('headX') * 0.5, g('chestY') + g('headY'), g('chestZ') + g('headZ')); const d = rig.joints.JDot.node as THREE.Object3D; d.position.x = 0.06 * clampU(g('eyeY')); d.position.y = -0.06 * clampU(g('eyeX')); }
  else if (id === 'rakko') { set(rig, 'JWaist', g('chestX') * 0.5, g('chestY') * 0.5, g('chestZ') * 0.5); set(rig, 'JChest', g('chestX') * 0.5, g('chestY') * 0.5, g('chestZ') * 0.5); set(rig, 'JNeck', g('neckX'), g('neckY'), 0); set(rig, 'JHead', g('headX'), g('headY'), g('headZ')); for (const [n2, s] of [['L', 1], ['R', -1]] as [string, number][]) { set(rig, 'JArm' + n2, g(`arm${n2}X`), 0, s * g(`arm${n2}Z`)); set(rig, 'JElbow' + n2, -g('fore' + n2), 0, 0); } }
  else { set(rig, 'JNeck', g('neckX') - g('chestX'), g('neckY') + g('headY') * 0.6, 0); set(rig, 'JHead', g('headX'), g('headY') * 0.4, g('headZ')); for (const [n2, s] of [['L', 1], ['R', -1]] as [string, number][]) set(rig, 'JFront' + n2, 0, s * g(`arm${n2}X`), -s * g(`arm${n2}Z`)); }
}
const clampU = (x: number) => Math.max(-1, Math.min(1, x));
