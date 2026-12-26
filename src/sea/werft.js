// Alle Schiffsmuster in Originalgröße und ihr Bau
import { Bau } from '../air/bau.js';
import { FRACHT } from './fracht.js';
import { PASSAGIER } from './passagier.js';

export const MUSTER = { ...FRACHT, ...PASSAGIER };
// Schiff bauen: Mitte der Wasserlinie im Ursprung, Bug bei −L/2
export function bauSchiff(id, lod = 0) { const M = MUSTER[id], b = new Bau(); M.bau(b, M.o, lod); b.bewegen(0, [0, 0, -M.L / 2]); return b; }
