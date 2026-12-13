import { describe, expect, test } from 'vitest';

import { Kundregister } from '../../src/kunder';

// Rättat från tests/instabila/kundregister.test.ts (tidigare delat globalt standardregister, rött i slumpad ordning).
// Varje test skapar nu sitt eget isolerade Kundregister och sin egen kund.
function registerMedAnna() {
  const register = new Kundregister();
  const kund = register.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  return { register, kund };
}

describe('kundregistret', () => {
  test('en ny kund registreras', () => {
    const { kund } = registerMedAnna();
    expect(kund.namn).toBe('Anna Svensson');
  });

  test('kunden går att hitta via sin e-postadress', () => {
    const { register } = registerMedAnna();
    expect(register.hittaViaEpost('anna@example.com')?.namn).toBe('Anna Svensson');
  });

  test('registret innehåller en kund', () => {
    const { register } = registerMedAnna();
    expect(register.antal()).toBe(1);
  });
});
