/**
 * 9 Grinčo trukdis: žalias rūkas.
 * Grinčas leidžia žalią rūką iš plyšių žemėje. Rūkas kyla bangomis:
 * pirma tik ruseni (perspėjimas), paskui sutirštėja. Jei Bitutė patenka
 * į tirštą rūką, Grinčo burtai nuneša ją į pačią žaidimo pradžią.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Rect } from './icicle';

export interface FogVent {
  /** Plyšio vidurys. */
  x: number;
  /** Laiko poslinkis (ms), kad plyšiai pūstų ne vienu metu. */
  phase: number;
}

export interface FogConfig {
  /** Rūko ruožo pradžia ir pabaiga (x). */
  from: number;
  to: number;
  vents: FogVent[];
}

export type FogPhase = 'clear' | 'gathering' | 'thick';

/** Vienas rūko ciklas: ruseni, sutirštėja, išsisklaido. */
export const FOG_CYCLE_MS = 3600;
/** Kiek laiko rūkas tik ruseni (perspėjimas, dar saugu). */
export const FOG_GATHER_MS = 700;
/** Kiek laiko rūkas tirštas (pavojinga). */
export const FOG_THICK_MS = 1600;
/** Tirštas rūkas toks platus... */
export const FOG_WIDTH = 120;
/** ...ir toks aukštas, kad jo neperšoksi (šuolis ~137 px). */
export const FOG_HEIGHT = 160;

/** Kurioje ciklo vietoje plyšys laiku `t` (ms nuo ruožo pradžios). */
export function fogCycleTime(vent: FogVent, t: number): number {
  return (((t + vent.phase) % FOG_CYCLE_MS) + FOG_CYCLE_MS) % FOG_CYCLE_MS;
}

export function fogPhase(vent: FogVent, t: number): FogPhase {
  const c = fogCycleTime(vent, t);
  if (c < FOG_GATHER_MS) return 'gathering';
  if (c < FOG_GATHER_MS + FOG_THICK_MS) return 'thick';
  return 'clear';
}

/** Kiek tirštas rūkas (0..1), kad jį būtų galima sklandžiai piešti. */
export function fogDensity(vent: FogVent, t: number): number {
  const c = fogCycleTime(vent, t);
  if (c < FOG_GATHER_MS) return 0.15 + 0.35 * (c / FOG_GATHER_MS);
  if (c < FOG_GATHER_MS + FOG_THICK_MS) return 1;
  const fade = (c - FOG_GATHER_MS - FOG_THICK_MS) / 400;
  return Math.max(0, 1 - fade);
}

/** Ar veikėja paliečia tirštą rūką. */
export function touchesFog(cfg: FogConfig, t: number, player: Rect, groundY: number): boolean {
  return cfg.vents.some((v) => {
    if (fogPhase(v, t) !== 'thick') return false;
    const left = v.x - FOG_WIDTH / 2;
    const right = v.x + FOG_WIDTH / 2;
    return player.x + player.width > left && player.x < right && player.y + player.height > groundY - FOG_HEIGHT;
  });
}

/** Ar x yra rūko ruože (rodomas perspėjimas). */
export function inFogZone(cfg: FogConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}
