import type { Zone } from '../mechanics/snowdrift';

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
  shard: { x: 2300, y: 420 },
};
