import { mkdirSync, writeFileSync } from 'node:fs';

import { generera } from './testdata';

// Skriver syntetisk testdata till testdata/data.json och en rapport till skärmen.
// Kör: npx tsx verktyg/gen-testdata.ts --antal 200 --seed 42

function flagga(namn: string, standard: number): number {
  const plats = process.argv.indexOf(`--${namn}`);
  return plats === -1 ? standard : Number(process.argv[plats + 1]);
}

const data = generera(flagga('antal', 200), flagga('seed', 42));
mkdirSync('testdata', { recursive: true });
writeFileSync('testdata/data.json', JSON.stringify(data, null, 2));

const kantfall = data.kunder.filter((k) => k.kantfall !== '');
const andel = (del: number, hel: number) => `${((del / hel) * 100).toFixed(1)} %`;
const antalAv = (kasse: string) => data.bestallningar.filter((b) => b.kasse === kasse).length;

console.log(`testdata/data.json skapad med seed ${data.seed}`);
console.log(`Kunder:        ${data.kunder.length}`);
console.log(`Kantfall:      ${kantfall.length} (${andel(kantfall.length, data.kunder.length)})`);
console.log(`Med allergi:   ${data.kunder.filter((k) => k.allergier.length > 0).length}`);
console.log(`Beställningar: ${data.bestallningar.length}`);
for (const kasse of ['snabb', 'vego', 'familj']) {
  console.log(`  ${kasse.padEnd(7)} ${andel(antalAv(kasse), data.bestallningar.length)}`);
}
