// Lightweight Web Audio API piezo buzzer synthesizer
class BuzzerAudioEngine {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private muted = false;
  private active = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stop();
  }

  isMuted() {
    return this.muted;
  }

  update(shouldBuzz: boolean, frequency = 2400) {
    if (typeof window === 'undefined') return;
    if (!shouldBuzz || this.muted) {
      this.stop();
      return;
    }
    if (this.active) {
      if (this.osc) this.osc.frequency.setTargetAtTime(frequency, this.ctx!.currentTime, 0.02);
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.osc = this.ctx.createOscillator();
      this.gain = this.ctx.createGain();
      this.osc.type = 'square';
      this.osc.frequency.value = frequency;
      this.gain.gain.value = 0.035; // Gentle volume
      this.osc.connect(this.gain);
      this.gain.connect(this.ctx.destination);
      this.osc.start();
      this.active = true;
    } catch {
      // Ignore autoplay blocks until user interacts
    }
  }

  stop() {
    if (!this.active) return;
    try {
      this.osc?.stop();
      this.osc?.disconnect();
      this.gain?.disconnect();
    } catch {
      // ignore
    }
    this.osc = null;
    this.gain = null;
    this.active = false;
  }
}

export const buzzerAudio = new BuzzerAudioEngine();
