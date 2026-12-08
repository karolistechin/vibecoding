/**
 * 5 Grinčo trukdis: išslapstytas raktas.
 * Grinčas suskaldė vartų raktą į tris dalis ir jas paslėpė lygyje.
 * Vartai atsidaro tik surinkus visas tris dalis.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

import { rectsOverlap, type Rect } from './icicle';

/** Rakto dalys: kilpa (už ką laikoma), strypas ir barzdelė (dantukai). */
export type KeyPartKind = 'bow' | 'shaft' | 'bit';

export const KEY_PARTS: readonly KeyPartKind[] = ['bow', 'shaft', 'bit'];

export const KEY_PART_NAMES: Record<KeyPartKind, string> = {
  bow: 'rakto kilpa',
  shaft: 'rakto strypas',
  bit: 'rakto dantukai',
};

export interface KeyPartConfig {
  kind: KeyPartKind;
  x: number;
  y: number;
  /** Trumpa užuomina, kur ieškoti (rodoma prie užrakintų vartų). */
  hint: string;
}

export interface GateConfig {
  /** Vartų kairysis kraštas. */
  x: number;
  /** Vartų viršus. Vartai siekia žemę. */
  top: number;
  width: number;
}

/** Per kiek pikselių nuo rakto dalies centro veikėja ją paima. */
export const PICKUP_RADIUS = 30;
/** Per kiek pikselių prieš vartus veikėja „pajunta“ užraktą ir atrakina vartus. */
export const GATE_NOTICE_DISTANCE = 70;

export interface KeyState {
  collected: ReadonlySet<KeyPartKind>;
}

export function createKeyState(): KeyState {
  return { collected: new Set() };
}

/** Ar veikėja (stačiakampis) paima rakto dalį. */
export function touchesKeyPart(part: KeyPartConfig, player: Rect): boolean {
  const nearestX = Math.max(player.x, Math.min(part.x, player.x + player.width));
  const nearestY = Math.max(player.y, Math.min(part.y, player.y + player.height));
  return Math.hypot(part.x - nearestX, part.y - nearestY) <= PICKUP_RADIUS;
}

/** Paima dalį. Ta pati dalis dvigubai neskaičiuojama. */
export function collectPart(state: KeyState, kind: KeyPartKind): KeyState {
  if (state.collected.has(kind)) return state;
  return { collected: new Set([...state.collected, kind]) };
}

export function partsCollected(state: KeyState): number {
  return state.collected.size;
}

export function hasFullKey(state: KeyState): boolean {
  return KEY_PARTS.every((k) => state.collected.has(k));
}

export function missingParts(state: KeyState): KeyPartKind[] {
  return KEY_PARTS.filter((k) => !state.collected.has(k));
}

/** Vartų stačiakampis (nuo viršaus iki žemės). */
export function gateRect(gate: GateConfig, groundY: number): Rect {
  return { x: gate.x, y: gate.top, width: gate.width, height: groundY - gate.top };
}

/** Ar veikėja priėjo prie vartų (stovi tiesiai prieš juos arba juos liečia). */
export function nearGate(gate: GateConfig, groundY: number, player: Rect): boolean {
  const r = gateRect(gate, groundY);
  const zone = { x: r.x - GATE_NOTICE_DISTANCE, y: r.y, width: r.width + GATE_NOTICE_DISTANCE * 2, height: r.height };
  return rectsOverlap(zone, player);
}

/** Vartai atsidaro tik tada, kai veikėja prie jų ir turi visą raktą. */
export function shouldOpenGate(state: KeyState, gate: GateConfig, groundY: number, player: Rect): boolean {
  return hasFullKey(state) && nearGate(gate, groundY, player);
}
