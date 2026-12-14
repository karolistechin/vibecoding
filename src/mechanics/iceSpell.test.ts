import { describe, expect, it } from 'vitest';
import {
  FREEZE_MS,
  FREEZE_TRIGGER,
  FROZEN_MS,
  NEEDLE_RANGE,
  createFirs,
  inForest,
  needleHits,
  updateFirs,
  updateNeedles,
  type Needle,
} from './iceSpell';

const groundY = 480;
const cfg = { from: 900, to: 1500, firs: [1000, 1400] };
const standing = (x: number) => ({ x: x - 16, y: groundY - 44, width: 32, height: 44 });

describe('ledo kerai', () => {
  it('eglė sustingsta, kai veikėja praeina pro ją', () => {
    let r = updateFirs(createFirs(cfg), 16, 1000 - FREEZE_TRIGGER - 5, groundY);
    expect(r.firs[0].state).toBe('green');
    r = updateFirs(r.firs, 16, 1000 - FREEZE_TRIGGER + 5, groundY);
    expect(r.firs[0].state).toBe('freezing');
    expect(r.firs[1].state).toBe('green');
  });

  it('sustingusi eglė paleidžia dvi adatas į abi puses', () => {
    let r = updateFirs(createFirs(cfg), 16, 1000, groundY);
    r = updateFirs(r.firs, FREEZE_MS + 1, 1000, groundY);
    expect(r.firs[0].state).toBe('frozen');
    expect(r.fired).toHaveLength(2);
    expect(r.fired.map((n) => Math.sign(n.vx)).sort()).toEqual([-1, 1]);
  });

  it('ledinė eglė po kurio laiko atitirpsta ir vėl kerės', () => {
    let r = updateFirs(createFirs(cfg), 16, 1000, groundY);
    r = updateFirs(r.firs, FREEZE_MS + 1, 1000, groundY);
    r = updateFirs(r.firs, FROZEN_MS + 1, 2000, groundY);
    expect(r.firs[0].state).toBe('green');
    expect(r.fired).toHaveLength(0);
  });

  it('adata skrenda ribotą atstumą', () => {
    let n: Needle[] = [{ x: 1000, y: groundY - 16, vx: 340, dist: 0 }];
    n = updateNeedles(n, 500);
    expect(n[0].x).toBeCloseTo(1170);
    n = updateNeedles(n, (NEEDLE_RANGE / 340) * 1000);
    expect(n).toHaveLength(0);
  });

  it('adata pataiko stovinčią veikėją, bet šokančios nepasiekia', () => {
    const n: Needle = { x: 1100, y: groundY - 16, vx: 420, dist: 0 };
    expect(needleHits(n, standing(1095))).toBe(true);
    expect(needleHits(n, { ...standing(1095), y: groundY - 44 - 40 })).toBe(false);
    expect(needleHits(n, standing(1200))).toBe(false);
    expect(inForest(cfg, 1200)).toBe(true);
  });
});
