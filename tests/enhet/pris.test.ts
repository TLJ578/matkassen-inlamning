import { describe, expect, test } from 'vitest';

import { delsumma, frakt, hittaKasse, momsDel, rabatt, summera } from '../../src/pris';

const vego = hittaKasse('vego');

describe('pris', () => {
  test('två vegokassar kostar 1 098 kr', () => {
    expect(delsumma(vego, 2)).toBe(109800);
  });

  // Omskriven från tautologisk try/catch: kräver nu att OGILTIGT_ANTAL faktiskt kastas.
  test('noll kassar går inte att beställa', () => {
    expect(() => delsumma(vego, 0)).toThrow('OGILTIGT_ANTAL');
  });

  test('20 procent rabatt på en vegokasse är 109,80 kr', () => {
    expect(rabatt(54900, 20)).toBe(10980);
  });

  test('momsen räknas som 12/112 av beloppet inklusive 12 % moms', () => {
    // 549,00 kr * 12 / 112 = 58,82 kr (5882 öre), räknat för hand ur US-2
    expect(momsDel(54900)).toBe(5882);
  });

  test('frakten är 59 kr för små beställningar och fri för stora', () => {
    expect(frakt(50000)).toBe(5900);
    expect(frakt(100000)).toBe(0);
  });

  // Omskriven från toBeDefined(): kontrollerar nu alla fem fält med facit räknat ur US-2.
  test('en vegokasse summeras till 608 kr, varav 65,14 kr moms', () => {
    expect(summera(vego, 1, 0)).toEqual({
      delsummaOre: 54900,
      rabattOre: 0,
      fraktOre: 5900,
      attBetalaOre: 60800,
      momsOre: 6514,
    });
  });
});
