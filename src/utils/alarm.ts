let audioContext: AudioContext | null = null;
let isPlaying = false;
let stopTimeout: ReturnType<typeof setTimeout> | null = null;

function getContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

export function ensureAudioReady(): void {
  const ctx = getContext();
  if (ctx.state === "suspended") {
    ctx.resume();
  }
}

function playBell(ctx: AudioContext, startTime: number): void {
  const fundamental = 880;
  const harmonics = [1, 1.5, 2, 2.5, 3];
  const gains = [0.4, 0.2, 0.15, 0.08, 0.05];

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.6, startTime);
  masterGain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.2);
  masterGain.connect(ctx.destination);

  harmonics.forEach((harmonic, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(fundamental * harmonic, startTime);
    osc.frequency.exponentialRampToValueAtTime(
      fundamental * harmonic * 0.98,
      startTime + 1.0
    );

    gain.gain.setValueAtTime(gains[i], startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.0);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(startTime);
    osc.stop(startTime + 1.2);
  });
}

export function playAlarm(): void {
  if (isPlaying) return;
  isPlaying = true;

  const ctx = getContext();
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const now = ctx.currentTime;

  // 3 rounds of 3 bells with increasing urgency
  const delays = [
    0, 0.35, 0.7,       // round 1
    1.4, 1.7, 2.0,      // round 2 (slightly faster)
    2.6, 2.85, 3.1,     // round 3 (fastest)
  ];

  delays.forEach((delay) => {
    playBell(ctx, now + delay);
  });

  // Auto-stop after the sequence ends
  stopTimeout = setTimeout(() => {
    isPlaying = false;
  }, 4500);
}

export function stopAlarm(): void {
  isPlaying = false;
  if (stopTimeout) {
    clearTimeout(stopTimeout);
    stopTimeout = null;
  }
}
