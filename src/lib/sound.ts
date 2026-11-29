let ctx: AudioContext | null = null;

function ac(): AudioContext {
  if (!ctx) {
    const A =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    ctx = new A();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// Llamar desde un toque del usuario (botón COMENZAR)
export function unlockAudio() {
  ac();
}

export function playTick() {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.value = 880;
  g.gain.setValueAtTime(0.15, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.12);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.13);
}

function click(delay: number) {
  const c = ac();
  const len = Math.floor(c.sampleRate * 0.1);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++)
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const s = c.createBufferSource();
  s.buffer = buf;
  const g = c.createGain();
  g.gain.value = 0.9;
  s.connect(g).connect(c.destination);
  s.start(c.currentTime + delay);
}

// Obturador sintético (doble clic). Si quieres un MP3 real, ponlo en public/sounds y reemplaza esto.
export function playShutter() {
  click(0);
  click(0.11);
}

export function playPrint() {
  const c = ac();
  const now = c.currentTime;

  const playNote = (
    frequency: number,
    start: number,
    duration: number,
    volume: number,
    type: OscillatorType = "sine",
  ) => {
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now + start);

    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.linearRampToValueAtTime(volume, now + start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

    osc.connect(gain).connect(c.destination);
    osc.start(now + start);
    osc.stop(now + start + duration);
  };

  // Destello inicial
  playNote(1046.5, 0, 0.35, 0.09, "sine");

  // Brillo suave
  playNote(1568, 0.18, 0.55, 0.045, "sine");

  // Nota final delicada
  playNote(784, 3.1, 0.65, 0.055, "sine");
}
