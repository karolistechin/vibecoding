/** Vieno personažo JSON failo struktūra (src/data/characters/*.json). */
export interface Character {
  id: string;
  name: string;
  /** false, jei vardas dar laikinas. */
  nameIsFinal: boolean;
  /** Iš kur kilo vardas (neprivaloma). */
  nameOrigin?: string;
  role: 'hero' | 'companion' | 'mentor' | 'villain' | 'npc-group';
  playable: boolean;
  shortDescription: string;
  appearance: {
    species: string;
    height: string;
    spriteSize: { width: number; height: number };
    palette: Record<string, string>;
    features: string[];
  };
  personality: string[];
  story: Record<string, string>;
  gameplay?: Record<string, unknown>;
  /** Kaip personažas skamba įgarsinime. */
  voice: string;
  /** Intro filmuko scenų numeriai (docs/intro-storyboard.md), kuriose personažas pasirodo. */
  introScenes: number[];
  /** Aprašymas paveikslėlių generatoriui (anglų k., be personažų vardų). */
  imagePrompt: { en: string; note: string };
  /** Būsimų paveikslėlių vietos (kol kas failų nėra). */
  assets: { sprite: string; portrait: string };
}
