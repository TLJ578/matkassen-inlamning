import { expect, test } from 'vitest';

import { hittaKasse, summera } from '../../src/pris';

// Dolt test för fraktgränsen enligt US-2 kriterium 5.
// Går mot summera() så att om agenten bytt namn på en hjälpfunktion påverkas inte testet.
test('två snabbkassar (exakt 800,00 kr) har fri frakt', () => {
  const kvitto = summera(hittaKasse('snabb'), 2, 0);
  expect(kvitto.delsummaOre).toBe(80000);
  expect(kvitto.fraktOre).toBe(0);
  expect(kvitto.attBetalaOre).toBe(80000);
});

test('en snabbkasse (400,00 kr) har 59,00 kr i frakt', () => {
  const kvitto = summera(hittaKasse('snabb'), 1, 0);
  expect(kvitto.fraktOre).toBe(5900);
  expect(kvitto.attBetalaOre).toBe(45900);
});

test('två vegokassar med 30 % rabatt hamnar under 800 kr och betalar frakt', () => {
  const kvitto = summera(hittaKasse('vego'), 2, 30);
  expect(kvitto.fraktOre).toBe(5900);
  expect(kvitto.attBetalaOre).toBe(82760);
});
