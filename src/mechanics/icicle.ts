/**
 * 2 Grinčo trukdis: varvekliai.
 * Grinčas apkalė uolas aštriais varvekliais. Veikėjui priartėjus varveklis
 * sudreba ir po sekundės nukrenta.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export type IcicleState = 'idle' | 'shaking' | 'falling' | 'broken';

export interface IcicleConfig {
  /** Varveklio viršaus (prisitvirtinimo prie uolos) x. */
  x: number;
  /** Varveklio viršaus y. */
  y: number;
  /** Varveklio ilgis pikseliais. */
  length: number;
}

export interface Icicle extends IcicleConfig {
  state: IcicleState;
  /** Kiek laiko (ms) varveklis jau yra dabartinėje būsenoje. */
  timer: number;
  /** Kiek varveklis nukrito žemyn nuo pradinės vietos. */
  dropY: number;
  /** Kritimo greitis (px/s). */
  velocityY: number;
  /** Kur varveklis sudūžta (žemės ar platformos viršus). */
  landingY: number;
}

/** Per kiek pikselių horizontaliai nuo varveklio jis „pajunta“ veikėją. */
export const TRIGGER_DISTANCE = 90;
/** Kiek laiko varveklis dreba prieš nukrisdamas. */
export const SHAKE_MS = 1000;
/** Kritimo pagreitis (px/s²). */
export const FALL_GRAVITY = 1800;
/** Po kiek laiko sudužęs varveklis vėl ataugsta. */
export const REGROW_MS = 4000;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function createIcicle(cfg: IcicleConfig, landingY: number): Icicle {
  return { ...cfg, state: 'idle', timer: 0, dropY: 0, velocityY: 0, landingY };
}

/** Pirmas paviršius po varvekliu (platformos viršus arba žemė). */
export function findLandingY(cfg: IcicleConfig, platforms: readonly Rect[], groundY: number): number {
  const tipY = cfg.y + cfg.length;
  const below = platforms.filter((p) => cfg.x >= p.x && cfg.x <= p.x + p.width && p.y >= tipY).map((p) => p.y);
  return Math.min(groundY, ...below);
}

/** Ar veikėjas yra po varvekliu ir pakankamai arti, kad jį sudrebintų. */
export function isTriggeredBy(icicle: Icicle, player: Rect): boolean {
  const playerCenterX = player.x + player.width / 2;
  return Math.abs(playerCenterX - icicle.x) <= TRIGGER_DISTANCE && player.y + player.height > icicle.y;
}

/** Atnaujina varveklio būseną. dtMs: praėjęs laikas milisekundėmis. */
export function updateIcicle(icicle: Icicle, dtMs: number, player: Rect): Icicle {
  const next = { ...icicle, timer: icicle.timer + dtMs };
  switch (icicle.state) {
    case 'idle':
      return isTriggeredBy(icicle, player) ? { ...next, state: 'shaking', timer: 0 } : next;
    case 'shaking':
      return next.timer >= SHAKE_MS ? { ...next, state: 'falling', timer: 0 } : next;
    case 'falling': {
      const dt = dtMs / 1000;
      const velocityY = icicle.velocityY + FALL_GRAVITY * dt;
      const dropY = icicle.dropY + velocityY * dt;
      if (icicle.y + icicle.length + dropY >= icicle.landingY) {
        return { ...next, state: 'broken', timer: 0, dropY: icicle.landingY - icicle.y - icicle.length, velocityY: 0 };
      }
      return { ...next, dropY, velocityY };
    }
    case 'broken':
      return next.timer >= REGROW_MS ? { ...next, state: 'idle', timer: 0, dropY: 0, velocityY: 0 } : next;
  }
}

/** Pavojinga varveklio dalis: smaigalys. Pataiko tik krisdamas. */
export function icicleHitbox(icicle: Icicle): Rect {
  const tipHeight = Math.min(24, icicle.length);
  return { x: icicle.x - 6, y: icicle.y + icicle.dropY + icicle.length - tipHeight, width: 12, height: tipHeight };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function hitsPlayer(icicle: Icicle, player: Rect): boolean {
  return icicle.state === 'falling' && rectsOverlap(icicleHitbox(icicle), player);
}

/** Paskutinis patikros taškas, kurį veikėjas jau praėjo. */
export function respawnX(checkpoints: readonly number[], playerX: number): number {
  const passed = checkpoints.filter((c) => c <= playerX);
  return passed.length ? Math.max(...passed) : Math.min(...checkpoints);
}
