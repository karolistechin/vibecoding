import { describe, expect, it } from 'vitest';
import {
  DARK_FADE_IN_MS,
  DARK_HOLD_MS,
  DARK_MAX_ALPHA,
  DARK_TOTAL_MS,
  FLIGHT_S,
  SMOKE_RADIUS,
  createCoal,
  darknessAlpha,
  pickPerch,
  restartDarkness,
  smokeReaches,
  updateCoal,
  type Coal,
} from './coal';

const groundY = 480;
const fly = (c: Coal, ms: number, platforms = [] as { x: number; y: number; width: number; height: number }[]) => {
  for (let t = 0; t < ms && c.state === 'flying'; t += 16) c = updateCoal(c, 16, platforms, groundY);
  return c;
};

describe('anglių lietus', () => {
  it('mesta anglis nuskrenda lanku ir sudūžta taikinio vietoje', () => {
    const coal = fly(createCoal({ x: 500, y: 60 }, { x: 300, y: groundY }), 3000);
    expect(coal.state).toBe('shattered');
    expect(coal.y).toBe(groundY);
    expect(Math.abs(coal.x - 300)).toBeLessThan(15);
  });

  it('skrydis trunka apie FLIGHT_S sekundžių', () => {
    let coal = createCoal({ x: 500, y: 60 }, { x: 300, y: groundY });
    let ms = 0;
    while (coal.state === 'flying' && ms < 5000) {
      coal = updateCoal(coal, 16, [], groundY);
      ms += 16;
    }
    expect(Math.abs(ms / 1000 - FLIGHT_S)).toBeLessThan(0.05);
  });

  it('anglis sudūžta ant platformos, jei ji pakeliui', () => {
    const platform = { x: 250, y: 380, width: 200, height: 20 };
    const coal = fly(createCoal({ x: 500, y: 60 }, { x: 300, y: groundY }), 3000, [platform]);
    expect(coal.state).toBe('shattered');
    expect(coal.y).toBe(380);
  });

  it('kylanti anglis neužkliūva už platformos apačios', () => {
    const platform = { x: 400, y: 100, width: 300, height: 20 };
    const coal = updateCoal(createCoal({ x: 500, y: 150 }, { x: 300, y: groundY }), 16, [platform], groundY);
    expect(coal.vy).toBeLessThan(0);
    expect(coal.state).toBe('flying');
  });

  it('dūmai aptemdo ekraną tik arti veikėjos', () => {
    expect(smokeReaches({ x: 300, y: 480 }, { x: 350, y: 458 })).toBe(true);
    expect(smokeReaches({ x: 300, y: 480 }, { x: 300 + SMOKE_RADIUS + 50, y: 458 })).toBe(false);
  });

  it('ekranas aptemsta kelioms sekundėms ir vėl prašviesėja', () => {
    expect(darknessAlpha(0)).toBe(0);
    expect(darknessAlpha(DARK_FADE_IN_MS)).toBe(DARK_MAX_ALPHA);
    expect(darknessAlpha(DARK_FADE_IN_MS + DARK_HOLD_MS - 1)).toBe(DARK_MAX_ALPHA);
    expect(darknessAlpha(DARK_TOTAL_MS - 300)).toBeGreaterThan(0);
    expect(darknessAlpha(DARK_TOTAL_MS - 300)).toBeLessThan(DARK_MAX_ALPHA);
    expect(darknessAlpha(DARK_TOTAL_MS)).toBe(0);
    expect(DARK_TOTAL_MS).toBeGreaterThanOrEqual(3000);
    expect(DARK_TOTAL_MS).toBeLessThanOrEqual(5000);
  });

  it('nauji dūmai pratęsia tamsą, o ne mirkčioja', () => {
    expect(restartDarkness(DARK_TOTAL_MS + 100)).toBe(0);
    expect(restartDarkness(DARK_FADE_IN_MS + 2000)).toBe(DARK_FADE_IN_MS);
    expect(darknessAlpha(restartDarkness(DARK_TOTAL_MS - 200))).toBe(DARK_MAX_ALPHA);
    expect(restartDarkness(100)).toBe(100);
  });

  it('Grinčas sėdi arčiausioje atbrailoje priešais veikėją', () => {
    const perches = [{ x: 600, y: 80 }, { x: 1400, y: 70 }, { x: 2100, y: 80 }];
    expect(pickPerch(perches, 100)?.x).toBe(600);
    expect(pickPerch(perches, 1000)?.x).toBe(1400);
    expect(pickPerch(perches, 2150)?.x).toBe(2100);
    expect(pickPerch([{ x: 2100, y: 80 }], 100)).toBeNull();
  });
});
