import { describe, expect, test } from 'vitest';

import { delsumma, frakt, hittaKasse, momsDel, summera } from '../../src/pris';

// Förväntade värden är räknade för hand ur krav/user-stories.md (US-1 och US-2).
// Priserna är inklusive 12 % moms: momsdelen = belopp * 12 / 112 (avrundat till närmaste öre).
describe('kvittot enligt US-2 (R1, R3, R5)', () => {
  test('TF-1.1 1 snabbkasse utan rabatt: 459,00 kr varav 49,18 kr moms', () => {
    const kvitto = summera(hittaKasse('snabb'), 1, 0);
    expect(kvitto.delsummaOre).toBe(40000);
    expect(kvitto.fraktOre).toBe(5900);
    expect(kvitto.attBetalaOre).toBe(45900);
    expect(kvitto.momsOre).toBe(4918);
  });

  test('TF-1.2 1 vegokasse utan rabatt: 608,00 kr varav 65,14 kr moms', () => {
    const kvitto = summera(hittaKasse('vego'), 1, 0);
    expect(kvitto.delsummaOre).toBe(54900);
    expect(kvitto.fraktOre).toBe(5900);
    expect(kvitto.attBetalaOre).toBe(60800);
    expect(kvitto.momsOre).toBe(6514);
  });

  test('TF-1.3 2 snabbkassar (exakt 800,00 kr) ger fri frakt och 85,71 kr moms', () => {
    const kvitto = summera(hittaKasse('snabb'), 2, 0);
    expect(kvitto.delsummaOre).toBe(80000);
    expect(kvitto.fraktOre).toBe(0);
    expect(kvitto.attBetalaOre).toBe(80000);
    expect(kvitto.momsOre).toBe(8571);
  });

  test('TF-1.4 1 vegokasse med 20 % rabatt: 498,20 kr varav 53,38 kr moms', () => {
    const kvitto = summera(hittaKasse('vego'), 1, 20);
    expect(kvitto.rabattOre).toBe(10980);
    expect(kvitto.fraktOre).toBe(5900);
    expect(kvitto.attBetalaOre).toBe(49820);
    expect(kvitto.momsOre).toBe(5338);
  });

  test('TF-1.5 3 familjekassar utan rabatt: 2 097,00 kr varav 224,68 kr moms', () => {
    const kvitto = summera(hittaKasse('familj'), 3, 0);
    expect(kvitto.delsummaOre).toBe(209700);
    expect(kvitto.fraktOre).toBe(0);
    expect(kvitto.attBetalaOre).toBe(209700);
    expect(kvitto.momsOre).toBe(22468);
  });

  test('TF-3.4 rabatt dras före fraktgränsen: 2 vegokassar med 30 % rabatt får frakt 59 kr', () => {
    // 109800 - 32940 = 76860 (< 80000) => frakt 5900 => attBetala 82760
    const kvitto = summera(hittaKasse('vego'), 2, 30);
    expect(kvitto.rabattOre).toBe(32940);
    expect(kvitto.fraktOre).toBe(5900);
    expect(kvitto.attBetalaOre).toBe(82760);
    expect(kvitto.momsOre).toBe(8867);
  });
});

describe('gränsvärden för frakt vid 800 kr (R3, US-2:5)', () => {
  test('TF-3.1 799,99 kr ger frakt 59 kr', () => {
    expect(frakt(79999)).toBe(5900);
  });

  test('TF-3.2 800,00 kr ger fri frakt', () => {
    expect(frakt(80000)).toBe(0);
  });

  test('TF-3.3 800,01 kr ger fri frakt', () => {
    expect(frakt(80001)).toBe(0);
  });
});

describe('momsDel enligt US-2 (R1)', () => {
  test('momsdelen av 112,00 kr inklusive 12 % moms är exakt 12,00 kr', () => {
    expect(momsDel(11200)).toBe(1200);
  });
});

describe('ekvivalensklasser och gränsvärden för antal kassar (R11, US-1:2)', () => {
  const vego = hittaKasse('vego');

  test('TF-11.1 0 och negativa antal avvisas med OGILTIGT_ANTAL', () => {
    expect(() => delsumma(vego, 0)).toThrow('OGILTIGT_ANTAL');
    expect(() => delsumma(vego, -1)).toThrow('OGILTIGT_ANTAL');
  });

  test('TF-11.2 gränsvärdena 1 och 3 kassar är giltiga', () => {
    expect(delsumma(vego, 1)).toBe(54900);
    expect(delsumma(vego, 3)).toBe(164700);
  });

  test('TF-11.3 4 eller fler kassar avvisas med OGILTIGT_ANTAL', () => {
    expect(() => delsumma(vego, 4)).toThrow('OGILTIGT_ANTAL');
    expect(() => delsumma(vego, 7)).toThrow('OGILTIGT_ANTAL');
  });

  test('TF-11.4 icke-heltal avvisas med OGILTIGT_ANTAL', () => {
    expect(() => delsumma(vego, 1.5)).toThrow('OGILTIGT_ANTAL');
  });
});
