// Procedural Web Audio API sound effects & upbeat background music engine
export class GameAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicPlaying = false;
  private coinPitchStep = 0;
  private lastCoinTime = 0;
  private noiseBuffer: AudioBuffer | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.55 : 0;
      this.musicGain.gain.value = this.musicEnabled ? 0.22 : 0;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public setSettings(sfx: boolean, music: boolean): void {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfx ? 0.55 : 0, this.ctx.currentTime, 0.03);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(music ? 0.22 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public startMusic(): void {
    this.unlock();
    if (this.musicPlaying || !this.ctx) return;
    this.musicPlaying = true;
    const bassNotes = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 174.61, 196.0];
    const melodyNotes = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 523.25, 587.33,
      698.46, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const step = this.musicStep % 16;

      // Bouncy bass on even steps
      if (step % 2 === 0) {
        const bFreq = bassNotes[Math.floor(step / 2) % bassNotes.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bFreq, t);
        gain.gain.setValueAtTime(0.32, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.2);
      }

      // Bright marimba-like lead melody
      const mFreq = melodyNotes[step];
      if (mFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(mFreq, t);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.19);
      }

      // Soft hi-hat groove
      if (this.noiseBuffer && (step % 2 === 1)) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 6500;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        src.start(t);
        src.stop(t + 0.045);
      }

      // Soft kick on beats 0, 4, 8, 12
      if (step % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);
        gain.gain.setValueAtTime(0.36, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.14);
      }

      this.musicStep++;
    }, 150);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  private playNoise(duration: number, freq: number, q: number, volume = 0.15): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + duration + 0.01);
  }

  public coin(): void {
    const now = performance.now();
    if (now - this.lastCoinTime < 420) {
      this.coinPitchStep = Math.min(8, this.coinPitchStep + 1);
    } else {
      this.coinPitchStep = 0;
    }
    this.lastCoinTime = now;
    const semitone = Math.pow(2, this.coinPitchStep / 12);
    this.playTone(980 * semitone, 1320 * semitone, 0.11, 'sine', 0.22);
    this.playTone(1480 * semitone, 1760 * semitone, 0.09, 'triangle', 0.12, 0.03);
  }

  public footstep(intensity = 1): void {
    this.playNoise(0.045, 520 + Math.random() * 160, 2.2, 0.07 * intensity);
  }

  public laneSwitch(): void {
    this.playNoise(0.08, 1200, 1.4, 0.14);
    this.playTone(260, 420, 0.07, 'sine', 0.1);
  }

  public jump(superJump = false): void {
    if (superJump) {
      this.playTone(280, 920, 0.26, 'triangle', 0.26);
      this.playTone(420, 1240, 0.22, 'sine', 0.16, 0.04);
    } else {
      this.playTone(240, 620, 0.16, 'triangle', 0.22);
    }
  }

  public land(): void {
    this.playNoise(0.07, 320, 1.2, 0.14);
    this.playTone(130, 65, 0.08, 'sine', 0.16);
  }

  public slide(): void {
    this.playNoise(0.22, 850, 0.9, 0.15);
    this.playTone(300, 120, 0.16, 'sine', 0.12);
  }

  public stumble(): void {
    this.playTone(190, 85, 0.18, 'sawtooth', 0.2);
    this.playNoise(0.12, 420, 1.5, 0.18);
  }

  public crash(): void {
    this.playTone(150, 38, 0.38, 'sawtooth', 0.3);
    this.playNoise(0.28, 300, 0.8, 0.32);
  }

  public shieldBreak(): void {
    this.playTone(720, 180, 0.28, 'sawtooth', 0.26);
    this.playTone(1100, 440, 0.2, 'triangle', 0.2, 0.02);
    this.playNoise(0.18, 2200, 1.0, 0.2);
  }

  public powerUp(): void {
    this.playTone(523.25, 523.25, 0.09, 'triangle', 0.22, 0);
    this.playTone(659.25, 659.25, 0.09, 'triangle', 0.22, 0.07);
    this.playTone(783.99, 783.99, 0.09, 'triangle', 0.24, 0.14);
    this.playTone(1046.5, 1180, 0.22, 'sine', 0.26, 0.21);
  }

  public hoverboardOn(): void {
    this.playTone(330, 880, 0.24, 'triangle', 0.24);
    this.playTone(554, 1108, 0.2, 'sine', 0.16, 0.06);
  }

  public boxCollect(): void {
    this.playTone(587.33, 880, 0.14, 'triangle', 0.24, 0);
    this.playTone(880, 1318.5, 0.22, 'sine', 0.24, 0.09);
  }

  public boxOpen(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.18, 'triangle', 0.24, i * 0.07);
    });
  }

  public button(): void {
    this.playTone(520, 680, 0.06, 'sine', 0.14);
  }

  public purchase(): void {
    this.playTone(659.25, 659.25, 0.08, 'triangle', 0.22, 0);
    this.playTone(987.77, 1046.5, 0.18, 'sine', 0.24, 0.08);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
