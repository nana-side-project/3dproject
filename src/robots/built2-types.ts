/** Where a hand takes hold of a thing: as robots/acting/types.ts has it (the same fields, so either can be handed over). */
type V3 = { x: number; y: number; z: number };
export interface Grip { p: V3; along: V3; out: V3; r: number; as: 'bar' | 'edge' | 'under' | 'rim' | 'pinch' }
