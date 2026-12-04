import type { Zone } from '../mechanics/snowdrift';
import type { IcicleConfig } from '../mechanics/icicle';
import type { Point } from '../mechanics/coal';

/**
 * Lygio duomenys atskirai nuo kodo, kad Grinčo išdaigas būtų
 * galima atremti pakeitus tik šį failą.
 */
export interface LevelData {
  name: string;
  width: number;
  groundY: number;
  playerStart: { x: number; y: number };
  platforms: Zone[];
  snowdrifts: Zone[];
  /** Uolų atbrailos viršuje, ant kurių Grinčas prikalė varveklių. */
  rocks: Zone[];
  icicles: IcicleConfig[];
  /** Patikros taškų x koordinatės (žibintai), į kuriuos grąžinama pataikius varvekliui. */
  checkpoints: number[];
  /** 3 trukdis: uolų viršūnės, nuo kurių Grinčas mėto anglis (kojų vieta). */
  grinchPerches: Point[];
  shard: { x: number; y: number };
}

export const level1: LevelData = {
  name: '1. Slidus krantas',
  width: 2400,
  groundY: 480,
  playerStart: { x: 80, y: 400 },
  platforms: [
    { x: 700, y: 380, width: 180, height: 20 },
    { x: 1000, y: 300, width: 160, height: 20 },
    { x: 1650, y: 360, width: 200, height: 20 },
  ],
  // Pusnys guli ant žemės: y = groundY - height.
  snowdrifts: [
    { x: 300, y: 430, width: 260, height: 50 },
    { x: 1200, y: 420, width: 380, height: 60 },
    { x: 1950, y: 435, width: 220, height: 45 },
  ],
  // 2 trukdis: varvekliai kabo po uolų atbrailomis (varveklio y = uolos apačia).
  rocks: [
    { x: 480, y: 90, width: 180, height: 60 },
    { x: 760, y: 110, width: 140, height: 50 },
    { x: 1260, y: 80, width: 260, height: 70 },
    { x: 1700, y: 100, width: 120, height: 60 },
    { x: 2080, y: 90, width: 160, height: 60 },
  ],
  icicles: [
    { x: 540, y: 150, length: 46 },
    { x: 610, y: 150, length: 34 },
    { x: 830, y: 160, length: 40 },
    { x: 1310, y: 150, length: 52 },
    { x: 1400, y: 150, length: 38 },
    { x: 1470, y: 150, length: 48 },
    { x: 1760, y: 160, length: 44 },
    { x: 2130, y: 150, length: 50 },
    { x: 2190, y: 150, length: 36 },
  ],
  checkpoints: [80, 1000, 1900],
  // Grinčas stovi ant uolų sniego kepurių (y = uolos viršus - 6).
  grinchPerches: [
    { x: 600, y: 84 },
    { x: 1440, y: 74 },
    { x: 2150, y: 84 },
  ],
  shard: { x: 2300, y: 420 },
};
