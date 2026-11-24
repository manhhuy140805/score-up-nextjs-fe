/**
 * Synthesizes delightful, lightweight sound effects for learning via Web Audio API.
 * Zero external audio files required, zero latency, 100% offline compatible.
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a bell-like musical tone with fundamental and shimmer overtone.
 */
function playBellNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number
): void {
  // 1. Primary fundamental tone (warm sine)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);

  // 2. High sparkle chime overtone (bell harmonic for brilliance & vividness)
  const overtoneOsc = ctx.createOscillator();
  const overtoneGain = ctx.createGain();
  overtoneOsc.type = "sine";
  overtoneOsc.frequency.setValueAtTime(freq * 2.0, startTime);

  overtoneGain.gain.setValueAtTime(0, startTime);
  overtoneGain.gain.linearRampToValueAtTime(volume * 0.35, startTime + 0.01);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.6);

  overtoneOsc.connect(overtoneGain);
  overtoneGain.connect(ctx.destination);
  overtoneOsc.start(startTime);
  overtoneOsc.stop(startTime + duration * 0.6);
}

/**
 * Plays a joyous, vivid, ascending victory chime on correct answer.
 * Uses a celebratory 4-note major arpeggio (C5 -> E5 -> G5 -> C6) with celestial sparkle resonance,
 * evoking a genuine sense of achievement and delight.
 */
export function playCorrectSound(volume: number = 0.28): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Fast, joyous 4-note ascending celebration arpeggio (C5 -> E5 -> G5 -> C6)
    // Note 1: C5 (523.25 Hz)
    playBellNote(ctx, 523.25, now, 0.22, volume * 0.85);

    // Note 2: E5 (659.25 Hz) - 70ms later
    playBellNote(ctx, 659.25, now + 0.07, 0.24, volume * 0.9);

    // Note 3: G5 (783.99 Hz) - 140ms later
    playBellNote(ctx, 783.99, now + 0.14, 0.28, volume * 0.95);

    // Note 4: Triumphant C6 bell peak (1046.50 Hz) - 210ms later, lingering resonance
    playBellNote(ctx, 1046.50, now + 0.21, 0.45, volume * 1.15);

    // Final sparkle ping: C7 (2093.00 Hz) - celestial sparkle on the peak!
    const sparkleOsc = ctx.createOscillator();
    const sparkleGain = ctx.createGain();
    sparkleOsc.type = "triangle";
    sparkleOsc.frequency.setValueAtTime(2093, now + 0.22);
    sparkleGain.gain.setValueAtTime(0, now + 0.22);
    sparkleGain.gain.linearRampToValueAtTime(volume * 0.25, now + 0.24);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    sparkleOsc.connect(sparkleGain);
    sparkleGain.connect(ctx.destination);
    sparkleOsc.start(now + 0.22);
    sparkleOsc.stop(now + 0.45);
  } catch {
    // Graceful fallback if Web Audio is blocked
  }
}

/**
 * Plays a gentle, subtle descending tone on incorrect answer (not jarring).
 */
export function playIncorrectSound(volume: number = 0.2): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Tone 1: Eb4 (311.13 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(311.13, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // Tone 2: Bb3 (233.08 Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(233.08, now + 0.08);
    gain2.gain.setValueAtTime(0, now + 0.08);
    gain2.gain.linearRampToValueAtTime(volume * 0.9, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.28);
  } catch {
    // Graceful fallback if Web Audio is blocked
  }
}

/**
 * Plays a triumphant, uplifting celebration fanfare upon completing a learning round.
 * Uses a celebratory major chord progression with shimmering resonance,
 * delivering an immediate burst of satisfaction and accomplishment.
 */
export function playRoundCompleteSound(volume: number = 0.3): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Chord 1 (Lift-off): C5 (523.25 Hz) + G5 (783.99 Hz)
    playBellNote(ctx, 523.25, now, 0.28, volume * 0.7);
    playBellNote(ctx, 783.99, now + 0.02, 0.28, volume * 0.7);

    // Chord 2 (Ascent): E5 (659.25 Hz) + C6 (1046.50 Hz) - 120ms later
    playBellNote(ctx, 659.25, now + 0.12, 0.32, volume * 0.85);
    playBellNote(ctx, 1046.50, now + 0.14, 0.35, volume * 0.9);

    // Chord 3 (Grand Triumphant Resolution): G5 + C6 + E6 (1318.51 Hz) - 260ms later
    playBellNote(ctx, 783.99, now + 0.26, 0.55, volume * 0.85);
    playBellNote(ctx, 1046.50, now + 0.26, 0.65, volume * 1.0);
    playBellNote(ctx, 1318.51, now + 0.28, 0.75, volume * 1.15);

    // Celestial Sparkle ping: C7 (2093.00 Hz)
    const sparkleOsc = ctx.createOscillator();
    const sparkleGain = ctx.createGain();
    sparkleOsc.type = "sine";
    sparkleOsc.frequency.setValueAtTime(2093, now + 0.3);
    sparkleGain.gain.setValueAtTime(0, now + 0.3);
    sparkleGain.gain.linearRampToValueAtTime(volume * 0.3, now + 0.32);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    sparkleOsc.connect(sparkleGain);
    sparkleGain.connect(ctx.destination);
    sparkleOsc.start(now + 0.3);
    sparkleOsc.stop(now + 0.65);
  } catch {
    // Graceful fallback if Web Audio is blocked
  }
}

/**
 * Plays a grand, triumphant victory fanfare upon completing the entire study set (100% mastery).
 * Synthesizes a glorious multi-note progression with celebratory major chords, warm bell resonance,
 * and sparkling harmonic overtones.
 */
export function playModuleCompleteSound(volume: number = 0.35): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Step 1: Opening triumphant arpeggio: C5 (523.25 Hz) -> E5 (659.25 Hz) -> G5 (783.99 Hz)
    playBellNote(ctx, 523.25, now, 0.25, volume * 0.7);
    playBellNote(ctx, 659.25, now + 0.08, 0.25, volume * 0.8);
    playBellNote(ctx, 783.99, now + 0.16, 0.3, volume * 0.9);

    // Step 2: Flourish peak: C6 (1046.50 Hz)
    playBellNote(ctx, 1046.50, now + 0.24, 0.35, volume * 1.0);

    // Step 3: Grand sustained celebration chord (C major full resolution)
    playBellNote(ctx, 783.99, now + 0.4, 0.9, volume * 0.75);
    playBellNote(ctx, 1046.50, now + 0.4, 1.0, volume * 0.9);
    playBellNote(ctx, 1318.51, now + 0.42, 1.1, volume * 1.0);
    playBellNote(ctx, 1567.98, now + 0.44, 1.2, volume * 0.8);

    // Step 4: Celestial sparkle chime trail
    [2093.0, 2637.02, 3135.96].forEach((freq, idx) => {
      const sparkleOsc = ctx.createOscillator();
      const sparkleGain = ctx.createGain();
      const sparkleTime = now + 0.48 + idx * 0.09;
      sparkleOsc.type = "sine";
      sparkleOsc.frequency.setValueAtTime(freq, sparkleTime);
      sparkleGain.gain.setValueAtTime(0, sparkleTime);
      sparkleGain.gain.linearRampToValueAtTime(volume * 0.25, sparkleTime + 0.02);
      sparkleGain.gain.exponentialRampToValueAtTime(0.0001, sparkleTime + 0.5);
      sparkleOsc.connect(sparkleGain);
      sparkleGain.connect(ctx.destination);
      sparkleOsc.start(sparkleTime);
      sparkleOsc.stop(sparkleTime + 0.5);
    });
  } catch {
    // Graceful fallback if Web Audio is blocked
  }
}

/**
 * Plays an exhilarating, fiery celebration sound when reaching streak milestones (5, 10, 15).
 */
export function playStreakMilestoneSound(streak: number, volume: number = 0.35): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    if (streak >= 15) {
      // Supercharged explosive cosmic fanfare
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        playBellNote(ctx, freq, now + idx * 0.06, 0.4, volume * (0.8 + idx * 0.05));
      });
      // Shimmer explosion
      [2093.0, 2637.02, 3135.96, 4186.01].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + 0.35 + idx * 0.06;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume * 0.25, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    } else if (streak >= 10) {
      // Triumphant fiery rocket launch
      const notes = [440.0, 554.37, 659.25, 880.0, 1108.73];
      notes.forEach((freq, idx) => {
        playBellNote(ctx, freq, now + idx * 0.07, 0.35, volume * (0.8 + idx * 0.06));
      });
      playBellNote(ctx, 1318.51, now + 0.38, 0.6, volume * 1.1);
    } else {
      // Streak 5: Crisp, exciting fire ignition arpeggio
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playBellNote(ctx, freq, now + idx * 0.07, 0.3, volume * (0.75 + idx * 0.08));
      });
    }
  } catch {
    // Graceful fallback
  }
}

