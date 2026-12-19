/**
 * Zero-dependency Web Audio synthesizer for subtle, joyful gameplay feedback.
 * Gracefully no-ops if Web Audio isn't supported or sound is disabled.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Pitch rises smoothly as the player's guess gets closer (heat in [0, 1]). */
export function playGuessSound(heat: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const clamped = Math.max(0, Math.min(1, heat));
  const freq = 260 + clamped * 380;
  playTone(ctx, freq, 0, 0.16, 'triangle', 0.085);
}

export function playHintSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 520, 0, 0.09, 'sine', 0.06);
  playTone(ctx, 660, 0.06, 0.12, 'sine', 0.05);
}

export function playWinSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((n, idx) => {
    playTone(ctx, n, idx * 0.085, 0.34, 'triangle', 0.09);
  });
}

export function playLoseSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 311.13, 0, 0.22, 'sine', 0.07);
  playTone(ctx, 246.94, 0.16, 0.34, 'sine', 0.07);
}
