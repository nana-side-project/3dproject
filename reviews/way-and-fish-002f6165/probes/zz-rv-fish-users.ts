import { LOCATIONS } from '../src/data/locations';
for (const l of LOCATIONS as any[]) for (const s of l.species) if ([25].includes(s.pat) || s.model === 'trigger' || s.pat===10) console.log(l.id, s.id, 'pat', s.pat, 'edge', s.edge, 'bands', s.bands, 'model', s.model, 'c3', JSON.stringify(s.c3), 'schools', s.schools);
