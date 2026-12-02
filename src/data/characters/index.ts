import ula from './ula.json';
import zibutis from './zibutis.json';
import kaleduSenelis from './kaledu-senelis.json';
import grincas from './grincas.json';
import elfai from './elfai.json';
import type { Character } from './types';

/** Visi pagrindiniai žaidimo personažai. */
// JSON importuojamas kaip paprasti tekstai, todėl tipas tikrinamas testuose (characters.test.ts).
export const characters = [ula, zibutis, kaleduSenelis, grincas, elfai] as Character[];

export const characterById = (id: string): Character | undefined => characters.find((c) => c.id === id);
