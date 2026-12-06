// Lobby service — the single seam between the game UI and multiplayer.
//
// The UI only talks to `lobbyService` (the LobbyService interface below).
// Today that is an in-browser mock: lobbies live in localStorage and sync
// between tabs through BroadcastChannel, so you can open two tabs, create
// a lobby in one and join it from the invite link in the other. The
// global lobby is topped up with simulated players.
//
// WIRING THE BACKEND: implement LobbyService against your API (REST for
// create/join/leave/start, a WebSocket or SSE stream for subscribe) and
// change the last line of this file to export that instead. Nothing else
// in the app needs to change. Server-side, "round" (start time, deck,
// seed) must be authoritative so everyone launches together.

import { useEffect, useState } from "react";
import { SUBREGIONS } from "../data/countries";
import type { StageId } from "../game/engine";

export const GLOBAL_CODE = "GLOBAL";
/** A new global round starts every minute; lobby players launch together. */
export const GLOBAL_CYCLE_MS = 60_000;
/** Countdown after a private lobby's host presses Start. */
export const PRIVATE_COUNTDOWN_MS = 5_000;
/** A player who stops sending heartbeats this long is dropped. */
const STALE_MS = 12_000;
const HEARTBEAT_MS = 3_000;

export type PlayerStatus = "lobby" | "playing";

export interface LobbyPlayer {
  id: string;
  name: string;
  countryCode: string;
  color: string;
  score: number;
  status: PlayerStatus;
  isHost: boolean;
  /** Simulated player (mock only). */
  bot?: boolean;
  lastSeen: number;
}

/** One race: everyone who launches it plays the same questions. */
export interface LobbyRound {
  index: number;
  startsAt: number;
  deckId: string;
  stages: StageId[];
  seed: number;
}

export interface LobbyState {
  code: string;
  kind: "private" | "global";
  hostId: string | null;
  /** Deck a private lobby plays (the global lobby rotates decks). */
  deckId: string;
  stages: StageId[];
  players: LobbyPlayer[];
  /** The upcoming (or just-started) round; null until a host starts one. */
  round: LobbyRound | null;
  /** Everyone connected, including those mid-round. */
  online: number;
  playingNow: number;
}

export interface LobbyMe {
  id: string;
  name: string;
  countryCode: string;
  color: string;
}

export type LobbyError = "not_found" | "full" | "invalid_code";

export interface LobbyService {
  createPrivate(me: LobbyMe, cfg: { deckId: string; stages: StageId[] }): Promise<LobbyState>;
  joinByCode(code: string, me: LobbyMe): Promise<LobbyState>;
  joinGlobal(me: LobbyMe): Promise<LobbyState>;
  leave(code: string, meId: string): Promise<void>;
  /** Host only: start a countdown for the whole lobby. */
  start(code: string, meId: string): Promise<void>;
  /** Report live progress; also flips the player between lobby/playing. */
  reportScore(code: string, meId: string, score: number, status: PlayerStatus): void;
  /** Push-style updates. Calls back immediately, then on every change. */
  subscribe(code: string, cb: (s: LobbyState | null) => void): () => void;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function normalizeCode(raw: string): string | null {
  const c = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (c === GLOBAL_CODE) return c;
  return /^KPG-[A-Z0-9]{4}$/.test(c) ? c : null;
}

export function inviteLink(code: string): string {
  const base = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}`;
  return `${base}?lobby=${encodeURIComponent(code)}`;
}

const COLORS = ["#ff5c9e", "#2f7bff", "#ff7a1a", "#22c55e", "#ffc531", "#8b5cf6", "#06b6d4", "#f472b6"];
export function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length]!;
}

/** Per-tab id, so two tabs act as two different players while testing. */
export function getPlayerId(): string {
  try {
    let id = sessionStorage.getItem("kapagi:pid");
    if (!id) {
      id = `p_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem("kapagi:pid", id);
    }
    return id;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function hash(n: number): number {
  let x = (n | 0) + 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/* ------------------------------------------------------------------ */
/* Mock implementation                                                 */
/* ------------------------------------------------------------------ */

const STORE_KEY = "kapagi:mock-lobbies";
const CHANNEL = "kapagi-lobbies";

interface Stored {
  code: string;
  kind: "private" | "global";
  hostId: string | null;
  deckId: string;
  stages: StageId[];
  players: LobbyPlayer[];
  round: LobbyRound | null;
}

const BOTS: { name: string; countryCode: string; skill: number }[] = [
  ["Aiko", "jp", 0.9], ["Mateo", "ar", 0.7], ["Amara", "ng", 0.8], ["Lars", "se", 0.75],
  ["Priya", "in", 0.65], ["Chloé", "fr", 0.8], ["Omar", "eg", 0.7], ["Sofia", "it", 0.6],
  ["Kwame", "gh", 0.72], ["Ines", "pt", 0.68], ["Dmitri", "ru", 0.78], ["Lucia", "mx", 0.62],
  ["Tane", "nz", 0.74], ["Hana", "kr", 0.86], ["Zed", "za", 0.58], ["Mina", "tr", 0.66],
  ["Ravi", "in", 0.82], ["Elsa", "no", 0.7], ["Noah", "ca", 0.64], ["Yara", "lb", 0.76],
  ["Pablo", "es", 0.6], ["Leila", "ma", 0.73], ["Finn", "ie", 0.69], ["Gita", "id", 0.67],
].map(([name, countryCode, skill]) => ({ name: name as string, countryCode: countryCode as string, skill: skill as number }));

function roundFor(index: number): LobbyRound {
  return {
    index,
    startsAt: index * GLOBAL_CYCLE_MS,
    deckId: SUBREGIONS[index % SUBREGIONS.length]!.id,
    stages: [1, 2, 3],
    seed: index,
  };
}

function botsAt(now: number): LobbyPlayer[] {
  const cycle = Math.floor(now / GLOBAL_CYCLE_MS);
  const elapsed = now - cycle * GLOBAL_CYCLE_MS;
  const out: LobbyPlayer[] = [];
  BOTS.forEach((b, i) => {
    // About 75% of the simulated crowd is online at any time, shifting every two rounds.
    if (hash(i * 97 + Math.floor(cycle / 2)) < 0.25) return;
    const racing = elapsed < 50_000 && hash(i * 31 + cycle) < 0.7;
    const score = racing ? Math.floor((elapsed / 1000) * 38 * b.skill + hash(i + cycle * 7) * 120) : 0;
    out.push({
      id: `bot_${i}`,
      name: b.name,
      countryCode: b.countryCode,
      color: colorFor(b.name),
      score,
      status: racing ? "playing" : "lobby",
      isHost: false,
      bot: true,
      lastSeen: now,
    });
  });
  return out;
}

class MockLobbyService implements LobbyService {
  private listeners = new Map<string, Set<() => void>>();
  private joined = new Map<string, string>(); // code -> my player id
  private channel: BroadcastChannel | null = null;
  private heartbeat: number | null = null;

  constructor() {
    if (typeof window === "undefined") return;
    try {
      this.channel = new BroadcastChannel(CHANNEL);
      this.channel.onmessage = () => this.emitAll();
    } catch {
      /* no BroadcastChannel: the storage event below still syncs tabs */
    }
    window.addEventListener("storage", (e) => { if (e.key === STORE_KEY) this.emitAll(); });
  }

  private read(): Record<string, Stored> {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, Stored>;
    } catch {
      return {};
    }
  }

  private write(all: Record<string, Stored>) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(all)); } catch { /* ignore */ }
    this.channel?.postMessage("changed");
    this.emitAll();
  }

  private emitAll() {
    this.listeners.forEach((set) => set.forEach((fn) => fn()));
  }

  /** Drop stale players and hand the crown on if the host vanished. */
  private prune(l: Stored, now: number): Stored {
    const players = l.players.filter((p) => now - p.lastSeen < STALE_MS);
    let hostId = l.hostId;
    if (l.kind === "private" && !players.some((p) => p.id === hostId)) hostId = players[0]?.id ?? null;
    return { ...l, players: players.map((p) => ({ ...p, isHost: p.id === hostId })), hostId };
  }

  private view(code: string): LobbyState | null {
    const now = Date.now();
    const all = this.read();
    let l = all[code];
    if (!l && code === GLOBAL_CODE) {
      l = { code, kind: "global", hostId: null, deckId: "World Tour", stages: [1, 2, 3], players: [], round: null };
    }
    if (!l) return null;
    l = this.prune(l, now);
    let players = l.players;
    let round = l.round;
    if (l.kind === "global") {
      players = [...players, ...botsAt(now)];
      round = roundFor(Math.floor(now / GLOBAL_CYCLE_MS) + 1);
    }
    return {
      code: l.code,
      kind: l.kind,
      hostId: l.hostId,
      deckId: l.deckId,
      stages: l.stages,
      players,
      round,
      online: players.length,
      playingNow: players.filter((p) => p.status === "playing").length,
    };
  }

  private upsertPlayer(code: string, me: LobbyMe, make: () => Stored | null): LobbyState | null {
    const now = Date.now();
    const all = this.read();
    let l = all[code] ?? make();
    if (!l) return null;
    l = this.prune(l, now);
    const existing = l.players.find((p) => p.id === me.id);
    const player: LobbyPlayer = {
      id: me.id, name: me.name, countryCode: me.countryCode, color: me.color,
      score: existing?.score ?? 0, status: existing?.status ?? "lobby",
      isHost: false, lastSeen: now,
    };
    l.players = [...l.players.filter((p) => p.id !== me.id), player];
    if (l.kind === "private" && !l.hostId) l.hostId = me.id;
    l.players = l.players.map((p) => ({ ...p, isHost: p.id === l.hostId }));
    all[code] = l;
    this.write(all);
    this.joined.set(code, me.id);
    return this.view(code);
  }

  async createPrivate(me: LobbyMe, cfg: { deckId: string; stages: StageId[] }): Promise<LobbyState> {
    const all = this.read();
    let code = "";
    do {
      code = `KPG-${Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X")}`;
    } while (all[code]);
    const state = this.upsertPlayer(code, me, () => ({
      code, kind: "private", hostId: me.id, deckId: cfg.deckId, stages: cfg.stages, players: [], round: null,
    }));
    return state!;
  }

  async joinByCode(raw: string, me: LobbyMe): Promise<LobbyState> {
    const code = normalizeCode(raw);
    if (!code) throw new Error("invalid_code" satisfies LobbyError);
    if (code === GLOBAL_CODE) return this.joinGlobal(me);
    const state = this.upsertPlayer(code, me, () => null);
    if (!state) throw new Error("not_found" satisfies LobbyError);
    return state;
  }

  async joinGlobal(me: LobbyMe): Promise<LobbyState> {
    const state = this.upsertPlayer(GLOBAL_CODE, me, () => ({
      code: GLOBAL_CODE, kind: "global", hostId: null, deckId: "World Tour", stages: [1, 2, 3], players: [], round: null,
    }));
    return state!;
  }

  async leave(code: string, meId: string): Promise<void> {
    this.joined.delete(code);
    const all = this.read();
    const l = all[code];
    if (!l) return;
    l.players = l.players.filter((p) => p.id !== meId);
    if (l.kind === "private" && l.players.length === 0) delete all[code];
    else all[code] = this.prune(l, Date.now());
    this.write(all);
  }

  async start(code: string, meId: string): Promise<void> {
    const all = this.read();
    const l = all[code];
    if (!l || l.kind !== "private" || l.hostId !== meId) return;
    const now = Date.now();
    l.players = l.players.map((p) => ({ ...p, score: 0, status: "lobby" as const }));
    l.round = {
      index: (l.round?.index ?? 0) + 1,
      startsAt: now + PRIVATE_COUNTDOWN_MS,
      deckId: l.deckId,
      stages: l.stages,
      seed: Math.floor(Math.random() * 2 ** 31),
    };
    all[code] = l;
    this.write(all);
  }

  reportScore(code: string, meId: string, score: number, status: PlayerStatus): void {
    const all = this.read();
    const l = all[code];
    if (!l) return;
    const me = l.players.find((p) => p.id === meId);
    if (!me) return;
    me.score = score;
    me.status = status;
    me.lastSeen = Date.now();
    this.write(all);
  }

  subscribe(code: string, cb: (s: LobbyState | null) => void): () => void {
    const push = () => cb(this.view(code));
    let set = this.listeners.get(code);
    if (!set) this.listeners.set(code, (set = new Set()));
    set.add(push);
    push();
    // Tick: refresh clock-driven state (global rounds, simulated players).
    const tick = window.setInterval(push, 1000);
    this.startHeartbeat();
    return () => {
      set!.delete(push);
      window.clearInterval(tick);
    };
  }

  private startHeartbeat() {
    if (this.heartbeat !== null) return;
    this.heartbeat = window.setInterval(() => {
      if (this.joined.size === 0) return;
      const all = this.read();
      let changed = false;
      const now = Date.now();
      for (const [code, meId] of this.joined) {
        const me = all[code]?.players.find((p) => p.id === meId);
        if (me) { me.lastSeen = now; changed = true; }
      }
      if (changed) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(all)); } catch { /* ignore */ }
        this.channel?.postMessage("changed");
      }
    }, HEARTBEAT_MS);
  }
}

/** The app talks to this. Swap in your real backend client here. */
export const lobbyService: LobbyService = new MockLobbyService();

/* ------------------------------------------------------------------ */
/* React hook                                                          */
/* ------------------------------------------------------------------ */

export function useLobby(code: string | null): LobbyState | null {
  const [state, setState] = useState<LobbyState | null>(null);
  useEffect(() => {
    if (!code) { setState(null); return; }
    return lobbyService.subscribe(code, setState);
  }, [code]);
  return state;
}
