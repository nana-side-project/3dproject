// Which world and which hold are in force, for the page and for the checks alike: the one line to change when a true part is ready.
//   makeWorld: world.ts   hold: hold.ts   opening: stock.ts
export { makeStandIn as makeWorld, standInOpening as opening } from './stand-in';
export { hold } from './hold';
export const STAND_IN = { world: true, hold: false };   // (said by the checks and the page while it is so)
/** Steps a second, and the longest a frame may hand over. */
export const STEPS = 20, MOST = 0.25;
