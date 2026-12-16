import { describe, expect, it } from 'vitest';
import {
  FIRST_LAUGH_MS,
  LANDED_MS,
  LAUGH_CYCLE_MS,
  LETTER_H,
  WORD_W,
  letterHits,
  planWave,
  spawnWord,
  updateLaugh,
  updateLetters,
  type LaughConfig,
} from './laugh';

const groundY = 480;
const cfg: LaughConfig = { from: 1000, to: 2000, caveX: 1960 };
const player = (x: number) => ({ x: x - 16, y: groundY - 44, width: 32, height: 44 });

function fall(letters = spawnWord(1200), ms = 3000) {
  let ls = letters;
  const landed: number[] = [];
  for (let t = 0; t < ms; t += 16) {
    const r = updateLetters(ls, 16, groundY);
    ls = r.letters;
    landed.push(...r.landed);
    if (ls.every((l) => l.state !== 'falling')) break;
  }
  return { ls, landed };
}

describe('Grinčo juokas', () => {
  it('žodis „CHA“ susideda iš trijų raidžių šalia viena kitos', () => {
    const w = spawnWord(1200);
    expect(w.map((l) => l.ch).join('')).toBe('CHA');
    expect(w[2].x - w[0].x).toBeLessThan(WORD_W);
  });

  it('raidės nukrenta ant žemės ir paguli kaip kliūtis, paskui ištirpsta', () => {
    const { ls, landed } = fall();
    expect(landed.sort()).toEqual([0, 1, 2]);
    expect(ls.every((l) => l.state === 'landed' && l.y === groundY - LETTER_H)).toBe(true);
    const later = updateLetters(ls, LANDED_MS + 1, groundY).letters;
    expect(later.every((l) => l.state === 'gone')).toBe(true);
  });

  it('krentanti raidė pataiko po ja stovinčiai veikėjai, o gulinti nebežeidžia', () => {
    let ls = spawnWord(1200);
    const p = player(1222);
    let hit = false;
    for (let t = 0; t < 3000 && !hit; t += 16) {
      ls = updateLetters(ls, 16, groundY).letters;
      hit = letterHits(ls[0], p);
    }
    expect(hit).toBe(true);
    expect(fall().ls.some((l) => letterHits(l, p))).toBe(false);
  });

  it('raidė nepataiko veikėjai, stovinčiai šalia žodžio', () => {
    let ls = spawnWord(1200);
    const p = player(1200 + WORD_W + 40);
    for (let t = 0; t < 3000; t += 16) {
      ls = updateLetters(ls, 16, groundY).letters;
      expect(ls.some((l) => letterHits(l, p))).toBe(false);
    }
  });

  it('banga: trys žodžiai ruože, nesutampa ir neužkrenta ant gulinčių raidžių', () => {
    const wave = planWave(1100, cfg, () => 0.5);
    expect(wave.length).toBe(3);
    for (const x of wave) {
      expect(x).toBeGreaterThanOrEqual(cfg.from);
      expect(x + WORD_W).toBeLessThanOrEqual(cfg.to);
    }
    const lying = fall(spawnWord(wave[1])).ls;
    expect(planWave(1100, cfg, () => 0.5, lying)).not.toContain(wave[1]);
  });

  it('Grinčas nusijuokia netrukus įėjus ir paskui reguliariai', () => {
    let timer = updateLaugh(0, 16, false).timer;
    let laughs = 0;
    let first = -1;
    for (let t = 0; t < LAUGH_CYCLE_MS * 2 + FIRST_LAUGH_MS + 100; t += 10) {
      const r = updateLaugh(timer, 10, true);
      timer = r.timer;
      if (r.laugh) {
        laughs++;
        if (first < 0) first = t;
      }
    }
    expect(first).toBeLessThanOrEqual(FIRST_LAUGH_MS);
    expect(laughs).toBe(3);
  });
});
