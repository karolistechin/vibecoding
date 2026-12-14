/** Viena lygio dalis su Grinčo trukdžiu (9–13 trukdžiai). */
export interface LevelFeature {
  /** Kviečiama kiekviename kadre. */
  update(deltaMs: number): void;
  /** Eilutė būsenos juostai, kai veikėja šalia (arba null). */
  status(): string | null;
}
