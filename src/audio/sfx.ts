/**
 * Paprasti garso efektai, sugeneruoti Web Audio API (be garso failų).
 * Naršyklė leidžia groti garsą tik po pirmo klavišo paspaudimo, todėl
 * iki tol efektai tiesiog negrojami.
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface Tone {
  freq: number;
  /** Pradžia sekundėmis nuo dabar. */
  at?: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
  /** Galutinis dažnis (slydimui aukštyn ar žemyn). */
  to?: number;
}

function play(tones: Tone[]): void {
  const a = audio();
  if (!a) return;
  const now = a.currentTime;
  for (const t of tones) {
    const start = now + (t.at ?? 0);
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = t.type ?? 'sine';
    osc.frequency.setValueAtTime(t.freq, start);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(t.vol ?? 0.15, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
    osc.connect(gain).connect(a.destination);
    osc.start(start);
    osc.stop(start + t.dur + 0.02);
  }
}

/** Trumpas triukšmo pliūpsnis (traškėjimas, pliūkštelėjimas). */
function noise(dur: number, vol: number, filterFreq: number, at = 0): void {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = a.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(a.currentTime + at);
}

let wind: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

export const sfx = {
  /** Pūgos vėjas: ūžiantis triukšmas, kuris kartojasi, kol pūga nenurimsta. */
  windStart(): void {
    const a = audio();
    if (!a || wind) return;
    const len = a.sampleRate * 2;
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = a.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.8;
    // Vėjas kaukia: filtro dažnis lėtai banguoja.
    const lfo = a.createOscillator();
    const lfoGain = a.createGain();
    lfo.frequency.value = 0.3;
    lfoGain.gain.value = 250;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.0001, a.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, a.currentTime + 1.2);
    src.connect(filter).connect(gain).connect(a.destination);
    src.start();
    src.onended = () => lfo.stop();
    wind = { src, gain };
  },
  windStop(): void {
    const a = audio();
    if (!a || !wind) return;
    const w = wind;
    wind = null;
    w.gain.gain.cancelScheduledValues(a.currentTime);
    w.gain.gain.setValueAtTime(Math.max(0.0001, w.gain.gain.value), a.currentTime);
    w.gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 1.5);
    w.src.stop(a.currentTime + 1.6);
  },
  /** Grinčas pučia pūgą. */
  grinchBlow(): void {
    noise(1.2, 0.3, 1200);
    play([{ freq: 300, dur: 0.9, type: 'sawtooth', vol: 0.04, to: 140 }]);
  },
  /** Iš sniego išauga kauburys: duslus pūkštelėjimas. */
  mound(): void {
    noise(0.25, 0.25, 350);
    play([{ freq: 140, dur: 0.2, vol: 0.08, to: 70 }]);
  },
  /** Rakto dalis paimta: varpelio dzingtelėjimas. */
  keyPart(): void {
    play([
      { freq: 1318, dur: 0.25, type: 'triangle', vol: 0.12 },
      { freq: 1760, at: 0.08, dur: 0.35, type: 'triangle', vol: 0.1 },
    ]);
  },
  /** Raktas sudėtas: trijų natų arpedžio. */
  keyComplete(): void {
    play([
      { freq: 784, dur: 0.2, type: 'triangle' },
      { freq: 988, at: 0.12, dur: 0.2, type: 'triangle' },
      { freq: 1175, at: 0.24, dur: 0.2, type: 'triangle' },
      { freq: 1568, at: 0.36, dur: 0.5, type: 'triangle' },
    ]);
  },
  /** Užrakinti vartai: žemas bilstelėjimas. */
  locked(): void {
    play([
      { freq: 160, dur: 0.12, type: 'square', vol: 0.08 },
      { freq: 120, at: 0.1, dur: 0.18, type: 'square', vol: 0.08 },
    ]);
  },
  /** Vartai girgždėdami kyla aukštyn. */
  gateOpen(): void {
    play([{ freq: 90, dur: 1.2, type: 'sawtooth', vol: 0.05, to: 180 }]);
    noise(1.0, 0.05, 600);
  },
  /** Ledas įskyla. */
  iceCrack(): void {
    noise(0.08, 0.25, 4000);
    play([{ freq: 2400, dur: 0.06, type: 'square', vol: 0.04, to: 900 }]);
  },
  /** Grinčo žingsnis per ledą. */
  footstep(): void {
    play([{ freq: 220, dur: 0.07, type: 'triangle', vol: 0.06, to: 140 }]);
  },
  /** Įkritimas į vandenį. */
  splash(): void {
    noise(0.5, 0.35, 900);
    play([{ freq: 400, dur: 0.3, vol: 0.08, to: 120 }]);
  },
  /** Netikra šukė pavirsta anglimi. */
  fakeShard(): void {
    play([
      { freq: 660, dur: 0.15, type: 'triangle', vol: 0.1, to: 440 },
      { freq: 330, at: 0.12, dur: 0.4, type: 'sawtooth', vol: 0.06, to: 110 },
    ]);
    noise(0.3, 0.12, 700, 0.1);
  },
  /** Tikra šukė: šviesus skambesys. */
  shard(): void {
    play([523, 659, 784, 1047, 1319].map((f, i) => ({ freq: f, at: i * 0.09, dur: 0.6, type: 'triangle' as const, vol: 0.1 })));
  },
  /** Grinčo burtai neša į pradžią: kylantis stebuklingas švilpesys. */
  teleport(): void {
    play([
      { freq: 300, dur: 0.6, type: 'sine', vol: 0.12, to: 1400 },
      { freq: 450, at: 0.1, dur: 0.5, type: 'triangle', vol: 0.08, to: 1800 },
    ]);
    noise(0.5, 0.1, 2500);
  },
  /** Žalias rūkas sutirštėja: šnypštimas. */
  fogHiss(): void {
    noise(0.7, 0.12, 1800);
  },
  /** Grinčo kikenimas: trys trumpi kreivi garsai. */
  grinchLaugh(): void {
    play([0, 0.14, 0.28].map((at, i) => ({ freq: 420 - i * 40, at, dur: 0.11, type: 'square' as const, vol: 0.05, to: 300 - i * 30 })));
  },
  /** Žibintas įžiebiamas: šiltas dzingtelėjimas ir liepsnos šnypštelėjimas. */
  lanternLight(): void {
    noise(0.25, 0.12, 3000);
    play([
      { freq: 880, dur: 0.3, type: 'triangle', vol: 0.1 },
      { freq: 1320, at: 0.1, dur: 0.4, type: 'triangle', vol: 0.08 },
    ]);
  },
  /** Žibintas užgęsta: krentantis tonas. */
  lanternOut(): void {
    noise(0.3, 0.1, 900);
    play([{ freq: 600, dur: 0.6, type: 'sine', vol: 0.1, to: 150 }]);
  },
  /** Šikšnosparnis puola: aukštas cypimas ir sparnų plasnojimas. */
  batScreech(): void {
    play([
      { freq: 2600, dur: 0.08, type: 'square', vol: 0.04, to: 3400 },
      { freq: 2900, at: 0.1, dur: 0.08, type: 'square', vol: 0.04, to: 3600 },
    ]);
    for (let i = 0; i < 4; i++) noise(0.04, 0.15, 1500, i * 0.06);
  },
  /** Išsigandęs šikšnosparnis nuskrenda. */
  batFlee(): void {
    play([{ freq: 3200, dur: 0.12, type: 'sine', vol: 0.05, to: 4200 }]);
    for (let i = 0; i < 6; i++) noise(0.03, 0.1, 1500, i * 0.07);
  },
  /** Eglė stingsta į ledą: kylantis krištolinis skambesys. */
  freeze(): void {
    play([1200, 1500, 1800, 2400].map((f, i) => ({ freq: f, at: i * 0.12, dur: 0.25, type: 'sine' as const, vol: 0.06 })));
  },
  /** Ledo adatos išlekia: švilpesys. */
  needles(): void {
    noise(0.15, 0.2, 5000);
    play([{ freq: 2000, dur: 0.3, type: 'triangle', vol: 0.06, to: 800 }]);
  },
  /** Adata pataikė. */
  needleHit(): void {
    noise(0.12, 0.3, 4000);
    play([{ freq: 900, dur: 0.2, type: 'square', vol: 0.06, to: 300 }]);
  },
  /** Sniego senis užduoda klausimą: du klausiami tonai. */
  riddle(): void {
    play([
      { freq: 523, dur: 0.18, type: 'triangle', vol: 0.1 },
      { freq: 698, at: 0.18, dur: 0.3, type: 'triangle', vol: 0.1 },
    ]);
  },
  /** Teisingas atsakymas: linksmi varpeliai. */
  correct(): void {
    play([784, 988, 1175, 1568, 1175, 1568].map((f, i) => ({ freq: f, at: i * 0.08, dur: 0.3, type: 'triangle' as const, vol: 0.09 })));
  },
  /** Neteisingas atsakymas: žemyn krentantis „bū-bū“. */
  wrong(): void {
    play([
      { freq: 330, dur: 0.25, type: 'square', vol: 0.06, to: 300 },
      { freq: 260, at: 0.25, dur: 0.45, type: 'square', vol: 0.06, to: 180 },
    ]);
  },
  /** Saldainis paimtas: trumpas „dzin“. */
  candy(): void {
    play([
      { freq: 1568, dur: 0.12, type: 'triangle', vol: 0.08 },
      { freq: 2093, at: 0.06, dur: 0.15, type: 'triangle', vol: 0.06 },
    ]);
  },
  /** Pingvinai supyko: piktas kvarksėjimas. */
  penguinAngry(): void {
    for (let i = 0; i < 3; i++) play([{ freq: 520, at: i * 0.16, dur: 0.12, type: 'sawtooth', vol: 0.05, to: 380 }]);
  },
  /** Pingvinas stumteli: minkštas „bumpt“ ir kvarktelėjimas. */
  penguinBump(): void {
    play([
      { freq: 180, dur: 0.12, vol: 0.12, to: 90 },
      { freq: 600, at: 0.08, dur: 0.12, type: 'sawtooth', vol: 0.05, to: 450 },
    ]);
  },
  /** Dovana įteikta: linksma melodija. */
  gift(): void {
    play([659, 659, 659, 659, 659, 659, 659, 784, 523, 587, 659].map((f, i) => ({ freq: f, at: [0, 0.15, 0.3, 0.5, 0.65, 0.8, 1.0, 1.15, 1.3, 1.45, 1.6][i], dur: 0.14, type: 'triangle' as const, vol: 0.08 })));
  },
  /** 14 trukdis: garsus Grinčo kvatojimas iš olos „CHA CHA CHA“ (aidi oloje). */
  bigLaugh(): void {
    for (let w = 0; w < 3; w++) {
      const at = w * 0.32;
      play([
        { freq: 330 - w * 30, at, dur: 0.22, type: 'sawtooth', vol: 0.09, to: 200 - w * 20 },
        { freq: 495 - w * 45, at, dur: 0.2, type: 'square', vol: 0.04, to: 300 - w * 30 },
        // Aidas oloje.
        { freq: 330 - w * 30, at: at + 0.12, dur: 0.22, type: 'sawtooth', vol: 0.03, to: 200 - w * 20 },
      ]);
      noise(0.06, 0.08, 1500, at);
    }
  },
  /** Didelė raidė nukrenta ant žemės: duslus „bumbt“. */
  letterThud(): void {
    noise(0.15, 0.18, 600);
    play([{ freq: 120, dur: 0.18, vol: 0.14, to: 60 }]);
  },
  /** Raidė pataikė veikėjai. */
  letterHit(): void {
    noise(0.2, 0.25, 1200);
    play([{ freq: 500, dur: 0.3, type: 'square', vol: 0.06, to: 160 }]);
  },
  /** 15 trukdis: kiekvienos eglės lemputė turi savo natą (do, mi, sol, la, aukštasis do). */
  firNote(i: number): void {
    const f = [523, 659, 784, 880, 1047][i % 5];
    play([
      { freq: f, dur: 0.4, type: 'triangle', vol: 0.12 },
      { freq: f * 2, dur: 0.25, type: 'sine', vol: 0.04 },
    ]);
  },
};
