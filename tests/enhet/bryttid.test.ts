import { describe, expect, test } from 'vitest';

import { arForeBryttid, bryttid } from '../../src/leverans';

// Regressionstest efter incidenten natten mot måndag 9 november 2026 (docs/incident.md, risk R2).
// Bryttiden följer plocklistan: måndag kl. 00.00 svensk tid (Europe/Stockholm), sommar som vinter.
describe('bryttid i svensk tid (regressionstest för incident 2026-11-09, R2)', () => {
  test('återskapar incidenten för kund k-2764: måndag 00.11.09 svensk tid (23:11:09Z) ska avvisas', () => {
    const kundK2764 = new Date('2026-11-08T23:11:09.006Z');
    expect(arForeBryttid(kundK2764, '2026-W46')).toBe(false);
  });

  test('gränsvärden vintertid (CET, UTC+1): 23.59.59 tillåts, 00.00.00 avvisas', () => {
    expect(bryttid('2026-W46').toISOString()).toBe('2026-11-08T23:00:00.000Z');
    expect(arForeBryttid(new Date('2026-11-08T22:59:30.000Z'), '2026-W46')).toBe(true); // 23.59.30 CET
    expect(arForeBryttid(new Date('2026-11-08T22:59:59.999Z'), '2026-W46')).toBe(true); // 23.59.59.999 CET
    expect(arForeBryttid(new Date('2026-11-08T23:00:00.000Z'), '2026-W46')).toBe(false); // 00.00.00 CET
  });

  test('gränsvärden sommartid (CEST, UTC+2, juli 2026-W28): 23.59.59 tillåts, 00.00.00 avvisas', () => {
    // 2026-W28 börjar måndag 6 juli 2026. Måndag 00.00 CEST = söndag 5 juli 22.00 UTC.
    expect(bryttid('2026-W28').toISOString()).toBe('2026-07-05T22:00:00.000Z');
    expect(arForeBryttid(new Date('2026-07-05T21:59:59.999Z'), '2026-W28')).toBe(true);
    expect(arForeBryttid(new Date('2026-07-05T22:00:00.000Z'), '2026-W28')).toBe(false);
  });
});
