import { describe, expect, test } from 'vitest';

import { rabattprocent } from '../../src/rabattkoder';

// Beslutstabell för rabattkoder enligt krav/user-stories.md (US-2 kriterium 2–4, risk R5).
describe('rabattkoder enligt beslutstabell (R5, US-2:2–4)', () => {
  const hostDag = new Date('2026-11-04T10:00:00Z');

  test('TF-5.1 okänd rabattkod ger OKAND_RABATTKOD', () => {
    expect(() => rabattprocent('GRATIS', 0, hostDag)).toThrow('OKAND_RABATTKOD');
  });

  test('TF-5.2 utgången rabattkod SOMMAR15 efter 31 augusti 2026 ger RABATTKOD_UTGANGEN', () => {
    const efterUtgang = new Date('2026-09-01T00:00:00Z');
    expect(() => rabattprocent('SOMMAR15', 0, efterUtgang)).toThrow('RABATTKOD_UTGANGEN');
  });

  test('TF-5.2b gränsvärde: SOMMAR15 gäller fortfarande på sista giltiga dagen 31 augusti 2026', () => {
    const sistaDagen = new Date('2026-08-31T23:59:59Z');
    expect(rabattprocent('SOMMAR15', 0, sistaDagen)).toBe(15);
  });

  test('TF-5.3 VALKOMMEN20 avvisas med RABATTKOD_BARA_FORSTA om kunden har en tidigare betald beställning', () => {
    expect(() => rabattprocent('VALKOMMEN20', 1, hostDag)).toThrow('RABATTKOD_BARA_FORSTA');
  });

  test('TF-5.4 VALKOMMEN20 ger 20 % på kundens första beställning', () => {
    expect(rabattprocent('VALKOMMEN20', 0, hostDag)).toBe(20);
  });

  test('TF-5.5 HOST10 ger 10 % även för återkommande kund före utgångsdatum', () => {
    expect(rabattprocent('HOST10', 2, hostDag)).toBe(10);
  });

  test('tom eller utelämnad rabattkod ger 0 %', () => {
    expect(rabattprocent(undefined, 0, hostDag)).toBe(0);
    expect(rabattprocent('', 0, hostDag)).toBe(0);
  });
});
