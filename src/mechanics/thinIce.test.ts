import { describe, expect, it } from 'vitest';
import {
  CRACK_MS,
  MAX_GAP_TILES,
  REFREEZE_MS,
  createIce,
  footprintPath,
  longestGap,
  overHole,
  tilesUnder,
  updateIce,
  type IceTile,
} from './thinIce';
import { level1 } from '../levels/level1';

const lake = { x: 1000, tileWidth: 48, pattern: '..GG..G' };
const step = (tiles: IceTile[], ms: number, feet: { left: number; right: number } | null) => {
  for (let t = 0; t < ms; t += 16) tiles = updateIce(tiles, 16, feet);
  return tiles;
};

describe('pėdsakai ant ledo', () => {
  it('žali pėdsakai yra saugūs: ledas po jais nelūžta', () => {
    const tiles = step(createIce(lake), 2000, { left: 1100, right: 1130 }); // 3 plytelė (G)
    expect(tiles[2].safe).toBe(true);
    expect(tiles.every((t) => t.state === 'solid')).toBe(true);
  });

  it('kitur ledas įskyla ir po CRACK_MS lūžta', () => {
    let tiles = updateIce(createIce(lake), 16, { left: 1004, right: 1036 });
    expect(tiles[0].state).toBe('cracking');
    tiles = step(tiles, CRACK_MS + 16, null);
    expect(tiles[0].state).toBe('broken');
    expect(overHole(tiles, 1020)).toBe(true);
    expect(overHole(tiles, 1110)).toBe(false);
  });

  it('nuo ledo nulipus trūkinėjimas nesustoja', () => {
    let tiles = updateIce(createIce(lake), 16, { left: 1004, right: 1036 });
    tiles = step(tiles, CRACK_MS + 16, null);
    expect(tiles[0].state).toBe('broken');
  });

  it('eketė po kurio laiko vėl užšąla', () => {
    let tiles = updateIce(createIce(lake), 16, { left: 1004, right: 1036 });
    tiles = step(tiles, CRACK_MS + REFREEZE_MS + 64, null);
    expect(tiles[0].state).toBe('solid');
  });

  it('stovint ant dviejų plytelių lūžta tik plonoji', () => {
    const under = tilesUnder(createIce(lake), 1080, 1112); // 1 (.) ir 2 (G)
    expect(under).toEqual([1, 2]);
    const tiles = step(createIce(lake), CRACK_MS + 32, { left: 1080, right: 1112 });
    expect(tiles[1].state).toBe('broken');
    expect(tiles[2].state).toBe('solid');
  });

  it('Grinčo kelias eina per visus pėdsakus iš kairės į dešinę', () => {
    expect(footprintPath(createIce(lake))).toEqual([1120, 1168, 1312]);
  });

  it('lygio ežerą galima pereiti: tarpai tarp pėdsakų peršokami', () => {
    // Šuolis trunka 2·620/1400 ≈ 0,89 s, per tą laiką nubėgama ≈ 230 px.
    expect(level1.lake.pattern).toMatch(/G/);
    expect(longestGap(level1.lake)).toBeLessThanOrEqual(MAX_GAP_TILES);
    expect(MAX_GAP_TILES * level1.lake.tileWidth + 32).toBeLessThan(230);
  });

  it('ežeras tarp vartų ir šukių, o prieš jį yra žibintas', () => {
    expect(level1.lake.x).toBeGreaterThan(level1.gate.x);
    for (const s of level1.shardSlots) expect(s.x).toBeGreaterThan(level1.lake.x + level1.lake.pattern.length * level1.lake.tileWidth);
    expect(level1.checkpoints.some((c) => c > level1.gate.x && c < level1.lake.x)).toBe(true);
  });
});
