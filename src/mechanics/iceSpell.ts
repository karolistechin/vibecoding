/**
 * 11 Grinčo trukdis: ledo kerai.
 * Grinčas užkerėjo eglių mišką. Kai Bitutė praeina pro eglę, ji sustingsta
 * į ledą ir į abi puses paleidžia aštrias ledo adatas. Adatos skrenda
 * žemai, todėl jas galima peršokti.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Rect } from './icicle';

export interface ForestConfig {
  from: number;
  to: number;
  /** Eglių vidurio x koordinatės. */
  firs: number[];
}

export type FirState = 'green' | 'freezing' | 'frozen';

export interface Fir {
  x: number;
  state: FirState;
  timer: number;
}

export interface Needle {
  x: number;
  y: number;
  /** Greitis (px/s), ženklas rodo kryptį. */
  vx: number;
  /** Kiek jau nuskrido. */
  dist: number;
}

/** Kiek arti (x) priėjus eglė pradeda stingti. */
export const FREEZE_TRIGGER = 300;
/** Kiek laiko eglė stingsta (perspėjimas), kol paleidžia adatas. */
export const FREEZE_MS = 800;
/** Kiek laiko eglė lieka ledinė, kol atitirpsta ir vėl gali kerėti. */
export const FROZEN_MS = 3000;
export const NEEDLE_SPEED = 340;
/** Kiek toli nuskrenda adata. */
export const NEEDLE_RANGE = 380;
export const NEEDLE_LENGTH = 26;
/** Adatos skrenda kelių aukštyje virš žemės. */
export const NEEDLE_HEIGHT = 16;

export function createFirs(cfg: ForestConfig): Fir[] {
  return cfg.firs.map((x) => ({ x, state: 'green', timer: 0 }));
}

export function inForest(cfg: ForestConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}

/** Vienas eglių žingsnis. Grąžina naujas būsenas ir ką tik paleistas adatas. */
export function updateFirs(firs: Fir[], deltaMs: number, playerX: number, groundY: number): { firs: Fir[]; fired: Needle[] } {
  const fired: Needle[] = [];
  const next = firs.map((f): Fir => {
    const timer = f.timer + deltaMs;
    if (f.state === 'green') {
      return Math.abs(playerX - f.x) < FREEZE_TRIGGER ? { ...f, state: 'freezing', timer: 0 } : f;
    }
    if (f.state === 'freezing') {
      if (timer < FREEZE_MS) return { ...f, timer };
      const y = groundY - NEEDLE_HEIGHT;
      fired.push({ x: f.x - 14, y, vx: -NEEDLE_SPEED, dist: 0 }, { x: f.x + 14, y, vx: NEEDLE_SPEED, dist: 0 });
      return { ...f, state: 'frozen', timer: 0 };
    }
    return timer >= FROZEN_MS ? { ...f, state: 'green', timer: 0 } : { ...f, timer };
  });
  return { firs: next, fired };
}

/** Adatos skrenda, kol nuskrenda NEEDLE_RANGE. */
export function updateNeedles(needles: Needle[], deltaMs: number): Needle[] {
  return needles
    .map((n) => {
      const step = (n.vx * deltaMs) / 1000;
      return { ...n, x: n.x + step, dist: n.dist + Math.abs(step) };
    })
    .filter((n) => n.dist < NEEDLE_RANGE);
}

export function needleHits(n: Needle, p: Rect): boolean {
  const left = n.vx > 0 ? n.x - NEEDLE_LENGTH : n.x;
  const right = left + NEEDLE_LENGTH;
  return right > p.x && left < p.x + p.width && n.y + 3 > p.y && n.y - 3 < p.y + p.height;
}
