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

export const sfx = {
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
};
