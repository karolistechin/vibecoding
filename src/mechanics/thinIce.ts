/**
 * 6 Grinčo trukdis: pėdsakai ant ledo.
 * Per užšalusį ežerą Grinčas perėjo palikdamas žalius pėdsakus. Tik ten,
 * kur jis žengė, ledas storas. Kitur ledas įskyla ir lūžta.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export interface LakeConfig {
  /** Ežero kairysis kraštas. */
  x: number;
  /** Vienos ledo plytelės plotis. */
  tileWidth: number;
  /**
   * Plytelių raštas iš kairės į dešinę: `G` = žalias Grinčo pėdsakas (saugu),
   * `.` = plonas ledas (lūžta).
   */
  pattern: string;
}

export type IceState = 'solid' | 'cracking' | 'broken';

export interface IceTile {
  x: number;
  width: number;
  safe: boolean;
  state: IceState;
  /** Kiek laiko (ms) plytelė yra dabartinėje būsenoje. */
  timer: number;
}

/** Kiek laiko plonas ledas laiko užlipusią veikėją, kol lūžta. */
export const CRACK_MS = 150;
/** Po kiek laiko įlūžusi eketė vėl užšąla. */
export const REFREEZE_MS = 3000;
/** Didžiausias tarpas tarp pėdsakų plytelėmis, kurį dar galima peršokti. */
export const MAX_GAP_TILES = 3;

export function lakeWidth(lake: LakeConfig): number {
  return lake.pattern.length * lake.tileWidth;
}

export function createIce(lake: LakeConfig): IceTile[] {
  return [...lake.pattern].map((c, i) => ({
    x: lake.x + i * lake.tileWidth,
    width: lake.tileWidth,
    safe: c === 'G',
    state: 'solid',
    timer: 0,
  }));
}

/** Plytelių indeksai po veikėjos pėdomis (pėdų sritis nuo feetLeft iki feetRight). */
export function tilesUnder(tiles: readonly IceTile[], feetLeft: number, feetRight: number): number[] {
  const out: number[] = [];
  tiles.forEach((t, i) => {
    if (feetRight > t.x && feetLeft < t.x + t.width) out.push(i);
  });
  return out;
}

/**
 * Atnaujina ledą. `feet` yra veikėjos pėdų sritis, jei ji stovi ant ledo,
 * kitaip null. Plonas ledas po pėdomis pradeda trūkinėti ir po CRACK_MS lūžta.
 */
export function updateIce(tiles: readonly IceTile[], dtMs: number, feet: { left: number; right: number } | null): IceTile[] {
  const under = new Set(feet ? tilesUnder(tiles, feet.left, feet.right) : []);
  return tiles.map((t, i) => {
    const timer = t.timer + dtMs;
    switch (t.state) {
      case 'solid':
        return !t.safe && under.has(i) ? { ...t, state: 'cracking', timer: 0 } : { ...t, timer };
      case 'cracking':
        return timer >= CRACK_MS ? { ...t, state: 'broken', timer: 0 } : { ...t, timer };
      case 'broken':
        return timer >= REFREEZE_MS ? { ...t, state: 'solid', timer: 0 } : { ...t, timer };
    }
  });
}

/** Ar ledas po veikėjos centru įlūžęs (ji krenta į vandenį). */
export function overHole(tiles: readonly IceTile[], centerX: number): boolean {
  return tiles.some((t) => t.state === 'broken' && centerX >= t.x && centerX < t.x + t.width);
}

/** Saugių pėdsakų centrai, kuriais Grinčas peršoka ežerą (jo kelias). */
export function footprintPath(tiles: readonly IceTile[]): number[] {
  return tiles.filter((t) => t.safe).map((t) => t.x + t.width / 2);
}

/** Ilgiausias plono ledo tarpas plytelėmis, įskaitant tarpus nuo krantų. */
export function longestGap(lake: LakeConfig): number {
  return Math.max(...lake.pattern.split('G').map((s) => s.length));
}
