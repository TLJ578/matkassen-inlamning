import { describe, expect, test } from 'vitest';

import type { Aviserare, Avisering } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import type { Betaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

function skapaMiljo() {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  const debiteringar: Array<{ kundId: string; beloppOre: number }> = [];
  const aterbetalningar: string[] = [];
  const skickade: Avisering[] = [];

  const betaltjanst: Betaltjanst = {
    debitera: async (kundId, beloppOre) => {
      debiteringar.push({ kundId, beloppOre });
      return { referens: `bet-${debiteringar.length}` };
    },
    aterbetala: async (referens) => {
      aterbetalningar.push(referens);
    },
  };
  const aviserare: Aviserare = {
    skicka: async (kundId, text) => {
      skickade.push({ kundId, text });
    },
  };
  const bestallningar = new Bestallningar(kunder, betaltjanst, aviserare);
  return { kund, bestallningar, debiteringar, aterbetalningar, skickade };
}

describe('beställningens tillståndsövergångar (R2, R10, US-4)', () => {
  const foreBryttid = new Date('2026-11-06T12:00:00Z');
  const efterBryttid = new Date('2026-11-10T12:00:00Z');

  test('TF-10.1 avbokning före bryttid ändrar status till AVBOKAD, återbetalar och aviserar', async () => {
    const { kund, bestallningar, aterbetalningar, skickade } = skapaMiljo();
    const skapad = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );

    const avbokad = await bestallningar.avboka(skapad.id, foreBryttid);

    expect(avbokad.status).toBe('AVBOKAD');
    expect(aterbetalningar).toEqual([skapad.betalningsreferens]);
    expect(skickade).toHaveLength(2);
    expect(bestallningar.plocklista('2026-W46')).toEqual([]);
  });

  test('TF-10.2 avbokning efter bryttid avvisas med BRYTTID_PASSERAD och status förblir BETALD', async () => {
    const { kund, bestallningar, aterbetalningar } = skapaMiljo();
    const skapad = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );

    await expect(bestallningar.avboka(skapad.id, efterBryttid)).rejects.toThrow('BRYTTID_PASSERAD');
    expect(bestallningar.hamta(skapad.id).status).toBe('BETALD');
    expect(aterbetalningar).toEqual([]);
  });

  test('TF-10.3 upprepad avbokning av redan AVBOKAD beställning ger ingen ny återbetalning', async () => {
    const { kund, bestallningar, aterbetalningar } = skapaMiljo();
    const skapad = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      foreBryttid,
    );

    await bestallningar.avboka(skapad.id, foreBryttid);
    const igen = await bestallningar.avboka(skapad.id, foreBryttid);

    expect(igen.status).toBe('AVBOKAD');
    expect(aterbetalningar).toHaveLength(1);
  });
});
