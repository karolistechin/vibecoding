import bitute from './bitute.json';
import ledas from './ledas.json';
import kaleduSenelis from './kaledu-senelis.json';
import grincas from './grincas.json';
import elfai from './elfai.json';
import type { Character } from './types';

/** Visi pagrindiniai žaidimo personažai. */
// JSON importuojamas kaip paprasti tekstai, todėl tipas tikrinamas testuose (characters.test.ts).
export const characters = [bitute, ledas, kaleduSenelis, grincas, elfai] as Character[];

export const characterById = (id: string): Character | undefined => characters.find((c) => c.id === id);
