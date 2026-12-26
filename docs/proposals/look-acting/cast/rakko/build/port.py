# takes the island's own update cycle for the otter (creatures.ts) word for word and hangs it on the parts of rakko.glb
import re; H=__file__.rsplit('/',1)[0]+'/../'
s=open(H+'ref/creatures.ts').read(); a=s.index("    let backK = 0, sleepK = 0, swimK = 0, diveK = 0, landK = 1, pitch = 0, roll = 0, tilt = 0, upK = 0;"); b=s.index("  /* ================= カメマル"); u=s[a:b].rstrip(); assert u.endswith('}'); u=u[:-1].rstrip()
u=u.replace("0.0125 * ek * (sleepK","(sleepK"); assert u.count("(sleepK > 0.5 ? 0.12")==1
assert u.count("ar.a.position.z = 0.21 - 0.03 * ez")==1; u=u.replace("ar.a.position.z = 0.21 - 0.03 * ez","ar.a.position.set(ar.sx * 0.074, -0.07, 0.21 - 0.03 * ez)")
u=u.replace("const keepStone = !!L.stone;","")
assert u.count('hand.position.y += cr.lift * 0.05')==1; u=u.replace('hand.position.y += cr.lift * 0.05','hand.position.y += -cr.lift * 0.045')   # (raised off the stone, not pressed into it: on its back, up is -y)
k=u.rindex("    } };"); u=u[:k]+"      if (food === 'crab' && act === 'eat') F.g.rotation.y = Math.sin(t * 0.7) * 0.4;   // (a crab is rocked, not spun: its legs would sweep through the paws)\n      holdFood(food, act === 'work' || act === 'demo' || (act === 'eat') ? 1 : 0, Math.max(toMouth * backK, cr ? cr.mouth : 0), admire, show, offer, dt);\n      hangScarf(act, wet, t, dt);\n"+u[k:]
open(H+'src/rakko.ts','w').write('''// Rakko on the parts of rakko.glb: the same Robot interface, and the island's own movements (robots/creatures.ts,
// makeSeaOtter with the chosen look), unchanged; build/port.py copies them. New here: the kelp's loose ends, and the paws, which take hold of the food and carry it to the mouth.
import * as THREE from 'three';
import { talkBeat, type Robot, type Pose, gaitPhase, makeGaze, smoothStep as sm2 } from '../ref/models';
type Food = '' | 'urchin' | 'crab' | 'clam';
const DEMO: Pose = { act: 'demo', walk: 1 };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (cur: number, want: number, dt: number, k: number) => cur + (want - cur) * Math.min(1, dt * k);
/** scene: the loaded rakko.glb (gltf.scene, or a clone of it for each otter). */
export function makeRakko(scene: THREE.Object3D): Robot {
    const N = (n: string) => scene.getObjectByName(n) as THREE.Group;
    const root = new THREE.Group(); root.add(...scene.children.slice());
    const n0: Record<string, THREE.Group> = {}; root.traverse((o) => { n0[o.name] ??= o as THREE.Group; });
    const body = n0.body, torso = n0.torso, head = n0.head, jaw = n0.jaw, eye = n0.eye, hand = n0.hand, stone = n0.stone, tail = n0.tail, rump = n0.rump;
    const eyes = [n0.eyeR, n0.eyeL], thighs = [n0.thighR, n0.thighL], arms = [{ a: n0.armR, sx: -1 }, { a: n0.armL, sx: 1 }], feet = [{ f: n0.footR, sx: -1 }, { f: n0.footL, sx: 1 }];
    const F = { g: n0.food, urchin: n0.urchin, crab: n0.crab, clam: n0.clam }, keepStone = true;
    const tsx = 1, tsy = 1, headZ = head.position.z, rumpS = rump.scale.clone(), thighS = thighs[0].scale.clone();
    // the kelp's two ends: they hang by their weight along whatever side is down, never into the body
    const ends = [n0.scarfEnd1, n0.scarfEnd2], out = new THREE.Vector3(0.62, -0.75, 0.22).normalize(), down = new THREE.Vector3(), want = new THREE.Quaternion(), q = new THREE.Quaternion(), back = new THREE.Vector3(0, 0, -1), m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    // Holding something. Each paw is laid on its own side of the thing, sole inward, wherever the thing is; the arm is then
    // turned, reached out (a little fur stretch, and the shoulder follows, under the kelp) so that its wrist arrives there.
    const V = () => new THREE.Vector3(), hold = [{ a: n0.armR, p: n0.pawR, sx: -1 }, { a: n0.armL, p: n0.pawL, sx: 1 }].map((h) => ({ ...h, fur: h.a.children.find((c) => c.name.endsWith('fur'))!, heel: h.p.position.clone() }));
    const ARM = -hold[0].heel.y, C = V(), toes = V(), side = V(), W = V(), d = V(), S = V(), ax = V(), ay = V(), az = V(), mouth = V(), mn = V(), qa = new THREE.Quaternion(), qp = new THREE.Quaternion(), qi = new THREE.Quaternion(), one = new THREE.Quaternion();
    // half widths of what it holds, across and along; how far its middle stands from the mouth
    const SIZE: Record<string, number[]> = { urchin: [0.033, 0.033, 0.040], crab: [0.044, 0.034, 0.015], clam: [0.036, 0.029, 0.021], '': [0.036, 0.036, 0.03] };
    let holdK = 0; const stoneZ = stone.position.z;
    function holdFood(food: Food, busy: number, m: number, admire: number, show: number, offer: number, dt: number) {
      holdK = ease(holdK, busy || admire || show ? 1 : 0, dt, 4);
      const [sx, sz, off] = SIZE[food] ?? SIZE[''], f = food ? F[food] : null;
      if (admire) hand.position.set(0, -0.195, 0.285); else if (show) hand.position.set(0, -0.155 - 0.045 * offer, 0.2 + 0.08 * offer);
      stone.position.z = stoneZ - (admire || show ? 0.068 : 0);   // (ashore the stone stays lower, clear of the shell it is showing)
      head.rotation.x += holdK * backK * (0.28 + 0.3 * m);   // (chin down on its back: it looks at what it is eating, and bends to it)
      C.copy(hand.position); if (f) C.add(d.copy(f.position).applyEuler(F.g.rotation)).add(F.g.position);
      if (m > 0) {   // up to the mouth, wherever the head has it
        mouth.set(0, -0.036, 0.188).addScaledVector(mn.set(0, -0.5, 0.866), off).applyEuler(head.rotation).add(head.position);
        d.subVectors(mouth, C).multiplyScalar(m); hand.position.add(d); C.add(d);
      }
      for (const h of hold) {
        const s0 = h.a.position; toes.set(0, C.y - s0.y, C.z - s0.z).normalize();
        side.set(h.sx, 0, 0).addScaledVector(toes, -0.25).normalize(); toes.addScaledVector(side, -toes.dot(side)).normalize();
        const c = Math.cos(F.g.rotation.y), s = Math.sin(F.g.rotation.y), hw = f ? Math.hypot(sx * c, sz * s) : sx;
        W.copy(C).addScaledVector(side, hw + 0.016).addScaledVector(toes, -0.018);
        d.subVectors(W, s0); const len = d.length(), k = Math.min(1.25, Math.max(0.85, len / ARM)); d.normalize(); S.copy(s0).addScaledVector(d, Math.min(0.055, len - ARM * k));
        ay.copy(d).negate(); az.set(0, 0, 1).addScaledVector(ay, -ay.z).normalize(); ax.crossVectors(ay, az); qa.setFromRotationMatrix(m4.makeBasis(ax, ay, az));
        ax.crossVectors(side, toes); qp.setFromRotationMatrix(m4.makeBasis(ax, side, toes));   // (the paw in the body's frame, then in the arm's)
        h.a.position.lerp(S, holdK); h.a.quaternion.slerp(qa, holdK); const g = 1 + (k - 1) * holdK; h.fur.scale.y = g; h.p.position.set(h.heel.x, h.heel.y * g, h.heel.z * (1 - holdK));
        h.p.quaternion.copy(one).slerp(qi.copy(qa).invert().multiply(qp), holdK);
      }
    }
    function hangScarf(act: string, wet: boolean, t: number, dt: number) {
      down.set(0, -1, 0).applyQuaternion(q.copy(body.quaternion).invert());
      if (wet && (act === 'swim' || act === 'dive')) down.set(0, 0, -1);   // (streaming behind it)
      ends.forEach((e, i) => {
        Z.copy(down).addScaledVector(back, i ? 1.0 : 1.4); const d = Z.dot(out); Z.addScaledVector(out, Math.max(0, 0.16 + i * 0.12 - d) + Math.sin(t * 1.4 + i) * 0.03).normalize();
        if (i) Z.x += 0.35; Z.normalize().negate(); X.crossVectors(out, Z).normalize(); Y.crossVectors(Z, X);
        want.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); e.quaternion.slerp(want, Math.min(1, dt * 4));
      });
    }
'''.replace("    const N = (n: string) => scene.getObjectByName(n) as THREE.Group;\n","")+u+"\n}\n")
