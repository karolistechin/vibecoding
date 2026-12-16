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

Tu esi elfė inžinierė **Bitutė**. Grinčas užpūtė kelrodę žvaigždę ir išslapstė 12 jos šukių. Bėk per lygį, šokinėk per kliūtis ir lygio gale surask tikrąją auksinę šukę. Pusnys sulėtina, o virš galvos kabantys varvekliai nukrenta. Ant uolų tupi Grinčas ir mėto anglis: jų juodi dūmai kelioms sekundėms aptemdo ekraną, ir matosi tik Bitutės žibintuvėlio šviesa. Prieš šukę stovi užrakinti vartai: Grinčas paslėpė tris rakto dalis, jas reikia surasti. Už vartų yra užšalęs ežeras: ledas laiko tik ten, kur žaliuoja Grinčo pėdsakai. Už ežero Grinčas sukelia pūgą: ūžia vėjas, nieko nesimato, o ant kelio išauga sniego kauburiai, kuriuos reikia peršokti. Už pūgos iš plyšių kyla žalias rūkas: įėjus į tirštą rūką Grinčo burtai nuneša į pačią pradžią, todėl lauk, kol plyšys nurims. Tamsioje oloje kelią saugo šikšnosparniai: prie įėjimo pasiimk žibintą, jis dega 9 sekundes, o jo šviesa šikšnosparnius nubaido. Užkerėtame miške eglės sustingsta į ledą ir šaudo ledo adatas: kai eglė pabąla, šok. Sniego senis užduos klausimą apie Kalėdas: atsakyk teisingai, nes neteisingas atsakymas grąžina į pradžią. Pakeliui rink saldainius (taškus): pikti pingvinai stumdys tave, kol neatiduosi jiems dovanos (dalies taškų). Prie Grinčo olos Grinčas kvatoja, ir iš dangaus krenta didelės raidės „CHA CHA CHA“: žiūrėk į šešėlius ant žemės, išsisuk nuo krentančių raidžių ir peršok nukritusias. Užburtame miške eglių lemputės sumirksi tam tikra tvarka: įsimink ją ir pašokdama po eglėmis paliesk lemputes ta pačia tvarka. Kas ratą seka ilgėja viena egle, o suklydus prasideda iš naujo. Atkartojus 5 eglių seką atsirakina kelias. Lygio gale Grinčas sumaišė šukes: tikra žiba, o netikra pavirsta anglimi ir palieka raštelį su užuomina apie tai, kas nutiko prieš 50 metų. Patarimas: po varvekliais nestovėk! Žibintai lygyje yra patikros taškai.

| Veiksmas | Klavišai |
|---|---|
| Bėgti | ← → arba A D |
| Šokti | ↑, W arba tarpas |
| Atsakyti sniego seniui | 1, 2, 3 (arba spustelėti atsakymą) |
| Duoti dovaną pingvinams | G (arba spustelėti mygtuką) |
| Paliesti eglės lemputę | pašokti po ja |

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
| 9 | Žalias rūkas | Iš plyšių paeiliui kyla žalias rūkas. Patekus į tirštą rūką veikėja nunešama į žaidimo pradžią (surinkti daiktai lieka). |
| 10 | Šviesos bijantys šikšnosparniai | Tamsioje oloje šikšnosparniai atstumia veikėją atgal. Prie įėjimo paimtas žibintas dega 9 s, ir jo šviesa juos nubaido. |
| 11 | Ledo kerai | Užkerėtos eglės, veikėjai praeinant, sustingsta į ledą ir į abi puses paleidžia ledo adatas, kurias reikia peršokti. |
| 12 | Sargas su mįsle | Sniego senis užtveria kelią ir užduoda klausimą apie Kalėdas. Teisingai atsakius pasitraukia, neteisingai atsakius veikėja grąžinama į pradžią. |
| 13 | Pikti pingvinai | Pingvinai čiuožia ir stumdo veikėją, kol ji neatiduoda dovanos: 30 % saldainiais surinktų taškų. |
| 14 | Grinčo juokas | Grinčas kvatoja iš olos, o iš dangaus krenta didelės raidės „CHA CHA CHA“. Krentanti raidė grąžina prie žibinto, nukritusi kurį laiką guli kaip kliūtis. Šešėliai rodo, kur raidės nukris. |
| 15 | Užburtos eglutės | Eglių lemputės sumirksi tam tikra tvarka, ir ją reikia atkartoti pašokant į lemputes. Kas ratą seka ilgėja viena egle, suklydus prasideda iš naujo. Atkartojus 5 eglių seką atsirakina kelias per mišką. |

Išsamiau: [docs/isdaigos.md](docs/isdaigos.md).
