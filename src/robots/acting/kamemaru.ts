// Kamemaru as it acts (docs/proposals/look-acting/DESIGN.md 2 and 4). A stand-in until its own maker fills it: the plain one of
// plain.ts, so that the island can be drawn with it from the first day. This file is Kamemaru's maker's alone.
import type { Character } from './types';
import { plainCharacter } from './plain';

export const kame: Character = plainCharacter('kame');
