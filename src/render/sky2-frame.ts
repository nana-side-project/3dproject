// The residents' island's sky, look 2, once a frame (render/sky2.ts the colours, render/clouds2.ts the clouds): called by
// main.ts for whichever sea is on; in any but the island's it only steps aside (uS2On 0) and the old sky is drawn.
import * as THREE from 'three';
import { U } from './common';
import { quietIds } from './light2';
import { S2U, sky2Colours } from './sky2';
import { Clouds2, cloudVeil } from './clouds2';
import { rain, topScene } from '../ocean/air';
import { makeRain2 } from '../ocean/rain2';

// the panorama's width by tier, and how many frames one sky is drawn over
const PANO: Record<string, [number, number]> = { low: [1024, 32], lite: [1536, 48], medium: [2048, 64], high: [3072, 96], ultra: [4096, 128] };

export class IslandSky {
  readonly clouds = quietIds(() => new Clouds2(quietIds)); private rain2 = quietIds(makeRain2);
  // (the rain hangs under a branch that traverse() passes by: main.ts makes a copy of every mesh it finds that way, to have
  // its shader compiled, and each copy's id is drawn from the world's Math.random — in every sea, not only the island's.
  // Drawing does not go by traverse, and its shader is compiled in the island's first frame, below)
  private under = quietIds(() => { const g = new THREE.Object3D(); g.traverse = () => {}; this.rain2.raycast = () => {}; g.add(this.rain2); return g; }); private seen = false;
  constructor() { topScene.add(this.under); }
  /** Whether this sky is on (the island's sea, seen with look 2). */
  get on() { return S2U.uS2On.value > 0.5; }
  setTier(id: string) { const [w, n] = PANO[id] ?? PANO.high; this.clouds.setTier(w, n); }
  /** The sky of this moment made ready, before anything is drawn. air: the camera is above the water (else only the
   *  colours: from under it no cloud is drawn). */
  frame(r: THREE.WebGLRenderer, on: boolean, air: boolean, cam: THREE.PerspectiveCamera) {
    S2U.uS2On.value = on ? 1 : 0; this.rain2.visible = on && rain.visible; if (!on) return;
    if (!this.seen) { this.seen = true; quietIds(() => r.compile(this.rain2, cam, topScene)); }
    rain.visible = false; (this.rain2.material as THREE.ShaderMaterial).uniforms.uPxA.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(r.domElement.height, 1);
    const sun = U.uAirSun.value as THREE.Vector3, moon = U.uAirMoon.value as THREE.Vector3, cloud = U.uCloud.value as number, moonI = U.uMoonI.value as number;
    sky2Colours({ sun, moon, moonI, moonVeil: U.uMoonVeil.value, cloud, rain: U.uRain.value });
    if (air) this.clouds.update(r, U.uTime.value, sun, moon, moonI, cloud);
  }
}
export { cloudVeil };
