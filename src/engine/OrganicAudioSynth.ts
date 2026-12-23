/**
 * OrganicAudioSynth.ts
 * Procedural Web Audio API synthesizer for MicroCraft.
 * Generates 100% organic, procedural audio:
 * - Cytoplasmic binaural hum & rhythmic cellular pulse
 * - Squishy membrane elasticity & collision audio
 * - Enzymatic ATP Synthase crystalline bell chimes
 * - Deep phagocytosis suction pops
 * - Catastrophic viral lysis explosions
 * - Crisp tactile nucleotide / codon clicks
 * - Celebratory mitotic division chords
 */

class OrganicAudioSynth {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private ambientGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private heartbeatOsc: OscillatorNode | null = null;
  private pulseLFO: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private isAmbientRunning: boolean = false;
  private lifecycleBound: boolean = false;

  constructor() {
    // AudioContext will be initialized on first user interaction
    this.bindLifecycleHandlers();
  }

  private bindLifecycleHandlers(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;
    const handleBackground = () => {
      this.suspend();
    };
    const handleForeground = () => {
      if (!document.hidden && !this.isMuted && this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        handleBackground();
      } else {
        handleForeground();
      }
    });
    window.addEventListener('pagehide', handleBackground);
    window.addEventListener('blur', handleBackground);
  }

  public suspend(): void {
    this.stopAmbientHum();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private initContext(): AudioContext | null {
    if (typeof document !== 'undefined' && document.hidden) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.45, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.stopAmbientHum();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.45, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Keeps idle lab silent (avoids 42-57 Hz speaker buzz/rattle on mobile devices).
   */
  public startAmbientHum(): void {
    // Intentionally silent when idle; crisp tactile action SFX remain active.
    return;
  }

  public stopAmbientHum(): void {
    if (!this.isAmbientRunning) return;
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.heartbeatOsc?.stop();
      this.pulseLFO?.stop();
      this.droneOsc1?.disconnect();
      this.droneOsc2?.disconnect();
      this.heartbeatOsc?.disconnect();
      this.pulseLFO?.disconnect();
      this.ambientGain?.disconnect();
    } catch {
      // Audio cleanup fallback
    }
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.heartbeatOsc = null;
    this.pulseLFO = null;
    this.ambientGain = null;
    this.isAmbientRunning = false;
  }

  /**
   * Squishy membrane stretch / deformation sound
   */
  public playMembraneStretch(intensity: number = 0.5): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    const baseFreq = 110 + intensity * 180;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, baseFreq * 0.4), t + 0.18);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, t);
    filter.Q.setValueAtTime(3.5, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.25 * Math.min(1, intensity), t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.23);
  }

  /**
   * High-frequency enzymatic chime for ATP phosphorylation
   */
  public playAtpChime(pitchMultiplier: number = 1.0): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const freqs = [1046.5, 1318.5, 1567.98, 2093.0]; // C6, E6, G6, C7 crystal chord
    const selectedFreq = freqs[Math.floor(Math.random() * freqs.length)] * pitchMultiplier;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(selectedFreq, t);
    osc.frequency.exponentialRampToValueAtTime(selectedFreq * 1.05, t + 0.05);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.36);
  }

  /**
   * Phagocytosis suction pop when macrophage or lysosome engulfs an antigen
   */
  public playPhagocytosisPop(): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + 0.16);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.16);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.21);
  }

  /**
   * Catastrophic viral lysis or hypotonic burst sound
   */
  public playLysisExplosion(): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;

    // Sub bass impact
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(130, t);
    subOsc.frequency.exponentialRampToValueAtTime(28, t + 0.6);

    subGain.gain.setValueAtTime(0.5, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 0.7);

    // Noise burst for bursting fluid
    const bufferSize = ctx.sampleRate * 0.45;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(450, t);
    noiseFilter.Q.setValueAtTime(1.2, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.4, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noise.start(t);
  }

  /**
   * Tactile organic click for nucleotide addition or codon step
   */
  public playNucleotideClick(base: 'A' | 'T' | 'G' | 'C' | 'U'): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const baseFreqs: Record<string, number> = {
      A: 523.25, // C5
      T: 659.25, // E5
      U: 659.25, // E5 (RNA equivalent of T)
      G: 783.99, // G5
      C: 880.00  // A5
    };
    const freq = baseFreqs[base] || 600;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, t + 0.06);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  /**
   * Mitosis victory celebration arpeggio
   */
  public playMitosisCelebration(): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.5]; // C major scale up to C6
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const noteTime = now + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.linearRampToValueAtTime(0.2, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.5);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(noteTime);
      osc.stop(noteTime + 0.52);
    });
  }

  /**
   * Crisp mechanical-optical turret click when switching microscope filters or slicer axes
   */
  public playOpticalClick(pitchOffset: number = 0): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    const startFreq = 1150 + pitchOffset * 160;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.035);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.Q.setValueAtTime(2.2, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  /**
   * High-precision laser-snip + molecular chime for Cas9-gRNA DNA cleavage
   */
  public playCrisprCleavage(): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;

    // Sharp laser snip sweep (softened triangle wave for clean phone speaker playback)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, t);
    filter.Q.setValueAtTime(3.0, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);

    // Repair confirmation harmonic
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, t + 0.1);
    chime.frequency.setValueAtTime(1318.5, t + 0.18);

    chimeGain.gain.setValueAtTime(0.001, t + 0.1);
    chimeGain.gain.linearRampToValueAtTime(0.16, t + 0.12);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chime.start(t + 0.1);
    chime.stop(t + 0.44);
  }

  /**
   * Shimmering cytokine / interferon wave pulse
   */
  public playInterferonWave(): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const freqs = [440, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.45);

      gain.gain.setValueAtTime(0.001, t + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.11, t + idx * 0.04 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t + idx * 0.04);
      osc.stop(t + 0.55);
    });
  }
}

export const audioSynth = new OrganicAudioSynth();
