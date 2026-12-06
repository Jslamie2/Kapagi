import { useEffect, useRef, useState } from "react";
import { Check, Mic, MicOff, Music, Volume2, VolumeX } from "lucide-react";
import { AMBIENT_TRACKS, sound, type AmbientId } from "../lib/sound";
import { voice } from "../lib/voice";

export interface SoundPrefs {
  ambient: AmbientId;
  muted: boolean;
  /** Host voice: spoken fun facts on correct answers, roasts on wrong ones. */
  voice: boolean;
}

const SOUND_KEY = "kapagi:sound";

export function loadSoundPrefs(): SoundPrefs {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundPrefs>;
      if (typeof parsed.muted === "boolean" && typeof parsed.ambient === "string") {
        // Prefs saved before the host voice existed default it to on.
        return { ambient: parsed.ambient, muted: parsed.muted, voice: parsed.voice !== false };
      }
    }
  } catch { /* fall through */ }
  return { ambient: "night", muted: false, voice: true };
}

export function LogoMark({ size = 44 }: { size?: number }) {
  // The Kapagi mark: a colorful compass globe with a bold white ring and
  // solid center dot, kept from the design sheet.
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <defs>
        <clipPath id="kapagi-globe-clip"><circle cx="24" cy="24" r="21" /></clipPath>
      </defs>
      <g clipPath="url(#kapagi-globe-clip)">
        <rect x="3" y="3" width="21" height="21" fill="#ff5c9e" />
        <rect x="24" y="3" width="21" height="21" fill="#ff7a1a" />
        <rect x="3" y="24" width="21" height="21" fill="#2f7bff" />
        <rect x="24" y="24" width="21" height="21" fill="#22c55e" />
        <rect x="14" y="3" width="20" height="42" fill="#8b5cf6" opacity="0.55" />
        <rect x="3" y="14" width="42" height="20" fill="#ffc531" opacity="0.45" />
      </g>
      <circle cx="24" cy="24" r="21" fill="none" stroke="#0d1220" strokeWidth="2.5" />
      <ellipse cx="24" cy="24" rx="9.5" ry="21" fill="none" stroke="rgba(13,18,32,0.35)" strokeWidth="1.6" />
      <ellipse cx="24" cy="24" rx="21" ry="9.5" fill="none" stroke="rgba(13,18,32,0.35)" strokeWidth="1.6" />
      <circle cx="24" cy="24" r="7.6" fill="none" stroke="#ffffff" strokeWidth="4.6" />
      <circle cx="24" cy="24" r="2.9" fill="#ffffff" />
    </svg>
  );
}

export function SoundControls({ prefs, onChange }: { prefs: SoundPrefs; onChange: (p: SoundPrefs) => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sound.setMuted(prefs.muted);
    voice.setEnabled(prefs.voice && !prefs.muted);
    if (prefs.ambient !== "off") sound.setAmbient(prefs.ambient);
    else sound.setAmbient("off");
    try { localStorage.setItem(SOUND_KEY, JSON.stringify(prefs)); } catch { /* private mode */ }
  }, [prefs]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open ]);

  const activeLabel = AMBIENT_TRACKS.find((t) => t.id === prefs.ambient)?.label ?? "Off";

  return (
    <div className="relative flex items-center gap-2" ref={wrapRef}>
      <button
        type="button"
        aria-label={prefs.muted ? "Unmute sound" : "Mute sound"}
        onClick={() => { sound.tap(); onChange({ ...prefs, muted: !prefs.muted }); }}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
      >
        {prefs.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <button
        type="button"
        aria-label={prefs.voice ? "Turn the host voice off" : "Turn the host voice on"}
        aria-pressed={prefs.voice}
        onClick={() => { onChange({ ...prefs, voice: !prefs.voice }); if (!prefs.voice) sound.tap(); }}
        className={`flex h-10 w-10 items-center justify-center rounded-full border transition hover:bg-white/10 ${
          prefs.voice
            ? "border-[var(--gold)]/50 bg-[var(--gold)]/15 text-[var(--gold)]"
            : "border-white/15 bg-white/5 text-[var(--dim)]"
        }`}
      >
        {prefs.voice ? <Mic size={17} /> : <MicOff size={17} />}
      </button>
      <button
        type="button"
        aria-label={`Ambient sound: ${activeLabel}. Open sound picker`}
        aria-expanded={open}
        onClick={() => { sound.tap(); setOpen((v) => !v); }}
        className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 text-sm font-medium text-white transition hover:bg-white/10"
      >
        <Music size={16} className="text-[var(--gold)]" />
        <span className="hidden sm:inline">{prefs.muted ? "Muted" : activeLabel}</span>
      </button>
      {open && (
        <div className="kapagi-pop absolute right-0 top-12 z-40 w-60 overflow-hidden rounded-2xl border border-white/12 bg-[#171e36] shadow-2xl shadow-black/60">
          <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
            Chill sounds
          </p>
          {AMBIENT_TRACKS.map((t) => {
            const active = prefs.ambient === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-label={`Ambient sound ${t.label}`}
                onClick={() => { onChange({ ...prefs, ambient: t.id }); }}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-white/5 ${active ? "text-white" : "text-[var(--dim)]"}`}
              >
                <span>
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="block text-xs opacity-75">{t.hint}</span>
                </span>
                {active && <Check size={16} className="text-[var(--green)]" />}
              </button>
            );
          })}
          <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
            Host voice
          </p>
          <button
            type="button"
            aria-label={prefs.voice ? "Turn the host voice off" : "Turn the host voice on"}
            aria-pressed={prefs.voice}
            onClick={() => { onChange({ ...prefs, voice: !prefs.voice }); if (!prefs.voice) sound.tap(); }}
            className={`flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-white/5 ${prefs.voice ? "text-white" : "text-[var(--dim)]"}`}
          >
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {prefs.voice ? <Mic size={14} className="text-[var(--gold)]" /> : <MicOff size={14} />}
                Facts and roasts
              </span>
              <span className="block text-xs opacity-75">
                {prefs.voice
                  ? "On — a fun fact when you're right, a roast when you're not"
                  : "Off — answers stay silent"}
              </span>
            </span>
            {prefs.voice && <Check size={16} className="text-[var(--green)]" />}
          </button>
          <p className="px-4 py-3 text-[11px] leading-snug text-[var(--dim)]">
            Ambient beds and answer sounds are synthesized live in your browser, and the host
            speaks with a dramatic ElevenLabs voice.
          </p>
        </div>
      )}
    </div>
  );
}
