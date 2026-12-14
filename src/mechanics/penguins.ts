/**
 * 13 Grinčo trukdis: pikti pingvinai.
 * Kalėdų Senelis per Kalėdas pamiršo pingvinus, ir jie supyko. Pingvinai
 * čiuožia ant pilvukų ir stumdo Bitutę atgal, kol ši neatiduoda jiems
 * dovanos: dalies surinktų taškų.
 *
 * Taškai renkami lygyje išmėtytais saldainiais.
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export interface PenguinConfig {
  /** Pingvinų teritorija: už jos ribų jie nečiuožia. */
  from: number;
  to: number;
  /** Pingvinų pradinės vietos. */
  penguins: number[];
}

export type PenguinMood = 'waiting' | 'angry' | 'happy';

export interface Penguin {
  x: number;
  mood: PenguinMood;
  /** Kiek laiko (ms) dar negali vėl stumtelėti. */
  cooldown: number;
  /** Kryptis, į kurią žiūri (-1 kairėn, 1 dešinėn). */
  dir: number;
}

/** Kiek taškų duoda vienas saldainis. */
export const CANDY_POINTS = 10;
/** Kokią surinktų taškų dalį pingvinai nori dovanų. */
export const GIFT_SHARE = 0.3;
/** Pingvinai čiuožia ant pilvukų greičiau, nei bėga Bitutė (260). */
export const SLIDE_SPEED = 300;
/** Iš kokio atstumo pingvinai pastebi Bitutę. */
export const NOTICE_RANGE = 420;
/** Kaip arti pingvinas turi būti, kad stumteltų. */
export const BUMP_RANGE = 30;
/** Kiek laiko pingvinas ilsisi po stumtelėjimo. */
export const BUMP_COOLDOWN_MS = 800;

export function createPenguins(cfg: PenguinConfig): Penguin[] {
  return cfg.penguins.map((x) => ({ x, mood: 'waiting', cooldown: 0, dir: -1 }));
}

/** Kiek taškų kainuoja dovana: 30 % taškų, suapvalinta iki dešimčių aukštyn. */
export function giftCost(points: number): number {
  if (points <= 0) return 0;
  return Math.min(points, Math.ceil((points * GIFT_SHARE) / CANDY_POINTS) * CANDY_POINTS);
}

export function touchesCandy(candy: { x: number; y: number }, px: number, py: number): boolean {
  return Math.abs(candy.x - px) < 26 && Math.abs(candy.y - py) < 34;
}

/**
 * Vienas pingvinų žingsnis. Pikti pingvinai čiuožia link Bitutės.
 * Grąžina pingvinų būsenas ir kurie pingvinai ką tik stumtelėjo veikėją.
 */
export function updatePenguins(
  penguins: Penguin[],
  cfg: PenguinConfig,
  deltaMs: number,
  playerX: number,
  playerOnGround: boolean,
): { penguins: Penguin[]; bumped: number[] } {
  const bumped: number[] = [];
  const next = penguins.map((p, i): Penguin => {
    if (p.mood === 'happy') return p;
    const cooldown = Math.max(0, p.cooldown - deltaMs);
    const noticed = Math.abs(playerX - p.x) < NOTICE_RANGE && playerX > cfg.from - 60;
    if (p.mood === 'waiting' && !noticed) return { ...p, cooldown };
    const dx = playerX - p.x;
    const dir = dx === 0 ? p.dir : Math.sign(dx);
    // Ilsėdamasis po stumtelėjimo pingvinas nečiuožia.
    const step = cooldown > 0 ? 0 : Math.min(Math.abs(dx), (SLIDE_SPEED * deltaMs) / 1000) * dir;
    const x = Math.min(cfg.to, Math.max(cfg.from, p.x + step));
    if (cooldown === 0 && Math.abs(playerX - x) < BUMP_RANGE && playerOnGround) {
      bumped.push(i);
      return { x, mood: 'angry', cooldown: BUMP_COOLDOWN_MS, dir };
    }
    return { x, mood: 'angry', cooldown, dir };
  });
  return { penguins: next, bumped };
}

/** Atiduodama dovana: pingvinai nudžiunga. Grąžina likusius taškus. */
export function giveGift(penguins: Penguin[], points: number): { penguins: Penguin[]; points: number; cost: number } {
  const cost = giftCost(points);
  return { penguins: penguins.map((p) => ({ ...p, mood: 'happy' as const })), points: points - cost, cost };
}

export function penguinsAngry(penguins: Penguin[]): boolean {
  return penguins.some((p) => p.mood === 'angry');
}
