import { describe, expect, it } from 'vitest';
import {
  GROW_MS,
  MAX_MOUNDS,
  MIN_GAP,
  MOUND_MAX_H,
  MOUND_MAX_W,
  SPAWN_INTERVAL_MS,
  WARMUP_MS,
  blockedByMound,
  createBlizzard,
  moundGrowth,
  spawnMound,
  updateBlizzard,
  type BlizzardState,
} from './blizzard';
import { level1 } from '../levels/level1';
import { lakeWidth } from './thinIce';

const cfg = { from: 1000, to: 3000 };
const run = (s: BlizzardState, ms: number, x: (t: number) => number, rand = () => 0.5) => {
  for (let t = 0; t < ms; t += 16) s = updateBlizzard(s, cfg, 16, x(t), rand);
  return s;
};

describe('8 trukdis: pūga ir sniego kauburiai', () => {
  it('pūga prasideda tik įžengus į ruožą ir nurimsta išėjus', () => {
    let s = run(createBlizzard(), 3000, () => 900);
    expect(s.active).toBe(false);
    expect(s.mounds).toHaveLength(0);
    s = run(s, 100, () => 1100);
    expect(s.active).toBe(true);
    s = run(s, 100, () => 3100);
    expect(s.active).toBe(false);
  });

  it('pirmas kauburys išauga tik pūgai įsismarkavus, paskui reguliariai', () => {
    let s = run(createBlizzard(), WARMUP_MS - 50, () => 1100);
    expect(s.spawned).toBe(0);
    s = run(s, 200, () => 1100);
    expect(s.spawned).toBe(1);
    // Bitutė bėga į priekį: kauburiai dygsta vis toliau.
    s = run(s, SPAWN_INTERVAL_MS * 3 + 50, (t) => 1100 + t * 0.26);
    expect(s.spawned).toBe(4);
  });

  it('kauburys išauga priešais Bitutę, ne po ja', () => {
    const m = spawnMound(cfg, [], 1500, 0, 1, 1, 0)!;
    expect(m.x - m.width / 2).toBeGreaterThan(1500 + 100);
  });

  it('kauburiai neišauga per arti vienas kito ir už ruožo ribų', () => {
    const a = spawnMound(cfg, [], 1500, 0.5, 0.5, 0.5, 0)!;
    expect(spawnMound(cfg, [a], 1500 + MIN_GAP / 2, 0, 0.5, 0.5, 1)).toBeNull();
    expect(spawnMound(cfg, [], cfg.to - 100, 0.5, 0.5, 0.5, 2)).toBeNull();
  });

  it('kauburys auga palaipsniui, o atsitrenkus į jį reikia šokti', () => {
    const m = { id: 0, x: 1500, width: 70, height: 50, age: GROW_MS / 2 };
    expect(moundGrowth(m)).toBeCloseTo(0.5);
    expect(blockedByMound([m], 1450, 1466, 480, 480)).toBe(false);
    const grown = { ...m, age: GROW_MS };
    expect(blockedByMound([grown], 1450, 1466, 480, 480)).toBe(true);
    // Virš kauburio (šuolio metu) neblokuoja.
    expect(blockedByMound([grown], 1450, 1466, 420, 480)).toBe(false);
  });

  it('vienu metu kauburių ne daugiau nei MAX_MOUNDS, seni už nugaros nupučiami', () => {
    let r = 0;
    const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const long = { from: 1000, to: 6000 };
    let s = createBlizzard();
    for (let t = 0; t < 20000; t += 16) {
      s = updateBlizzard(s, long, 16, 1050 + t * 0.2, rand);
      expect(s.mounds.length).toBeLessThanOrEqual(MAX_MOUNDS);
    }
    expect(s.mounds.length).toBeLessThanOrEqual(MAX_MOUNDS);
    expect(s.spawned).toBeGreaterThan(MAX_MOUNDS);
  });

  it('kauburius visada galima peršokti', () => {
    // Šuolio aukštis 620²/(2·1400) ≈ 137 px, nuotolis ≈ 230 px.
    expect(MOUND_MAX_H + 44).toBeLessThan(137);
    expect(MOUND_MAX_W + 32).toBeLessThan(230);
    expect(MIN_GAP - MOUND_MAX_W).toBeGreaterThan(32 + 40);
  });

  it('pūgos ruožas lygyje yra tarp ežero ir šukių, prieš jį žibintas', () => {
    const lakeEnd = level1.lake.x + lakeWidth(level1.lake);
    const b = level1.blizzard;
    expect(b.from).toBeGreaterThan(lakeEnd);
    for (const s of level1.shardSlots) expect(s.x).toBeGreaterThan(b.to);
    for (const p of level1.platforms) expect(p.x + p.width < b.from || p.x > b.to).toBe(true);
    expect(level1.checkpoints.some((c) => c > lakeEnd && c < b.from)).toBe(true);
    expect(b.to).toBeLessThan(level1.width);
  });
});
