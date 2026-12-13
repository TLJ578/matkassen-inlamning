import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import type { Betaltjanst } from '../../src/betalning';
import { Fel } from '../../src/fel';
import { startaTestserver, type Testserver } from './hjalp';

// Kontraktstester ur openapi.yaml för POST /bestallningar och DELETE /bestallningar/{id} (R2, R4, R5, R10).
// Onsdag 4 november 2026: före bryttiden för vecka 46 (2026-W46).
const klocka = () => new Date('2026-11-04T10:00:00Z');

describe('kontrakt: /bestallningar (openapi.yaml)', () => {
  let server: Testserver;
  let kundId: string;

  beforeAll(async () => {
    server = await startaTestserver({ klocka });
    const skapad = await server.anropa('POST', '/kunder', {
      namn: 'Bo Lind',
      epost: 'bo.kontrakt@example.com',
      postnummer: '12630',
    });
    kundId = skapad.svar.id;
  });

  afterAll(async () => {
    await server.stang();
  });

  test('POST /bestallningar 201 skapar beställning som syns i GET /plocklista', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'snabb',
      antal: 2,
      vecka: '2026-W46',
    });
    expect(status).toBe(201);
    expect(svar.status).toBe('BETALD');
    expect(svar.fraktOre).toBe(0);
    expect(svar.attBetalaOre).toBe(80000);
    expect(svar.momsOre).toBe(8571);

    const plock = await server.anropa('GET', '/plocklista?vecka=2026-W46');
    expect(plock.status).toBe(200);
    expect(plock.svar.some((b: { id: string }) => b.id === svar.id)).toBe(true);
  });

  test('POST /bestallningar 400 för ogiltig kasse, antal, vecka och rabattkoder', async () => {
    const kasse = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'lyx',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(kasse.status).toBe(400);
    expect(kasse.svar.fel).toBe('OKAND_KASSE');

    const antal = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 4,
      vecka: '2026-W46',
    });
    expect(antal.status).toBe(400);
    expect(antal.svar.fel).toBe('OGILTIGT_ANTAL');

    const vecka = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W99',
    });
    expect(vecka.status).toBe(400);
    expect(vecka.svar.fel).toBe('OGILTIG_VECKA');

    const okandKod = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
      rabattkod: 'FINNSINTE',
    });
    expect(okandKod.status).toBe(400);
    expect(okandKod.svar.fel).toBe('OKAND_RABATTKOD');

    const utgangen = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
      rabattkod: 'SOMMAR15',
    });
    expect(utgangen.status).toBe(400);
    expect(utgangen.svar.fel).toBe('RABATTKOD_UTGANGEN');

    // kunden har redan en tidigare betald beställning från första testet
    const baraForsta = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
      rabattkod: 'VALKOMMEN20',
    });
    expect(baraForsta.status).toBe(400);
    expect(baraForsta.svar.fel).toBe('RABATTKOD_BARA_FORSTA');
  });

  test('POST /bestallningar 404 KUND_SAKNAS när kundId inte finns', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: 'k-9999',
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(status).toBe(404);
    expect(svar.fel).toBe('KUND_SAKNAS');
  });

  test('POST /bestallningar 409 BRYTTID_PASSERAD för en vecka som redan passerat', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W44',
    });
    expect(status).toBe(409);
    expect(svar.fel).toBe('BRYTTID_PASSERAD');
  });

  test('DELETE /bestallningar/{id} 200 avbokar före bryttid och 404 för saknad beställning', async () => {
    const skapad = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'familj',
      antal: 1,
      vecka: '2026-W47',
    });
    const avbokad = await server.anropa('DELETE', `/bestallningar/${skapad.svar.id}`);
    expect(avbokad.status).toBe(200);
    expect(avbokad.svar.status).toBe('AVBOKAD');

    const saknas = await server.anropa('DELETE', '/bestallningar/b-9999');
    expect(saknas.status).toBe(404);
    expect(saknas.svar.fel).toBe('BESTALLNING_SAKNAS');
  });

  test('DELETE /bestallningar/{id} 409 BRYTTID_PASSERAD när klockan har passerat bryttiden', async () => {
    let tid = new Date('2026-11-04T10:00:00Z');
    const tidsServer = await startaTestserver({ klocka: () => tid });
    try {
      const k = await tidsServer.anropa('POST', '/kunder', {
        namn: 'Eva Holm',
        epost: 'eva@example.com',
        postnummer: '11455',
      });
      const b = await tidsServer.anropa('POST', '/bestallningar', {
        kundId: k.svar.id,
        kasse: 'vego',
        antal: 1,
        vecka: '2026-W46',
      });
      tid = new Date('2026-11-10T10:00:00Z');
      const svar = await tidsServer.anropa('DELETE', `/bestallningar/${b.svar.id}`);
      expect(svar.status).toBe(409);
      expect(svar.svar.fel).toBe('BRYTTID_PASSERAD');
    } finally {
      await tidsServer.stang();
    }
  });

  test('POST /bestallningar 502 BETALTJANST_SVARAR_INTE skapar ingen beställning (R4)', async () => {
    // Endast externa beroenden (klocka, betaltjänst) byts ut mot testdubbletter.
    const trasigBetaltjanst: Betaltjanst = {
      debitera: async () => {
        throw new Fel('BETALTJANST_SVARAR_INTE', 502);
      },
      aterbetala: async () => {},
    };
    const felServer = await startaTestserver({ klocka, betaltjanst: trasigBetaltjanst });
    try {
      const k = await felServer.anropa('POST', '/kunder', {
        namn: 'Lars Ek',
        epost: 'lars@example.com',
        postnummer: '11455',
      });
      const res = await felServer.anropa('POST', '/bestallningar', {
        kundId: k.svar.id,
        kasse: 'vego',
        antal: 1,
        vecka: '2026-W46',
      });
      expect(res.status).toBe(502);
      expect(res.svar.fel).toBe('BETALTJANST_SVARAR_INTE');

      const plock = await felServer.anropa('GET', '/plocklista?vecka=2026-W46');
      expect(plock.svar).toEqual([]);
    } finally {
      await felServer.stang();
    }
  });
});
