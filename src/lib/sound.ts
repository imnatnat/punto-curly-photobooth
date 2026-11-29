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

// Call this from a user interaction (COMENZAR button)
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

export function playStart() {
  const c = ac();

  const notes = [
    { frequency: 659.25, time: 0, duration: 0.22 },
    { frequency: 783.99, time: 0.13, duration: 0.25 },
    { frequency: 1046.5, time: 0.26, duration: 0.4 },
    { frequency: 1318.51, time: 0.38, duration: 0.45 },
  ];

  notes.forEach(({ frequency, time, duration }) => {
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = "sine";
    osc.frequency.value = frequency;

    gain.gain.setValueAtTime(0.001, c.currentTime + time);
    gain.gain.linearRampToValueAtTime(0.09, c.currentTime + time + 0.025);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      c.currentTime + time + duration,
    );

    osc.connect(gain);
    gain.connect(c.destination);

    osc.start(c.currentTime + time);
    osc.stop(c.currentTime + time + duration);
  });
}

function click(delay: number) {
  const c = ac();
  const len = Math.floor(c.sampleRate * 0.1);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);

  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }

  const s = c.createBufferSource();
  s.buffer = buf;

  const g = c.createGain();
  g.gain.value = 0.9;

  s.connect(g).connect(c.destination);
  s.start(c.currentTime + delay);
}

// Synthetic double-click shutter
export function playShutter() {
  click(0);
  click(0.11);
}

// Real audio file for the printing sound
export function playPrint() {
  const audio = new Audio("/sounds/polaroid-shutter.mp3");

  audio.volume = 0.75;

  void audio.play().catch((error) => {
    console.error("Could not play printing sound:", error);
  });
}
