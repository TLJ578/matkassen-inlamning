import { describe, expect, test } from 'vitest';

import { Kundregister, etikett } from '../../src/kunder';
import { hittaKasse, summera } from '../../src/pris';
import { generera } from '../../verktyg/testdata';

// Datadrivet test som skapar sin egen syntetiska data med fast seed (42).
const data = generera(200, 42);

describe('200 syntetiska kunder (R6, R7, R8)', () => {
  test.each(data.kunder.map((kund, plats) => ({ rad: plats + 1, ...kund })))(
    'rad $rad: $namn, $postnummer $kantfall',
    (kund) => {
      const sparad = new Kundregister().registrera(kund);
      expect(sparad.id).toMatch(/^k-\d+$/);
      expect(sparad.postnummer).toMatch(/^\d{5}$/);
      expect(etikett(sparad)).toMatch(/^\p{Lu}.*, \d{5}$/u);
    },
  );
});

describe('400 syntetiska beställningar (relationer och fraktegenskap)', () => {
  test('varje beställning pekar på en kund som finns', () => {
    for (const bestallning of data.bestallningar) {
      expect(data.kunder[bestallning.kund]).toBeDefined();
    }
  });

  test('ingen beställning på 800 kr eller mer betalar frakt', () => {
    for (const bestallning of data.bestallningar) {
      const kvitto = summera(hittaKasse(bestallning.kasse), bestallning.antal, 0);
      if (kvitto.delsummaOre >= 80000) expect(kvitto.fraktOre).toBe(0);
    }
  });
});
