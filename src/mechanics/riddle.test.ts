import { describe, expect, it } from 'vitest';
import { RIDDLES, askRiddle, atSnowman, isCorrect } from './riddle';

function seq(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('sniego senis su mįsle', () => {
  it('visi klausimai apie Kalėdas turi tris skirtingus atsakymus', () => {
    expect(RIDDLES.length).toBeGreaterThanOrEqual(6);
    for (const r of RIDDLES) expect(new Set(r.answers).size).toBe(3);
  });

  it('atsakymai sumaišomi, bet teisingas atsakymas žinomas', () => {
    for (let k = 0; k < 50; k++) {
      const r = askRiddle();
      const source = RIDDLES.find((x) => x.question === r.question)!;
      expect(r.answers[r.correct]).toBe(source.answers[0]);
      expect([...r.answers].sort()).toEqual([...source.answers].sort());
    }
  });

  it('teisingas atsakymas tinka, kiti ne', () => {
    const r = askRiddle(seq([0, 0.9, 0.1]));
    expect(isCorrect(r, r.correct)).toBe(true);
    expect(isCorrect(r, (r.correct + 1) % 3)).toBe(false);
  });

  it('teisingas atsakymas ne visada pirmas', () => {
    const spots = new Set<number>();
    for (let k = 0; k < 60; k++) spots.add(askRiddle().correct);
    expect(spots.size).toBe(3);
  });

  it('klausimas užduodamas priėjus prie sniego senio', () => {
    expect(atSnowman(1000, 900)).toBe(false);
    expect(atSnowman(1000, 975)).toBe(true);
  });
});
