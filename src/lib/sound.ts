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

  // Activación mecánica
  const clickOsc = c.createOscillator();
  const clickGain = c.createGain();

  clickOsc.type = "triangle";
  clickOsc.frequency.setValueAtTime(180, now);
  clickOsc.frequency.exponentialRampToValueAtTime(65, now + 0.09);

  clickGain.gain.setValueAtTime(0.001, now);
  clickGain.gain.linearRampToValueAtTime(0.12, now + 0.01);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  clickOsc.connect(clickGain).connect(c.destination);
  clickOsc.start(now);
  clickOsc.stop(now + 0.13);

  // Motor suave de impresión
  const motor = c.createOscillator();
  const motorGain = c.createGain();

  motor.type = "sawtooth";
  motor.frequency.setValueAtTime(95, now + 0.15);
  motor.frequency.linearRampToValueAtTime(72, now + 3.2);

  motorGain.gain.setValueAtTime(0.001, now + 0.15);
  motorGain.gain.linearRampToValueAtTime(0.025, now + 0.4);
  motorGain.gain.setValueAtTime(0.025, now + 2.7);
  motorGain.gain.exponentialRampToValueAtTime(0.001, now + 3.3);

  motor.connect(motorGain).connect(c.destination);
  motor.start(now + 0.15);
  motor.stop(now + 3.35);

  // Pequeño clic al terminar
  const finish = c.createOscillator();
  const finishGain = c.createGain();

  finish.type = "triangle";
  finish.frequency.setValueAtTime(130, now + 3.35);
  finish.frequency.exponentialRampToValueAtTime(55, now + 3.48);

  finishGain.gain.setValueAtTime(0.001, now + 3.35);
  finishGain.gain.linearRampToValueAtTime(0.08, now + 3.37);
  finishGain.gain.exponentialRampToValueAtTime(0.001, now + 3.5);

  finish.connect(finishGain).connect(c.destination);
  finish.start(now + 3.35);
  finish.stop(now + 3.51);
}
