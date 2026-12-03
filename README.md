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

Tu esi elfė inžinierė **Bitutė**. Grinčas užpūtė kelrodę žvaigždę ir išslapstė 12 jos šukių. Bėk per lygį, šokinėk per kliūtis ir pasiek auksinę šukę lygio gale. Pusnys sulėtina, o virš galvos kabantys varvekliai nukrenta. Patarimas: po varvekliais nestovėk! Žibintai lygyje yra patikros taškai.

| Veiksmas | Klavišai |
|---|---|
| Bėgti | ← → arba A D |
| Šokti | ↑, W arba tarpas |

## Grinčo trukdžiai

| Diena | Trukdis | Kaip veikia žaidime |
|---|---|---|
| 1 | Klampios pusnys | Pusnyse (pažymėtos ❄) veikėja juda dvigubai lėčiau. |
| 2 | Varvekliai | Kai veikėja priartėja, varveklis po uola sudreba ir po sekundės nukrenta. Pataikęs grąžina ją prie paskutinio žibinto. Sudužęs varveklis po kelių sekundžių atauga. |

Išsamiau: [docs/isdaigos.md](docs/isdaigos.md).
