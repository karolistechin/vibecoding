/**
 * 10 Grinčo trukdis: šviesos bijantys šikšnosparniai.
 * Šikšnosparniai saugo kelią per olą ir atstumia Bitutę atgal. Nubaidyti
 * juos galima tik šviesa: prie olos įėjimo kabo žibintai, bet paimtas
 * žibintas dega ribotą laiką.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export interface BatCaveConfig {
  /** Olos pradžia ir pabaiga (x). */
  from: number;
  to: number;
  /** Kur prie įėjimo kabo žibintai. */
  lanternX: number;
  /** Kur po olos lubomis kabo šikšnosparniai. */
  bats: { x: number; y: number }[];
}

export type BatState = 'hanging' | 'swooping' | 'fleeing' | 'gone';

export interface Bat {
  x: number;
  y: number;
  state: BatState;
  /** Kiek laiko (ms) trunka dabartinė būsena. */
  timer: number;
}

/** Kiek laiko dega žibintas. */
export const LANTERN_BURN_MS = 9000;
/** Iki kokio atstumo (x) žibinto šviesa nubaido šikšnosparnį. */
export const LIGHT_RANGE = 190;
/** Iki kokio atstumo (x) šikšnosparnis puola ir atstumia veikėją. */
export const GUARD_RANGE = 120;
/** Kiek laiko šikšnosparnis puola, kol vėl pakimba. */
export const SWOOP_MS = 700;
/** Kiek laiko nubaidytas šikšnosparnis skrenda tolyn, kol dingsta. */
export const FLEE_MS = 1200;
/** Kiek reikia nueiti nuo žibintų, kad žibintas būtų paimtas. */
export const PICKUP_RANGE = 30;

export function createBats(cfg: BatCaveConfig): Bat[] {
  return cfg.bats.map((b) => ({ x: b.x, y: b.y, state: 'hanging', timer: 0 }));
}

export function inCave(cfg: BatCaveConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}

/** Žibintas dega mažėjančiu laiku. Grąžina likusį degimo laiką. */
export function burnLantern(burnLeft: number, deltaMs: number): number {
  return Math.max(0, burnLeft - deltaMs);
}

/** Ar galima paimti naują žibintą (prie įėjimo, kai senasis jau apdegęs). */
export function canTakeLantern(cfg: BatCaveConfig, playerX: number, burnLeft: number): boolean {
  return Math.abs(playerX - cfg.lanternX) <= PICKUP_RANGE && burnLeft < LANTERN_BURN_MS - 500;
}

/** Vienas šikšnosparnių žingsnis. Kai žibintas dega, arti esantys išsigąsta ir nuskrenda. */
export function updateBats(bats: Bat[], deltaMs: number, playerX: number, lit: boolean): Bat[] {
  return bats.map((b) => {
    const timer = b.timer + deltaMs;
    if (b.state === 'gone') return b;
    if (b.state === 'fleeing') return timer >= FLEE_MS ? { ...b, state: 'gone', timer: 0 } : { ...b, timer };
    if (lit && Math.abs(playerX - b.x) < LIGHT_RANGE) return { ...b, state: 'fleeing', timer: 0 };
    if (b.state === 'swooping' && timer >= SWOOP_MS) return { ...b, state: 'hanging', timer: 0 };
    return { ...b, timer };
  });
}

/** Šikšnosparnis, kuris dabar pultų veikėją, arba -1. Puola tik kabantys (ne ką tik puolę). */
export function guardingBat(bats: Bat[], playerX: number): number {
  return bats.findIndex((b) => b.state === 'hanging' && Math.abs(playerX - b.x) < GUARD_RANGE);
}

export function swoop(bats: Bat[], i: number): Bat[] {
  return bats.map((b, k) => (k === i ? { ...b, state: 'swooping', timer: 0 } : b));
}

export function batsLeft(bats: Bat[]): number {
  return bats.filter((b) => b.state !== 'gone' && b.state !== 'fleeing').length;
}
