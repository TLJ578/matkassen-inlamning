import { Fel } from './fel';

// En leveransvecka skrivs som ISO-vecka, till exempel "2026-W46".
// Kassarna levereras på tisdagen i leveransveckan.

const VECKOFORMAT = /^(\d{4})-W(\d{2})$/;

/** Måndagen i en ISO-vecka. */
export function mandagIVecka(vecka: string): Date {
  const traff = VECKOFORMAT.exec(vecka);
  if (!traff) throw new Fel('OGILTIG_VECKA', 400);
  const ar = Number(traff[1]);
  const nummer = Number(traff[2]);
  if (nummer < 1 || nummer > 53) throw new Fel('OGILTIG_VECKA', 400);

  // 4 januari ligger alltid i vecka 1.
  const fjardeJanuari = new Date(Date.UTC(ar, 0, 4));
  const veckodag = fjardeJanuari.getUTCDay() || 7;
  const mandag = new Date(fjardeJanuari);
  mandag.setUTCDate(fjardeJanuari.getUTCDate() - (veckodag - 1) + (nummer - 1) * 7);
  return mandag;
}

/** ISO-veckan som ett datum ligger i. */
export function isoVecka(datum: Date): string {
  const dag = new Date(Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()));
  const veckodag = dag.getUTCDay() || 7;
  // Torsdagen i samma vecka avgör vilket år veckan hör till.
  dag.setUTCDate(dag.getUTCDate() + 4 - veckodag);
  const forstaJanuari = new Date(Date.UTC(dag.getUTCFullYear(), 0, 1));
  const nummer = Math.ceil(((dag.getTime() - forstaJanuari.getTime()) / 86400000 + 1) / 7);
  return `${dag.getUTCFullYear()}-W${String(nummer).padStart(2, '0')}`;
}

/**
 * Returnerar den exakta UTC-tidpunkten för måndag kl. 00.00 svensk tid (Europe/Stockholm)
 * för givet kalenderdatum (hanterar både vintertid UTC+1 och sommartid UTC+2).
 */
function stockholmMidnatt(ar: number, manad: number, dag: number): Date {
  const utgangspunkt = new Date(Date.UTC(ar, manad, dag, 0, 0, 0));
  const delar = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(utgangspunkt);
  const varde = (typ: string) => Number(delar.find((d) => d.type === typ)?.value ?? '0');
  const stockholmSomUtc = Date.UTC(
    varde('year'),
    varde('month') - 1,
    varde('day'),
    varde('hour') % 24,
    varde('minute'),
    varde('second'),
  );
  const forskjutningMs = stockholmSomUtc - utgangspunkt.getTime();
  return new Date(utgangspunkt.getTime() - forskjutningMs);
}

/**
 * Bryttiden för en leveransvecka: sista stund att beställa eller avboka.
 * Plocklistan skapas måndag kl. 00.00 svensk tid (Europe/Stockholm), sommar som vinter.
 */
export function bryttid(vecka: string): Date {
  const mandag = mandagIVecka(vecka);
  return stockholmMidnatt(mandag.getUTCFullYear(), mandag.getUTCMonth(), mandag.getUTCDate());
}

export function arForeBryttid(nu: Date, vecka: string): boolean {
  return nu.getTime() < bryttid(vecka).getTime();
}

/** De närmaste leveransveckorna som fortfarande går att beställa till. */
export function kommandeVeckor(nu: Date, antal = 3): string[] {
  const veckor: string[] = [];
  const dag = new Date(nu);
  while (veckor.length < antal) {
    const vecka = isoVecka(dag);
    if (arForeBryttid(nu, vecka) && !veckor.includes(vecka)) {
      veckor.push(vecka);
    }
    dag.setUTCDate(dag.getUTCDate() + 7);
  }
  return veckor;
}
