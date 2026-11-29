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
  const o = c.createOscillator();
  const g = c.createGain();

  o.type = "sawtooth";
  o.frequency.setValueAtTime(150, c.currentTime);
  o.frequency.linearRampToValueAtTime(85, c.currentTime + 1.4);

  g.gain.setValueAtTime(0.001, c.currentTime);
  g.gain.linearRampToValueAtTime(0.045, c.currentTime + 0.1);
  g.gain.setValueAtTime(0.045, c.currentTime + 1.1);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.5);

  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 1.5);
}
