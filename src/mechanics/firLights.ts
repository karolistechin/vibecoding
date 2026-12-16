/**
 * 15 Grinčo trukdis: užburtos eglutės.
 * Grinčas užbūrė eglutes ir užrakino kelią per mišką. Eglių lemputės
 * sumirksi tam tikra tvarka, o Bitutė turi tą tvarką atsiminti ir paliesti
 * egles ta pačia seka (pašokusi į eglės viršūnės lemputę). Kiekvieną kartą
 * seka pailgėja viena egle, o suklydus viskas prasideda iš naujo.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import type { Rect } from './icicle';

export interface LightForestConfig {
  from: number;
  to: number;
  /** Eglių vidurio x koordinatės. */
  firs: number[];
  /** Užburtų vartų x (kelias užrakintas iki galvosūkio įveikimo). */
  barrierX: number;
}

export type PuzzlePhase = 'idle' | 'intro' | 'showing' | 'input' | 'success' | 'fail' | 'solved';

export interface Puzzle {
  phase: PuzzlePhase;
  /** Eglių indeksai, kuria tvarka jos sumirksėjo. */
  sequence: number[];
  /** Kiek eglių jau teisingai paliesta šiame rate. */
  step: number;
  /** Kiek laiko (ms) trunka dabartinė fazė. */
  timer: number;
}

/** Pirmo rato sekos ilgis. */
export const START_LENGTH = 2;
/** Kokio ilgio seką atkartojus kelias atrakinamas. */
export const WIN_LENGTH = 5;
/** Kiek laiko viena eglė šviečia rodant seką. */
export const FLASH_MS = 650;
/** Tamsi pauzė tarp mirksnių. */
export const GAP_MS = 300;
export const INTRO_MS = 1600;
export const SUCCESS_MS = 1200;
export const FAIL_MS = 1600;
/** Eglės viršūnės lemputė: kiek aukščiau žemės ir kokio dydžio jos palietimo plotas. */
export const LIGHT_HEIGHT = 146;
export const LIGHT_HIT_W = 48;
export const LIGHT_HIT_H = 44;

export function createPuzzle(): Puzzle {
  return { phase: 'idle', sequence: [], step: 0, timer: 0 };
}

export function inLightForest(cfg: LightForestConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}

function randomFir(count: number, rnd: () => number, prev?: number): number {
  // Ta pati eglė du kartus iš eilės nemirksi, kad mirksniai nesusilietų.
  let i = Math.floor(rnd() * count) % count;
  if (i === prev) i = (i + 1 + Math.floor(rnd() * (count - 1))) % count;
  return i;
}

export function newSequence(count: number, rnd: () => number, length = START_LENGTH): number[] {
  const seq: number[] = [];
  while (seq.length < length) seq.push(randomFir(count, rnd, seq[seq.length - 1]));
  return seq;
}

export function showDuration(p: Puzzle): number {
  return p.sequence.length * (FLASH_MS + GAP_MS);
}

/** Kuri eglė dabar šviečia rodant seką (-1, jei pauzė arba neberodoma). */
export function litFir(p: Puzzle): number {
  if (p.phase !== 'showing') return -1;
  const slot = Math.floor(p.timer / (FLASH_MS + GAP_MS));
  if (slot >= p.sequence.length) return -1;
  return p.timer % (FLASH_MS + GAP_MS) < FLASH_MS ? p.sequence[slot] : -1;
}

/** Laiko žingsnis. Veikėjai įžengus į mišką (inZone) galvosūkis prasideda. */
export function updatePuzzle(p: Puzzle, deltaMs: number, inZone: boolean, count: number, rnd: () => number): Puzzle {
  const timer = p.timer + deltaMs;
  switch (p.phase) {
    case 'idle':
      return inZone ? { phase: 'intro', sequence: newSequence(count, rnd), step: 0, timer: 0 } : p;
    case 'intro':
      return timer >= INTRO_MS ? { ...p, phase: 'showing', timer: 0 } : { ...p, timer };
    case 'showing':
      return timer >= showDuration(p) ? { ...p, phase: 'input', step: 0, timer: 0 } : { ...p, timer };
    case 'success': {
      if (timer < SUCCESS_MS) return { ...p, timer };
      const sequence = [...p.sequence, randomFir(count, rnd, p.sequence[p.sequence.length - 1])];
      return { phase: 'showing', sequence, step: 0, timer: 0 };
    }
    case 'fail':
      // Suklydus viskas prasideda iš naujo: nauja trumpa seka.
      return timer >= FAIL_MS ? { phase: 'showing', sequence: newSequence(count, rnd), step: 0, timer: 0 } : { ...p, timer };
    default:
      return { ...p, timer };
  }
}

/** Veikėja palietė eglę. Paliesti galima tik tada, kai laukiama atsakymo. */
export function touchFir(p: Puzzle, fir: number): Puzzle {
  if (p.phase !== 'input') return p;
  if (p.sequence[p.step] !== fir) return { ...p, phase: 'fail', timer: 0 };
  const step = p.step + 1;
  if (step < p.sequence.length) return { ...p, step, timer: 0 };
  return { ...p, step, timer: 0, phase: p.sequence.length >= WIN_LENGTH ? 'solved' : 'success' };
}

/** Kurios eglės viršūnės lemputę veikėja liečia (-1, jei jokios). */
export function touchedLight(firs: number[], groundY: number, p: Rect): number {
  const top = groundY - LIGHT_HEIGHT - LIGHT_HIT_H / 2;
  return firs.findIndex(
    (x) => p.x < x + LIGHT_HIT_W / 2 && p.x + p.width > x - LIGHT_HIT_W / 2 && p.y < top + LIGHT_HIT_H && p.y + p.height > top,
  );
}
