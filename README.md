# Dvylika šukių

Kalėdinis 2D žaidimas, kuriamas kalėdiniame DI iššūkyje: kasdien ginamės nuo Grinčo išdaigų.

- Intro filmuko scenos: [docs/intro-storyboard.md](docs/intro-storyboard.md)
- Išdaigų žurnalas: [docs/isdaigos.md](docs/isdaigos.md)

## Paleidimas

```bash
npm install
npm run dev      # atsidaro http://localhost:5173
npm test         # mechanikų testai
npm run build    # paruošia dist/ aplanką talpinimui
```



## Kaip žaisti

Tu esi elfė inžinierė **Bitutė**. Grinčas užpūtė kelrodę žvaigždę ir išslapstė 12 jos šukių. Bėk per lygį, šokinėk per kliūtis ir lygio gale surask tikrąją auksinę šukę. Pusnys sulėtina, o virš galvos kabantys varvekliai nukrenta. Ant uolų tupi Grinčas ir mėto anglis: jų juodi dūmai kelioms sekundėms aptemdo ekraną, ir matosi tik Bitutės žibintuvėlio šviesa. Prieš šukę stovi užrakinti vartai: Grinčas paslėpė tris rakto dalis, jas reikia surasti. Už vartų yra užšalęs ežeras: ledas laiko tik ten, kur žaliuoja Grinčo pėdsakai. Už ežero Grinčas sukelia pūgą: ūžia vėjas, nieko nesimato, o ant kelio išauga sniego kauburiai, kuriuos reikia peršokti. Lygio gale Grinčas sumaišė šukes: tikra žiba, o netikra pavirsta anglimi ir palieka raštelį su užuomina apie tai, kas nutiko prieš 50 metų. Patarimas: po varvekliais nestovėk! Žibintai lygyje yra patikros taškai.

| Veiksmas | Klavišai |
|---|---|
| Bėgti | ← → arba A D |
| Šokti | ↑, W arba tarpas |

## Grinčo trukdžiai

| Diena | Trukdis | Kaip veikia žaidime |
|---|---|---|
| 1 | Klampios pusnys | Pusnyse (pažymėtos ❄) veikėja juda dvigubai lėčiau. |
| 2 | Varvekliai | Kai veikėja priartėja, varveklis po uola sudreba ir po sekundės nukrenta. Pataikęs grąžina ją prie paskutinio žibinto. Sudužęs varveklis po kelių sekundžių atauga. |
| 3 | Anglių lietus | Grinčas nuo uolų mėto anglis. Sudužusi anglis paleidžia juodus dūmus, ir arti esančiai veikėjai ekranas 4 s aptemsta, lieka tik jos žibintuvėlio šviesa. |
| 5 | Išslapstytas raktas | Grinčas paslėpė tris rakto dalis. Vartai prieš šukę atsidaro tik surinkus visas tris (🗝 x / 3 dešiniajame kampe). Prie užrakintų vartų parodoma, ko trūksta. |
| 6 | Pėdsakai ant ledo | Grinčas perbėga užšalusį ežerą ir palieka švytinčius žalius pėdsakus. Saugu šokinėti tik jais, kitur ledas įskyla ir lūžta, o įkritusi veikėja grįžta prie žibinto. |
| 7 | Sumaišytos šukės | Lygio gale keturios šukės, tikra tik viena (kas kartą kitoje vietoje, ji žiba). Netikra pavirsta anglimi, o šalia pasirodo Grinčo raštelis su užuomina apie įvykį prieš 50 metų. |
| 8 | Pūga | Už ežero Grinčas sukelia pūgą: balta migla, tankus sniegas, vėjas į veidą (bėgama lėčiau). Priešais Bitutę vis išauga sniego kauburiai, per kuriuos reikia peršokti. |

Išsamiau: [docs/isdaigos.md](docs/isdaigos.md).
