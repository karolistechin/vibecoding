/**
 * 14 Grinčo trukdis: Grinčo juokas.
 * Grinčas garsiai juokiasi iš savo olos, ir iš dangaus krenta didelės
 * raidės „CHA CHA CHA“. Krentanti raidė pataiko ir grąžina prie žibinto,
 * o nukritusi kurį laiką guli ant kelio kaip kliūtis, kurią reikia peršokti.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Rect } from './icicle';

export interface LaughConfig {
  from: number;
  to: number;
  /** Grinčo olos vidurio x (olos anga lygio gale). */
  caveX: number;
}

export type LetterState = 'falling' | 'landed' | 'gone';

export interface Letter {
  ch: string;
  /** Kairysis kraštas. */
  x: number;
  /** Viršus. */
  y: number;
  vy: number;
  state: LetterState;
  /** Kiek laiko (ms) raidė guli ant žemės. */
  timer: number;
}

/** Kas kiek laiko Grinčas nusijuokia (viena banga = „CHA CHA CHA“). */
export const LAUGH_CYCLE_MS = 2800;
/** Pirmas juokas, kai veikėja įžengia į ruožą. */
export const FIRST_LAUGH_MS = 900;
/** Tarp žodžių kritimo pradžios. */
export const WORD_DELAY_MS = 450;
export const LETTER_W = 44;
export const LETTER_H = 56;
export const LETTER_GAP = 4;
export const WORD_W = 3 * LETTER_W + 2 * LETTER_GAP;
/** Raidės pradeda kristi virš ekrano. */
export const SPAWN_Y = -80;
export const LETTER_GRAVITY = 900;
/** Kiek laiko nukritusi raidė guli ant kelio, kol ištirpsta. */
export const LANDED_MS = 2200;
/** Kiek žemiau krenta kiekviena kita žodžio raidė (domino efektas). */
export const LETTER_STAGGER = 30;

export function inLaughZone(cfg: LaughConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}

/**
 * Kur kris trys bangos žodžiai (kairieji kraštai): vienas ties veikėja, kiti
 * priešais ją. Žodžiai neužkrenta ant dar gulinčių raidžių ir telpa ruože.
 */
export function planWave(playerX: number, cfg: LaughConfig, rnd: () => number, letters: Letter[] = []): number[] {
  const centers = [playerX + (rnd() - 0.5) * 60, playerX + 260 + rnd() * 80, playerX + 520 + rnd() * 100];
  const out: number[] = [];
  for (const c of centers) {
    const left = Math.round(Math.min(Math.max(c - WORD_W / 2, cfg.from), cfg.to - WORD_W));
    const busy = letters.some((l) => l.state !== 'gone' && l.x + LETTER_W > left - 20 && l.x < left + WORD_W + 20);
    const overlaps = out.some((o) => Math.abs(o - left) < WORD_W + 40);
    if (!busy && !overlaps) out.push(left);
  }
  return out;
}

/** Vieno žodžio „CHA“ raidės, krentančios viena po kitos. */
export function spawnWord(left: number): Letter[] {
  return [...'CHA'].map((ch, i) => ({
    ch,
    x: left + i * (LETTER_W + LETTER_GAP),
    y: SPAWN_Y - i * LETTER_STAGGER,
    vy: 0,
    state: 'falling' as const,
    timer: 0,
  }));
}

/** Raidės krenta, guli ir ištirpsta. Grąžina ir ką tik nukritusių indeksus. */
export function updateLetters(letters: Letter[], deltaMs: number, groundY: number): { letters: Letter[]; landed: number[] } {
  const landed: number[] = [];
  const dt = deltaMs / 1000;
  const next = letters.map((l, i): Letter => {
    if (l.state === 'falling') {
      const vy = l.vy + LETTER_GRAVITY * dt;
      const y = l.y + vy * dt;
      if (y + LETTER_H >= groundY) {
        landed.push(i);
        return { ...l, y: groundY - LETTER_H, vy: 0, state: 'landed', timer: 0 };
      }
      return { ...l, y, vy };
    }
    if (l.state === 'landed') {
      const timer = l.timer + deltaMs;
      return timer >= LANDED_MS ? { ...l, timer, state: 'gone' } : { ...l, timer };
    }
    return l;
  });
  return { letters: next, landed };
}

/** Ar krentanti raidė pataikė veikėjai. Nukritusios raidės yra kietos kliūtys, jos nežeidžia. */
export function letterHits(l: Letter, p: Rect): boolean {
  if (l.state !== 'falling') return false;
  return l.x + LETTER_W > p.x + 4 && l.x < p.x + p.width - 4 && l.y + LETTER_H > p.y + 4 && l.y < p.y + p.height;
}

/** Ar raidė ką tik nukrito ant veikėjos (tada ji nesidaro kieta, o subyra). */
export function overlapsPlayer(l: Letter, p: Rect): boolean {
  return l.x + LETTER_W > p.x && l.x < p.x + p.width && l.y + LETTER_H > p.y && l.y < p.y + p.height;
}

/** Juoko laikmatis: grąžina, ar dabar Grinčas nusijuokia. */
export function updateLaugh(timer: number, deltaMs: number, inZone: boolean): { timer: number; laugh: boolean } {
  if (!inZone) return { timer: LAUGH_CYCLE_MS - FIRST_LAUGH_MS, laugh: false };
  const t = timer + deltaMs;
  return t >= LAUGH_CYCLE_MS ? { timer: t - LAUGH_CYCLE_MS, laugh: true } : { timer: t, laugh: false };
}
