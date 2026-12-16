// audio.js — procedural WebAudio sounds for Night Catch.
// One job: every sound the game makes, synthesized, no audio files.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  /** Create the AudioContext on first user gesture (browsers require it). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator note with a quick envelope. */
  note(freq, dur, type = 'sine', vol = 0.5, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** A soft click for button presses. */
  click() {
    this.note(660, 0.07, 'triangle', 0.25);
  }

  /** Satisfying two-note chime when a difference is found. */
  found() {
    this.note(523.25, 0.16, 'sine', 0.5);
    this.note(783.99, 0.3, 'sine', 0.5, 0.09);
    this.note(1046.5, 0.22, 'triangle', 0.25, 0.18);
  }

  /** Low thud for a wrong click. */
  wrong() {
    this.note(140, 0.18, 'sine', 0.4);
    this.note(98, 0.22, 'triangle', 0.25, 0.02);
  }

  /** Short sparkle for a hint. */
  hint() {
    this.note(880, 0.1, 'sine', 0.3);
    this.note(1174.66, 0.16, 'sine', 0.3, 0.07);
  }

  /** Little arpeggio when a round is completed. */
  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => this.note(f, 0.28, 'triangle', 0.4, i * 0.11));
  }

  /** Gentle tick as the timer runs low. */
  tick() {
    this.note(1200, 0.05, 'square', 0.12);
  }
}
