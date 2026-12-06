import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
Bot,
Check,
ChevronRight,
Crown,
Flag,
Home,
Map as MapIcon,
MapPin,
Mic,
Play,
RotateCcw,
Sparkles,
Trophy,
User,
Users,
} from "lucide-react";
const earthNight = "/assets/earth-night.jpg";
import {
CHAPTERS,
COUNTRIES,
COUNTRY_BY_CODE,
MOCK_PLAYERS,
chapterCountries,
deckCountries,
getDeck,
subregionsOf,
type ChapterId,
} from "./data/countries";
import { FLAGS } from "./data/flags";
import { STAGE_META, chapterQuestionCount, type StageId } from "./game/engine";
import { HOSTS, getHost, type HostId } from "./data/hosts";
import { chapterPlan, openingSpeech } from "./data/story";
import { sound } from "./lib/sound";
import { voice } from "./lib/voice";
import { colorFor, getPlayerId, lobbyService, normalizeCode, type LobbyMe, type LobbyRound } from "./lib/lobby";
import { LobbyScreen } from "./screens/LobbyScreen";
import { GameScreen, type RunResult } from "./screens/GameScreen";
import { Globe } from "./components/Globe";
import { LogoMark, SoundControls, loadSoundPrefs, type SoundPrefs } from "./components/ui";

interface Profile {
  username: string;
  email: string;
  /** ISO alpha-2 code of the player's country; "" until they pick one. */
  country: string;
}

interface Bests {
  total: number;
  stages: Partial<Record<StageId, number>>;
}

type Screen = "home" | "host" | "lobby" | "game" | "results";

const PROFILE_KEY = "kapagi:profile";
const BESTS_KEY = "kapagi:bests";
const HOST_KEY = "kapagi:host";

function loadHostId(): HostId {
  try {
    return getHost(localStorage.getItem(HOST_KEY)).id;
  } catch {
    return getHost(null).id;
  }
}
const STAGE_ICONS: Record<StageId, typeof Flag> = { 1: Flag, 2: MapIcon, 3: MapPin };

function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Profile>;
      if (p.username && p.email) {
        // Profiles saved before the country field existed load with "".
        return { username: p.username, email: p.email, country: p.country ?? "" };
      }
    }
  } catch { /* ignore */ }
  return null;
}

function saveProfile(p: Profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

function loadBests(): Bests {
  try {
    const raw = localStorage.getItem(BESTS_KEY);
    if (raw) return JSON.parse(raw) as Bests;
  } catch { /* ignore */ }
  return { total: 0, stages: {} };
}

export function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [bests, setBests] = useState<Bests>(loadBests);
  const [hostId, setHostId] = useState<HostId>(loadHostId);
  const [soundPrefs, setSoundPrefs] = useState<SoundPrefs>(loadSoundPrefs);
  const [runConfig, setRunConfig] = useState<{ mode: "solo" | "multi"; stages: StageId[]; chapter: string; seed?: number } | null>(null);
  /** The lobby the player is in (private or global), if any. */
  const [lobby, setLobby] = useState<{ code: string; meId: string } | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  /** A lobby code from an invite link (?lobby=KPG-XXXX), waiting for a profile. */
  const [pendingInvite, setPendingInvite] = useState<string | null>(null);
  const [chapter, setChapter] = useState<ChapterId>("Africa");
  /** The deck a run plays on: the selected continent, one of its
   *  sub-region chapters, or the World Tour. Defaults to the continent. */
  const [deck, setDeck] = useState<string>("Africa");
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [joinHint, setJoinHint] = useState(false);
  const joinRef = useRef<HTMLDivElement>(null);

  // Join form state
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const startRun = (mode: "solo" | "multi", stages: StageId[]) => {
    if (!profile) {
      setJoinHint(true);
      joinRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    sound.tap();
    setRunConfig({ mode, stages, chapter: deck });
    setRunId((id) => id + 1);
    setScreen("host");
  };

  const confirmHost = () => {
    if (!runConfig) return;
    voice.unlock();
    voice.stop();
    voice.setHost(hostId);
    try { localStorage.setItem(HOST_KEY, hostId); } catch { /* ignore */ }
    sound.tap();
    setScreen("game");
  };

  const meFor = (p: Profile): LobbyMe => ({
    id: getPlayerId(),
    name: p.username,
    countryCode: p.country,
    color: colorFor(p.username),
  });

  /** Run a lobby action (create / join), then open the waiting room. */
  const enterLobby = async (action: (me: LobbyMe) => Promise<{ code: string }>) => {
    if (!profile) {
      setJoinHint(true);
      joinRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    sound.tap();
    setLobbyError(null);
    const me = meFor(profile);
    try {
      const l = await action(me);
      setLobby({ code: l.code, meId: me.id });
      setScreen("lobby");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setLobbyError(
        msg === "not_found"
          ? "That lobby does not exist any more. Ask your friend for a fresh invite."
          : msg === "invalid_code"
            ? "That code does not look right. Lobby codes look like KPG-AB12."
            : "Could not reach the lobby. Please try again.",
      );
      setScreen("home");
    }
  };
  const createLobby = () => enterLobby((me) => lobbyService.createPrivate(me, { deckId: deck, stages: [1, 2, 3] }));
  const joinGlobal = () => enterLobby((me) => lobbyService.joinGlobal(me));
  const joinCode = (raw: string) => enterLobby((me) => lobbyService.joinByCode(raw, me));

  const leaveLobby = () => {
    if (lobby) void lobbyService.leave(lobby.code, lobby.meId);
    setLobby(null);
    setScreen("home");
  };

  const launchRound = (round: LobbyRound) => {
    if (!lobby) return;
    voice.unlock();
    lobbyService.reportScore(lobby.code, lobby.meId, 0, "playing");
    setRunConfig({ mode: "multi", stages: round.stages, chapter: round.deckId, seed: round.seed });
    setRunId((id) => id + 1);
    setScreen("game");
  };

  // Invite links: ?lobby=KPG-XXXX joins that lobby as soon as there is a profile.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("lobby");
    if (!raw) return;
    window.history.replaceState(null, "", window.location.pathname);
    const code = normalizeCode(raw);
    if (code) setPendingInvite(code);
    else setLobbyError("That invite link does not look right.");
  }, []);
  useEffect(() => {
    if (pendingInvite && profile) {
      const code = pendingInvite;
      setPendingInvite(null);
      void joinCode(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingInvite, profile]);

  const handleFinish = (r: RunResult) => {
    setResult(r);
    setBests((prev) => {
      const next: Bests = { total: prev.total, stages: { ...prev.stages } };
      let beat = false;
      for (const s of r.stages) {
        if (s.score > (next.stages[s.stage] ?? 0)) {
          next.stages[s.stage] = s.score;
          beat = true;
        }
      }
      if (r.stages.length === 3 && r.totalScore > prev.total) {
        next.total = r.totalScore;
        beat = true;
      }
      setNewBest(beat);
      try { localStorage.setItem(BESTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    setScreen("results");
  };

  const submitJoin = () => {
    const name = username.trim();
    const mail = email.trim();
    if (name.length < 2) { setFormError("Pick a username of at least 2 characters."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { setFormError("That email does not look complete."); return; }
    if (!country || !COUNTRY_BY_CODE[country]) { setFormError("Pick your country so it shows on your profile."); return; }
    const p: Profile = { username: name, email: mail, country };
    setProfile(p);
    setFormError(null);
    setJoinHint(false);
    sound.stageClear();
    saveProfile(p);
  };

  const setProfileCountry = (code: string) => {
    if (!profile || !COUNTRY_BY_CODE[code]) return;
    const p = { ...profile, country: code };
    setProfile(p);
    saveProfile(p);
    sound.tap();
  };

  return (
    <div className="relative min-h-dvh">
      <div className="aurora" aria-hidden="true">
        <div className="aurora-blob b1" />
        <div className="aurora-blob b2" />
        <div className="aurora-blob b3" />
        <div className="aurora-blob b4" />
      </div>

      <div className="relative z-10">
        {screen !== "game" && (
          <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 pb-2 pt-5">
            <div className="flex items-center gap-2.5">
              <LogoMark size={38} />
              <span className="font-display text-lg font-bold tracking-wide">KAPAGI</span>
            </div>
            <SoundControls prefs={soundPrefs} onChange={setSoundPrefs} />
          </header>
        )}

        {screen === "home" && (
          <HomeScreen
            profile={profile}
            bests={bests}
            joinRef={joinRef}
            joinHint={joinHint}
            username={username}
            email={email}
            country={country}
            formError={formError}
            onUsername={setUsername}
            onEmail={setEmail}
            onCountry={setCountry}
            onJoin={submitJoin}
            onSetCountry={setProfileCountry}
            onSwitchPlayer={() => { setProfile(null); setUsername(""); setEmail(""); setCountry(""); }}
            chapter={chapter}
            onChapter={(c) => { sound.tap(); setChapter(c); setDeck(c); }}
            deck={deck}
            onDeck={(d) => { sound.tap(); setDeck(d); }}
            onPlay={startRun}
            onCreateLobby={createLobby}
            onJoinGlobal={joinGlobal}
            onJoinCode={joinCode}
            lobbyError={lobbyError}
            pendingInvite={pendingInvite}
          />
        )}

        {screen === "host" && runConfig && profile && (
          <HostSelect
            hostId={hostId}
            playerName={profile.username}
            chapter={runConfig.chapter}
            onPick={setHostId}
            onStart={confirmHost}
            onBack={() => { voice.stop(); setScreen("home"); }}
          />
        )}

        {screen === "lobby" && lobby && profile && (
          <LobbyScreen
            code={lobby.code}
            meId={lobby.meId}
            hostId={hostId}
            onHost={(id) => {
              setHostId(id);
              try { localStorage.setItem(HOST_KEY, id); } catch { /* ignore */ }
            }}
            onLaunch={launchRound}
            onLeave={leaveLobby}
          />
        )}

        {screen === "game" && runConfig && profile && (
          <GameScreen
            key={runId}
            mode={runConfig.mode}
            stages={runConfig.stages}
            chapter={runConfig.chapter}
            playerName={profile.username}
            host={getHost(hostId)}
            seed={runConfig.seed}
            live={runConfig.mode === "multi" && lobby ? lobby : undefined}
            voiceOn={soundPrefs.voice && !soundPrefs.muted}
            onToggleVoice={() =>
              setSoundPrefs((p) =>
                p.voice && !p.muted ? { ...p, voice: false } : { ...p, voice: true, muted: false },
              )
            }
            onFinish={handleFinish}
            onExit={() => {
              if (lobby) {
                lobbyService.reportScore(lobby.code, lobby.meId, 0, "lobby");
                setScreen("lobby");
              } else {
                setScreen("home");
              }
            }}
          />
        )}

        {screen === "results" && result && (
          <ResultsScreen
            result={result}
            newBest={newBest}
            inLobby={runConfig?.mode === "multi" && lobby !== null}
            onReplay={() => {
              if (runConfig?.mode === "multi" && lobby) setScreen("lobby");
              else if (runConfig) startRun(runConfig.mode, runConfig.stages);
            }}
            onHome={() => (runConfig?.mode === "multi" ? leaveLobby() : setScreen("home"))}
          />
        )}
      </div>
    </div>
  );
}

interface ScoreboardRow {
  rank: number;
  name: string;
  countryCode: string;
  countryName: string;
  score: number;
  isYou: boolean;
  ai?: boolean;
}

/** Scoreboard rows: the template players' standing totals plus the local
 *  player's own best full run, ranked together. */
function scoreboardRows(props: { profile: Profile | null; bests: Bests }): ScoreboardRow[] {
  const rows: Omit<ScoreboardRow, "rank">[] = MOCK_PLAYERS.map((p) => {
    const c = COUNTRY_BY_CODE[p.countryCode];
    return {
      name: p.name,
      countryCode: p.countryCode,
      countryName: c ? c.name : p.countryCode,
      score: p.boardScore,
      isYou: false,
      ai: p.ai,
    };
  });
  if (props.profile) {
    const c = props.profile.country ? COUNTRY_BY_CODE[props.profile.country] : undefined;
    rows.push({
      name: props.profile.username,
      countryCode: props.profile.country,
      countryName: c ? c.name : "No country picked yet",
      score: props.bests.total,
      isYou: true,
    });
  }
  return rows
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

const COUNTRIES_BY_NAME = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));

function CountrySelect(props: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  label: string;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1.5 block text-sm font-medium">{props.label}</label>
      <select
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white focus:border-[var(--pink)] focus:outline-none [&>option]:bg-[#151b30]"
      >
        <option value="">Choose your country…</option>
        {COUNTRIES_BY_NAME.map((c) => (
          <option key={c.code} value={c.code}>{c.name}</option>
        ))}
      </select>
    </div>
  );
}

function HomeScreen(props: {
  profile: Profile | null;
  bests: Bests;
  joinRef: RefObject<HTMLDivElement | null>;
  joinHint: boolean;
  username: string;
  email: string;
  country: string;
  formError: string | null;
  onUsername: (v: string) => void;
  onEmail: (v: string) => void;
  onCountry: (v: string) => void;
  onJoin: () => void;
  onSetCountry: (code: string) => void;
  onSwitchPlayer: () => void;
  chapter: ChapterId;
  onChapter: (c: ChapterId) => void;
  deck: string;
  onDeck: (id: string) => void;
  onPlay: (mode: "solo" | "multi", stages: StageId[]) => void;
  onCreateLobby: () => void;
  onJoinGlobal: () => void;
  onJoinCode: (code: string) => void;
  lobbyError: string | null;
  pendingInvite: string | null;
}) {
  const [codeInput, setCodeInput] = useState("");
  const { profile, bests } = props;
  const profileCountry = profile?.country ? COUNTRY_BY_CODE[profile.country] : undefined;
  const deckMeta = getDeck(props.deck);
  const chapterTotal =
    chapterQuestionCount(1, props.deck) +
    chapterQuestionCount(2, props.deck) +
    chapterQuestionCount(3, props.deck);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      {props.pendingInvite && !profile && (
        <p role="status" className="rise-in mb-3 rounded-2xl border border-[var(--blue)]/50 bg-[var(--blue)]/15 px-4 py-3 text-center text-sm text-white">
          You have been invited to lobby <span className="font-mono2 font-bold">{props.pendingInvite}</span>.
          Create your profile below and you will join straight away.
        </p>
      )}
      {props.lobbyError && profile && (
        <p role="alert" className="rise-in mb-3 rounded-2xl border border-[#ff6b81]/50 bg-[#ff6b81]/10 px-4 py-3 text-center text-sm text-white">
          {props.lobbyError}
        </p>
      )}
      {/* Hero */}
      <section className="rise-in relative mt-2 overflow-hidden rounded-[28px] border border-white/12 shadow-2xl shadow-black/50">
        <img
          src={earthNight}
          alt="Earth at night from orbit, city lights tracing the continents"
          className="h-52 w-full object-cover sm:h-64"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1220] via-[#0d1220]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 sm:p-5">
          <LogoMark size={56} />
          <div>
            <h1 className="font-display text-3xl font-black leading-none tracking-wide sm:text-4xl">
              KAPAGI
            </h1>
            <p className="mt-1.5 text-sm text-[var(--dim)] sm:text-base">
              How well do you really know the world?
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--gold)] sm:text-base">
              The game to play before you take a holiday trip, outside or within your continent.
            </p>
          </div>
          {bests.total > 0 && (
            <div className="font-mono2 ml-auto hidden text-right sm:block">
              <p className="text-[11px] uppercase tracking-widest text-[var(--dim)]">Best run</p>
              <p className="text-xl font-bold text-[var(--gold)]">{bests.total}</p>
            </div>
          )}
        </div>
      </section>

      {/* Globe */}
      <section className="mt-5 overflow-hidden rounded-[28px] border border-white/10 bg-[#0d1220]/70 shadow-xl shadow-black/30 backdrop-blur">
        <Globe
          countryCode={profile?.country ? profile.country : null}
          username={profile?.username ?? null}
        />
      </section>

      {/* Join / profile */}
      <section
        ref={props.joinRef}
        className={`mt-5 rounded-3xl border bg-[#151b30]/90 p-5 shadow-xl shadow-black/30 backdrop-blur ${
          props.joinHint ? "border-[var(--gold)]" : "border-white/10"
        }`}
      >
        {profile ? (
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--purple)]/25 text-[var(--purple)]">
                <User size={20} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">Playing as {profile.username}</p>
                <p className="truncate text-sm text-[var(--dim)]">{profile.email}</p>
                {profileCountry && (
                  <p className="mt-0.5 flex items-center gap-2 text-sm text-[var(--dim)]">
                    <img
                      src={FLAGS[profileCountry.code]}
                      alt={`Flag of ${profileCountry.name}`}
                      className="h-4 w-6 rounded-[3px] object-cover ring-1 ring-white/25"
                    />
                    <span className="font-medium text-white">{profileCountry.name}</span>
                    <span>· capital {profileCountry.capital}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={props.onSwitchPlayer}
                className="ml-auto rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-[var(--dim)] transition hover:bg-white/5 hover:text-white"
              >
                Switch player
              </button>
            </div>
            {!profileCountry && (
              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-white/10 pt-4">
                <div className="min-w-56 flex-1">
                  <CountrySelect
                    id="kapagi-add-country"
                    label="Add your country to your profile"
                    value={props.country}
                    onChange={props.onCountry}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => props.country && props.onSetCountry(props.country)}
                  className="font-display rounded-xl bg-[var(--purple)] px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
                >
                  Save country
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <h2 className="font-display text-base font-bold">Join the game</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Your country, a username and an email get you on the board, and your country sits on
              your profile. This preview keeps your profile on this device only — accounts go live
              when the backend lands.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="kapagi-username" className="mb-1.5 block text-sm font-medium">Username</label>
                <input
                  id="kapagi-username"
                  value={props.username}
                  onChange={(e) => props.onUsername(e.target.value)}
                  placeholder="e.g. MapFox"
                  autoComplete="username"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder:text-[var(--dim)]/60 focus:border-[var(--pink)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="kapagi-email" className="mb-1.5 block text-sm font-medium">Email</label>
                <input
                  id="kapagi-email"
                  type="email"
                  value={props.email}
                  onChange={(e) => props.onEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder:text-[var(--dim)]/60 focus:border-[var(--pink)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <CountrySelect
                  id="kapagi-country"
                  label="Your country"
                  value={props.country}
                  onChange={props.onCountry}
                />
              </div>
            </div>
            {props.formError && <p className="mt-3 text-sm font-medium text-[#ff6b81]">{props.formError}</p>}
            {props.joinHint && !props.formError && (
              <p className="mt-3 text-sm font-medium text-[var(--gold)]">Join first, then hit play.</p>
            )}
            <button
              type="button"
              onClick={props.onJoin}
              className="font-display mt-4 flex items-center gap-2 rounded-2xl bg-[var(--pink)] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#ff5c9e]/25 transition hover:brightness-110"
            >
              Join Kapagi <ChevronRight size={17} />
            </button>
          </>
        )}
      </section>

      {/* Chapters */}
      <section className="mt-8">
        <h2 className="font-display text-base font-bold">Pick a chapter</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Start with a continent, then play it whole or in smaller sub-region chapters — North,
          South, East, West, Central — so a run is a short deck, not a 54-country marathon. Every
          stage inside a chapter covers all of its countries, no sampling.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CHAPTERS.map((c) => {
            const active = props.chapter === c.id;
            const count = chapterCountries(c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                aria-label={`Chapter ${c.id}, ${count} countries`}
                onClick={() => props.onChapter(c.id)}
                className={`group overflow-hidden rounded-3xl border text-left shadow-lg shadow-black/25 transition ${
                  active ? "border-transparent" : "border-white/10 hover:border-white/25"
                }`}
                style={active ? { boxShadow: `0 0 0 2.5px ${c.color}, 0 14px 30px -12px ${c.color}` } : undefined}
              >
                <span className="relative block h-20 overflow-hidden sm:h-24">
                  <img
                    src={c.scene}
                    alt={`${c.id} landscape`}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#0d1220]/85 to-transparent" />
                  <span className="font-display absolute bottom-2 left-3 text-sm font-bold text-white">
                    {c.id}
                  </span>
                  <span
                    className="font-mono2 absolute bottom-2 right-3 rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{ background: c.color }}
                  >
                    {count}
                  </span>
                </span>
                <span className="block bg-[#151b30]/90 px-3 py-2.5 text-xs leading-snug text-[var(--dim)]">
                  {c.tagline}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-region chapters inside the picked continent */}
        {props.chapter !== "World Tour" && (
          <div className="mt-5">
            <h3 className="font-display text-sm font-bold">
              {props.chapter} chapters
            </h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Play the whole continent at once, or take it one sub-region at a time and get a
              break between chapters.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button
                type="button"
                aria-pressed={props.deck === props.chapter}
                aria-label={`Full ${props.chapter} chapter, ${chapterCountries(props.chapter).length} countries`}
                onClick={() => props.onDeck(props.chapter)}
                className={`rounded-3xl border bg-[#151b30]/90 p-4 text-left shadow-lg shadow-black/25 transition ${
                  props.deck === props.chapter
                    ? "border-transparent"
                    : "border-white/10 hover:border-white/25"
                }`}
                style={
                  props.deck === props.chapter
                    ? { boxShadow: `0 0 0 2.5px ${deckMeta.color}, 0 14px 30px -12px ${deckMeta.color}` }
                    : undefined
                }
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-white">
                    All of {props.chapter}
                  </span>
                  <span
                    className="font-mono2 rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{ background: deckMeta.color }}
                  >
                    {chapterCountries(props.chapter).length}
                  </span>
                </span>
                <span className="mt-1.5 block text-xs leading-snug text-[var(--dim)]">
                  The full continent in one run, no breaks.
                </span>
              </button>
              {subregionsOf(props.chapter).map((sub) => {
                const active = props.deck === sub.id;
                const subDeck = getDeck(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`Chapter ${sub.name}, ${deckCountries(sub.id).length} countries`}
                    onClick={() => props.onDeck(sub.id)}
                    className={`rounded-3xl border bg-[#151b30]/90 p-4 text-left shadow-lg shadow-black/25 transition ${
                      active ? "border-transparent" : "border-white/10 hover:border-white/25"
                    }`}
                    style={
                      active
                        ? { boxShadow: `0 0 0 2.5px ${subDeck.color}, 0 14px 30px -12px ${subDeck.color}` }
                        : undefined
                    }
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-white">{sub.name}</span>
                      <span
                        className="font-mono2 rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                        style={{ background: subDeck.color }}
                      >
                        {deckCountries(sub.id).length}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-xs leading-snug text-[var(--dim)]">
                      {subDeck.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Play modes */}
      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => props.onPlay("solo", [1, 2, 3])}
          className="group rounded-3xl bg-gradient-to-br from-[var(--pink)] to-[var(--purple)] p-5 text-left shadow-xl shadow-[#ff5c9e]/20 transition hover:brightness-110"
        >
          <span className="flex items-center justify-between">
            <Play size={26} className="text-white" />
            {bests.total > 0 && (
              <span className="font-mono2 rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold text-white">
                Best {bests.total}
              </span>
            )}
          </span>
          <span className="font-display mt-3 block text-lg font-bold text-white">Solo Run</span>
          <span className="mt-1 block text-sm text-white/85">
            All three stages back to back through {deckMeta.name}. {chapterTotal} questions against the clock.
          </span>
        </button>
        <button
          type="button"
          onClick={props.onCreateLobby}
          className="group rounded-3xl border border-[var(--blue)]/50 bg-[var(--blue)]/15 p-5 text-left shadow-xl shadow-black/30 transition hover:bg-[var(--blue)]/25"
        >
          <span className="flex items-center justify-between">
            <Users size={26} className="text-[var(--blue)]" />
            <span className="font-mono2 rounded-full bg-[var(--blue)]/25 px-2.5 py-1 text-xs font-semibold text-[#bcd4ff]">
              Invite link
            </span>
          </span>
          <span className="font-display mt-3 block text-lg font-bold text-white">Create a lobby</span>
          <span className="mt-1 block text-sm text-[var(--dim)]">
            Race your friends through {deckMeta.name}. Share a link and everyone plays the same questions.
          </span>
        </button>
        <button
          type="button"
          onClick={props.onJoinGlobal}
          className="group rounded-3xl border border-[var(--gold)]/45 bg-[var(--gold)]/10 p-5 text-left shadow-xl shadow-black/30 transition hover:bg-[var(--gold)]/20 sm:col-span-2"
        >
          <span className="flex items-center justify-between">
            <MapIcon size={26} className="text-[var(--gold)]" />
            <span className="font-mono2 flex items-center gap-1.5 rounded-full bg-[var(--gold)]/20 px-2.5 py-1 text-xs font-semibold text-[var(--gold)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--gold)]" /> Live
            </span>
          </span>
          <span className="font-display mt-3 block text-lg font-bold text-white">Global lobby</span>
          <span className="mt-1 block text-sm text-[var(--dim)]">
            Compete against everyone playing right now. A new round starts every minute.
          </span>
        </button>
        <form
          className="rounded-3xl border border-white/10 bg-[#151b30]/90 p-4 sm:col-span-2"
          onSubmit={(e) => { e.preventDefault(); if (codeInput.trim()) props.onJoinCode(codeInput); }}
        >
          <label htmlFor="lobby-code" className="text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
            Got an invite code?
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="lobby-code"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="KPG-AB12"
              autoCapitalize="characters"
              className="font-mono2 min-w-0 flex-1 rounded-xl border border-white/12 bg-[#0d1220] px-3 py-2.5 text-white placeholder:text-white/30"
            />
            <button
              type="submit"
              disabled={!codeInput.trim()}
              className="font-display shrink-0 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition enabled:hover:bg-white/20 disabled:opacity-40"
            >
              Join
            </button>
          </div>
          {props.lobbyError && !profile && (
            <p role="alert" className="mt-2 text-sm text-[#ff6b81]">{props.lobbyError}</p>
          )}
        </form>
      </section>

      {/* Stage cards */}
      <section className="mt-8">
        <h2 className="font-display text-base font-bold">The three stages</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Play one stage of the <span className="font-semibold text-white">{deckMeta.name}</span>{" "}
          chapter on its own, or run all three. Right answers pay 100 plus a speed bonus and streak
          bonus. A wrong answer costs 25.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {([1, 2, 3] as StageId[]).map((s) => {
            const meta = STAGE_META[s];
            const Icon = STAGE_ICONS[s];
            const best = props.bests.stages[s];
            return (
              <article
                key={s}
                className="flex flex-col rounded-3xl border border-white/10 bg-[#151b30]/90 p-5 shadow-lg shadow-black/25"
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ background: `${meta.color}24`, color: meta.color }}
                >
                  <Icon size={21} />
                </span>
                <h3 className="font-display mt-3 text-sm font-bold" style={{ color: meta.color }}>
                  Stage {s} · {meta.name}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-snug text-[var(--dim)]">{meta.blurb}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-mono2 text-xs text-[var(--dim)]">
                    {chapterQuestionCount(s, props.deck)} questions
                    {best ? ` · Best ${best}` : ""}
                  </span>
                  <button
                    type="button"
                    aria-label={`Play stage ${s}, ${meta.name}`}
                    onClick={() => props.onPlay("solo", [s])}
                    className="rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
                    style={{ background: meta.color }}
                  >
                    Play
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Global scoreboard */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-display text-base font-bold">Global scoreboard</h2>
          <span className="font-mono2 rounded-full bg-[var(--purple)]/20 px-2.5 py-1 text-xs font-semibold text-[#cdbcfb]">
            Preview board
          </span>
        </div>
        <p className="mt-1.5 text-sm font-medium text-white sm:text-base">
          See users that are competing to show how well they know the world.
        </p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Every player flies their home flag. The other names are template players standing in
          until real accounts go live with the backend — your row is your own best full run.
        </p>
        <ol className="mt-4 space-y-2">
          {scoreboardRows(props).map((row) => (
            <li
              key={row.name}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                row.isYou
                  ? "border border-[var(--gold)]/50 bg-[var(--gold)]/10"
                  : "border border-white/8 bg-[#151b30]/90"
              }`}
            >
              <span className="font-mono2 w-6 text-sm font-bold text-[var(--dim)]">{row.rank}</span>
              {row.countryCode && FLAGS[row.countryCode] ? (
                <img
                  src={FLAGS[row.countryCode]}
                  alt={`Flag of ${row.countryName}`}
                  className="h-6 w-9 shrink-0 rounded-[4px] object-cover ring-1 ring-white/25"
                />
              ) : (
                <span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-[4px] bg-white/10 text-xs font-bold">
                  {row.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {row.name}
                  {row.isYou ? " (you)" : ""}
                  {row.ai ? " (AI)" : ""}
                </span>
                <span className="block truncate text-xs text-[var(--dim)]">{row.countryName}</span>
              </span>
              <span className="font-mono2 ml-auto font-bold text-[var(--gold)]">
                {row.score > 0 ? row.score.toLocaleString() : "—"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-8 text-center text-xs leading-relaxed text-[var(--dim)]">
        Flags from FlagCDN · Map shapes from Natural Earth data · Globe surface is the NASA Blue
        Marble photographic earth texture · Place and chapter photos from Wikimedia Commons and
        public photo libraries · Hero photo by NASA (via Unsplash). Template
        players are simulated for this preview.
      </p>
    </main>
  );
}

function HostSelect({ hostId, playerName, chapter, onPick, onStart, onBack }: {
  hostId: HostId;
  playerName: string;
  chapter: string;
  onPick: (id: HostId) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const [playing, setPlaying] = useState<HostId | null>(null);
  const host = getHost(hostId);

  // Warm up the chosen host's welcome speech while the player decides, so
  // the game opens with no wait. Debounced so flicking through hosts
  // doesn't generate every one.
  useEffect(() => {
    const t = window.setTimeout(() => {
      voice.setHost(hostId);
      voice.prefetch(openingSpeech(getHost(hostId), playerName, chapterPlan(chapter)), "welcome");
    }, 900);
    return () => window.clearTimeout(t);
  }, [hostId, playerName, chapter]);

  useEffect(() => () => voice.stop(), []);

  const preview = (id: HostId) => {
    voice.unlock();
    voice.setHost(id);
    setPlaying(id);
    voice.speak(getHost(id).preview, () => setPlaying((p) => (p === id ? null : p)), "preview");
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4">
      <div className="rise-in text-center">
        <p className="font-mono2 text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">Before we begin</p>
        <h2 className="font-display mt-2 text-3xl font-black sm:text-4xl">Choose your host</h2>
        <p className="mx-auto mt-2 max-w-md text-base text-[var(--dim)]">
          Your host welcomes you, tells the story of each chapter, shares a fun fact when you are right, and roasts you when you are not.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {HOSTS.map((h) => {
          const active = h.id === hostId;
          return (
            <div
              key={h.id}
              className="rise-in rounded-3xl border p-4 text-left shadow-lg shadow-black/25 transition"
              style={{
                borderColor: active ? h.color : "rgba(255,255,255,0.12)",
                background: active ? `${h.color}1f` : "rgba(21,27,48,0.9)",
              }}
            >
              <button
                type="button"
                onClick={() => onPick(h.id)}
                aria-pressed={active}
                className="flex w-full items-start gap-3 text-left"
              >
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                  style={{ background: `${h.color}33`, color: h.color }}
                >
                  {active ? <Check size={22} /> : <Mic size={20} />}
                </span>
                <span className="min-w-0">
                  <span className="font-display block text-lg font-bold text-white">{h.name}</span>
                  <span className="block text-sm text-[var(--dim)]">{h.tagline}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => preview(h.id)}
                className="mt-3 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <Play size={14} /> {playing === h.id ? "Speaking…" : "Hear me"}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          className="font-display flex items-center gap-2 rounded-2xl px-9 py-4 text-lg font-bold text-white shadow-lg transition hover:brightness-110"
          style={{ background: host.color, boxShadow: `0 12px 34px -10px ${host.color}` }}
        >
          Play with {host.name} <ChevronRight size={21} />
        </button>
        <button type="button" onClick={onBack} className="py-1 text-base text-[var(--dim)] underline-offset-4 hover:underline">
          Back
        </button>
      </div>
    </main>
  );
}

function ResultsScreen({ result, newBest, inLobby, onReplay, onHome }: {
  result: RunResult;
  newBest: boolean;
  inLobby: boolean;
  onReplay: () => void;
  onHome: () => void;
}) {
  const rank = result.standings ? result.standings.findIndex((s) => s.isYou) + 1 : 0;
  const accuracy = result.questionCount > 0 ? Math.round((result.correctCount / result.questionCount) * 100) : 0;
  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-4">
      <div className="rise-in rounded-3xl border border-white/10 bg-[#151b30]/90 p-6 text-center shadow-xl shadow-black/30">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gold)]/20 text-[var(--gold)]">
          {rank === 1 ? <Crown size={27} /> : <Trophy size={27} />}
        </span>
        <h2 className="font-display mt-3 text-2xl font-black">
          {result.standings ? (rank === 1 ? "You win the room" : `You placed #${rank}`) : "Run complete"}
        </h2>
        <p className="font-mono2 mt-2 text-5xl font-bold text-[var(--gold)]">{result.totalScore}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">total points</p>
        {newBest && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--green)]/15 px-3 py-1 text-sm font-semibold text-[var(--green)]">
            <Sparkles size={15} /> New personal best
          </p>
        )}
        <div className="font-mono2 mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-sm text-[var(--dim)]">
          <span>{result.correctCount}/{result.questionCount} correct</span>
          <span>{accuracy}% accuracy</span>
          <span>Best streak ×{result.bestStreak}</span>
        </div>
      </div>

      <div className="mt-4 rounded-3xl border border-white/10 bg-[#151b30]/90 p-5 shadow-lg shadow-black/25">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-[var(--dim)]">Stage breakdown</h3>
        <div className="mt-3 space-y-3">
          {result.stages.map((s) => {
            const meta = STAGE_META[s.stage];
            const pct = Math.min(100, Math.max(2, (s.score / Math.max(1, s.total * 250)) * 100));
            return (
              <div key={s.stage}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold" style={{ color: meta.color }}>
                    Stage {s.stage} · {meta.name}
                  </span>
                  <span className="font-mono2 text-[var(--dim)]">
                    {s.correct}/{s.total} · <span className="font-bold text-white">{s.score}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: meta.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {result.chapters.length > 1 && (
        <div className="mt-4 rounded-3xl border border-white/10 bg-[#151b30]/90 p-5 shadow-lg shadow-black/25">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-[var(--dim)]">Chapter breakdown</h3>
          <ol className="mt-3 space-y-2">
            {result.chapters.map((c, i) => (
              <li key={c.title} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-2.5">
                <span className="font-mono2 w-6 text-sm font-bold text-[var(--dim)]">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.title}</span>
                  <span className="block text-xs text-[var(--dim)]">{c.area} · {c.correct}/{c.total} correct</span>
                </span>
                <span className="font-mono2 font-bold">{c.score}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.standings && (
        <div className="mt-4 rounded-3xl border border-white/10 bg-[#151b30]/90 p-5 shadow-lg shadow-black/25">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-[var(--dim)]">
            Final standings <span className="normal-case tracking-normal">{inLobby ? "· as the lobby stands" : "· mock race"}</span>
          </h3>
          <ol className="mt-3 space-y-2">
            {result.standings.map((s, i) => (
              <li
                key={s.name}
                className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 ${
                  s.isYou ? "border border-[var(--gold)]/50 bg-[var(--gold)]/10" : "bg-white/[0.03]"
                }`}
              >
                <span className="font-mono2 w-6 text-sm font-bold text-[var(--dim)]">{i + 1}</span>
                <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                <span className="font-medium">
                  {s.isYou ? "You" : s.name}
                  {s.ai ? " (AI)" : ""}
                </span>
                <span className="font-mono2 ml-auto font-bold">{s.score}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onReplay}
          className="font-display flex items-center justify-center gap-2 rounded-2xl bg-[var(--pink)] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#ff5c9e]/25 transition hover:brightness-110"
        >
          <RotateCcw size={17} /> {inLobby ? "Back to lobby" : "Play again"}
        </button>
        <button
          type="button"
          onClick={onHome}
          className="font-display flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-white transition hover:bg-white/10"
        >
          <Home size={17} /> Home
        </button>
      </div>
    </main>
  );
}
