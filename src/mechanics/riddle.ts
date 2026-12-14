/**
 * 12 Grinčo trukdis: sargas su mįsle.
 * Sniego senis užtveria kelią ir užduoda klausimą apie Kalėdas.
 * Teisingai atsakius jis pasitraukia, o neteisingai atsakius veikėja
 * grąžinama į žaidimo pradžią.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export interface Riddle {
  question: string;
  /** Pirmas atsakymas visada teisingas, žaidime jie sumaišomi. */
  answers: [string, string, string];
}

export const RIDDLES: Riddle[] = [
  { question: 'Kiek patiekalų tradiciškai būna ant Kūčių stalo?', answers: ['12', '7', '24'] },
  { question: 'Kurią dieną švenčiamos Kūčios?', answers: ['Gruodžio 24-ąją', 'Gruodžio 31-ąją', 'Sausio 6-ąją'] },
  { question: 'Kas traukia Kalėdų Senelio roges?', answers: ['Šiaurės elniai', 'Pingvinai', 'Arkliai'] },
  { question: 'Kas tradiciškai iškeliama eglutės viršūnėje?', answers: ['Žvaigždė', 'Varveklis', 'Grybas'] },
  { question: 'Kokios spalvos Kalėdų Senelio kailiniai?', answers: ['Raudonos', 'Žalios', 'Geltonos'] },
  { question: 'Kaip vadinami maži traškūs sausainiukai, valgomi per Kūčias su aguonų pienu?', answers: ['Kūčiukai', 'Blyneliai', 'Riestainiai'] },
  { question: 'Kur Kalėdų Senelis palieka dovanas?', answers: ['Po eglute', 'Šaldytuve', 'Ant stogo'] },
  { question: 'Kas, sakoma, Kūčių naktį vidurnaktį prabyla žmonių kalba?', answers: ['Gyvūnai', 'Medžiai', 'Žvaigždės'] },
];

export interface AskedRiddle {
  question: string;
  answers: string[];
  /** Teisingo atsakymo indeksas sumaišytame sąraše. */
  correct: number;
}

/** Parenka mįslę ir sumaišo atsakymus. `rand` grąžina 0..1. */
export function askRiddle(rand: () => number = Math.random, riddles: Riddle[] = RIDDLES): AskedRiddle {
  const r = riddles[Math.floor(rand() * riddles.length) % riddles.length];
  const order = [0, 1, 2];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1)) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { question: r.question, answers: order.map((k) => r.answers[k]), correct: order.indexOf(0) };
}

export function isCorrect(r: AskedRiddle, choice: number): boolean {
  return choice === r.correct;
}

/** Ar veikėja priėjo prie sniego senio (iš kairės). */
export function atSnowman(snowmanX: number, playerRight: number): boolean {
  return playerRight >= snowmanX - 40 && playerRight <= snowmanX + 10;
}
