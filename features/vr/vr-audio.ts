/**
 * Max-level zero-dependency Web Audio API spatial synth for the VR Creator Studio.
 * Generates environment-matched ambient pads, sci-fi FX, quiz fanfares, and custom musical synth notes.
 */

class VrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private running = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startAmbient(baseHz = 65.41) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopAmbient();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.075, ctx.currentTime + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
    filter.Q.setValueAtTime(2.8, ctx.currentTime);

    // Subtle slow LFO modulating filter cutoff for breathing cinematic atmosphere
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.18, ctx.currentTime);
    lfoGain.gain.setValueAtTime(110, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(baseHz, ctx.currentTime);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(baseHz * 1.502, ctx.currentTime);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    oscA.start();
    oscB.start();
    lfo.start();

    this.masterGain = master;
    this.filter = filter;
    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.lfoOsc = lfo;
    this.lfoGain = lfoGain;
    this.running = true;
  }

  stopAmbient() {
    const master = this.masterGain;
    const filter = this.filter;
    const lfoGain = this.lfoGain;
    if (master && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // ignore
      }
    }
    const oscA = this.droneOscA;
    const oscB = this.droneOscB;
    const lfo = this.lfoOsc;
    setTimeout(() => {
      try {
        oscA?.stop();
        oscB?.stop();
        lfo?.stop();
        oscA?.disconnect();
        oscB?.disconnect();
        lfo?.disconnect();
        lfoGain?.disconnect();
        filter?.disconnect();
        master?.disconnect();
      } catch {
        // ignore
      }
    }, 280);
    this.droneOscA = null;
    this.droneOscB = null;
    this.lfoOsc = null;
    this.lfoGain = null;
    this.filter = null;
    this.masterGain = null;
    this.running = false;
  }

  playSynthNote(freqHz = 440) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);
    sub.frequency.setValueAtTime(freqHz * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    osc.connect(gain);
    sub.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.68);
    sub.stop(now + 0.68);
  }

  playChime(
    kind: 'place' | 'select' | 'teleport' | 'chime' | 'burst' | 'victory' | 'error' = 'chime'
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'victory'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'error'
          ? [220, 185]
          : kind === 'teleport'
            ? [261.63, 392.0, 523.25, 783.99]
            : kind === 'burst'
              ? [440, 554.37, 659.25]
              : kind === 'place'
                ? [329.63, 493.88]
                : kind === 'select'
                  ? [587.33]
                  : [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'error' ? 'sawtooth' : kind === 'teleport' || kind === 'victory' ? 'sine' : 'triangle';
      const start = now + idx * (kind === 'victory' ? 0.08 : 0.055);
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.095, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }
}

export const vrAudio = new VrAudioEngine();
