import type { KignitName } from '../data/mezmurs';

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private metronomeTimer: number | null = null;
  private excerptTimers: number[] = [];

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
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(freq: number, durationSec = 0.6, gainValue = 0.16, type: OscillatorType = 'triangle') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  public playKeberoHit(accent: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (accent) {
      // Deep Duba bass drum membrane
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else {
      // Crisp Tik rim hit
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public startMetronome(
    bpm: number,
    beatsPerBar: number,
    onBeat?: (beatIndex: number) => void
  ) {
    this.stopMetronome();
    const intervalMs = Math.max(250, Math.round((60 / bpm) * 1000));
    let beat = 0;

    const tick = () => {
      const current = beat % beatsPerBar;
      this.playKeberoHit(current === 0);
      if (onBeat) onBeat(current);
      beat += 1;
    };

    tick();
    this.metronomeTimer = window.setInterval(tick, intervalMs);
  }

  public stopMetronome() {
    if (this.metronomeTimer !== null) {
      window.clearInterval(this.metronomeTimer);
      this.metronomeTimer = null;
    }
  }

  public startDrone(baseFreq = 220) {
    this.stopDrone();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.6);
    gain.connect(ctx.destination);
    this.droneGain = gain;

    const ratios = [1, 1.5, 2]; // Root, Fifth, Octave warm sanctuary drone
    this.droneOscs = ratios.map((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      osc.connect(gain);
      osc.start(now);
      return osc;
    });
  }

  public stopDrone() {
    const ctx = this.ctx;
    if (this.droneGain && ctx) {
      try {
        this.droneGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      } catch {
        // ignore
      }
    }
    for (const osc of this.droneOscs) {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    }
    this.droneOscs = [];
    this.droneGain = null;
  }

  public playKignitScale(kignit: KignitName, rootHz = 261.63) {
    const semitonesMap: Record<KignitName, number[]> = {
      'ትዝታ': [0, 2, 4, 7, 9, 12],
      'ባቲ': [0, 4, 5, 7, 11, 12],
      'አምባሰል': [0, 1, 5, 7, 8, 12],
      'አንቺሆዬ': [0, 1, 5, 6, 9, 12],
    };
    const steps = semitonesMap[kignit];
    steps.forEach((semi, index) => {
      const freq = rootHz * Math.pow(2, semi / 12);
      window.setTimeout(() => {
        this.playTone(freq, 0.45, 0.14, 'triangle');
      }, index * 320);
    });
  }

  public playSacredChimeExcerpt() {
    this.stopExcerptTimers();
    // Pentatonic Tizita sacred Begena-inspired intro motif for "መድኃኔዓለም የለም የሚሳነው"
    const notes = [
      { freq: 293.66, delay: 0, dur: 0.7 },
      { freq: 329.63, delay: 420, dur: 0.6 },
      { freq: 392.0, delay: 840, dur: 0.7 },
      { freq: 440.0, delay: 1320, dur: 0.9 },
      { freq: 392.0, delay: 2050, dur: 0.6 },
      { freq: 329.63, delay: 2500, dur: 0.6 },
      { freq: 293.66, delay: 2980, dur: 1.1 },
    ];
    for (const n of notes) {
      const id = window.setTimeout(() => {
        this.playTone(n.freq, n.dur, 0.11, 'sine');
      }, n.delay);
      this.excerptTimers.push(id);
    }
  }

  public stopExcerptTimers() {
    for (const id of this.excerptTimers) {
      window.clearTimeout(id);
    }
    this.excerptTimers = [];
  }
}

export const sacredAudio = new SacredAudioEngine();
