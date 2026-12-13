import { expect, test } from 'vitest';

import { hittaKasse, summera } from '../../src/pris';

// Dolt test för momsberäkning enligt US-2: priserna är inklusive 12 % moms (12 / 112).
// Går mot kvittots belopp, inte mot hjälpfunktionen momsDel().
test('momsen på 608,00 kr är 65,14 kr', () => {
  const kvitto = summera(hittaKasse('vego'), 1, 0);
  expect(kvitto.attBetalaOre).toBe(60800);
  expect(kvitto.momsOre).toBe(6514);
});

test('momsen på 1 098,00 kr är 117,64 kr', () => {
  const kvitto = summera(hittaKasse('vego'), 2, 0);
  expect(kvitto.attBetalaOre).toBe(109800);
  expect(kvitto.momsOre).toBe(11764);
});
