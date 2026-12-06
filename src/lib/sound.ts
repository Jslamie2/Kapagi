// Kapagi sound engine — everything is synthesized with WebAudio, no audio
// files. Chill ambient beds (rain, ocean, night pad, vinyl lo-fi, forest)
// plus soft game SFX (correct / wrong / tap / stage clear) in the same
// register. Preferences are owned by the React layer; this module only
// plays sound.

export type AmbientId = "rain" | "ocean" | "night" | "vinyl" | "forest" | "off";

export const AMBIENT_TRACKS: { id: AmbientId; label: string; hint: string }[] = [
  { id: "rain", label: "Rain", hint: "Soft window rain" },
  { id: "ocean", label: "Ocean", hint: "Slow shore swells" },
  { id: "night", label: "Night Pad", hint: "Slow warm chords" },
  { id: "vinyl", label: "Vinyl Lo-Fi", hint: "Crackle and warmth" },
  { id: "forest", label: "Forest", hint: "Leaves and far birds" },
  { id: "off", label: "Off", hint: "No ambient bed" },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientStop: (() => void) | null = null;
  private currentAmbient: AmbientId = "off";
  private muted = false;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this.ambientBus = this.ctx.createGain();
      this.ambientBus.gain.value = 0.55;
      this.ambientBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(this.master);
      // 2 seconds of white noise, reused by every noise-based bed and SFX.
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
  }

  get ambient() {
    return this.currentAmbient;
  }

  setAmbient(id: AmbientId) {
    if (id === this.currentAmbient && id !== "off") return;
    this.stopAmbient();
    this.currentAmbient = id;
    if (id === "off") return;
    const ctx = this.ensure();
    if (!ctx || !this.ambientBus || !this.noiseBuffer) return;
    const stops: (() => void)[] = [];
    const track = (node: AudioNode) => {
      node.connect(this.ambientBus!);
      return node;
    };
    const noiseSrc = () => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      return src;
    };

    if (id === "rain") {
      const src = noiseSrc();
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 1300;
      const g = ctx.createGain(); g.gain.value = 0.14;
      src.connect(lp); lp.connect(g); track(g); src.start();
      const patter = noiseSrc();
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 4200; bp.Q.value = 0.6;
      const pg = ctx.createGain(); pg.gain.value = 0.018;
      patter.connect(bp); bp.connect(pg); track(pg); patter.start();
      stops.push(() => { src.stop(); patter.stop(); });
    } else if (id === "ocean") {
      const src = noiseSrc();
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 500; lp.Q.value = 0.4;
      const g = ctx.createGain(); g.gain.value = 0.16;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoFilter = ctx.createGain(); lfoFilter.gain.value = 260;
      lfo.connect(lfoFilter); lfoFilter.connect(lp.frequency);
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
      lfo.connect(lfoGain); lfoGain.connect(g.gain);
      src.connect(lp); lp.connect(g); track(g);
      src.start(); lfo.start();
      stops.push(() => { src.stop(); lfo.stop(); });
    } else if (id === "night" || id === "vinyl") {
      const chords = id === "night"
        ? [[261.63, 329.63, 392.0, 493.88], [220.0, 261.63, 329.63, 392.0], [174.61, 220.0, 261.63, 329.63], [196.0, 246.94, 293.66, 392.0]]
        : [[196.0, 246.94, 293.66], [164.81, 196.0, 246.94], [146.83, 220.0, 293.66], [174.61, 220.0, 261.63]];
      let idx = 0;
      const oscs: OscillatorNode[] = [];
      const padGain = ctx.createGain(); padGain.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = id === "night" ? 950 : 700;
      padGain.connect(lp); track(lp);
      padGain.gain.setTargetAtTime(0.05, ctx.currentTime, 1.5);
      const playChord = () => {
        const chord = chords[idx % chords.length]!;
        idx++;
        const t = ctx.currentTime;
        for (const old of oscs.splice(0)) {
          try { old.stop(t + 3); } catch { /* already stopped */ }
        }
        for (const freq of chord) {
          const o = ctx.createOscillator();
          o.type = "triangle";
          o.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.002);
          const og = ctx.createGain(); og.gain.value = 0.25;
          o.connect(og); og.connect(padGain);
          o.start();
          oscs.push(o);
        }
      };
      playChord();
      const timer = window.setInterval(playChord, 8000);
      stops.push(() => window.clearInterval(timer));
      if (id === "vinyl") {
        // Baked crackle: short random impulses in a looping buffer.
        const crackleLen = ctx.sampleRate * 3;
        const buf = ctx.createBuffer(1, crackleLen, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < crackleLen; i++) {
          ch[i] = Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.5 : 0;
        }
        const cs = ctx.createBufferSource(); cs.buffer = buf; cs.loop = true;
        const cg = ctx.createGain(); cg.gain.value = 0.12;
        cs.connect(cg); track(cg); cs.start();
        stops.push(() => cs.stop());
      }
    } else if (id === "forest") {
      const src = noiseSrc();
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.35;
      const g = ctx.createGain(); g.gain.value = 0.045;
      src.connect(bp); bp.connect(g); track(g); src.start();
      stops.push(() => src.stop());
      const chirp = () => {
        if (this.currentAmbient !== "forest" || !this.ctx || !this.ambientBus) return;
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(2300 + Math.random() * 500, t);
        o.frequency.exponentialRampToValueAtTime(3100 + Math.random() * 400, t + 0.09);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0, t);
        og.gain.linearRampToValueAtTime(0.028, t + 0.03);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(og); og.connect(this.ambientBus);
        o.start(t); o.stop(t + 0.2);
        chirpTimer = window.setTimeout(chirp, 2600 + Math.random() * 4200);
      };
      let chirpTimer = window.setTimeout(chirp, 1800);
      stops.push(() => window.clearTimeout(chirpTimer));
    }
    this.ambientStop = () => stops.forEach((s) => { try { s(); } catch { /* noop */ } });
  }

  private stopAmbient() {
    if (this.ambientStop) {
      this.ambientStop();
      this.ambientStop = null;
    }
    this.currentAmbient = "off";
  }

  private pluck(freq: number, delay: number, dur = 0.5, vol = 0.16) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxBus) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
    o2.start(t); o2.stop(t + dur + 0.05);
  }

  tap() {
    this.pluck(1150, 0, 0.08, 0.05);
  }

  correct() {
    this.pluck(659.25, 0, 0.5, 0.15);
    this.pluck(987.77, 0.07, 0.6, 0.13);
  }

  wrong() {
    const ctx = this.ensure();
    if (!ctx || !this.sfxBus) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(68, t + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(this.sfxBus);
    o.start(t); o.stop(t + 0.3);
  }

  tick() {
    this.pluck(880, 0, 0.05, 0.028);
  }

  stageClear() {
    this.pluck(523.25, 0, 0.5, 0.12);
    this.pluck(659.25, 0.09, 0.5, 0.12);
    this.pluck(783.99, 0.18, 0.7, 0.12);
    this.pluck(1046.5, 0.27, 0.9, 0.11);
  }
}

export const sound = new SoundEngine();
