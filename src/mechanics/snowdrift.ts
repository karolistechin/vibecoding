/**
 * 1 Grinčo trukdis: klampios pusnys.
 * Pusnyje veikėjas juda dvigubai lėčiau.
 */

export interface Zone {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Kiek kartų sulėtėja judėjimas pusnyje (0.5 = dvigubai lėčiau). */
export const SNOWDRIFT_SPEED_MULTIPLIER = 0.5;

/** Ar taškas (veikėjo kojos) yra zonos viduje. */
export function isInsideZone(px: number, py: number, zone: Zone): boolean {
  return px >= zone.x && px <= zone.x + zone.width && py >= zone.y && py <= zone.y + zone.height;
}

/** Greičio daugiklis pagal tai, ar veikėjas stovi bent vienoje pusnyje. */
export function speedMultiplierAt(px: number, py: number, drifts: readonly Zone[]): number {
  return drifts.some((z) => isInsideZone(px, py, z)) ? SNOWDRIFT_SPEED_MULTIPLIER : 1;
}
