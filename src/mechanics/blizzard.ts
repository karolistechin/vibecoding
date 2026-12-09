/**
 * 8 Grinčo trukdis: pūga.
 * Grinčas sukelia pūgą, kuri užpusto kelią. Kol Bitutė eina per pūgos
 * ruožą, priešais ją ant kelio išauga sniego kauburiai, kuriuos reikia peršokti.
 *
 * Logika atskirta nuo Phaser, kad ją būtų galima testuoti be naršyklės.
 */

export interface BlizzardConfig {
  /** Pūgos ruožo pradžia (x). Čia pasirodo Grinčas ir sukelia pūgą. */
  from: number;
  /** Pūgos ruožo pabaiga (x). Už jos pūga nurimsta. */
  to: number;
}

export interface Mound {
  id: number;
  /** Kauburio vidurys. */
  x: number;
  width: number;
  height: number;
  /** Kiek laiko (ms) kauburys jau auga ar stovi. */
  age: number;
}

export interface BlizzardState {
  active: boolean;
  /** Kiek laiko (ms) dabartinė pūga jau trunka. */
  elapsed: number;
  /** Laikas (ms) nuo paskutinio kauburio. */
  sinceSpawn: number;
  mounds: Mound[];
  nextId: number;
  /** Kiek kauburių iš viso išaugo (statistikai ir testams). */
  spawned: number;
}

/** Pirmas kauburys išauga tik pūgai įsismarkavus. */
export const WARMUP_MS = 1000;
/** Kas kiek laiko išauga naujas kauburys. */
export const SPAWN_INTERVAL_MS = 900;
/** Per kiek laiko kauburys išauga iki galo. */
export const GROW_MS = 500;
/** Kiek toli priešais Bitutę išauga kauburys (vidurio atstumas). */
export const SPAWN_AHEAD_MIN = 230;
export const SPAWN_AHEAD_MAX = 340;
/** Mažiausias atstumas tarp kauburių vidurių, kad tarp jų būtų galima nusileisti. */
export const MIN_GAP = 190;
/** Daugiausia vienu metu stovinčių kauburių. Seniausi už nugaros nupučiami. */
export const MAX_MOUNDS = 6;
/** Kauburių aukštis ir plotis. Visi peršokami (šuolio aukštis ~137 px). */
export const MOUND_MIN_H = 30;
export const MOUND_MAX_H = 58;
export const MOUND_MIN_W = 56;
export const MOUND_MAX_W = 90;
/** Pūgoje vėjas pučia į veidą: bėgimas į dešinę sulėtėja. */
export const HEADWIND_MULTIPLIER = 0.8;

export function createBlizzard(): BlizzardState {
  return { active: false, elapsed: 0, sinceSpawn: 0, mounds: [], nextId: 0, spawned: 0 };
}

export function inBlizzard(cfg: BlizzardConfig, x: number): boolean {
  return x >= cfg.from && x <= cfg.to;
}

/** Ar kauburys jau išaugęs tiek, kad jį reikia peršokti. */
export function moundGrowth(m: Mound): number {
  return Math.min(1, m.age / GROW_MS);
}

/**
 * Kur išaugtų naujas kauburys, arba null, jei nėra vietos.
 * `r1`, `r2`, `r3` yra atsitiktiniai skaičiai 0..1 (atstumui, aukščiui, pločiui).
 */
export function spawnMound(
  cfg: BlizzardConfig,
  mounds: Mound[],
  playerX: number,
  r1: number,
  r2: number,
  r3: number,
  id: number,
): Mound | null {
  const width = Math.round(MOUND_MIN_W + r3 * (MOUND_MAX_W - MOUND_MIN_W));
  const height = Math.round(MOUND_MIN_H + r2 * (MOUND_MAX_H - MOUND_MIN_H));
  const x = Math.round(playerX + SPAWN_AHEAD_MIN + r1 * (SPAWN_AHEAD_MAX - SPAWN_AHEAD_MIN));
  // Kauburys visas turi tilpti pūgos ruože, kad neužblokuotų šukių laiptelių.
  if (x - width / 2 < cfg.from || x + width / 2 > cfg.to) return null;
  if (mounds.some((m) => Math.abs(m.x - x) < MIN_GAP)) return null;
  return { id, x, width, height, age: 0 };
}

/**
 * Vienas pūgos žingsnis. Pūga įsijungia, kai Bitutė įžengia į ruožą, ir
 * nurimsta, kai ji iš jo išeina. Kauburiai lieka ant kelio (kelias užpustytas).
 */
export function updateBlizzard(
  state: BlizzardState,
  cfg: BlizzardConfig,
  deltaMs: number,
  playerX: number,
  rand: () => number = Math.random,
): BlizzardState {
  const active = inBlizzard(cfg, playerX);
  let mounds = state.mounds.map((m) => ({ ...m, age: m.age + deltaMs }));
  if (!active) return { ...state, active, elapsed: 0, sinceSpawn: 0, mounds };

  const elapsed = state.active ? state.elapsed + deltaMs : deltaMs;
  let sinceSpawn = state.active ? state.sinceSpawn + deltaMs : 0;
  let { nextId, spawned } = state;

  if (elapsed >= WARMUP_MS && sinceSpawn >= SPAWN_INTERVAL_MS) {
    const m = spawnMound(cfg, mounds, playerX, rand(), rand(), rand(), nextId);
    if (m) {
      if (mounds.length >= MAX_MOUNDS) mounds = dropOldestBehind(mounds, playerX);
      if (mounds.length < MAX_MOUNDS) {
        mounds = [...mounds, m];
        nextId++;
        spawned++;
        sinceSpawn = 0;
      }
    }
  }
  return { active, elapsed, sinceSpawn, mounds, nextId, spawned };
}

/** Nupučia seniausią kauburį, kuris liko toli už Bitutės nugaros. */
function dropOldestBehind(mounds: Mound[], playerX: number): Mound[] {
  const behind = mounds.filter((m) => m.x + m.width / 2 < playerX - 300);
  if (!behind.length) return mounds;
  const oldest = behind.reduce((a, b) => (a.age >= b.age ? a : b));
  return mounds.filter((m) => m !== oldest);
}

/** Ar veikėja atsitrenkė į kauburio šoną (stovi prie jo ir nešoka). */
export function blockedByMound(mounds: Mound[], playerLeft: number, playerRight: number, playerBottom: number, groundY: number): boolean {
  return mounds.some(
    (m) =>
      moundGrowth(m) >= 1 &&
      playerBottom > groundY - m.height + 4 &&
      playerRight >= m.x - m.width / 2 - 2 &&
      playerLeft <= m.x + m.width / 2 + 2,
  );
}
