import { describe, expect, it } from 'vitest';
import {
  FAIL_MS,
  INTRO_MS,
  START_LENGTH,
  SUCCESS_MS,
  WIN_LENGTH,
  createPuzzle,
  litFir,
  newSequence,
  showDuration,
  touchFir,
  touchedLight,
  updatePuzzle,
  type Puzzle,
} from './firLights';

const COUNT = 5;
let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function run(p: Puzzle, ms: number, inZone = true): Puzzle {
  for (let t = 0; t < ms; t += 10) p = updatePuzzle(p, 10, inZone, COUNT, rnd);
  return p;
}

/** Iki atsakymo laukimo. */
function toInput(p: Puzzle): Puzzle {
  for (let i = 0; i < 2000 && p.phase !== 'input'; i++) p = updatePuzzle(p, 10, true, COUNT, rnd);
  return p;
}

describe('užburtos eglutės', () => {
  it('galvosūkis prasideda tik įėjus į mišką', () => {
    expect(run(createPuzzle(), 1000, false).phase).toBe('idle');
    const p = run(createPuzzle(), 20);
    expect(p.phase).toBe('intro');
    expect(p.sequence.length).toBe(START_LENGTH);
  });

  it('eglės sumirksi paeiliui sekos tvarka, tada laukiama atsakymo', () => {
    let p = run(createPuzzle(), 20);
    p = run(p, INTRO_MS);
    expect(p.phase).toBe('showing');
    const seen: number[] = [];
    while (p.phase === 'showing') {
      const lit = litFir(p);
      if (lit >= 0 && seen[seen.length - 1] !== lit) seen.push(lit);
      if (lit < 0 && seen.length && seen[seen.length - 1] !== -1) seen.push(-1);
      p = updatePuzzle(p, 10, true, COUNT, rnd);
    }
    expect(seen.filter((x) => x >= 0)).toEqual(p.sequence);
    expect(p.phase).toBe('input');
  });

  it('ta pati eglė du kartus iš eilės nemirksi', () => {
    for (let i = 0; i < 50; i++) {
      const s = newSequence(COUNT, rnd, 8);
      for (let j = 1; j < s.length; j++) expect(s[j]).not.toBe(s[j - 1]);
    }
  });

  it('teisingai atkartojus seka pailgėja viena egle, ir pradžia ta pati', () => {
    let p = toInput(createPuzzle());
    const first = [...p.sequence];
    for (const f of first) p = touchFir(p, f);
    expect(p.phase).toBe('success');
    p = run(p, SUCCESS_MS + 10);
    expect(p.phase).toBe('showing');
    expect(p.sequence.length).toBe(first.length + 1);
    expect(p.sequence.slice(0, first.length)).toEqual(first);
  });

  it('suklydus viskas prasideda iš naujo nuo trumpos sekos', () => {
    let p = toInput(createPuzzle());
    for (const f of p.sequence) p = touchFir(p, f);
    p = toInput(run(p, SUCCESS_MS + 10));
    expect(p.sequence.length).toBe(START_LENGTH + 1);
    p = touchFir(p, (p.sequence[0] + 1) % COUNT);
    expect(p.phase).toBe('fail');
    p = run(p, FAIL_MS + 10);
    expect(p.phase).toBe('showing');
    expect(p.sequence.length).toBe(START_LENGTH);
  });

  it('rodant seką eglių liesti negalima', () => {
    let p = run(run(createPuzzle(), 20), INTRO_MS);
    expect(touchFir(p, 0)).toEqual(p);
    expect(showDuration(p)).toBeGreaterThan(0);
  });

  it(`atkartojus ${WIN_LENGTH} eglių seką kelias atrakinamas`, () => {
    let p = createPuzzle();
    for (let len = START_LENGTH; len <= WIN_LENGTH; len++) {
      p = toInput(p);
      expect(p.sequence.length).toBe(len);
      for (const f of p.sequence) p = touchFir(p, f);
      if (len < WIN_LENGTH) p = run(p, SUCCESS_MS + 10);
    }
    expect(p.phase).toBe('solved');
    expect(run(p, 5000).phase).toBe('solved');
  });

  it('lemputė paliečiama tik pašokus, o einant žeme ne', () => {
    const groundY = 480;
    const firs = [1000, 1150, 1300];
    const standing = { x: 1134, y: groundY - 44, width: 32, height: 44 };
    expect(touchedLight(firs, groundY, standing)).toBe(-1);
    const jumping = { ...standing, y: groundY - 44 - 120 };
    expect(touchedLight(firs, groundY, jumping)).toBe(1);
  });
});
