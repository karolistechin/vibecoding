import { describe, expect, it } from 'vitest';
import {
  FLEE_MS,
  GUARD_RANGE,
  LANTERN_BURN_MS,
  LIGHT_RANGE,
  SWOOP_MS,
  batsLeft,
  burnLantern,
  canTakeLantern,
  createBats,
  guardingBat,
  inCave,
  swoop,
  updateBats,
  type BatCaveConfig,
} from './bats';

const cfg: BatCaveConfig = { from: 1000, to: 2000, lanternX: 950, bats: [{ x: 1300, y: 300 }, { x: 1700, y: 300 }] };

describe('šviesos bijantys šikšnosparniai', () => {
  it('be žibinto šikšnosparnis puola, kai priartėji', () => {
    const bats = createBats(cfg);
    expect(guardingBat(bats, 1300 - GUARD_RANGE - 5)).toBe(-1);
    expect(guardingBat(bats, 1300 - GUARD_RANGE + 5)).toBe(0);
  });

  it('be žibinto šikšnosparniai niekur nedingsta', () => {
    let bats = createBats(cfg);
    for (let i = 0; i < 100; i++) bats = updateBats(bats, 50, 1290, false);
    expect(batsLeft(bats)).toBe(2);
  });

  it('puolęs šikšnosparnis vėl pakimba ir saugo toliau', () => {
    let bats = swoop(createBats(cfg), 0);
    expect(guardingBat(bats, 1300)).toBe(-1);
    bats = updateBats(bats, SWOOP_MS + 1, 1300, false);
    expect(guardingBat(bats, 1300)).toBe(0);
  });

  it('degantis žibintas nubaido šikšnosparnį dar prieš jam puolant', () => {
    expect(LIGHT_RANGE).toBeGreaterThan(GUARD_RANGE);
    let bats = createBats(cfg);
    bats = updateBats(bats, 16, 1300 - LIGHT_RANGE + 5, true);
    expect(bats[0].state).toBe('fleeing');
    expect(guardingBat(bats, 1300)).toBe(-1);
    bats = updateBats(bats, FLEE_MS + 1, 1300, true);
    expect(bats[0].state).toBe('gone');
    expect(bats[1].state).toBe('hanging');
    expect(batsLeft(bats)).toBe(1);
  });

  it('žibintas dega ribotą laiką', () => {
    let left = LANTERN_BURN_MS;
    left = burnLantern(left, 4000);
    expect(left).toBe(LANTERN_BURN_MS - 4000);
    left = burnLantern(left, LANTERN_BURN_MS);
    expect(left).toBe(0);
  });

  it('naują žibintą galima pasiimti tik prie įėjimo', () => {
    expect(canTakeLantern(cfg, 950, 0)).toBe(true);
    expect(canTakeLantern(cfg, 1100, 0)).toBe(false);
    expect(canTakeLantern(cfg, 950, LANTERN_BURN_MS)).toBe(false);
  });

  it('su vienu žibintu spėjama pereiti visą olą', () => {
    const runMs = ((cfg.to - cfg.lanternX) / 260) * 1000;
    expect(LANTERN_BURN_MS).toBeGreaterThan(runMs * 2);
    expect(inCave(cfg, 1500)).toBe(true);
  });
});
