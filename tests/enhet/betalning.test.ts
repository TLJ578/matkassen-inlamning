import { expect, test } from 'vitest';

import { SimuleradAviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import { SimuleradBetaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

// Rättat från tests/instabila/betalning.test.ts (tidigare 5 av 20 röda p.g.a. slumpfel 15 % i SimuleradBetaltjanst).
// Testet styr nu uttryckligen om betaltjänsten ska svara (felandel 0) eller fallera (felandel 1).
function bestallningarMed(felandel: number) {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Bo Lind',
    epost: 'bo@example.com',
    postnummer: '12630',
  });
  const bestallningar = new Bestallningar(
    kunder,
    new SimuleradBetaltjanst({ felandel, svarstidMs: 1 }),
    new SimuleradAviserare({ minstMs: 1, mestMs: 2 }),
  );
  const ny = { kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W46' };
  return { bestallningar, ny, nu: new Date('2026-11-04T10:00:00Z') };
}

test('en beställning blir betald och får en betalningsreferens', async () => {
  const { bestallningar, ny, nu } = bestallningarMed(0);
  const bestallning = await bestallningar.lagg(ny, nu);
  expect(bestallning.status).toBe('BETALD');
  expect(bestallning.betalningsreferens).toMatch(/^bet-\d+$/);
});

test('ingen beställning skapas när betaltjänsten inte svarar', async () => {
  const { bestallningar, ny, nu } = bestallningarMed(1);
  await expect(bestallningar.lagg(ny, nu)).rejects.toThrow('BETALTJANST_SVARAR_INTE');
  expect(bestallningar.plocklista('2026-W46')).toEqual([]);
});
