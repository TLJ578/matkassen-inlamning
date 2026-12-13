import { describe, expect, test } from 'vitest';

import { delsumma, frakt, hittaKasse, rabatt, summera } from '../../src/pris';

// Tester skrivna utifrån krav/user-stories.md (US-1, US-2) för att döda överlevande mutanter i src/pris.ts.
// Medvetet kvarlämnade mutanter: visningsnamnen i KASSAR (R13, riskvärde 1 — dokumenterat i docs/teststrategi.md).
describe('kompletterande gränser och felfall i pris.ts (mutationstest)', () => {
  test('hittaKasse kastar OKAND_KASSE för en kasse som inte finns', () => {
    expect(() => hittaKasse('okand')).toThrow('OKAND_KASSE');
  });

  test('hittaKasse returnerar rätt pris för alla tre kassar', () => {
    expect(hittaKasse('snabb').prisOre).toBe(40000);
    expect(hittaKasse('vego').prisOre).toBe(54900);
    expect(hittaKasse('familj').prisOre).toBe(69900);
  });

  test('rabatt på gränserna 0 % och 100 % är giltig', () => {
    expect(rabatt(54900, 0)).toBe(0);
    expect(rabatt(54900, 100)).toBe(54900);
  });

  test('rabatt utanför 0–100 % (-1 och 101) avvisas med OGILTIG_RABATT', () => {
    expect(() => rabatt(54900, -1)).toThrow('OGILTIG_RABATT');
    expect(() => rabatt(54900, 101)).toThrow('OGILTIG_RABATT');
  });

  test('delsumma för exakt 1 och 3 snabbkassar samt felfall NaN', () => {
    const snabb = hittaKasse('snabb');
    expect(delsumma(snabb, 1)).toBe(40000);
    expect(delsumma(snabb, 3)).toBe(120000);
    expect(() => delsumma(snabb, Number.NaN)).toThrow('OGILTIGT_ANTAL');
  });

  test('summera med 100 % rabatt ger 0 kr delsumma efter rabatt men 59 kr frakt', () => {
    const kvitto = summera(hittaKasse('vego'), 1, 100);
    expect(kvitto.rabattOre).toBe(54900);
    expect(kvitto.fraktOre).toBe(5900);
    expect(kvitto.attBetalaOre).toBe(5900);
    expect(kvitto.momsOre).toBe(632);
  });

  test('frakt på gränsen 0 öre ger 5900 öre', () => {
    expect(frakt(0)).toBe(5900);
  });
});
