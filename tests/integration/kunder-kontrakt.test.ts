import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { startaTestserver, type Testserver } from './hjalp';

// Kontraktstester ur openapi.yaml för POST /kunder och GET /kunder/{id} (R6, R9).
const giltig = {
  namn: 'Anna Svensson',
  epost: 'anna@example.com',
  postnummer: '11455',
};

describe('kontrakt: /kunder (openapi.yaml)', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver();
  });

  afterAll(async () => {
    await server.stang();
  });

  test('POST /kunder 201 skapar kund med giltiga uppgifter', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'ny201@example.com',
    });
    expect(status).toBe(201);
    expect(svar.id).toMatch(/^k-\d+$/);
    expect(svar.namn).toBe('Anna Svensson');
    expect(svar.postnummer).toBe('11455');
  });

  test('POST /kunder 400 NAMN_SAKNAS när namn är tomt', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig,
      namn: '   ',
      epost: 'tomt-namn@example.com',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('NAMN_SAKNAS');
  });

  test('POST /kunder 400 OGILTIG_EPOST när e-post saknar @', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'ogiltig.example.com',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('OGILTIG_EPOST');
  });

  test('POST /kunder 400 OGILTIGT_POSTNUMMER när postnummer bara har fyra siffror', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'fyra-siffror@example.com',
      postnummer: '1145',
    });
    expect(status).toBe(400);
    expect(svar.fel).toBe('OGILTIGT_POSTNUMMER');
  });

  test('POST /kunder 400 UTANFOR_LEVERANSOMRADE på gränsvärdena 09999 och 20000', async () => {
    const under = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'under@example.com',
      postnummer: '09999',
    });
    expect(under.status).toBe(400);
    expect(under.svar.fel).toBe('UTANFOR_LEVERANSOMRADE');

    const over = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'over@example.com',
      postnummer: '20000',
    });
    expect(over.status).toBe(400);
    expect(over.svar.fel).toBe('UTANFOR_LEVERANSOMRADE');
  });

  test('POST /kunder 409 EPOST_FINNS när e-postadressen redan hör till en kund (R9)', async () => {
    const kund = { ...giltig, epost: 'dubbel@example.com' };
    await server.anropa('POST', '/kunder', kund);
    const { status, svar } = await server.anropa('POST', '/kunder', kund);
    expect(svar.fel).toBe('EPOST_FINNS');
    expect(status).toBe(409);
  });

  test('GET /kunder/{id} 200 returnerar registrerad kund och 404 KUND_SAKNAS för okänt id', async () => {
    const skapad = await server.anropa('POST', '/kunder', {
      ...giltig,
      epost: 'hamta@example.com',
    });
    const ok = await server.anropa('GET', `/kunder/${skapad.svar.id}`);
    expect(ok.status).toBe(200);
    expect(ok.svar.id).toBe(skapad.svar.id);

    const saknas = await server.anropa('GET', '/kunder/k-9999');
    expect(saknas.status).toBe(404);
    expect(saknas.svar.fel).toBe('KUND_SAKNAS');
  });
});
