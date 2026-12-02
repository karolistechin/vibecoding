# Pagrindiniai personažai

Kiekvienas personažas aprašytas atskirame JSON faile aplanke `src/data/characters/`. Žaidimas ir intro filmukas vėliau iš jų ims spalvas, dydžius, greitį ir tekstus. Laukų paaiškinimai yra `src/data/characters/types.ts`.

| Failas | Personažas | Vaidmuo | Intro scenos |
|---|---|---|---|
| `bitute.json` | **Bitutė**, jauniausia elfė inžinierė („bitas“ + „bitutė“, vardas laikinas) | Žaidžiama herojė | 12 |
| `ledas.json` | **LEDas**, elniukas su šviečiančia LED nosyte („LED“ + „ledas“, vardas laikinas) | Kompanionas, suteikia galių | 12 |
| `kaledu-senelis.json` | **Kalėdų Senelis** | Mentorius su paslaptimi | 1, 11 |
| `grincas.json` | **Grinčas**, žalias gyvis su raudona Kalėdų kepure | Piktadarys, kasdienių išdaigų autorius | 2, 4, 5, 7, 8 |
| `elfai.json` | **Dirbtuvių elfai** | Užduočių davėjai | 4, 5, 6, 9, 10, 11 |

Kiekviename faile yra: trumpas aprašymas, išvaizda (spalvų paletė, dydis, ypatumai), charakteris, vaidmuo istorijoje, žaidimo duomenys (greitis, galios, išdaigos), balso aprašymas įgarsinimui, intro scenų numeriai ir būsimų paveikslėlių vietos.

Paveikslėlių dar nėra: `assets` laukai nurodo, kur jie bus padėti, kai bus sukurti.
