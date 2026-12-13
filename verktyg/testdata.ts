import { fakerSV as faker } from '@faker-js/faker';

// Syntetisk testdata för Matkassen. Ingen rad kommer från en riktig kund.
// Samma seed ger exakt samma data varje gång.

const ALLERGIER = ['laktos', 'gluten', 'nötter', 'ägg', 'fisk', 'soja'];

function vanligKund(nummer: number) {
  return {
    namn: `${faker.person.firstName()} ${faker.person.lastName()}`,
    epost: `kund${nummer}@example.com`,
    postnummer: `${faker.number.int({ min: 10, max: 19 })}${faker.string.numeric(3)}`,
    // Fördelning: ungefär 15 procent av kunderna anger en allergi.
    allergier: faker.datatype.boolean(0.15) ? [faker.helpers.arrayElement(ALLERGIER)] : [],
    kantfall: '',
  };
}

export type Testkund = ReturnType<typeof vanligKund>;

// Kantfallen kommer ur verksamhetens lista över domänrisker (D3-F1) samt egna observationer av vanliga inmatningsfel.
const KANTFALL: Array<(kund: Testkund) => Testkund> = [
  (k) => ({
    ...k,
    postnummer: `${k.postnummer.slice(0, 3)} ${k.postnummer.slice(3)}`,
    kantfall: 'postnummer med mellanslag',
  }),
  (k) => ({ ...k, namn: faker.person.firstName(), kantfall: 'ett enda namn' }),
  (k) => ({
    ...k,
    namn: `${faker.person.firstName()}-${faker.person.firstName()} von ${faker.person.lastName()}`,
    kantfall: 'dubbelnamn och efternamn i flera delar',
  }),
  (k) => ({ ...k, epost: k.epost.toUpperCase(), kantfall: 'e-post med stora bokstäver' }),
  (k) => ({ ...k, allergier: ALLERGIER, kantfall: 'alla allergier' }),
  (k) => ({ ...k, postnummer: '10000', kantfall: 'lägsta postnumret i området' }),
  (k) => ({ ...k, postnummer: '19999', kantfall: 'högsta postnumret i området' }),
  // Eget kantfall 1 (ursprung: autofyll/kopiera-klistra i webbformulär ger ofta inledande och avslutande blanksteg).
  (k) => ({
    ...k,
    postnummer: ` ${k.postnummer.slice(0, 3)} ${k.postnummer.slice(3)} `,
    kantfall: 'postnummer med blanksteg före och efter',
  }),
  // Eget kantfall 2 (ursprung: svenska namn med å, ä, ö; prövar versalomvandling och etikettformat i Unicode).
  (k) => ({
    ...k,
    namn: 'Åsa Öberg',
    kantfall: 'svenska tecken åäö i namn',
  }),
  // Eget kantfall 3 (ursprung: användare som råkar trycka mellanslag två gånger mellan för- och efternamn).
  (k) => ({
    ...k,
    namn: `${faker.person.firstName()}  ${faker.person.lastName()}`,
    kantfall: 'dubbelt mellanslag i namn',
  }),
];

export function generera(antal: number, seed: number) {
  faker.seed(seed);

  const kunder = Array.from({ length: antal }, (_, plats) => {
    const nummer = plats + 1;
    const kund = vanligKund(nummer);
    // Var tionde kund blir ett kantfall (exakt 10 procent, över kravet på minst 5 procent).
    if (nummer % 10 !== 0) return kund;
    return KANTFALL[(nummer / 10 - 1) % KANTFALL.length](kund);
  });

  // Relation: varje beställning pekar på en kund som finns (index 0..antal-1).
  // Fördelning: hälften av beställningarna är snabbkassar, och två kassar är nästan lika vanligt som en.
  const bestallningar = Array.from({ length: antal * 2 }, () => ({
    kund: faker.number.int({ min: 0, max: antal - 1 }),
    kasse: faker.helpers.weightedArrayElement([
      { weight: 5, value: 'snabb' },
      { weight: 3, value: 'vego' },
      { weight: 2, value: 'familj' },
    ]),
    antal: faker.helpers.weightedArrayElement([
      { weight: 5, value: 1 },
      { weight: 4, value: 2 },
      { weight: 1, value: 3 },
    ]),
  }));

  return { seed, kunder, bestallningar };
}
