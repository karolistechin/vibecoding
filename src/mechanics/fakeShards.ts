/**
 * 7 Grinčo trukdis: sumaišytos šukės.
 * Grinčas tarp tikros žvaigždės šukės pridėjo netikrų. Paimta netikra šukė
 * pavirsta anglimi, o šalia pasirodo raštelis su užuomina apie tai, kas
 * nutiko prieš 50 metų.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Point } from './coal';

export type ShardState = 'waiting' | 'coal' | 'taken';

export interface ShardSpot extends Point {
  real: boolean;
  state: ShardState;
  /** Kuris raštelis pasirodo šalia (tik netikroms šukėms). */
  note: number | null;
}

/** Per kiek pikselių nuo šukės centro veikėja ją paima. */
export const SHARD_PICKUP_RADIUS = 28;

/** Kuri vieta bus tikroji šukė. rng grąžina skaičių [0, 1). */
export function pickRealIndex(count: number, rng: () => number = Math.random): number {
  return Math.min(count - 1, Math.floor(rng() * count));
}

/**
 * Sukuria šukes. Tikra tik viena, o netikroms iš eilės priskiriami rašteliai,
 * kad kiekvienoje netikroje būtų vis kita užuomina.
 */
export function createShards(slots: readonly Point[], realIndex: number): ShardSpot[] {
  let note = 0;
  return slots.map((p, i) => {
    const real = i === realIndex;
    return { x: p.x, y: p.y, real, state: 'waiting', note: real ? null : note++ };
  });
}

export interface TouchResult {
  shards: ShardSpot[];
  result: 'real' | 'fake' | 'none';
  /** Pasirodžiusio raštelio numeris, jei šukė buvo netikra. */
  note: number | null;
}

/** Veikėja paliečia šukę: tikra paimama, netikra pavirsta anglimi. */
export function touchShard(shards: readonly ShardSpot[], index: number): TouchResult {
  const s = shards[index];
  if (!s || s.state !== 'waiting') return { shards: [...shards], result: 'none', note: null };
  const next = shards.map((x, i) => (i === index ? { ...x, state: (x.real ? 'taken' : 'coal') as ShardState } : x));
  return { shards: next, result: s.real ? 'real' : 'fake', note: s.real ? null : s.note };
}

/** Ar veikėja pakankamai arti šukės, kad ją paimtų. */
export function nearShard(s: Point, player: Point): boolean {
  return Math.hypot(s.x - player.x, s.y - player.y) <= SHARD_PICKUP_RADIUS + 16;
}

/** Kiek Grinčo raštelių jau rasta. */
export function notesFound(shards: readonly ShardSpot[]): number {
  return shards.filter((s) => s.state === 'coal').length;
}
