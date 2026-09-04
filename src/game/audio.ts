type Bus = {
  ctx: AudioContext;
  master: GainNode;
  sfx: GainNode;
};

let bus: Bus | null = null;
let muted = false;

export function setMuted(v: boolean) {
  muted = v;
  try {
    if (bus) bus.master.gain.setTargetAtTime(v ? 0 : 1, bus.ctx.currentTime, 0.02);
  } catch {
    /* ignore */
  }
}

export function unlockAudio() {
  try {
    if (!bus) {
      const AudioCtx =
        window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx({ latencyHint: "interactive" });
      const master = ctx.createGain();
      const sfxNode = ctx.createGain();
      sfxNode.gain.value = 0.7;
      sfxNode.connect(master);
      master.connect(ctx.destination);
      master.gain.value = muted ? 0 : 1;
      bus = { ctx, master, sfx: sfxNode };
    }
    if (bus.ctx.state === "suspended") void bus.ctx.resume();
  } catch {
    bus = null;
  }
}

export function tap() {
  try {
    unlockAudio();
    sfx.ui();
  } catch {
    /* clicks must never die on audio */
  }
}

function envGain(duration: number, peak: number) {
  if (!bus) return null;
  const g = bus.ctx.createGain();
  const t = bus.ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  g.connect(bus.sfx);
  return g;
}

function tone(freq: number, type: OscillatorType, duration: number, peak: number) {
  if (!bus) return;
  const g = envGain(duration, peak);
  if (!g) return;
  const o = bus.ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  o.start();
  o.stop(bus.ctx.currentTime + duration);
}

function noise(duration: number, peak: number, lpf: number) {
  if (!bus) return;
  const n = bus.ctx.sampleRate * duration;
  const buffer = bus.ctx.createBuffer(1, n, bus.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = bus.ctx.createBufferSource();
  src.buffer = buffer;
  const f = bus.ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lpf;
  const g = envGain(duration, peak);
  if (!g) return;
  src.connect(f);
  f.connect(g);
  src.start();
}

function safe(fn: () => void) {
  try {
    if (!bus) unlockAudio();
    fn();
  } catch {
    /* ignore */
  }
}

export const sfx = {
  ui() {
    safe(() => tone(520, "triangle", 0.07, 0.08));
  },
  click() {
    safe(() => tone(880, "square", 0.04, 0.05));
  },
  whoosh() {
    safe(() => {
      noise(0.18, 0.2, 900);
      tone(180, "sine", 0.16, 0.06);
    });
  },
  impact(quality: number) {
    safe(() => {
      noise(0.09, 0.12 + quality * 0.12, 1800);
      tone(90 + quality * 40, "sine", 0.14, 0.18);
      if (quality > 0.85) tone(420, "triangle", 0.08, 0.07);
    });
  },
  putt() {
    safe(() => {
      tone(220, "sine", 0.08, 0.1);
      noise(0.05, 0.06, 600);
    });
  },
  land() {
    safe(() => {
      noise(0.08, 0.1, 700);
      tone(70, "sine", 0.1, 0.08);
    });
  },
  splash() {
    safe(() => {
      noise(0.28, 0.2, 1200);
      tone(160, "sine", 0.2, 0.07);
    });
  },
  sand() {
    safe(() => noise(0.2, 0.16, 2200));
  },
  cup() {
    safe(() => {
      tone(980, "sine", 0.12, 0.1);
      tone(1320, "triangle", 0.16, 0.08);
    });
  },
  pins() {
    safe(() => {
      noise(0.24, 0.24, 2600);
      tone(190, "square", 0.09, 0.07);
      tone(440, "triangle", 0.11, 0.05);
    });
  },
  crowd() {
    safe(() => {
      noise(0.45, 0.1, 500);
      tone(200, "sine", 0.3, 0.04);
    });
  },
  bad() {
    safe(() => tone(140, "sawtooth", 0.18, 0.07));
  },
};
