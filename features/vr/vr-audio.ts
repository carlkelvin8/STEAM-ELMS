/**
 * Lightweight zero-dependency Web Audio API spatial synth for the VR Studio.
 * Generates an immersive ambient drone per environment plus crisp sci-fi interaction chimes.
 */

class VrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private running = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  startAmbient(baseHz = 65.41) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopAmbient();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);
    filter.Q.setValueAtTime(2.5, ctx.currentTime);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(baseHz, ctx.currentTime);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(baseHz * 1.502, ctx.currentTime); // warm fifth detune

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    oscA.start();
    oscB.start();

    this.masterGain = master;
    this.filter = filter;
    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.running = true;
  }

  updateAmbientFrequency(baseHz: number) {
    if (!this.running || !this.ctx || !this.droneOscA || !this.droneOscB) return;
    const now = this.ctx.currentTime;
    this.droneOscA.frequency.exponentialRampToValueAtTime(Math.max(30, baseHz), now + 0.6);
    this.droneOscB.frequency.exponentialRampToValueAtTime(Math.max(45, baseHz * 1.502), now + 0.6);
  }

  stopAmbient() {
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.25);
      } catch {
        // ignore
      }
    }
    const oscA = this.droneOscA;
    const oscB = this.droneOscB;
    setTimeout(() => {
      try {
        oscA?.stop();
        oscB?.stop();
        oscA?.disconnect();
        oscB?.disconnect();
      } catch {
        // ignore
      }
    }, 280);
    this.droneOscA = null;
    this.droneOscB = null;
    this.filter = null;
    this.masterGain = null;
    this.running = false;
  }

  playChime(kind: 'place' | 'select' | 'teleport' | 'chime' | 'burst' = 'chime') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'teleport'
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
      osc.type = kind === 'teleport' ? 'sine' : 'triangle';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }
}

export const vrAudio = new VrAudioEngine();
