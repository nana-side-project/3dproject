// What residents.ts hands the acting at the start: questions about the island, each answered without changing anything
// (nothing here may find, choose or note a place: only what is stored is told). The other half of the hooks in residents.ts.
import type * as THREE from 'three';
import type { Item, ItemKind } from '../items';
import type { Resident, Task } from '../residents';
import type { Host, Id } from './types';
import type { Made } from './made';

export interface Land {
  group: THREE.Group; list: readonly Resident[];
  h(x: number, z: number): number;                 // the ground
  floor(x: number, z: number): number;             // what a resident stands on there: the ground, a deck, a floor
  drawnFloor(x: number, z: number): number;        // the same as it is drawn
  water(x: number, z: number): number;
  /** nothing solid of the island there (the others do not count: free asks for them too) */ clear(id: Id, x: number, z: number): boolean;
  free: Host['free']; slot: Host['slot']; next: Host['next']; sure: Host['sure']; run: Host['run']; weather: Host['weather']; sun: Host['sun']; shiver: Host['shiver'];
  stage(a: string, b: string): number;
  items(): readonly Item[]; veil(id: number, on: boolean): void; isItem(d: object): boolean; itemNumber(id: number): number;
  drawn(r: Resident): boolean; still(): boolean;
  pace(r: Resident): number; share(r: Resident, p: number): number; facts(r: Resident, tk: Task, out: Record<string, string | number | boolean>): void; /** (the washed-up thing where it lies: not drawn while somebody has a copy of it in hand) */ veilFind(on: boolean): void; findLies(): Readonly<THREE.Object3D>; findKind(): number;
  night(): number; bedtime(r: Resident): boolean; sheltered(r: Resident): number; roofed(r: Resident): boolean; thinking(r: Resident): number;
  light: Readonly<Record<Id, { c: number; tilt: number }>>; beamGeo: Readonly<Record<Id, THREE.BufferGeometry>>;
  /** The island's own drawing that a new body takes the place of (its model, what it holds, loose pieces). */
  old(id: Id): THREE.Object3D[]; bench(): THREE.Object3D[];   // (bench: what the old look shows of Dot's bench work beside his body)
  shade: THREE.Mesh | null;                        // Kamemaru's soft shade on the bottom
  made: Made | null;                               // the island's made models, if they are on
  shapes: { geo: Readonly<Record<ItemKind, THREE.BufferGeometry>>; mat: Readonly<Record<ItemKind, THREE.Material>>; wood: THREE.Material; wood2: THREE.Material; grass: THREE.BufferGeometry; grassM: THREE.Material; plank: THREE.BufferGeometry; finds: readonly { geo: THREE.BufferGeometry; mat: THREE.Material }[]; plain(hex: number, shine?: number): THREE.Material };
}
