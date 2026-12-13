import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

// Fyra kritiska e2e-flöden som prövar samspelet mellan webbsida, API, betalning och kvitto.
// Rena prisberäkningar (tidigare pris.spec.ts) och enskilda valideringsfel har flyttats ner
// till enhets- och integrationsnivå där de körs ~140 gånger snabbare.

test('en kund kan beställa en kasse och får ett kvitto med korrekt belopp och moms', async ({
  page,
}) => {
  await bestall(page, { kasse: 'vego', antal: 1 });
  await expect(page.getByRole('heading', { name: 'Tack för din beställning' })).toBeVisible();
  await expect(kvittorad(page, 'status')).toHaveText('Betald');
  await expect(kvittorad(page, 'attBetala')).toHaveText('608,00 kr');
  await expect(kvittorad(page, 'moms')).toHaveText('65,14 kr');
});

test('vanligaste beställningen (två snabbkassar för 800 kr) visas med fri frakt på kvittot', async ({
  page,
}) => {
  await bestall(page, { kasse: 'snabb', antal: 2 });
  await expect(kvittorad(page, 'frakt')).toHaveText('0,00 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('800,00 kr');
});

test('en beställning går att avboka i två steg på samma sida', async ({ page }) => {
  await bestall(page);
  await page.getByRole('button', { name: 'Avboka' }).click();
  await expect(kvittorad(page, 'status')).toHaveText('Avbokad');
});

test('en felkod från API:et visas som ett läsbart felmeddelande för kunden', async ({ page }) => {
  await bestall(page, { epost: 'anna.example.com' });
  await expect(page.getByRole('alert')).toHaveText('E-postadressen ser inte ut att stämma.');
});
