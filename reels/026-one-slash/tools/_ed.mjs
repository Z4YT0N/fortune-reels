import fs from 'node:fs';
export const ed = (f, list) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, z] of list) { const n = s.split(a).length - 1; if (n !== 1) { console.error('NOT ONCE', n, f, a.slice(0, 90)); continue; } s = s.replace(a, () => z); } fs.writeFileSync(f, s); };
