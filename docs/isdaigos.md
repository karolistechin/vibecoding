# Grinčo išdaigų žurnalas

| Diena | Išdaiga | Kaip atrėmėme | Kur kode |
|---|---|---|---|
| 1 | **Klampios pusnys.** Grinčas supustė sniegą ant kelių. Reikia zonų, kuriose veikėjas juda dvigubai lėčiau. | Lygyje pridėtos pusnių zonos. Kai elfo kojos pusnyje, jo bėgimo greitis padauginamas iš 0,5 (260 → 130). Šuolis nesulėtinamas, kad iš pusnies visada būtų galima išlipti. Virš pusnies rodomas ❄ ženklas, o ekrane užrašas „Klampi pusnis! Greitis ×0.5“. Parašytas automatinis testas. | `src/mechanics/snowdrift.ts`, pusnių vietos `src/levels/level1.ts`, testas `src/mechanics/snowdrift.test.ts` |
