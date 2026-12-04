/**
 * 3 Grinčo trukdis: anglių lietus.
 * Grinčas mėto anglis. Anglis sudūžta, pakyla juodi dūmai ir kelias
 * sekundes ekranas aptemsta.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Rect } from './icicle';

export interface Point {
  x: number;
  y: number;
}

export type CoalState = 'flying' | 'shattered';

export interface Coal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: CoalState;
}

/** Anglies kritimo pagreitis (px/s²). */
export const COAL_GRAVITY = 900;
/** Kas kiek laiko Grinčas meta anglį. */
export const THROW_INTERVAL_MS = 4500;
/** Kiek laiko anglis skrenda iki taikinio. */
export const FLIGHT_S = 1.1;
/** Kiek toli nuo veikėjos sudužusios anglies dūmai ją pasiekia ir aptemdo ekraną. */
export const SMOKE_RADIUS = 260;
/** Kaip greitai ekranas aptemsta. */
export const DARK_FADE_IN_MS = 300;
/** Kiek laiko ekranas lieka visiškai tamsus. */
export const DARK_HOLD_MS = 2500;
/** Kaip lėtai dūmai išsisklaido. */
export const DARK_FADE_OUT_MS = 1200;
/** Visa tamsos trukmė. */
export const DARK_TOTAL_MS = DARK_FADE_IN_MS + DARK_HOLD_MS + DARK_FADE_OUT_MS;
/** Tamsiausias ekranas (1 = visiškai juodas). Veikėja lieka matoma. */
export const DARK_MAX_ALPHA = 0.94;
/** Per kiek pikselių į priekį nuo veikėjos Grinčas gali sėdėti ir mėtyti. */
export const PERCH_AHEAD = 620;
/** Kiek už nugaros esantis Grinčas dar meta. */
export const PERCH_BEHIND = 120;

/**
 * Pradinis greitis, kad anglis per flightS sekundžių nuskristų iš `from` į `to`
 * (lanku, veikiant gravitacijai).
 */
export function throwVelocity(from: Point, to: Point, flightS = FLIGHT_S, gravity = COAL_GRAVITY): Point {
  return {
    x: (to.x - from.x) / flightS,
    y: (to.y - from.y - 0.5 * gravity * flightS * flightS) / flightS,
  };
}

export function createCoal(from: Point, to: Point): Coal {
  const v = throwVelocity(from, to);
  return { x: from.x, y: from.y, vx: v.x, vy: v.y, state: 'flying' };
}

/** Paviršius po tašku x, žemiau už y: platformos viršus arba žemė. */
export function surfaceBelow(x: number, y: number, platforms: readonly Rect[], groundY: number): number {
  const below = platforms.filter((p) => x >= p.x && x <= p.x + p.width && p.y >= y).map((p) => p.y);
  return Math.min(groundY, ...below);
}

/** Atnaujina anglies skrydį. Atsitrenkusi į žemę ar platformą anglis sudūžta. */
export function updateCoal(coal: Coal, dtMs: number, platforms: readonly Rect[], groundY: number): Coal {
  if (coal.state !== 'flying') return coal;
  const dt = dtMs / 1000;
  const vy = coal.vy + COAL_GRAVITY * dt;
  const x = coal.x + coal.vx * dt;
  const y = coal.y + vy * dt;
  // Anglis atsitrenkia tik krisdama žemyn ir tik į paviršių, kurį kerta šiame žingsnyje.
  if (vy > 0) {
    const surface = surfaceBelow(x, coal.y, platforms, groundY);
    if (y >= surface) return { ...coal, x, y: surface, vx: 0, vy: 0, state: 'shattered' };
  }
  return { ...coal, x, y, vy };
}

/** Ar sudužusios anglies dūmai pasiekia veikėją. */
export function smokeReaches(shatter: Point, player: Point): boolean {
  return Math.hypot(shatter.x - player.x, shatter.y - player.y) <= SMOKE_RADIUS;
}

/**
 * Ekrano tamsumas pagal laiką nuo paskutinio dūmų debesies.
 * Greitai aptemsta, palaiko tamsą ir lėtai prašviesėja.
 */
export function darknessAlpha(elapsedMs: number): number {
  if (elapsedMs < 0 || elapsedMs >= DARK_TOTAL_MS) return 0;
  if (elapsedMs < DARK_FADE_IN_MS) return (DARK_MAX_ALPHA * elapsedMs) / DARK_FADE_IN_MS;
  if (elapsedMs < DARK_FADE_IN_MS + DARK_HOLD_MS) return DARK_MAX_ALPHA;
  const out = elapsedMs - DARK_FADE_IN_MS - DARK_HOLD_MS;
  return DARK_MAX_ALPHA * (1 - out / DARK_FADE_OUT_MS);
}

/**
 * Nauji dūmai, kol ekranas dar tamsus, tamsą pratęsia, bet nepradeda
 * aptemimo iš naujo (ekranas nemirkčioja).
 */
export function restartDarkness(elapsedMs: number): number {
  if (elapsedMs >= DARK_FADE_IN_MS && elapsedMs < DARK_TOTAL_MS) return DARK_FADE_IN_MS;
  if (elapsedMs >= 0 && elapsedMs < DARK_FADE_IN_MS) return elapsedMs;
  return 0;
}

/** Kurioje atbrailoje Grinčas sėdi: arčiausia veikėjos iš priekyje esančių, kitaip null. */
export function pickPerch(perches: readonly Point[], playerX: number): Point | null {
  const near = perches.filter((p) => p.x >= playerX - PERCH_BEHIND && p.x <= playerX + PERCH_AHEAD);
  if (!near.length) return null;
  return near.reduce((best, p) => (Math.abs(p.x - playerX) < Math.abs(best.x - playerX) ? p : best));
}

/** Kur taikyti: šiek tiek priešais bėgančią veikėją, su nedideliu netikslumu. */
export function aimPoint(player: Point, playerVx: number, groundY: number, jitter: number): Point {
  return { x: player.x + playerVx * FLIGHT_S * 0.6 + jitter, y: groundY };
}
