// Kapagi host voice — ElevenLabs narration through /api/tts (which holds
// the API key server-side). Built to never make the game wait:
//  - audio is cached and can be PREFETCHED while the player is reading or
//    thinking, so the line starts the instant it is needed;
//  - one persistent <audio> element is unlocked on the first tap, so
//    browsers never block late, asynchronous playback;
//  - if synthesis fails, speak() finishes at once and the line still shows
//    on screen as the host's caption.

import { DEFAULT_HOST_ID, type HostId } from "../data/hosts";

type DoneCallback = () => void;
export type VoiceKind = "welcome" | "story" | "recap" | "roast" | "fact" | "preview";

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=";

class VoiceHost {
  private enabled = true;
  private hostId: HostId = DEFAULT_HOST_ID;
  private done: DoneCallback | null = null;
  private safetyTimer: number | null = null;
  private token = 0;
  private el: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private cache = new Map<string, Promise<Blob>>();

  get supported(): boolean {
    return typeof window !== "undefined" && typeof Audio !== "undefined";
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  setHost(id: HostId) {
    this.hostId = id;
  }

  /** Call from a tap/click so later async playback is allowed. */
  unlock() {
    if (!this.supported) return;
    const el = this.audioEl();
    if (!el.paused) return;
    el.src = SILENT_WAV;
    el.play().catch(() => {});
  }

  private audioEl(): HTMLAudioElement {
    if (!this.el) this.el = new Audio();
    return this.el;
  }

  private load(text: string, kind: VoiceKind): Promise<Blob> {
    const key = `${this.hostId}|${kind}|${text}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const p = fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, kind, hostId: this.hostId }),
    }).then((res) => {
      if (!res.ok) throw new Error(`tts ${res.status}`);
      return res.blob();
    });
    p.catch(() => this.cache.delete(key));
    this.cache.set(key, p);
    if (this.cache.size > 60) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    return p;
  }

  /** Start generating a line now so speak() can play it instantly. */
  prefetch(text: string, kind: VoiceKind) {
    if (!this.enabled || !this.supported) return;
    this.load(text, kind).catch(() => {});
  }

  /**
   * Speak a line now, interrupting anything already playing.
   * `onDone` fires exactly once: when playback ends or errors, when the
   * safety timer expires, or immediately when the voice is off.
   */
  speak(text: string, onDone?: DoneCallback, kind: VoiceKind = "roast") {
    this.stop();
    if (!this.enabled || !this.supported) {
      onDone?.();
      return;
    }
    const myToken = ++this.token;
    this.done = onDone ?? null;
    const finish = () => {
      if (myToken !== this.token) return;
      this.release();
      const cb = this.done;
      this.done = null;
      cb?.();
    };
    // Ceiling while the line is generated; replaced by the clip's real
    // length once playback starts.
    this.safetyTimer = window.setTimeout(finish, 30000);

    this.load(text, kind)
      .then((blob) => {
        if (myToken !== this.token) return;
        const el = this.audioEl();
        this.objectUrl = URL.createObjectURL(blob);
        el.onended = finish;
        el.onerror = finish;
        el.onloadedmetadata = () => {
          if (myToken !== this.token || !Number.isFinite(el.duration)) return;
          if (this.safetyTimer !== null) window.clearTimeout(this.safetyTimer);
          this.safetyTimer = window.setTimeout(finish, el.duration * 1000 + 3000);
        };
        el.src = this.objectUrl;
        return el.play();
      })
      .catch(() => finish());
  }

  private release() {
    if (this.safetyTimer !== null) {
      window.clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (this.el) {
      this.el.onended = null;
      this.el.onerror = null;
      this.el.onloadedmetadata = null;
      this.el.pause();
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  /** Stop any current line and drop its pending callback. */
  stop() {
    this.token++;
    this.release();
    this.done = null;
  }
}

export const voice = new VoiceHost();
