// The residents' island's sky, look 2, once a frame (render/sky2.ts the colours, render/clouds2.ts the clouds): called by
// main.ts for whichever sea is on; in any but the island's it only steps aside (uS2On 0) and the old sky is drawn.
import * as THREE from 'three';
import { U } from './common';
import { quietIds } from './light2';
import { S2U, S2WX, sky2Colours } from './sky2';
import { Clouds2, cloudVeil as veilAt } from './clouds2';
import { cloudNoiseSoon } from './cloud-noise';
import { rain, topScene } from '../ocean/air';
import { makeRain2 } from '../ocean/rain2';

// the panorama's width by tier, and how many frames one sky is drawn over
const PANO: Record<string, [number, number]> = { low: [1024, 48], lite: [1280, 64], medium: [1536, 64], high: [2048, 96], ultra: [3072, 128] };

export class IslandSky {
  readonly clouds = quietIds(() => new Clouds2(quietIds)); private rain2 = quietIds(makeRain2);
  // (the rain hangs under a branch that traverse() passes by: main.ts makes a copy of every mesh it finds that way, to have
  // its shader compiled, and each copy's id is drawn from the world's Math.random — in every sea, not only the island's.
  // Drawing does not go by traverse, and its shader is compiled in the island's first frame, below)
  private under = quietIds(() => { const g = new THREE.Object3D(); g.traverse = () => {}; this.rain2.raycast = () => {}; g.add(this.rain2); return g; }); private seen = false;
  private t = -1e9; private lit = 0; private turned = false; private tick = 0; private was = new THREE.Vector3();
  constructor() { if (typeof location !== 'undefined') this.clouds.atOnce = /[?&](lab|journalshot)\b/.test(location.search); topScene.add(this.under); cloudNoiseSoon(); }
  /** (LAB) the next frame is taken as it is, nothing eased from the last. */
  reset() { this.t = -1e9; }
  /** Whether this sky is on (the island's sea, seen with look 2). */
  get on() { return S2U.uS2On.value > 0.5; }
  setTier(id: string) { const [w, n] = PANO[id] ?? PANO.high; this.clouds.setTier(w, n); }
  /** The sky of this moment made ready, before anything is drawn. air: the camera is above the water (else only the
   *  colours: from under it no cloud is drawn). */
  frame(r: THREE.WebGLRenderer, on: boolean, air: boolean, cam: THREE.PerspectiveCamera) {
    S2U.uS2On.value = on ? 1 : 0; this.rain2.visible = on && rain.visible; if (!on) return;
    if (!this.seen) { this.seen = true; quietIds(() => r.compile(this.rain2, cam, topScene)); }
    rain.visible = false; (this.rain2.material as THREE.ShaderMaterial).uniforms.uPxA.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(r.domElement.height, 1);
    const sun = U.uAirSun.value as THREE.Vector3, moon = U.uAirMoon.value as THREE.Vector3, moonI = U.uMoonI.value as number;
    // the weather's figures step (the island's by the hour, and the rain at once): this sky follows them over half a minute,
    // the look only; at once when it comes on, or the clock is turned
    const t = U.uTime.value as number, dt = t - this.t, wr = U.uRain.value as number, wc = Math.max(U.uCloud.value as number, Math.min(1, wr * 2.5)), jump = dt < 0 || dt > 30 || sun.dot(this.was) < 0.985; this.t = t; this.was.copy(sun);
    // (wc: no rain out of a half-blue sky: the island's own cloud follows its rain a minute late)
    const e = jump ? 1 : 1 - Math.exp(-dt / 11); S2WX.cloud += (wc - S2WX.cloud) * e; S2WX.rain += (wr - S2WX.rain) * e;
    S2WX.wave += ((U.uWave.value as number) - S2WX.wave) * e; S2WX.murk += ((U.uMurk.value as number) - S2WX.murk) * e;
    const lit = Math.max((U.uAmb.value as number) * 0.42 + (U.uSunI.value as number) * 0.64, 1e-3); this.lit = jump || !this.lit ? lit : this.lit * Math.pow(lit / this.lit, e); S2WX.bed = Math.pow(this.lit / lit, 2.2);   // (render/common.ts lightAt, on level ground)
    const cloud = S2WX.cloud; if (air && cloud > 0 && S2WX.rain > 0.01) this.rain2.visible = true;   // (and the last of a rain thins out: it does not stop in a frame)
    sky2Colours({ sun, moon, moonI, moonVeil: U.uMoonVeil.value, cloud, rain: S2WX.rain });
    // (under the water the clouds go on being drawn, a strip every fourth frame, so that on coming up they are as they should be)
    if (jump) this.turned = true; const now = air || this.tick++ % 4 === 0;
    if (now) this.clouds.update(r, U.uTime.value, sun, moon, moonI, cloud, this.turned); if (now) this.turned = false;
  }
}
/** What of that sky's cloud stands before direction d now (main.ts, for the moon). */
export const cloudVeil = (x: number, y: number, z: number, t: number, cloud: number) => veilAt(x, y, z, t, S2U.uS2On.value > 0.5 ? S2WX.cloud : cloud);
