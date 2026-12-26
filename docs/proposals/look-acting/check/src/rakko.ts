// Rakko on the parts of rakko.glb: the same Robot interface, and the island's own movements (robots/creatures.ts,
// makeSeaOtter with the chosen look), unchanged; build/port.py copies them. New here: the kelp's loose ends, and the paws, which take hold of the food and carry it to the mouth.
import * as THREE from 'three';
import { talkBeat, type Robot, type Pose, gaitPhase, makeGaze, smoothStep as sm2 } from 'REPO/src/robots/models';
type Food = '' | 'urchin' | 'crab' | 'clam';
const DEMO: Pose = { act: 'demo', walk: 1 };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (cur: number, want: number, dt: number, k: number) => cur + (want - cur) * Math.min(1, dt * k);
/** scene: the loaded rakko.glb (gltf.scene, or a clone of it for each otter). */
export function makeRakko(scene: THREE.Object3D): Robot {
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
    let backK = 0, sleepK = 0, swimK = 0, diveK = 0, landK = 1, pitch = 0, roll = 0, tilt = 0, upK = 0;
    
    const gaze = makeGaze(1.0, 0.5, 0.6);
    return { root, hand, eye, update(t, dt, p = DEMO) {
      const act = p.act, wet = !!p.wet, k = p.k ?? 0, walk = act === 'demo' ? 0 : Math.min(1, p.walk);
      const gw5 = gaitPhase(p, t, 0.44, 5);   // (its waddle ashore)
      gaze.step(p, dt, 0.4);
      // the spell it is in (from the island), for the doings shown in stages
      const staged = p.elapsed !== undefined, el = p.elapsed ?? 0;
      // cracking a clam on the stone, in rounds of about six seconds: the clam set to the stone, two or three
      // blows, a look at the crack, the clam turned in the paws, up to the mouth, a chew
      const cr = act === 'work' && wet && staged ? (() => {
        const T = el % 6.2, n = 2 + (Math.floor(el / 6.2) % 2);
        const hit = T >= 0.8 && T < 0.8 + n * 0.55 ? (() => { const u = (T - 0.8) % 0.55; return u < 0.35 ? sm2(0, 0.35, u) : u < 0.47 ? 1 - (u - 0.35) / 0.12 : 0; })() : 0;
        const t1 = 0.8 + n * 0.55;
        return { lift: hit, look: sm2(t1, t1 + 0.2, T) * (1 - sm2(t1 + 0.7, t1 + 0.9, T)), turn: sm2(t1 + 0.8, t1 + 1.7, T), mouth: sm2(t1 + 1.7, t1 + 2.2, T) * (1 - sm2(5.6, 6.1, T)), chew: T > t1 + 2.1 && T < 5.9 };
      })() : null;
      // ashore with a shell: picking it up (a stop, nose down to it, one paw to touch it, both to hold it, a turn
      // to look at it); putting it on the pile (down, let go, one nudge to set it right); turning it over to admire it
      const pk = act === 'pick' && !wet && staged && (p.task === 'collect' || p.task === 'pile') ? p.task : '';
      const admire = act === 'look' && p.task === 'admire' ? 1 : 0;
      // showing a find to a friend: up on its haunches before them, the shell held out in both paws, held there
      // while they look, and drawn back in (it keeps it); and ashore at the fire, sitting hunched on its haunches
      const show = act === 'look' && p.task === 'show' && !wet ? 1 : 0, offer = show ? sm2(0.4, 1.1, el) * (1 - sm2(4.3, 5.2, el)) : 0;
      const sitL = act === 'sit' && !wet ? 1 : 0;
      // at the fire it sits up as a cat does (owner's note, 2026-10-05): the body nearly upright on its hips, the hind
      // feet flat on the sand before it, the tail laid out behind, the forepaws held together in front of its chest
      upK = ease(upK, sitL, dt, 1.4);
      // on its back: floating, eating, cracking, grooming, sleeping in the water (and talking, in the water)
      const backish = wet && (act === 'float' || act === 'sleep' || act === 'eat' || act === 'work' || act === 'groom' || act === 'idle' || act === 'look' || act === 'sit' || act === 'demo');
      backK = ease(backK, backish ? 1 : 0, dt, 1.6);
      sleepK = ease(sleepK, act === 'sleep' ? 1 : 0, dt, 1.2);
      swimK = ease(swimK, wet && !backish && act !== 'dive' ? 1 : 0, dt, 2);
      diveK = ease(diveK, act === 'dive' ? 1 : 0, dt, 2.5);
      landK = ease(landK, wet ? 0 : 1, dt, 3);
      // diving: head first down, level along the bottom while it searches, then straight up with its catch
      const wantPitch = act === 'dive' ? (k < 0.12 ? 1.05 : k > 0.86 ? -1.1 : 0.12) : swimK * Math.sin(t * 3.2) * 0.06 - landK * (admire * 0.62 + sitL * 1.2 + show * 0.45);   // (admiring a find ashore or showing it: half up on its haunches; at the fire: sitting up)
      pitch = ease(pitch, wantPitch, dt, 2.2);
      // grooming: rolling over and over in the water, rubbing and squeezing the fur
      const groom = act === 'groom' ? 1 : 0;
      const wantRoll = backK * Math.PI + groom * Math.sin(t * 1.1) * 1.1 + (backish ? Math.sin(t * 0.7) * 0.06 : 0);
      roll = ease(roll, wantRoll, dt, 3);
      body.rotation.set(pitch, 0, roll, 'YXZ');
      // its height: on its back it rides high, belly and chest out of the water; swimming it lies lower
      const bob = Math.sin(t * 1.3) * 0.012;
      // sitting up, at ease: the body settles, shorter and rounder, the belly and seat soft (owner's note: not stiff)
      const ez = upK * landK, breath = Math.sin(t * 1.6) * 0.012 * ez;
      torso.scale.set(tsx * (1 + 0.1 * ez + breath), tsy * (1 + 0.08 * ez + breath), 1 - 0.12 * ez);
      head.position.z = headZ - 0.045 * ez;
      rump.visible = ez > 0.02; rump.scale.set(rumpS.x * (1 + 0.15 * ez), rumpS.y * Math.max(0.01, ez), rumpS.z * Math.max(0.01, ez) * 0.9);
      thighs.forEach((th, i) => { th.position.x = (i ? 1 : -1) * (0.11 + 0.025 * ez); th.position.z = -0.255 + 0.03 * ez; th.scale.copy(thighS).multiplyScalar(1 + 0.2 * ez); });
      // (its height ashore: half up on its haunches as before; sitting up, from how far its shortened body stands)
      // (when it is not sitting up, exactly as before: the island's checks follow it to the last digit)
      let ashore = 0.18 + Math.abs(Math.sin(gw5)) * 0.02 * walk + Math.max(0, -pitch) * 0.37;
      if (ez > 0) ashore += (0.18 * Math.cos(pitch) + Math.sin(Math.max(0, -pitch)) * 0.37 * (1 - 0.14 * ez) - (0.18 + Math.max(0, -pitch) * 0.37)) * ez;
      body.position.y = landK * ashore + (1 - landK) * (backK * -0.02 + swimK * -0.05 + bob);
      // the head: up off the water on its back (looking along its chest at its paws), turning as it looks about
      const chew = act === 'eat' || (act === 'work' && Math.sin(t * 0.8) > 0.6) ? Math.max(0, Math.sin(t * 9)) : 0;
      head.rotation.x = backK * (0.55 + (act === 'eat' ? 0.25 : 0) + sleepK * 0.45) - landK * (act === 'pick' ? -0.5 : 0.05) + diveK * 0.15;
      head.rotation.z = 0;   // (the head on one side: what the moment asks for, eased to below; never kept)
      head.rotation.y = Math.sin(t * 0.4) * 0.35 * (1 - sleepK) * (1 - diveK) * (act === 'eat' || act === 'work' ? 0.2 : 1);
      { const w = gaze.w * (1 - sleepK) * (1 - diveK) * (1 - backK * 0.6); head.rotation.y += (gaze.yaw - head.rotation.y) * w; head.rotation.x += gaze.pitch * 0.7 * w * (1 - backK); }
      if (cr) { head.rotation.x += cr.look * 0.25 - cr.mouth * 0.1; head.rotation.z += cr.look * 0.15; }
      if (act === 'dive' && staged && k > 0.15 && k < 0.85) { const c = el % 5.4; head.rotation.x += 0.35; head.rotation.y += c > 4.2 ? Math.sin((c - 4.2) / 1.2 * Math.PI * 2) * 0.5 : 0; }   // (nose to the bottom; at each pause, a look round)
      if (pk === 'collect') { head.rotation.x += 0.5 * sm2(0.3, 0.9, el) * (1 - sm2(2.4, 2.9, el)) + 0.2 * sm2(2.4, 2.9, el); head.rotation.z += 0.18 * sm2(2.4, 2.9, el); }
      if (pk === 'pile') head.rotation.x += 0.45;
      if (admire) { head.rotation.x += 0.25 + Math.sin(el * 0.9) * 0.08; head.rotation.z += Math.sin(el * 0.7) * 0.2; }
      if (show) head.rotation.x += 0.3 * offer * sm2(2.6, 3.2, el);   // (and a look down at it with them)
      head.rotation.x += upK * landK * 1.1;   // (sitting up: the face kept level, looking ahead)
      { const tb = talkBeat(p, 0.6); head.rotation.x += -tb.cue * 0.14 + tb.nod * 0.26; }
      tilt = ease(tilt, head.rotation.z, dt, 4); head.rotation.z = tilt;
      jaw.rotation.x = chew * 0.35;
      // forepaws: walking on land; tucked to the chest swimming; groping ahead along the bottom; holding food
      // up to the mouth; pounding a clam on the stone; rubbing the fur; folded over the eyes asleep
      arms.forEach((ar, i) => {
        let rx = 0, rz = ar.sx * 0.1;
        if (landK > 0.5 && pk === 'collect') rx = i === 0 ? -0.2 - 0.7 * sm2(1.0, 1.4, el) + 0.5 * sm2(2.4, 2.9, el) : -0.2 - 0.6 * sm2(1.6, 2.0, el) + 0.4 * sm2(2.4, 2.9, el);
        else if (landK > 0.5 && pk === 'pile') rx = -0.85 * (1 - sm2(1.0, 1.5, el)) - (i === 1 ? 0.6 * Math.max(0, Math.sin((el - 1.7) / 0.6 * Math.PI)) * (el > 1.7 && el < 2.3 ? 1 : 0) : 0);
        else if (landK > 0.5 && admire) rx = -1.35 + Math.sin(el * 1.3 + i) * 0.08;
        else if (landK > 0.5 && show) rx = -0.9 - 0.7 * offer;
        else if (landK > 0.5 && sitL) { rx = 0.55 + Math.sin(t * 0.6 + i) * 0.04; rz = -ar.sx * 0.22; }   // (paws together before its chest)
        else if (landK > 0.5) rx = Math.sin(gw5 + i * Math.PI) * 0.5 * walk + (act === 'pick' ? -0.6 : 0);
        else if (act === 'dive' && staged && k > 0.15 && k < 0.85) {
          // feeling along the bottom: one paw probes forward and pats, the other steadies; every third, a pause
          const c = el % 5.4, probe = c < 4.2 ? Math.floor(c / 1.4) : -1, u = (c % 1.4) / 1.4;
          rx = probe >= 0 && probe % 2 === i ? -1.25 + 0.35 * Math.max(0, Math.sin(u * Math.PI * 2)) : -0.6;
        }
        else if (act === 'dive') rx = k > 0.15 && k < 0.85 ? -0.9 + Math.sin(t * 6 + i * 2) * 0.45 : 1.3;
        else if (cr) rx = 0.3 - cr.lift * 0.45 + cr.turn * 0.05 * (i ? 1 : -1) - cr.mouth * 0.4;
        else if (act === 'sleep') rx = -1.25;
        else if (act === 'eat') rx = -0.15 - 0.45 * sm(0.2, 0.9, Math.sin(t * 2.2)) + (i ? 0.05 : 0);
        else if (act === 'work') rx = 0.35 - Math.pow(Math.max(0, Math.sin(t * 7)), 0.5) * 0.5;
        else if (act === 'groom') rx = -0.4 + Math.sin(t * 4 + i * 1.7) * 0.8;
        else if (backK > 0.5) rx = 0.6;   // (floating: paws resting on the chest)
        else rx = 1.3;    // (swimming: tucked against the chest)
        ar.a.rotation.set(rx, 0, rz); ar.a.position.set(ar.sx * 0.074, -0.07, 0.21 - 0.03 * ez);
      });
      // hind flippers: paddling on land; stroking up and down together swimming and diving; up in the air on its back
      feet.forEach((f, i) => {
        const stroke = Math.sin(t * (diveK > 0.5 ? 5 : 3.2) + (swimK > 0.5 || diveK > 0.5 ? 0 : i * Math.PI));
        f.f.rotation.set(landK * (-0.55 - upK * 0.95 + Math.sin(gw5 + i * Math.PI + 1) * 0.35 * walk) + (swimK + diveK) * stroke * 0.5 - backK * (0.35 + Math.sin(t * 0.9 + i) * 0.12), f.sx * 0.15, 0);
      });
      tail.rotation.x = (swimK + diveK) * Math.sin(t * 3.2 - 0.8) * 0.3 - backK * 0.25 + upK * landK * 1.35;
      tail.rotation.y = backK * Math.sin(t * 0.6) * 0.15;
      // the stone on the chest while it cracks a clam; what it holds
      stone.visible = act === 'work' || act === 'demo' || (keepStone && (act === 'idle' || act === 'float' || act === 'look'));
      const food: Food = act === 'demo' ? (['urchin', 'crab', 'clam'] as Food[])[Math.floor(t / 4) % 3] : (p.food ?? '') as Food;
      F.urchin.visible = food === 'urchin'; F.crab.visible = food === 'crab'; F.clam.visible = food === 'clam';
      const toMouth = act === 'eat' ? sm(0.2, 0.9, Math.sin(t * 2.2)) : 0;
      hand.position.set(0, -0.15 - toMouth * 0.04, 0.14 + toMouth * 0.1 + (act === 'work' && !cr ? -0.05 + Math.pow(Math.max(0, Math.sin(t * 7)), 0.5) * 0.05 : 0));
      F.g.rotation.y = act === 'eat' ? t * 0.7 : 0;   // (turning it in its paws as it eats round it)
      if (cr) { hand.position.y += -cr.lift * 0.045 - cr.mouth * 0.04; hand.position.z += -0.05 + cr.mouth * 0.12; F.g.rotation.y = (Math.floor(el / 6.2) + cr.turn) * Math.PI; jaw.rotation.x = cr.chew ? Math.max(0, Math.sin(t * 9)) * 0.35 : 0; }
      // what it holds ashore (a shell): held up before its face and turned, tipped to the light
      hand.rotation.set(admire ? Math.sin(el * 1.1) * 0.5 : 0, admire ? el * 1.4 : 0, 0);
      if (admire) hand.position.set(0, 0.06, 0.24);
      // eyes: shut asleep; a blink now and then
      eyes.forEach((e) => { e.scale.y = (sleepK > 0.5 ? 0.12 : Math.sin(t * 0.8 + 1) > 0.985 ? 0.15 : 1); });
      if (food === 'crab' && act === 'eat') F.g.rotation.y = Math.sin(t * 0.7) * 0.4;   // (a crab is rocked, not spun: its legs would sweep through the paws)
      holdFood(food, act === 'work' || act === 'demo' || (act === 'eat') ? 1 : 0, Math.max(toMouth * backK, cr ? cr.mouth : 0), admire, show, offer, dt);
      hangScarf(act, wet, t, dt);
    } };
}
