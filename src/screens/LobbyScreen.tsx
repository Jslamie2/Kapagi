import { useEffect, useRef, useState } from "react";
import { Check, Copy, Crown, Globe2, Link2, Mic, Play, Share2, Users } from "lucide-react";
import { COUNTRY_BY_CODE, getDeck } from "../data/countries";
import { FLAGS } from "../data/flags";
import { HOSTS, type HostId } from "../data/hosts";
import { STORIES } from "../data/story";
import { STAGE_META } from "../game/engine";
import { inviteLink, lobbyService, useLobby, type LobbyPlayer, type LobbyRound } from "../lib/lobby";
import { sound } from "../lib/sound";

function useNow(ms: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

function PlayerRow({ p, meId }: { p: LobbyPlayer; meId: string }) {
  const you = p.id === meId;
  const flag = FLAGS[p.countryCode];
  return (
    <li
      className={`kapagi-pop flex items-center gap-3 rounded-2xl border px-4 py-2.5 ${
        you ? "border-white/25 bg-white/8" : "border-white/8 bg-white/[0.03]"
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[#0d1220]"
        style={{ background: you ? "#fff" : p.color }}
      >
        {p.name.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="truncate">{you ? `${p.name} (you)` : p.name}</span>
          {p.isHost && <Crown size={14} className="shrink-0 text-[var(--gold)]" aria-label="Lobby host" />}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-[var(--dim)]">
          {flag && <img src={flag} alt="" className="h-3 w-4 rounded-[2px] object-cover" />}
          {COUNTRY_BY_CODE[p.countryCode]?.name ?? "Somewhere on Earth"}
          {p.bot && " · simulated"}
        </span>
      </span>
      {p.status === "playing" ? (
        <span className="font-mono2 shrink-0 text-right text-xs font-semibold text-[var(--gold)]">
          IN ROUND<br />
          <span className="text-sm text-white">{p.score}</span>
        </span>
      ) : (
        <span className="font-mono2 shrink-0 text-xs font-semibold text-[var(--green)]">READY</span>
      )}
    </li>
  );
}

export function LobbyScreen({ code, meId, hostId, onHost, onLaunch, onLeave }: {
  code: string;
  meId: string;
  /** The player's chosen game-show host. */
  hostId: HostId;
  onHost: (id: HostId) => void;
  onLaunch: (round: LobbyRound) => void;
  onLeave: () => void;
}) {
  const lobby = useLobby(code);
  const now = useNow(250);
  const [copied, setCopied] = useState(false);

  // Launch a round together with everyone else. A round is "armed" only if
  // we saw it before it started, so late joiners wait for the next one.
  const armed = useRef<LobbyRound | null>(null);
  const launched = useRef<number>(-1);
  const launchRef = useRef(onLaunch);
  launchRef.current = onLaunch;
  const fireIfDue = () => {
    const r = armed.current;
    if (r && Date.now() >= r.startsAt && launched.current !== r.index) {
      launched.current = r.index;
      armed.current = null;
      launchRef.current(r);
    }
  };
  useEffect(() => {
    // A global round rolls over at its start time: launch the old one
    // first, then arm the next.
    fireIfDue();
    const r = lobby?.round;
    if (r && r.index !== launched.current && r.startsAt > Date.now() && armed.current?.index !== r.index) {
      armed.current = r;
    }
  }, [lobby?.round]);
  useEffect(fireIfDue, [now]);

  if (!lobby) {
    return (
      <main className="mx-auto w-full max-w-xl px-4 pt-10 text-center text-[var(--dim)]">
        Connecting to the lobby…
        <button type="button" onClick={onLeave} className="mt-4 block w-full underline underline-offset-4">Back</button>
      </main>
    );
  }

  const isGlobal = lobby.kind === "global";
  const iAmHost = lobby.hostId === meId;
  const round = lobby.round;
  const secs = round ? Math.max(0, Math.ceil((round.startsAt - now) / 1000)) : null;
  const counting = round !== null && secs !== null && secs > 0 && (isGlobal || round.startsAt > now);
  const roundDeck = round ? getDeck(round.deckId) : getDeck(lobby.deckId);
  const story = round ? STORIES[round.deckId] : undefined;
  const link = inviteLink(lobby.code);
  const waiting = lobby.players.filter((p) => p.status === "lobby");
  const racing = lobby.players.filter((p) => p.status === "playing").sort((a, b) => b.score - a.score);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      sound.tap();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this invite link", link);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Join my Kapagi lobby", text: "Race me on the Kapagi geography game!", url: link }); } catch { /* cancelled */ }
    } else {
      void copy();
    }
  };

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-4">
      <div className="rise-in rounded-3xl border border-white/10 bg-[#151b30]/90 p-6 shadow-xl shadow-black/30">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            {isGlobal ? <Globe2 size={19} className="text-[var(--blue)]" /> : <Users size={19} className="text-[var(--blue)]" />}
            {isGlobal ? "Global lobby" : "Private lobby"}
          </h2>
          <span className="font-mono2 rounded-full bg-[var(--blue)]/20 px-3 py-1 text-sm font-bold text-[#bcd4ff]">
            {isGlobal ? `${lobby.online} online` : lobby.code}
          </span>
        </div>

        {isGlobal ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Everyone in the lobby races the same chapter at the same moment. A new round starts every minute.
            Join now or wait for the next one.
          </p>
        ) : (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
              <Link2 size={13} /> Invite your friends
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={link}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Invite link"
                className="font-mono2 min-w-0 flex-1 rounded-xl border border-white/12 bg-[#0d1220] px-3 py-2.5 text-sm text-white"
              />
              <button
                type="button"
                onClick={copy}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--blue)] px-3.5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={share}
                aria-label="Share invite link"
                className="flex shrink-0 items-center rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-white transition hover:bg-white/10"
              >
                <Share2 size={16} />
              </button>
            </div>
            <p className="mt-2 text-xs text-[var(--dim)]">
              Playing <span className="font-semibold text-white">{getDeck(lobby.deckId).name}</span> ·{" "}
              {lobby.stages.map((s) => STAGE_META[s].short).join(", ")}. Friends can also enter the code{" "}
              <span className="font-mono2 font-bold text-white">{lobby.code}</span> on the home screen.
            </p>
          </div>
        )}

        {/* Round / countdown */}
        <div
          className="mt-4 rounded-2xl border px-4 py-3 text-center"
          style={{ borderColor: `${roundDeck.color}66`, background: `${roundDeck.color}14` }}
        >
          {isGlobal || counting ? (
            <>
              <p className="font-mono2 text-xs font-semibold uppercase tracking-widest" style={{ color: roundDeck.color }}>
                {isGlobal ? "Next round" : "Starting"} in
              </p>
              <p className="font-mono2 text-5xl font-bold text-white">{secs}</p>
              <p className="mt-1 text-sm font-semibold text-white">{roundDeck.name}</p>
              {story && <p className="mx-auto mt-0.5 max-w-sm text-xs italic text-[var(--dim)]">{story.title}</p>}
            </>
          ) : (
            <p className="text-sm text-[var(--dim)]">
              {iAmHost
                ? "Share the link, wait for your friends, then start the race."
                : "Waiting for the host to start the race…"}
            </p>
          )}
        </div>

        {/* Players */}
        <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
          {isGlobal ? `In the lobby · ${waiting.length}` : `Players · ${lobby.players.length}`}
        </h3>
        <ul className="mt-2 space-y-2">
          {(isGlobal ? waiting : lobby.players).slice(0, isGlobal ? 12 : 50).map((p) => (
            <PlayerRow key={p.id} p={p} meId={meId} />
          ))}
          {isGlobal && waiting.length > 12 && (
            <li className="px-2 text-center text-xs text-[var(--dim)]">and {waiting.length - 12} more…</li>
          )}
        </ul>

        {isGlobal && racing.length > 0 && (
          <>
            <h3 className="mt-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--gold)]" />
              Racing right now · {racing.length}
            </h3>
            <ul className="mt-2 space-y-2">
              {racing.slice(0, 5).map((p) => (
                <PlayerRow key={p.id} p={p} meId={meId} />
              ))}
            </ul>
          </>
        )}

        {/* Host picker */}
        <div className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
            <Mic size={13} /> Your host
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {HOSTS.map((h) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={h.id === hostId}
                onClick={() => onHost(h.id)}
                className="rounded-full border px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10"
                style={{
                  borderColor: h.id === hostId ? h.color : "rgba(255,255,255,0.15)",
                  background: h.id === hostId ? `${h.color}33` : "transparent",
                }}
              >
                {h.name}
              </button>
            ))}
          </div>
        </div>

        {!isGlobal && iAmHost && (
          <button
            type="button"
            disabled={counting}
            onClick={() => { sound.tap(); void lobbyService.start(lobby.code, meId); }}
            className="font-display mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--blue)] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#2f7bff]/25 transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play size={19} /> {counting ? "Starting…" : "Start the race"}
          </button>
        )}
        <button type="button" onClick={onLeave} className="mt-3 w-full py-2 text-sm text-[var(--dim)] underline-offset-4 hover:underline">
          Leave lobby
        </button>
      </div>
    </main>
  );
}
