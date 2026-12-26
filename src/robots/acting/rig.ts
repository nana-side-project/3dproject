// The joints of a resident's new body, by name (docs/proposals/look-acting/DESIGN.md 5): what a .glb must hold, found and
// checked here, and the same as a figure of sticks, so that acting can be made and tested before a body is there.
//
// THE NAMES BELOW ARE THE CONTRACT between the bodies and the acting. L = the body's left = +x, ahead = +z, up = +y.
// Neutral pose, standing on y = 0, arms hanging; Rakko on all fours, Kamemaru with his belly on the sand.
// Markers: y along a held bar toward the thumb, z out of the palm (or sole: down).
import * as THREE from 'three';
import type { Id, Joint, Limit, Rig, V3 } from './types';
import { bonesOf, type Bones } from './math';

/** name, parent ('' the root), place in the parent (m), turn at rest (yaw, or the full three for a marker: x, y, z) */
type Row = readonly [string, string, number, number, number, (readonly [number, number, number])?];
interface Block { on: string; at: readonly [number, number, number]; size: readonly [number, number, number]; col: number }
/** A leg or an arm: `up` and `lo` bend (lo '' : one stiff piece), `end` is turned by itself ('' : none), `mark` is what goes to the goal. */
export interface LimbSpec { name: string; up: string; lo: string; end: string; mark: string; yaw?: string; pole: readonly [number, number, number]; len?: number; wid?: number }
interface Spec { scale: number; height: number; rows: readonly Row[]; later: readonly string[]; blocks: readonly Block[]; legs: readonly LimbSpec[]; arms: readonly LimbSpec[] }

const P2 = Math.PI / 2, DOWN = [P2, 0, 0] as const;                                        // (a marker looking down: z to -y, y ahead)
const PALM_L = [0, -P2, -P2] as const, PALM_R = [0, P2, P2] as const;                     // (a hanging hand: z toward the body, y ahead)
const both = (f: (s: 1 | -1, S: 'L' | 'R', l: 'l' | 'r') => Row[]): Row[] => [...f(1, 'L', 'l'), ...f(-1, 'R', 'r')];

export const SPEC: Readonly<Record<Id, Spec>> = {
  /* ---- Dot, 1.177 m ---- */
  dot: { scale: 1, height: 1.177,
    rows: [
      ['JBody', '', 0, 0.36, 0], ['JChest', 'JBody', 0, 0.1, 0], ['JNeck', 'JChest', 0, 0.22, 0], ['JHead', 'JNeck', 0, 0.04, 0],
      ['JEyeL', 'JHead', 0.075, 0.2, 0.2], ['JEyeR', 'JHead', -0.075, 0.2, 0.2], ['JMouth', 'JHead', 0, 0.11, 0.205], ['JAntenna', 'JHead', 0, 0.38, -0.02],
      ...both((s, S, l) => [
        [`JThigh${S}`, 'JBody', s * 0.074, 0, 0], [`JShin${S}`, `JThigh${S}`, 0, -0.1425, 0.0728], [`JFoot${S}`, `JShin${S}`, 0, -0.1425, -0.0728], [`JToe${S}`, `JFoot${S}`, 0, -0.055, 0.075],
        [`at_sole_${l}`, `JFoot${S}`, 0, -0.075, 0.02, DOWN],
        [`JArm${S}`, 'JChest', s * 0.17, 0.12, 0], [`JFore${S}`, `JArm${S}`, 0, -0.165, 0], [`JHand${S}`, `JFore${S}`, 0, -0.165, 0],
        [`JFingers${S}`, `JHand${S}`, 0, -0.045, 0], [`JTips${S}`, `JFingers${S}`, 0, -0.03, 0], [`JThumb${S}`, `JHand${S}`, 0, -0.02, 0.03],
        [`at_hand_${l}`, `JHand${S}`, -s * 0.02, -0.06, 0.005, s > 0 ? PALM_L : PALM_R], [`at_forearm_${l}`, `JFore${S}`, -s * 0.03, -0.1, 0.02, s > 0 ? PALM_L : PALM_R],
      ]),
      ['at_look', 'JHead', 0, 0.2, 0.21], ['at_carry', 'JChest', 0, 0.02, 0.24], ['at_chest', 'JChest', 0, 0.04, 0.13], ['at_stow', 'JChest', 0, 0.06, -0.2], ['at_light', 'JAntenna', 0, 0.035, 0],
      ['at_shoulder', 'JChest', 0.17, 0.2, 0], ['at_chin', 'JHead', 0, 0.05, 0.2],
    ],
    later: ['JFingersL', 'JFingersR', 'JTipsL', 'JTipsR', 'JThumbL', 'JThumbR', 'JToeL', 'JToeR'],   // (may be left out of the lower levels)
    blocks: [{ on: 'JBody', at: [0, 0.03, 0], size: [0.2, 0.12, 0.16], col: 0xf0ece4 }, { on: 'JChest', at: [0, 0.09, 0], size: [0.28, 0.2, 0.2], col: 0xf0ece4 }, { on: 'JChest', at: [0, 0.08, -0.15], size: [0.22, 0.2, 0.1], col: 0x3f9a93 },
      { on: 'JHead', at: [0, 0.19, 0], size: [0.46, 0.36, 0.36], col: 0xf0ece4 }, { on: 'JHead', at: [0, 0.18, 0.19], size: [0.36, 0.24, 0.03], col: 0x0c1418 }, { on: 'JEyeL', at: [0, 0, 0.01], size: [0.06, 0.07, 0.01], col: 0x8ff6ff }, { on: 'JEyeR', at: [0, 0, 0.01], size: [0.06, 0.07, 0.01], col: 0x8ff6ff },
      { on: 'JFootL', at: [0, -0.045, 0.02], size: [0.09, 0.06, 0.16], col: 0xf08a3c }, { on: 'JFootR', at: [0, -0.045, 0.02], size: [0.09, 0.06, 0.16], col: 0xf08a3c }, { on: 'JHandL', at: [0, -0.04, 0], size: [0.03, 0.07, 0.07], col: 0x3f9a93 }, { on: 'JHandR', at: [0, -0.04, 0], size: [0.03, 0.07, 0.07], col: 0x3f9a93 }, { on: 'JAntenna', at: [0, 0.015, 0], size: [0.02, 0.04, 0.02], col: 0xf08a3c }],
    legs: (['L', 'R'] as const).map((S) => ({ name: S.toLowerCase(), up: `JThigh${S}`, lo: `JShin${S}`, end: `JFoot${S}`, mark: `at_sole_${S.toLowerCase()}`, pole: [0, 0, 1] as const, len: 0.16, wid: 0.09 })),
    arms: (['L', 'R'] as const).map((S) => ({ name: S.toLowerCase(), up: `JArm${S}`, lo: `JFore${S}`, end: `JHand${S}`, mark: `at_hand_${S.toLowerCase()}`, pole: [S === 'L' ? 0.5 : -0.5, -0.35, -0.8] as const })),
  },
  /* ---- Lantern, .83 m. Its fore feet are its hands ---- */
  lantern: { scale: 1, height: 0.83,
    rows: [
      ['JBody', '', 0, 0.48, 0], ['JTop', 'JBody', 0, 0, 0], ['JDot', 'JTop', 0, 0.11, 0.216], ['JHandleBack', 'JTop', 0, 0.2, -0.22], ['JTray', 'JBody', 0, -0.13, 0.2],
      ...([['FL', 1, 1], ['FR', -1, 1], ['HL', 1, -1], ['HR', -1, -1]] as const).flatMap(([S, sx, sz]): Row[] => { const l = S.toLowerCase(), fore = S[0] === 'F'; return [
        [`JHip${S}`, 'JBody', sx * 0.2, 0, sz * 0.2, [0, Math.atan2(sx, sz), 0]], [`JThigh${S}`, `JHip${S}`, 0, 0, 0], [`JShin${S}`, `JThigh${S}`, 0, -0.07, 0.219], [`JFoot${S}`, `JShin${S}`, 0, -0.38, 0.061],
        [`at_sole_${l}`, `JFoot${S}`, 0, -0.03, 0, DOWN],
        ...(fore ? [[`JToeA${S}`, `JFoot${S}`, 0, -0.012, 0.02], [`JToeB${S}`, `JFoot${S}`, 0.018, -0.012, -0.01], [`JToeC${S}`, `JFoot${S}`, -0.018, -0.012, -0.01], [`at_foot_${l}`, `JFoot${S}`, 0, -0.045, 0, DOWN]] as Row[] : []),
      ]; }),
      ['at_look', 'JTop', 0, 0.11, 0.222], ['at_carry', 'JTray', 0, 0.02, 0.2], ['at_tray', 'JTray', 0, 0.02, 0.2], ['at_chest', 'JTop', 0, 0.02, 0.22], ['at_stow', 'JBody', 0, -0.12, 0.05], ['at_light', 'JTop', 0, -0.072, 0], ['at_seat', 'JBody', 0, -0.16, 0],
    ],
    later: ['JToeAFL', 'JToeBFL', 'JToeCFL', 'JToeAFR', 'JToeBFR', 'JToeCFR', 'JHandleBack'],
    blocks: [{ on: 'JTop', at: [0, 0.1, 0], size: [0.42, 0.34, 0.42], col: 0xf0ece4 }, { on: 'JTop', at: [0, 0.285, 0], size: [0.46, 0.05, 0.46], col: 0x1c2a4a }, { on: 'JTop', at: [0, 0.11, 0.212], size: [0.22, 0.22, 0.02], col: 0x0c1418 }, { on: 'JDot', at: [0, 0, 0.012], size: [0.04, 0.04, 0.01], col: 0x8ff6ff }, { on: 'JTray', at: [0, 0, 0.18], size: [0.29, 0.015, 0.27], col: 0x3f9a93 }, { on: 'JBody', at: [0, -0.14, 0], size: [0.24, 0.02, 0.24], col: 0x2b3035 },
      ...['FL', 'FR', 'HL', 'HR'].map((S) => ({ on: `JFoot${S}`, at: [0, -0.015, 0] as const, size: [0.07, 0.03, 0.07] as const, col: 0xf08a3c }))],
    legs: ['FL', 'FR', 'HL', 'HR'].map((S) => ({ name: S.toLowerCase(), up: `JThigh${S}`, lo: `JShin${S}`, end: `JFoot${S}`, mark: `at_sole_${S.toLowerCase()}`, yaw: `JHip${S}`, pole: [0, 0.6, 0.8] as const, len: 0.07, wid: 0.07 })),
    arms: ['FL', 'FR'].map((S) => ({ name: S.toLowerCase(), up: `JThigh${S}`, lo: `JShin${S}`, end: `JFoot${S}`, mark: `at_foot_${S.toLowerCase()}`, yaw: `JHip${S}`, pole: [0, 0.8, 0.6] as const })),
  },
  /* ---- Rakko: his file in the units he is modelled in; the island draws him 1.2 times that ---- */
  rakko: { scale: 1.2, height: 0.34,
    rows: [
      ['JHip', '', 0, 0.17, -0.24], ['JWaist', 'JHip', 0, 0, 0.16], ['JChest', 'JWaist', 0, 0, 0.15], ['JNeck', 'JChest', 0, 0.01, 0.17], ['JHead', 'JNeck', 0, 0.02, 0.07],
      ['JLidL', 'JHead', 0.07, 0.051, 0.163], ['JLidR', 'JHead', -0.07, 0.051, 0.163], ['JLowL', 'JHead', 0.07, 0.051, 0.163], ['JLowR', 'JHead', -0.07, 0.051, 0.163], ['JWhiskL', 'JHead', 0.05, 0, 0.18], ['JWhiskR', 'JHead', -0.05, 0, 0.18],
      ['JTail', 'JHip', 0, -0.01, -0.12], ['JTail2', 'JTail', 0, -0.01, -0.1], ['JScarf1', 'JChest', 0.099, -0.1, 0.14], ['JScarf2', 'JChest', 0.098, -0.11, 0.15],
      ...both((s, S, l) => [
        [`JThigh${S}`, 'JHip', s * 0.1, -0.02, 0], [`JKnee${S}`, `JThigh${S}`, 0, -0.0575, 0.0399], [`JFoot${S}`, `JKnee${S}`, 0, -0.0575, -0.0399], [`at_sole_h${l}`, `JFoot${S}`, 0, -0.035, 0.04, DOWN],
        [`JArm${S}`, 'JChest', s * 0.074, -0.05, 0.12], [`JElbow${S}`, `JArm${S}`, 0, -0.0555, -0.0338], [`JPaw${S}`, `JElbow${S}`, 0, -0.0495, 0.0338], [`JCurl${S}`, `JPaw${S}`, 0, -0.008, 0.02],
        [`at_paw_${l}`, `JPaw${S}`, 0, -0.012, 0.012, DOWN], [`at_sole_f${l}`, `JPaw${S}`, 0, -0.015, 0.005, DOWN],
      ]),
      ['at_look', 'JHead', 0, 0.052, 0.178], ['at_nose', 'JHead', 0, 0.02, 0.2], ['at_carry', 'JChest', 0, -0.17, 0.08, DOWN], ['at_hug', 'JChest', 0, -0.17, 0.08, DOWN], ['at_chest', 'JChest', 0, -0.12, 0.08, DOWN], ['at_belly', 'JWaist', 0, -0.14, 0.05, DOWN], ['at_pouch', 'JChest', 0.1, -0.05, 0.06], ['at_stow', 'JChest', 0.1, -0.05, 0.06], ['at_light', 'JChest', 0, -0.1, 0.1],
    ],
    later: ['JCurlL', 'JCurlR', 'JWhiskL', 'JWhiskR', 'JLidL', 'JLidR', 'JLowL', 'JLowR', 'JTail2'],
    blocks: [{ on: 'JHip', at: [0, 0, 0.05], size: [0.24, 0.22, 0.24], col: 0x4b2e1f }, { on: 'JWaist', at: [0, 0, 0.07], size: [0.23, 0.23, 0.18], col: 0x4b2e1f }, { on: 'JChest', at: [0, 0, 0.08], size: [0.2, 0.2, 0.18], col: 0x4b2e1f }, { on: 'JNeck', at: [0, -0.01, 0], size: [0.2, 0.18, 0.06], col: 0xd8423a }, { on: 'JHead', at: [0, 0.05, 0.05], size: [0.24, 0.2, 0.22], col: 0xf0dcb8 }, { on: 'JHead', at: [0, 0.03, 0.17], size: [0.05, 0.03, 0.03], col: 0x1c120d }, { on: 'JTail', at: [0, 0, -0.08], size: [0.09, 0.05, 0.18], col: 0x4b2e1f },
      ...(['L', 'R'] as const).flatMap((S) => [{ on: `JFoot${S}`, at: [0, -0.02, 0.04] as const, size: [0.07, 0.03, 0.12] as const, col: 0x3e2518 }, { on: `JPaw${S}`, at: [0, -0.005, 0.01] as const, size: [0.04, 0.02, 0.05] as const, col: 0x3e2518 }])],
    legs: [
      ...(['L', 'R'] as const).map((S) => ({ name: `f${S.toLowerCase()}`, up: `JArm${S}`, lo: `JElbow${S}`, end: `JPaw${S}`, mark: `at_sole_f${S.toLowerCase()}`, pole: [0, 0, -1] as const, len: 0.05, wid: 0.04 })),
      ...(['L', 'R'] as const).map((S) => ({ name: `h${S.toLowerCase()}`, up: `JThigh${S}`, lo: `JKnee${S}`, end: `JFoot${S}`, mark: `at_sole_h${S.toLowerCase()}`, pole: [0, 0, 1] as const, len: 0.12, wid: 0.06 }))],
    arms: (['L', 'R'] as const).map((S) => ({ name: S.toLowerCase(), up: `JArm${S}`, lo: `JElbow${S}`, end: `JPaw${S}`, mark: `at_paw_${S.toLowerCase()}`, pole: [S === 'L' ? 0.8 : -0.8, 0.2, -0.5] as const })),
  },
  /* ---- Kamemaru: JBody .108 up, his belly on the sand ---- */
  kame: { scale: 1, height: 0.55,
    rows: [
      ['JBody', '', 0, 0.108, 0], ['JNeck', 'JBody', 0, 0.06, 0.44], ['JHead', 'JNeck', 0, 0.08, 0.158], ['JEyeL', 'JHead', 0.089, 0.018, 0.111], ['JEyeR', 'JHead', -0.089, 0.018, 0.111],
      ['JSprout', 'JBody', 0, 0.311, -0.018], ['JLeafL', 'JSprout', 0.01, 0.06, 0], ['JLeafR', 'JSprout', -0.01, 0.06, 0], ['JTail', 'JBody', 0, -0.05, -0.46],
      ...both((s, S, l) => [
        [`JFront${S}`, 'JBody', s * 0.28, -0.036, 0.22], [`JWrist${S}`, `JFront${S}`, s * 0.16, -0.02, 0.01], [`at_sole_f${l}`, `JWrist${S}`, s * 0.1, -0.052, -0.05, DOWN], [`at_flip_${l}`, `JWrist${S}`, s * 0.1, -0.045, -0.05, DOWN],
        [`JBack${S}`, 'JBody', s * 0.19, -0.034, -0.352], [`JTipBack${S}`, `JBack${S}`, s * 0.08, -0.03, -0.08], [`at_sole_h${l}`, `JBack${S}`, s * 0.09, -0.074, -0.1, DOWN],
      ]),
      ['at_look', 'JHead', 0, 0.019, 0.116], ['at_nose', 'JHead', 0, -0.03, 0.15], ['at_chin', 'JHead', 0, -0.13, 0.03, DOWN], ['at_nape', 'JBody', 0, 0.19, 0.42], ['at_carry', 'JBody', 0, 0.19, 0.42], ['at_chest', 'JBody', 0, -0.02, 0.4], ['at_belly', 'JBody', 0, -0.108, 0, DOWN], ['at_stow', 'JBody', 0, 0.3, -0.1], ['at_light', 'JHead', 0, 0.05, 0.1],
    ],
    later: ['JLeafL', 'JLeafR', 'JTail', 'JTipBackL', 'JTipBackR'],
    blocks: [{ on: 'JBody', at: [0, 0.06, 0], size: [0.74, 0.3, 0.9], col: 0x744a30 }, { on: 'JBody', at: [0, -0.08, 0], size: [0.6, 0.05, 0.7], col: 0xe3d09c }, { on: 'JHead', at: [0, 0, 0], size: [0.3, 0.27, 0.26], col: 0x69a287 }, { on: 'JEyeL', at: [0, 0, 0.02], size: [0.05, 0.06, 0.02], col: 0x140f0d }, { on: 'JEyeR', at: [0, 0, 0.02], size: [0.05, 0.06, 0.02], col: 0x140f0d }, { on: 'JSprout', at: [0, 0.05, 0], size: [0.02, 0.1, 0.02], col: 0x5fa03c },
      ...(['L', 'R'] as const).flatMap((S) => { const s = S === 'L' ? 1 : -1; return [{ on: `JFront${S}`, at: [s * 0.08, -0.01, 0] as const, size: [0.17, 0.05, 0.14] as const, col: 0x69a287 }, { on: `JWrist${S}`, at: [s * 0.08, -0.03, -0.03] as const, size: [0.18, 0.025, 0.12] as const, col: 0x69a287 }, { on: `JBack${S}`, at: [s * 0.06, -0.04, -0.06] as const, size: [0.13, 0.03, 0.15] as const, col: 0x69a287 }]; })],
    legs: [
      ...(['L', 'R'] as const).map((S) => ({ name: `f${S.toLowerCase()}`, up: `JFront${S}`, lo: `JWrist${S}`, end: '', mark: `at_sole_f${S.toLowerCase()}`, pole: [0, 1, 0.3] as const, len: 0.12, wid: 0.1 })),
      ...(['L', 'R'] as const).map((S) => ({ name: `h${S.toLowerCase()}`, up: `JBack${S}`, lo: '', end: '', mark: `at_sole_h${S.toLowerCase()}`, pole: [0, 1, 0] as const, len: 0.1, wid: 0.08 }))],
    arms: (['L', 'R'] as const).map((S) => ({ name: S.toLowerCase(), up: `JFront${S}`, lo: `JWrist${S}`, end: '', mark: `at_flip_${S.toLowerCase()}`, pole: [0, 1, 0.3] as const })),
  },
};
export const IDS: readonly Id[] = ['dot', 'lantern', 'rakko', 'kame'];
export const TOP: Readonly<Record<Id, string>> = { dot: 'JBody', lantern: 'JBody', rakko: 'JHip', kame: 'JBody' };   // the joint everything hangs on
/** Every name a file has to hold (the lower levels may leave out `later`). */
export const namesOf = (id: Id) => SPEC[id].rows.map((r) => r[0]);

/** A limb of a rig, ready to be solved. */
export interface Limb { spec: LimbSpec; up: THREE.Object3D; lo: THREE.Object3D | null; end: THREE.Object3D | null; mark: THREE.Object3D; yaw: THREE.Object3D | null; bones: Bones | null;
  aim: { v: THREE.Vector3; q: THREE.Quaternion } | null; pole: THREE.Vector3;
  markP: THREE.Vector3; markQ: THREE.Quaternion;           // the mark in the frame of `end` (or of lo, up when there is none)
  restUp: THREE.Quaternion; restLo: THREE.Quaternion; restEnd: THREE.Quaternion; restYaw: THREE.Quaternion;
  home: THREE.Vector3;                                       // where the mark is at rest, from the root (in the world's metres)
  nearest: number;                                           // how near its end comes to its beginning, folded as far as it goes (0: not told)
  hip: THREE.Vector3; span: number }                         // where the limb begins at rest, from the root; how long it is, both in the world's metres
export interface Body extends Rig { root: THREE.Object3D; scale: number; top: THREE.Object3D; legs: Limb[]; arms: Limb[]; node(name: string): THREE.Object3D }
export const nodeOf = (j: Joint | undefined) => j?.node as THREE.Object3D;

/** The joints of `id` in what a file holds (or stickBody), checked against the names above. Throws when one is missing. */
export function rigOf(root: THREE.Object3D, id: Id, lenient = false): Body {
  const S = SPEC[id], joints: Record<string, Joint> = {}, marks: Record<string, Joint> = {}, gone: string[] = [];
  root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(S.scale); root.updateMatrixWorld(true);
  const v3 = (v: THREE.Vector3): V3 => ({ x: v.x, y: v.y, z: v.z });
  for (const [name] of S.rows) {
    const node = root.getObjectByName(name); if (!node) { if (!lenient || !S.later.includes(name)) gone.push(name); continue; }
    const u = node.userData, lim = u.limit as { min: number[]; max: number[] } | undefined, pole = u.pole as number[] | undefined;
    (name.startsWith('at_') ? marks : joints)[name] = { name, node, rest: { p: v3(node.position), q: { x: node.quaternion.x, y: node.quaternion.y, z: node.quaternion.z, w: node.quaternion.w } },
      limit: lim ? { min: { x: lim.min[0], y: lim.min[1], z: lim.min[2] }, max: { x: lim.max[0], y: lim.max[1], z: lim.max[2] } } as Limit : null, pole: pole ? { x: pole[0], y: pole[1], z: pole[2] } : null };
  }
  if (gone.length) throw Error(`the body of ${id} has no ${gone.join(', ')} (src/robots/acting/rig.ts)`);
  const node = (n: string) => (joints[n] ?? marks[n])?.node as THREE.Object3D;
  const limb = (spec: LimbSpec): Limb => {
    const up = node(spec.up), lo = spec.lo ? node(spec.lo) : null, end = spec.end ? node(spec.end) : null, mark = node(spec.mark), pj = joints[spec.up].pole;
    const pole = pj ? new THREE.Vector3(pj.x, pj.y, pj.z) : new THREE.Vector3(...spec.pole);
    const inUp = pole.clone().applyQuaternion(up.quaternion.clone().invert()), tip = end ?? mark;
    let bones: Bones | null = null, aim: Limb['aim'] = null;
    if (lo) bones = bonesOf(lo.position, tip.position, inUp, inUp.clone().applyQuaternion(lo.quaternion.clone().invert()));
    else aim = { v: mark.position.clone(), q: up.quaternion.clone() };
    // (a hinge told by the file on the second bone alone, Dot's elbows and knees: the bone bends about that and nothing else, and the first one turns to bring it round)
    const lj = lo && !pj ? joints[spec.lo] : null, hp = lj?.pole; let nearest = 0;
    if (lo && hp) { const b = new THREE.Vector3(hp.x, hp.y, hp.z); bones = bonesOf(lo.position, tip.position, b.clone().applyQuaternion(lo.quaternion), b); if (lj!.limit) nearest = Math.sqrt(bones.la ** 2 + bones.lb ** 2 + 2 * bones.la * bones.lb * Math.cos(Math.max(-lj!.limit.min.x, lj!.limit.max.x))) * S.scale; }
    const home = mark.getWorldPosition(new THREE.Vector3()), hip = up.getWorldPosition(new THREE.Vector3());
    return { spec, up, lo, end, mark, nearest, yaw: spec.yaw ? node(spec.yaw) : null, bones, aim, pole, markP: mark.position.clone(), markQ: mark.quaternion.clone(), restUp: up.quaternion.clone(), restLo: lo?.quaternion.clone() ?? new THREE.Quaternion(), restEnd: end?.quaternion.clone() ?? new THREE.Quaternion(), restYaw: spec.yaw ? node(spec.yaw).quaternion.clone() : new THREE.Quaternion(),
      home, hip, span: (bones ? bones.la + bones.lb : aim!.v.length()) * S.scale };
  };
  const legs = S.legs.map(limb), arms = S.arms.map(limb);
  return { id, joints, marks, soles: legs.map((l) => ({ name: l.spec.mark, len: (l.mark.userData.len ?? l.spec.len ?? 0.1) * S.scale, wid: (l.mark.userData.wid ?? l.spec.wid ?? 0.08) * S.scale })), height: S.height * S.scale, root, scale: S.scale, top: node(TOP[id]), legs, arms, node };
}

/** The same joints as a figure of sticks and blocks: for tests, for films before a body is there. Make it inside `quietly`. */
export function stickBody(id: Id, material?: (hex: number) => THREE.Material): THREE.Group {
  const S = SPEC[id], root = new THREE.Group(), at: Record<string, THREE.Object3D> = { '': root }, mats = new Map<number, THREE.Material>();
  root.name = `stick-${id}`;
  const matOf = (hex: number) => { let m = mats.get(hex); if (!m) mats.set(hex, m = material ? material(hex) : new THREE.MeshBasicMaterial({ color: hex })); return m; };
  const bar = (on: THREE.Object3D, to: THREE.Vector3, w: number) => {
    const l = to.length(); if (l < 0.02) return; const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, w), matOf(0x2b3035));
    m.position.copy(to).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().normalize()); on.add(m);
  };
  for (const [name, par, x, y, z, r] of S.rows) {
    const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); if (r) o.rotation.set(r[0], r[1], r[2]); at[par].add(o); at[name] = o;
  }
  for (const l of [...S.legs, ...S.arms]) { bar(at[l.up], (l.lo ? at[l.lo] : at[l.mark]).position, 0.05); if (l.lo) bar(at[l.lo], (l.end ? at[l.end] : at[l.mark]).position, 0.042); }
  for (const b of S.blocks) { const m = new THREE.Mesh(new THREE.BoxGeometry(...b.size), matOf(b.col)); m.position.set(...b.at); at[b.on].add(m); }
  return root;
}
