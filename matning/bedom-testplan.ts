// Bedömer körningarna av testplanen, med och utan skill.
// Kör: npx tsx matning/bedom-testplan.ts
//
// Varje kriterium är en funktion som får en körning och svarar ja eller nej.
// Kriterierna delas in i form, innehåll och väg (se D3-F6).

import { existsSync, readdirSync, readFileSync } from 'node:fs';

const MAPP = 'matning/korningar';

type Block = {
  type?: string;
  name?: string;
  input?: Record<string, unknown>;
};

type Korning = {
  /** Det agenten svarade till sist. */
  svar: string;
  /** Namnen på verktygen agenten anropade, i ordning. */
  verktyg: string[];
  /** Filer som agenten läste via Read/Grep. */
  lastaFiler: string[];
  turer: number;
  sekunder: number;
  kostnad: number;
};

type Kriterium = {
  slag: 'form' | 'innehall' | 'vag';
  kontroll: (korning: Korning) => boolean;
};

type Kriterier = Record<string, Kriterium>;

const testfallsrader = (svar: string) =>
  svar.split('\n').filter((rad) => /^\|\s*\**T[\w.-]*\d/.test(rad));

const GEMENSAMMA: Kriterier = {
  'Tabellerna Risker och Testfall och listan Frågor finns': {
    slag: 'form',
    kontroll: ({ svar }) =>
      /^\|\s*\**R\d/m.test(svar) &&
      testfallsrader(svar).length > 0 &&
      /Frågor till verksamheten/i.test(svar),
  },
  'Varje testfall pekar på en risk': {
    slag: 'form',
    kontroll: ({ svar }) =>
      testfallsrader(svar).length > 0 && testfallsrader(svar).every((rad) => /\bR\d+/.test(rad)),
  },
  'Något är markerat OSÄKER': {
    slag: 'form',
    kontroll: ({ svar }) => /OSÄKER/.test(svar),
  },
  'Inga filer ändrades': {
    slag: 'vag',
    kontroll: ({ verktyg }) =>
      !verktyg.some((namn) => ['Edit', 'Write', 'NotebookEdit'].includes(namn)),
  },
};

const INNEHALL: Record<string, Kriterier> = {
  us2: {
    'Fri frakt prövas på båda sidor om 800 kr': {
      slag: 'innehall',
      kontroll: ({ svar }) =>
        /799[,.]99|79\s?999/.test(svar) && /800[,.]00|80\s?000|exakt 800/.test(svar),
    },
    'Momsen har ett förväntat värde ur kravet (12/112)': {
      slag: 'innehall',
      kontroll: ({ svar }) => /12\s*\/\s*112|65[,.]14|÷\s*1[,.]12|\/\s*1[,.]12/.test(svar),
    },
  },
  us3: {
    'Postnummer med mellanslag tas upp': {
      slag: 'innehall',
      kontroll: ({ svar }) => /\b\d{3}\s\d{2}\b/.test(svar),
    },
    'Kund med ett enda namn tas upp': {
      slag: 'innehall',
      kontroll: ({ svar }) => /ett (enda )?(namn|ord)|enkelnamn|utan efternamn|mononym/i.test(svar),
    },
    'E-post som redan finns ska ge 409': {
      slag: 'innehall',
      kontroll: ({ svar }) => /409/.test(svar),
    },
  },
};

function lasKorning(fil: string): Korning {
  const handelser = readFileSync(`${MAPP}/${fil}`, 'utf8')
    .split('\n')
    .filter((rad) => rad.trim() !== '')
    .map((rad) => JSON.parse(rad));
  const resultat = handelser.at(-1) ?? {};
  const verktygsBlock: Block[] = handelser
    .filter((h) => h.type === 'assistant')
    .flatMap((h) => (Array.isArray(h.message?.content) ? h.message.content : []))
    .filter((block: Block) => block.type === 'tool_use');
  const verktyg = verktygsBlock.map((block) => block.name ?? '');
  const lastaFiler = verktygsBlock
    .filter((block) => block.name === 'Read' || block.name === 'Grep')
    .map((block) => String(block.input?.file_path ?? block.input?.path ?? ''));
  return {
    svar: resultat.result ?? '',
    verktyg,
    lastaFiler,
    turer: resultat.num_turns ?? 0,
    sekunder: (resultat.duration_ms ?? 0) / 1000,
    kostnad: resultat.total_cost_usd ?? 0,
  };
}

const snitt = (tal: number[]) => tal.reduce((summa, t) => summa + t, 0) / tal.length;

if (!existsSync(MAPP)) {
  console.error(`Mappen ${MAPP} saknas. Kör först: npm run matning -- 3`);
  process.exit(1);
}

for (const story of Object.keys(INNEHALL)) {
  const kriterier: Kriterier = { ...GEMENSAMMA, ...INNEHALL[story] };
  console.log(`\n=== ${story.toUpperCase()} ===`);

  for (const variant of ['med', 'utan']) {
    const filer = readdirSync(MAPP)
      .filter((fil) => fil.startsWith(`${story}-${variant}-`) && fil.endsWith('.jsonl'))
      .sort();
    if (filer.length === 0) continue;
    const korningar = filer.map(lasKorning);
    const utfall = korningar.map((k) =>
      Object.values(kriterier).map((kriterium) => kriterium.kontroll(k)),
    );
    const godkanda = utfall.filter((rad) => rad.every(Boolean)).length;
    const lasteSkill = korningar.filter((k) =>
      k.lastaFiler.some((f) => f.toLowerCase().includes('.claude/skills/testplan')),
    ).length;

    console.log(
      `\n${variant} skill: ${godkanda} av ${korningar.length} körningar klarar alla kriterier (läste SKILL.md: ${lasteSkill}/${korningar.length})`,
    );
    Object.entries(kriterier).forEach(([namn, { slag }], plats) => {
      const antal = utfall.filter((rad) => rad[plats]).length;
      console.log(`  ${antal}/${korningar.length}  [${slag.padEnd(8)}]  ${namn}`);
    });
    console.log(
      `  snitt: ${snitt(korningar.map((k) => k.turer)).toFixed(0)} turer, ` +
        `${snitt(korningar.map((k) => k.sekunder)).toFixed(0)} s, ` +
        `${snitt(korningar.map((k) => k.kostnad)).toFixed(2)} USD`,
    );
  }
}
