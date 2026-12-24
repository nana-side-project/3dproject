// The residents' island's sky, look 2, once a frame (render/sky2.ts the colours, render/clouds2.ts the clouds): called by
// main.ts for whichever sea is on; in any but the island's it only steps aside (uS2On 0) and the old sky is drawn.
import * as THREE from 'three';
import { U } from './common';
import { quietIds } from './light2';
import { S2U, sky2Colours } from './sky2';
import { Clouds2, cloudVeil } from './clouds2';
import type { TierSettings } from '../quality';

// the panorama's width by tier, and how many frames one sky is drawn over
const PANO: Record<string, [number, number]> = { low: [1024, 32], lite: [1536, 48], medium: [2048, 64], high: [3072, 96], ultra: [4096, 128] };

export class IslandSky {
  readonly clouds = new Clouds2(quietIds);
  /** Whether this sky is on (the island's sea, seen with look 2). */
  get on() { return S2U.uS2On.value > 0.5; }
  setTier(id: string, _t?: TierSettings) { const [w, n] = PANO[id] ?? PANO.high; this.clouds.setTier(w, n); }
  /** The sky of this moment made ready, before anything is drawn. air: the camera is above the water (else only the
   *  colours: from under it no cloud is drawn). */
  frame(r: THREE.WebGLRenderer, on: boolean, air: boolean) {
    S2U.uS2On.value = on ? 1 : 0; if (!on) return;
    const sun = U.uAirSun.value as THREE.Vector3, moon = U.uAirMoon.value as THREE.Vector3, cloud = U.uCloud.value as number, moonI = U.uMoonI.value as number;
    sky2Colours({ sun, moon, moonI, moonVeil: U.uMoonVeil.value, cloud, rain: U.uRain.value });
    if (air) this.clouds.update(r, U.uTime.value, sun, moon, moonI, cloud);
  }
}
export { cloudVeil };
