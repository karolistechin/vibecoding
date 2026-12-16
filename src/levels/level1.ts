import type { Zone } from '../mechanics/snowdrift';
import type { IcicleConfig } from '../mechanics/icicle';
import type { Point } from '../mechanics/coal';
import type { GateConfig, KeyPartConfig } from '../mechanics/keyGate';
import type { LakeConfig } from '../mechanics/thinIce';
import type { BlizzardConfig } from '../mechanics/blizzard';
import type { FogConfig } from '../mechanics/greenFog';
import type { BatCaveConfig } from '../mechanics/bats';
import type { ForestConfig } from '../mechanics/iceSpell';
import type { PenguinConfig } from '../mechanics/penguins';
import type { LaughConfig } from '../mechanics/laugh';
import type { LightForestConfig } from '../mechanics/firLights';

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
  /** 5 trukdis: trys išslapstytos rakto dalys. */
  keyParts: KeyPartConfig[];
  /** 5 trukdis: vartai, kurie atsidaro tik su visu raktu. */
  gate: GateConfig;
  /** 6 trukdis: užšalęs ežeras, kur saugu tik ant Grinčo pėdsakų. */
  lake: LakeConfig;
  /** 8 trukdis: pūgos ruožas tarp ežero ir šukių, kur išauga sniego kauburiai. */
  blizzard: BlizzardConfig;
  /** 9 trukdis: žalio rūko ruožas su plyšiais, iš kurių kyla rūkas. */
  fog: FogConfig;
  /** 10 trukdis: ola su šviesos bijančiais šikšnosparniais. */
  cave: BatCaveConfig;
  /** 11 trukdis: užkerėtas eglių miškas. */
  forest: ForestConfig;
  /** 12 trukdis: sniego senis sargas su mįsle (jo vidurio x). */
  snowmanX: number;
  /** 13 trukdis: piktų pingvinų teritorija. */
  penguins: PenguinConfig;
  /** 14 trukdis: ruožas prie Grinčo olos, kur krenta raidės CHA CHA CHA. */
  laugh: LaughConfig;
  /** 15 trukdis: užburtų eglučių miškas su lempučių sekos galvosūkiu ir užrakintu keliu. */
  lightForest: LightForestConfig;
  /** Saldainiai (po 10 taškų). Taškų reikia dovanai pingvinams. */
  candies: Point[];
  /** 7 trukdis: šukių vietos. Viena (atsitiktinė) tikra, kitos Grinčo netikros. */
  shardSlots: Point[];
  /** 7 trukdis: Grinčo rašteliai, pasirodantys prie netikrų šukių. */
  grinchNotes: string[];
}

/** Kur prasideda lygio pabaiga su šukėmis (už visų trukdžių ruožų). */
const END = 11400;

export const level1: LevelData = {
  name: '1. Slidus krantas',
  width: END + 440,
  groundY: 480,
  playerStart: { x: 80, y: 400 },
  platforms: [
    { x: 700, y: 380, width: 180, height: 20 },
    { x: 1000, y: 300, width: 160, height: 20 },
    { x: 1650, y: 360, width: 200, height: 20 },
    // Lygio gale: laipteliai iki aukštai padėtų šukių (7 trukdis).
    { x: END + 60, y: 370, width: 120, height: 20 },
    { x: END + 220, y: 290, width: 120, height: 20 },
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
  checkpoints: [80, 1000, 1900, 2400, 3360, 4760, 5650, 6740, 8000, 9100, 10260],
  // Grinčas stovi ant uolų sniego kepurių (y = uolos viršus - 6).
  grinchPerches: [
    { x: 600, y: 84 },
    { x: 1440, y: 74 },
    { x: 2150, y: 84 },
  ],
  // 5 trukdis: Grinčas paslėpė tris rakto dalis. Visos jos prieš vartus.
  keyParts: [
    { kind: 'bit', x: 24, y: 440, hint: 'pačioje pradžioje, už nugaros' },
    { kind: 'bow', x: 1100, y: 268, hint: 'ant aukščiausios ledo platformos' },
    { kind: 'shaft', x: 1390, y: 462, hint: 'įkasta didžiojoje pusnyje' },
  ],
  gate: { x: 2262, top: 240, width: 28 },
  // 6 trukdis: už vartų užšalęs ežeras. G = žalias Grinčo pėdsakas, . = plonas ledas.
  lake: { x: 2480, tileWidth: 48, pattern: '..GG...G..GG..G..' },
  // 8 trukdis: už ežero Grinčas sukelia pūgą. Prieš ją žibintas 3360.
  blizzard: { from: 3420, to: 4700 },
  // 9 trukdis: už pūgos Grinčas leidžia žalią rūką iš trijų plyšių.
  // Plyšiai pučia paeiliui, tarp jų yra saugios vietos palaukti.
  fog: {
    from: 4850,
    to: 5550,
    vents: [
      { x: 4980, phase: 0 },
      { x: 5220, phase: -1200 },
      { x: 5460, phase: -2400 },
    ],
  },
  // 10 trukdis: tamsi ola, kurioje kelią saugo šikšnosparniai. Prie įėjimo kabo žibintai.
  cave: {
    from: 5760,
    to: 6700,
    lanternX: 5705,
    bats: [
      { x: 5980, y: 300 },
      { x: 6240, y: 290 },
      { x: 6500, y: 305 },
    ],
  },
  // 11 trukdis: Grinčo užkerėtas eglių miškas. Eglės sustingsta ir šaudo ledo adatas.
  forest: { from: 6860, to: 7760, firs: [7000, 7330, 7660] },
  // 12 trukdis: už miško kelią užtveria sniego senis su mįsle.
  snowmanX: 8160,
  // 13 trukdis: už sniego senio pikti pingvinai, kuriuos Kalėdų Senelis pamiršo.
  penguins: { from: 8320, to: 9000, penguins: [8650, 8800, 8950] },
  // 14 trukdis: už pingvinų Grinčo ola. Grinčas kvatoja, ir iš dangaus krenta raidės.
  laugh: { from: 9200, to: 10100, caveX: 10120 },
  // 15 trukdis: už olos Grinčas užbūrė eglutes ir užrakino kelią per mišką.
  lightForest: { from: 10380, to: 11200, firs: [10470, 10630, 10790, 10950, 11110], barrierX: 11230 },
  // Saldainiai išmėtyti po visą lygį (ne ant ežero ir ne rūke).
  candies: [
    { x: 200, y: 450 }, { x: 430, y: 450 }, { x: 650, y: 450 }, { x: 790, y: 350 }, { x: 1040, y: 270 },
    { x: 1150, y: 450 }, { x: 1600, y: 450 }, { x: 1750, y: 330 }, { x: 2050, y: 450 }, { x: 2360, y: 450 },
    { x: 3400, y: 450 }, { x: 3700, y: 450 }, { x: 3950, y: 450 }, { x: 4200, y: 450 }, { x: 4450, y: 450 },
    { x: 4800, y: 450 }, { x: 5100, y: 450 }, { x: 5340, y: 450 }, { x: 5600, y: 450 }, { x: 5900, y: 450 },
    { x: 6110, y: 450 }, { x: 6370, y: 450 }, { x: 6600, y: 450 }, { x: 6820, y: 450 }, { x: 7165, y: 450 },
    { x: 7495, y: 450 }, { x: 7900, y: 450 }, { x: 8060, y: 450 },
  ],
  // 7 trukdis: keturios šukės, tik viena tikra (lygio gale).
  shardSlots: [
    { x: END, y: 420 },
    { x: END + 120, y: 330 },
    { x: END + 280, y: 250 },
    { x: END + 380, y: 420 },
  ],
  // Rašteliai tik užsimena apie tai, kas nutiko prieš 50 metų. Visa tiesa paaiškės vėliau.
  grinchNotes: [
    'Prieš 50 metų ant kalno visą Kūčių naktį degė vienas langas. Kažkas laukė iki pat ryto. – G.',
    'Tą naktį siautė pūga. Rogių varpeliai skambėjo visai arti... o paskui vis tolyn ir tolyn. – G.',
    'Tas laiškas buvo parašytas pačiomis gražiausiomis raidėmis. Paklausk Senelio, ar jis jį kada nors perskaitė. – G.',
  ],
};
