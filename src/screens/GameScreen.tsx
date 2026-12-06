import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronRight, Flag, Flame, Map as MapIcon, MapPin, Maximize, Mic, MicOff, Minimize, Minus, Plus, RotateCcw, X } from "lucide-react";
import {
MOCK_PLAYERS,
getDeck,
type Country,
} from "../data/countries";
import { FLAGS } from "../data/flags";
import { MAP_SHAPES } from "../data/mapPaths";
import {
QUESTION_SECONDS,
STAGE_META,
buildStageQuestions,
chapterQuestionCount,
rivalGain,
scoreAnswer,
type MapScope,
type Question,
type StageId,
} from "../game/engine";
import { praiseLine, roastLine } from "../data/host";
import { recapLine, type Host } from "../data/hosts";
import { chapterPlan, chapterSpeech, openingSpeech } from "../data/story";
import { sound } from "../lib/sound";
import { voice } from "../lib/voice";
import { useFullscreen } from "../lib/useFullscreen";
import { lobbyService, useLobby } from "../lib/lobby";

export interface StageResult {
  stage: StageId;
  score: number;
  correct: number;
  total: number;
}

export interface Standing {
  name: string;
  color: string;
  score: number;
  isYou: boolean;
  ai?: boolean;
  /** Overall rank when only part of the field is shown. */
  rank?: number;
}

export interface ChapterResult {
  title: string;
  area: string;
  score: number;
  correct: number;
  total: number;
}

/** A stage result tagged with the chapter (leg) it was played in. */
interface LegStageResult extends StageResult {
  leg: number;
}

export interface RunResult {
  totalScore: number;
  stages: StageResult[];
  chapters: ChapterResult[];
  correctCount: number;
  questionCount: number;
  bestStreak: number;
  standings: Standing[] | null;
}

interface Props {
  mode: "solo" | "multi";
  stages: StageId[];
  /** Deck id: a continent, a sub-region chapter, or "World Tour". */
  chapter: string;
  playerName: string;
  /** The game-show host the player picked. */
  host: Host;
  /** Multiplayer: questions are seeded so every player gets the same ones. */
  seed?: number;
  /** Multiplayer: the lobby whose live standings this run feeds. */
  live?: { code: string; meId: string };
  /** Host voice switch (already accounts for the master mute). */
  voiceOn: boolean;
  onToggleVoice: () => void;
  onFinish: (r: RunResult) => void;
  onExit: () => void;
}

function viewBoxFor(scope: MapScope, targetCode: string, scopeCodes?: string[]): string {
  if (scope === "Full Globe" || targetCode === "fj") return "0 0 960 480";
  const codeSet = scopeCodes ? new Set(scopeCodes) : null;
  const members = Object.entries(MAP_SHAPES).filter(([code]) => {
    if (code === "fj") return false;
    return codeSet ? codeSet.has(code) : true;
  });
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [, s] of members) {
    minX = Math.min(minX, s.bbox[0]); minY = Math.min(minY, s.bbox[1]);
    maxX = Math.max(maxX, s.bbox[2]); maxY = Math.max(maxY, s.bbox[3]);
  }
  const pad = 34;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(960, maxX + pad); maxY = Math.min(480, maxY + pad);
  // Keep a sane aspect so shapes do not stretch.
  const w = maxX - minX, h = maxY - minY;
  if (w / h < 1.15) {
    const nw = h * 1.15, extra = (nw - w) / 2;
    minX = Math.max(0, minX - extra); maxX = Math.min(960, minX + nw);
  }
  return `${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}`;
}

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function parseViewBox(s: string): ViewBox {
  const [x = 0, y = 0, w = 960, h = 480] = s.split(/\s+/).map(Number);
  return { x, y, w, h };
}

/** Keep a zoomed view inside the chapter's base view: never smaller
 *  than a tenth of the base width (10x zoom), never larger, and never
 *  panned off the edge of the base frame. */
function clampView(v: ViewBox, base: ViewBox): ViewBox {
  const w = Math.min(base.w, Math.max(base.w / 10, v.w));
  const h = (w / base.w) * base.h;
  const x = Math.min(base.x + base.w - w, Math.max(base.x, v.x));
  const y = Math.min(base.y + base.h - h, Math.max(base.y, v.y));
  return { x, y, w, h };
}

/**
 * Stage 2's map, now properly explorable: the player can open it full
 * screen, zoom with buttons / scroll wheel / pinch / double-tap (up to
 * 10x), and drag to pan while zoomed. The view resets for every new
 * question because the parent keys this component per question.
 */
function MapStage({ question }: { question: Question }) {
  const baseStr = useMemo(
    () => viewBoxFor(question.scope ?? "Full Globe", question.target.code, question.scopeCodes),
    [question],
  );
  const base = useMemo(() => parseViewBox(baseStr), [baseStr]);
  const [view, setView] = useState<ViewBox>(base);
  const fs = useFullscreen<HTMLDivElement>();
  const viewportRef = useRef<HTMLDivElement>(null);
  const shapes = useMemo(() => Object.entries(MAP_SHAPES), []);
  const target = MAP_SHAPES[question.target.code];
  const zoomLevel = base.w / view.w;
  const isZoomed =
    zoomLevel > 1.01 || Math.abs(view.x - base.x) > 0.5 || Math.abs(view.y - base.y) > 0.5;

  const zoomAtCenter = useCallback(
    (factor: number) => {
      setView((v) => {
        const nw = Math.min(base.w, Math.max(base.w / 10, v.w * factor));
        const f = nw / v.w;
        const cx = v.x + v.w / 2;
        const cy = v.y + v.h / 2;
        return clampView(
          { x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f, w: nw, h: v.h * f },
          base,
        );
      });
    },
    [base],
  );

  // Wheel zoom needs a non-passive listener so the page does not scroll
  // away while the player is studying the map.
  const zoomFnRef = useRef(zoomAtCenter);
  zoomFnRef.current = zoomAtCenter;
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomFnRef.current(e.deltaY < 0 ? 0.82 : 1.22);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // Re-attach when full screen toggles: the overlay fallback renders
    // the tree through a portal, which replaces the viewport's DOM
    // node — a listener bound once on mount would stay on the detached
    // node and wheel zoom would be dead in full screen.
  }, [fs.overlayFull]);

  // Drag to pan (one pointer), pinch to zoom (two pointers). Start
  // snapshots live in refs so a move never reads a stale view.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragStart = useRef<{ sx: number; sy: number; view: ViewBox } | null>(null);
  const pinchStart = useRef<{ dist: number; view: ViewBox } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointers.current.size === 1) {
      dragStart.current = { sx: e.clientX, sy: e.clientY, view };
      pinchStart.current = null;
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) {
        pinchStart.current = {
          dist: Math.hypot(a.x - b.x, a.y - b.y),
          view,
        };
      }
      dragStart.current = null;
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    if (pinchStart.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart.current.dist > 0 && d > 0) {
        const start = pinchStart.current.view;
        const nw = Math.min(base.w, Math.max(base.w / 10, start.w * (pinchStart.current.dist / d)));
        const f = nw / start.w;
        const cx = start.x + start.w / 2;
        const cy = start.y + start.h / 2;
        setView(
          clampView(
            { x: cx - (cx - start.x) * f, y: cy - (cy - start.y) * f, w: nw, h: start.h * f },
            base,
          ),
        );
      }
      return;
    }
    if (dragStart.current && pointers.current.size === 1) {
      const start = dragStart.current;
      const scale = start.view.w / rect.width;
      const dx = (e.clientX - start.sx) * scale;
      const dy = (e.clientY - start.sy) * scale;
      setView(clampView({ ...start.view, x: start.view.x - dx, y: start.view.y - dy }, base));
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      dragStart.current = null;
      pinchStart.current = null;
    } else if (pointers.current.size === 1) {
      const [p] = [...pointers.current.values()];
      if (p) dragStart.current = { sx: p.x, sy: p.y, view };
      pinchStart.current = null;
    }
  };

  const btnCls =
    "flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0d1220]/85 text-white backdrop-blur transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40";
  const buttons = (
    <>
      {isZoomed && (
        <span
          className="font-mono2 mr-0.5 rounded-full bg-black/45 px-2.5 py-1.5 text-xs font-semibold text-white"
          aria-label={`Map zoom level, ${Math.round(zoomLevel * 100)} percent`}
        >
          {Math.round(zoomLevel * 100)}%
        </span>
      )}
      <button type="button" aria-label="Zoom in on the map" onClick={() => zoomAtCenter(0.6)} className={btnCls}>
        <Plus size={18} />
      </button>
      <button
        type="button"
        aria-label="Zoom out from the map"
        onClick={() => zoomAtCenter(1.65)}
        disabled={!isZoomed}
        className={btnCls}
      >
        <Minus size={18} />
      </button>
      <button
        type="button"
        aria-label="Reset map view"
        onClick={() => setView(base)}
        disabled={!isZoomed}
        className={btnCls}
      >
        <RotateCcw size={17} />
      </button>
      <button
        type="button"
        aria-label={fs.isFull ? "Exit full screen map" : "Make the map full screen"}
        onClick={() => void fs.toggle()}
        className={btnCls}
      >
        {fs.isFull ? <Minimize size={18} /> : <Maximize size={18} />}
      </button>
    </>
  );

  const tree = (
    <div
      ref={fs.ref}
      className={
        fs.isFull
          ? `flex flex-col bg-[#0d1220] p-3 sm:p-5 ${fs.overlayFull ? "fixed inset-0 z-[80] h-dvh" : "h-full"}`
          : "relative"
      }
    >
      {fs.isFull && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-semibold text-white">
              Which country is highlighted
              {question.scope && question.scope !== "Full Globe" ? ` in ${question.scope}` : ""}?
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Zoom and pan to study the shape. The timer keeps running, so exit full screen to
              answer.
            </p>
          </div>
          <button
            type="button"
            aria-label="Exit full screen map"
            onClick={() => void fs.exit()}
            className={`${btnCls} shrink-0`}
          >
            <Minimize size={18} />
          </button>
        </div>
      )}
      <div className={fs.isFull ? "relative min-h-0 flex-1" : "relative"}>
        <div
          ref={viewportRef}
          className={`cursor-grab touch-none select-none overflow-hidden rounded-2xl active:cursor-grabbing ${
            fs.isFull ? "h-full" : ""
          }`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => zoomAtCenter(0.55)}
        >
          <svg
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            className={fs.isFull ? "block h-full w-full" : "mx-auto block h-auto w-full max-w-xl"}
            role="img"
            aria-label="World map with one country highlighted. Drag to pan, scroll or pinch to zoom, or open it full screen."
          >
            <rect x="-2000" y="-2000" width="5000" height="5000" fill="#10182e" />
            {shapes.map(([code, s]) =>
              code === question.target.code ? null : (
                <path key={code} d={s.d} fill="#26335c" stroke="#0d1220" strokeWidth="0.7" />
              ),
            )}
            {target && (
              <>
                <path d={target.d} fill={STAGE_META[2].color} opacity="0.35" stroke="none" transform="scale(1)" />
                <path
                  d={target.d}
                  fill={STAGE_META[2].color}
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  className="target-pulse"
                />
              </>
            )}
          </svg>
        </div>
        <div className="absolute bottom-2 right-2 z-10 flex items-center gap-2">{buttons}</div>
      </div>
      {fs.isFull ? (
        <p className="mt-3 text-center text-xs leading-snug text-[var(--dim)]">
          {Math.round(zoomLevel * 100)}% zoom · drag to pan · scroll, pinch or double-tap to zoom
        </p>
      ) : (
        <p className="px-2 pt-2 text-center text-xs leading-snug text-[var(--dim)]">
          Drag to pan · scroll, pinch or double-tap to zoom · the expand button makes the map full
          screen
        </p>
      )}
    </div>
  );
  return fs.overlayFull ? createPortal(tree, document.body) : tree;
}

/** Full-screen realistic backdrop for gameplay: the deck's real photo
 *  (sub-region chapters use their continent's photo), dimmed under a
 *  navy wash so the quiz stays front and center. */
function SceneBackdrop({ chapter }: { chapter: string }) {
  const meta = getDeck(chapter);
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <img src={meta.scene} alt="" className="h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-[#0d1220]/72" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0d1220]/60 via-transparent to-[#0d1220]/85" />
    </div>
  );
}

export function GameScreen({ mode, stages, chapter: runDeck, playerName, host, seed, live, voiceOn, onToggleVoice, onFinish, onExit }: Props) {
  // The run is a journey of chapters (one per sub-region), each played
  // through every selected stage, with a score recap in between.
  const legs = useMemo(() => chapterPlan(runDeck), [runDeck]);
  const [legIdx, setLegIdx] = useState(0);
  const leg = legs[legIdx]!;
  const chapter = leg.deckId;
  const [stageIdx, setStageIdx] = useState(0);
  const stage = stages[stageIdx]!;
  const [phase, setPhase] = useState<"intro" | "playing" | "recap">("intro");
  const [recap, setRecap] = useState<{ score: number; correct: number; total: number; runTotal: number; line: string } | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [selected, setSelected] = useState<string | null>(null); // country code, or "timeout"
  const [score, setScore] = useState(0);
  const [stageScore, setStageScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [stageCorrect, setStageCorrect] = useState(0);
  const [lastGain, setLastGain] = useState<number | null>(null);
  /** The host's current line: a fun fact after a correct answer, a
   *  roast after a wrong one. Shown as a caption and spoken aloud. */
  const [hostLine, setHostLine] = useState<{ text: string; kind: "fact" | "roast" } | null>(null);
  const [stageResults, setStageResults] = useState<LegStageResult[]>([]);
  const [rivalScores, setRivalScores] = useState<Record<string, number>>(
    () => Object.fromEntries(MOCK_PLAYERS.map((p) => [p.name, 0])),
  );
  const advanceTimer = useRef<number | null>(null);
  /** Hard cap on the post-answer pause when narration never reports
   *  back (voice toggled mid-line, engine hiccup): the game moves on. */
  const advanceFallback = useRef<number | null>(null);
  const lastTickSecond = useRef<number>(QUESTION_SECONDS);
  const finishedRef = useRef(false);

  const lobby = useLobby(live?.code ?? null);
  const lobbyRef = useRef(lobby);
  useEffect(() => { lobbyRef.current = lobby; }, [lobby]);

  const question = questions[qIdx];
  const chapterMeta = getDeck(chapter);

  // Use the picked host's voice, then open each chapter with its story
  // (the very first one with the welcome). The line was prefetched, so
  // it starts straight away.
  useEffect(() => { voice.setHost(host.id); }, [host.id]);
  useEffect(() => {
    if (phase !== "intro" || stageIdx !== 0) return;
    if (legIdx === 0) {
      voice.speak(openingSpeech(host, playerName, legs), undefined, "welcome");
    } else {
      voice.speak(chapterSpeech(leg, legIdx, legs.length), undefined, "story");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, legIdx, stageIdx]);

  // While a question is on screen, generate the host's lines for it in
  // the background so the answer reaction plays with no wait: the praise
  // right away, and each wrong option's roast when the player reaches for it.
  const prepared = useRef<{ praise: string; timeout: string; roasts: Record<string, string> }>({
    praise: "", timeout: "", roasts: {},
  });
  useEffect(() => {
    if (phase !== "playing" || !question) return;
    const roasts: Record<string, string> = {};
    for (const o of question.options) {
      if (o.code !== question.target.code) roasts[o.code] = roastLine(o, question.target);
    }
    prepared.current = {
      praise: praiseLine(question.target),
      timeout: roastLine(null, question.target),
      roasts,
    };
    voice.prefetch(prepared.current.praise, "fact");
  }, [phase, question]);

  function warmRoast(code: string) {
    const line = prepared.current.roasts[code];
    if (line && selected === null) voice.prefetch(line, "roast");
  }

  // Countdown.
  useEffect(() => {
    if (phase !== "playing" || selected !== null) return;
    const iv = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, +(t - 0.1).toFixed(2)));
    }, 100);
    return () => window.clearInterval(iv);
  }, [phase, selected, qIdx]);

  // Tick sound + timeout.
  useEffect(() => {
    if (phase !== "playing" || selected !== null || !question) return;
    const whole = Math.ceil(timeLeft);
    if (whole <= 5 && whole >= 1 && whole !== lastTickSecond.current) {
      lastTickSecond.current = whole;
      sound.tick();
    }
    if (whole === 3 && prepared.current.timeout) voice.prefetch(prepared.current.timeout, "roast");
    if (timeLeft <= 0) answer(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase, selected, question]);

  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    if (advanceFallback.current) window.clearTimeout(advanceFallback.current);
    voice.stop();
  }, []);

  // Turning the voice off mid-run silences the host at once.
  useEffect(() => {
    if (!voiceOn) voice.stop();
  }, [voiceOn]);

  const exitRun = useCallback(() => {
    voice.stop();
    onExit();
  }, [onExit]);

  function startStage() {
    sound.tap();
    voice.stop();
    setHostLine(null);
    setQuestions(buildStageQuestions(stage, chapter, seed === undefined ? undefined : seed * 100 + legIdx * 10 + stage));
    setQIdx(0);
    setStageScore(0);
    setStageCorrect(0);
    setSelected(null);
    setLastGain(null);
    setTimeLeft(QUESTION_SECONDS);
    lastTickSecond.current = QUESTION_SECONDS;
    setPhase("playing");
    // Get the next chapter's story ready while the player is busy.
    const next = legs[legIdx + 1];
    if (stageIdx === 0 && next) voice.prefetch(chapterSpeech(next, legIdx + 1, legs.length), "story");
  }

  function nextChapter() {
    sound.tap();
    voice.stop();
    setRecap(null);
    setLegIdx(legIdx + 1);
    setStageIdx(0);
    setPhase("intro");
  }

  function answer(choice: Country | null) {
    if (!question || selected !== null) return;
    const correct = choice?.code === question.target.code;
    const gain = scoreAnswer(correct, timeLeft, streak);
    const newScore = Math.max(0, score + gain);
    const newStageScore = Math.max(0, stageScore + gain);
    if (correct) {
      sound.correct();
      const ns = streak + 1;
      setStreak(ns);
      bestStreakRef.current = Math.max(bestStreakRef.current, ns);
      setCorrectCount((c) => c + 1);
      setStageCorrect((c) => c + 1);
    } else {
      sound.wrong();
      setStreak(0);
    }
    setScore(newScore);
    setStageScore(newStageScore);
    setLastGain(gain);
    setSelected(choice ? choice.code : "timeout");
    if (live) lobbyService.reportScore(live.code, live.meId, newScore, "playing");
    if (mode === "multi" && !live) {
      const next = { ...rivalScoresRef.current };
      for (const p of MOCK_PLAYERS) next[p.name] = Math.max(0, (next[p.name] ?? 0) + rivalGain(p.skill));
      rivalScoresRef.current = next;
      setRivalScores(next);
    }
    // The host speaks: a fun fact about the country on a correct
    // answer, a roast on a wrong pick or a timeout. The game moves on
    // when the line finishes (with a beat so the answer colours land
    // first); with the voice off or unsupported it keeps the old
    // 1.5s pause. A fallback timer guarantees the run never stalls
    // on narration.
    const line = correct
      ? prepared.current.praise || praiseLine(question.target)
      : (choice ? prepared.current.roasts[choice.code] : prepared.current.timeout)
        || roastLine(choice, question.target);
    setHostLine({ text: line, kind: correct ? "fact" : "roast" });
    let movedOn = false;
    const moveOn = () => {
      if (movedOn) return;
      movedOn = true;
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
      if (advanceFallback.current) window.clearTimeout(advanceFallback.current);
      advance(newScore, newStageScore);
    };
    const answeredAt = Date.now();
    advanceFallback.current = window.setTimeout(moveOn, 16000);
    voice.speak(line, () => {
      const wait = Math.max(0, 1500 - (Date.now() - answeredAt));
      advanceTimer.current = window.setTimeout(moveOn, wait);
    }, correct ? "fact" : "roast");
  }

  function advance(currentScore: number, currentStageScore: number) {
    setSelected(null);
    setLastGain(null);
    setHostLine(null);
    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
      setTimeLeft(QUESTION_SECONDS);
      lastTickSecond.current = QUESTION_SECONDS;
      return;
    }
    // Stage complete. Counters come from refs: advance() runs inside a
    // timer, where the state captured by this closure may lag one answer.
    const result: LegStageResult = {
      stage,
      score: currentStageScore,
      correct: stageCorrectRef.current,
      total: questions.length,
      leg: legIdx,
    };
    const allResults = [...stageResults, result];
    setStageResults(allResults);
    if (stageIdx + 1 < stages.length) {
      sound.stageClear();
      setStageIdx(stageIdx + 1);
      setPhase("intro");
    } else if (legIdx + 1 < legs.length) {
      // Chapter complete: a score recap and a breather before the next one.
      sound.stageClear();
      const mine = allResults.filter((r) => r.leg === legIdx);
      const cScore = mine.reduce((n, r) => n + r.score, 0);
      const cCorrect = mine.reduce((n, r) => n + r.correct, 0);
      const cTotal = mine.reduce((n, r) => n + r.total, 0);
      const line = recapLine(host, leg.title, cCorrect, cTotal, cScore);
      setRecap({ score: cScore, correct: cCorrect, total: cTotal, runTotal: currentScore, line });
      setPhase("recap");
      voice.speak(line, undefined, "recap");
    } else if (!finishedRef.current) {
      finishedRef.current = true;
      sound.stageClear();
      if (live) lobbyService.reportScore(live.code, live.meId, currentScore, "lobby");
      const liveStandings = (): Standing[] =>
        (lobbyRef.current?.players ?? [])
          .filter((p) => p.id === live!.meId || p.score > 0)
          .map((p) => ({
            name: p.name,
            color: p.color,
            score: p.id === live!.meId ? currentScore : p.score,
            isYou: p.id === live!.meId,
            ai: p.bot,
          }))
          .sort((a, b) => b.score - a.score);
      const standings: Standing[] | null = live
        ? liveStandings()
        : mode === "multi"
        ? [
            { name: playerName, color: "#ffffff", score: currentScore, isYou: true },
            ...MOCK_PLAYERS.map((p) => ({
              name: p.name,
              color: p.color,
              score: rivalScoresRef.current[p.name] ?? 0,
              isYou: false,
              ai: p.ai,
            })),
          ].sort((a, b) => b.score - a.score)
        : null;
      onFinish({
        totalScore: currentScore,
        stages: stages.map((st) => {
          const rs = allResults.filter((r) => r.stage === st);
          return {
            stage: st,
            score: rs.reduce((n, r) => n + r.score, 0),
            correct: rs.reduce((n, r) => n + r.correct, 0),
            total: rs.reduce((n, r) => n + r.total, 0),
          };
        }),
        chapters: legs.map((l, i) => {
          const rs = allResults.filter((r) => r.leg === i);
          return {
            title: l.title,
            area: l.area,
            score: rs.reduce((n, r) => n + r.score, 0),
            correct: rs.reduce((n, r) => n + r.correct, 0),
            total: rs.reduce((n, r) => n + r.total, 0),
          };
        }),
        correctCount: correctCountRef.current,
        questionCount: allResults.reduce((sum, r) => sum + r.total, 0),
        bestStreak: bestStreakRef.current,
        standings,
      });
    }
  }

  // Refs mirror the counters so advance() (called from a timer) never reads stale state.
  const stageCorrectRef = useRef(0);
  const correctCountRef = useRef(0);
  const bestStreakRef = useRef(0);
  const rivalScoresRef = useRef<Record<string, number>>(
    Object.fromEntries(MOCK_PLAYERS.map((p) => [p.name, 0])),
  );
  useEffect(() => { stageCorrectRef.current = stageCorrect; }, [stageCorrect]);
  useEffect(() => { correctCountRef.current = correctCount; }, [correctCount]);
  useEffect(() => { setStageCorrect(0); stageCorrectRef.current = 0; }, [stageIdx]);

  const meta = STAGE_META[stage];
  const standingsLive: Standing[] = useMemo(() => {
    if (live) {
      const all = (lobby?.players ?? [])
        .filter((p) => p.id === live.meId || p.status === "playing")
        .map((p) => ({
          name: p.name, color: p.color, score: p.id === live.meId ? score : p.score, isYou: p.id === live.meId, ai: p.bot,
        }))
        .sort((a, b) => b.score - a.score)
        .map((p, i) => ({ ...p, rank: i + 1 }));
      // Top five plus the player's own row if they are further down.
      const top = all.slice(0, 5);
      const me = all.find((p) => p.isYou);
      return me && !top.includes(me) ? [...top, me] : top;
    }
    if (mode !== "multi") return [];
    return [
      { name: playerName, color: "#ffffff", score, isYou: true },
      ...MOCK_PLAYERS.map((p) => ({
        name: p.name, color: p.color, score: rivalScores[p.name] ?? 0, isYou: false, ai: p.ai,
      })),
    ].sort((a, b) => b.score - a.score);
  }, [mode, live, lobby, playerName, score, rivalScores]);

  if (phase === "intro") {
    const count = chapterQuestionCount(stage, chapter);
    return (
      <div className="relative">
        <SceneBackdrop chapter={chapter} />
        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col items-center justify-center px-4 py-10 text-center">
          <div className="rise-in flex flex-col items-center rounded-[28px] border border-white/12 bg-[#10182e]/85 px-6 py-9 shadow-2xl shadow-black/50 backdrop-blur-md sm:px-10">
            <span
              className="font-mono2 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest"
              style={{ background: `${meta.color}26`, color: meta.color }}
            >
              {legs.length > 1 ? `Chapter ${legIdx + 1} of ${legs.length} · ` : ""}Stage {stageIdx + 1} of {stages.length}
            </span>
            {stageIdx === 0 && (
              <>
                <h2 className="font-display mt-5 text-3xl font-bold text-white sm:text-4xl">{leg.title}</h2>
                <p className="mt-3 max-w-md text-lg italic leading-relaxed text-white/85">{leg.story}</p>
                <p className="font-mono2 mt-3 text-xs font-semibold uppercase tracking-widest" style={{ color: host.color }}>
                  Your host · {host.name}
                </p>
              </>
            )}
            <h3
              className={`font-display font-bold ${stageIdx === 0 ? "mt-7 text-2xl" : "mt-5 text-4xl sm:text-5xl"}`}
              style={{ color: meta.color }}
            >
              {meta.name}
            </h3>
            <p className="mt-3 max-w-md text-lg leading-relaxed text-[var(--dim)]">{meta.blurb}</p>
            <p className="mt-4 max-w-md text-base text-[var(--dim)]">
              This chapter covers{" "}
              <span className="font-semibold text-white">every country in {chapterMeta.name}</span>
              {stage === 3 ? ", one famous place at a time" : ""}.
            </p>
            <div className="font-mono2 mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-base text-[var(--dim)]">
              <span>{count} questions</span>
              <span aria-hidden="true">·</span>
              <span>{QUESTION_SECONDS}s each</span>
              <span aria-hidden="true">·</span>
              <span>wrong answer −25</span>
            </div>
            <p className="mt-4 flex max-w-md items-center justify-center gap-2 text-base text-[var(--dim)]">
              {voiceOn ? <Mic size={16} className="shrink-0 text-[var(--gold)]" /> : <MicOff size={16} className="shrink-0" />}
              {voiceOn
                ? `${host.name} calls every answer out loud: a fun fact when you're right, a roast when you're not.`
                : "Host voice is off. Turn it on and every answer gets a fun fact or a roast, out loud."}
            </p>
            <button
              type="button"
              onClick={startStage}
              className="font-display mt-9 flex items-center gap-2 rounded-2xl px-9 py-4 text-lg font-bold text-white shadow-lg transition hover:brightness-110"
              style={{ background: meta.color, boxShadow: `0 12px 34px -10px ${meta.color}` }}
            >
              Start Stage {stage} <ChevronRight size={21} />
            </button>
            <button type="button" onClick={exitRun} className="mt-4 py-1 text-base text-[var(--dim)] underline-offset-4 hover:underline">
              Quit run
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "recap" && recap) {
    const nextLeg = legs[legIdx + 1]!;
    const pct = recap.total > 0 ? Math.round((recap.correct / recap.total) * 100) : 0;
    return (
      <div className="relative">
        <SceneBackdrop chapter={chapter} />
        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col items-center justify-center px-4 py-10 text-center">
          <div className="rise-in flex w-full flex-col items-center rounded-[28px] border border-white/12 bg-[#10182e]/90 px-6 py-9 shadow-2xl shadow-black/50 backdrop-blur-md sm:px-10">
            <span className="font-mono2 rounded-full bg-[var(--gold)]/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">
              Chapter {legIdx + 1} of {legs.length} complete
            </span>
            <h2 className="font-display mt-4 text-3xl font-bold text-white">{leg.title}</h2>
            <p className="font-mono2 mt-5 text-6xl font-bold text-[var(--gold)]">{recap.score}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">chapter points</p>
            <div className="font-mono2 mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-base text-[var(--dim)]">
              <span>{recap.correct}/{recap.total} correct</span>
              <span>{pct}%</span>
              <span>Run total <span className="font-bold text-white">{recap.runTotal}</span></span>
            </div>
            <div
              className="mt-6 flex w-full items-start gap-3 rounded-3xl border px-4 py-3 text-left"
              style={{ borderColor: `${host.color}66`, background: `${host.color}14` }}
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: `${host.color}33`, color: host.color }}>
                <Mic size={15} />
              </span>
              <p className="text-base leading-snug text-white">
                <span className="font-mono2 mr-2 text-[11px] font-bold uppercase tracking-widest" style={{ color: host.color }}>
                  {host.name}
                </span>
                {recap.line}
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5" aria-hidden="true">
              {legs.map((_, i) => (
                <span key={i} className={`h-2 rounded-full ${i <= legIdx ? "w-5 bg-[var(--gold)]" : "w-2 bg-white/20"}`} />
              ))}
            </div>
            <p className="mt-4 max-w-md text-base text-[var(--dim)]">
              Take a breather. Up next: <span className="font-semibold text-white">{nextLeg.title}</span>
              <span className="text-[var(--dim)]"> ({nextLeg.area})</span>
            </p>
            <button
              type="button"
              onClick={nextChapter}
              className="font-display mt-7 flex items-center gap-2 rounded-2xl bg-[var(--pink)] px-9 py-4 text-lg font-bold text-white shadow-lg shadow-[#ff5c9e]/30 transition hover:brightness-110"
            >
              Next chapter <ChevronRight size={21} />
            </button>
            <button type="button" onClick={exitRun} className="mt-4 py-1 text-base text-[var(--dim)] underline-offset-4 hover:underline">
              Quit run
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!question) return null;
  const answered = selected !== null;
  const wasCorrect = selected === question.target.code;
  const timePct = Math.max(0, (timeLeft / QUESTION_SECONDS) * 100);

  return (
    <div className="relative">
      <SceneBackdrop chapter={chapter} />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 py-6">
        {/* HUD */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-[#10182e]/80 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
          <span
            className="font-mono2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-widest"
            style={{ background: `${meta.color}26`, color: meta.color }}
          >
            {legs.length > 1 ? `Ch ${legIdx + 1}/${legs.length} · ` : ""}{chapterMeta.name} · {meta.short}
          </span>
          <span className="font-mono2 whitespace-nowrap text-base text-[var(--dim)]">
            Q {qIdx + 1}/{questions.length}
          </span>
          <div className="relative flex items-center gap-3">
            {streak >= 2 && (
              <span className="streak-glow font-mono2 flex items-center gap-1 text-base font-bold text-[var(--gold)]">
                <Flame size={18} /> ×{streak}
              </span>
            )}
            <span className="font-mono2 text-2xl font-bold text-white">{score}</span>
            {lastGain !== null && (
              <span
                key={`${qIdx}-${stage}`}
                className={`float-up font-mono2 pointer-events-none absolute -top-1 right-10 text-base font-bold ${lastGain >= 0 ? "text-[var(--green)]" : "text-[#ff6b81]"}`}
              >
                {lastGain >= 0 ? `+${lastGain}` : lastGain}
              </span>
            )}
            <button
              type="button"
              aria-label={voiceOn ? "Turn the host voice off" : "Turn the host voice on"}
              aria-pressed={voiceOn}
              onClick={onToggleVoice}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition hover:bg-white/10 ${
                voiceOn
                  ? "border-[var(--gold)]/50 bg-[var(--gold)]/15 text-[var(--gold)]"
                  : "border-white/15 bg-white/5 text-[var(--dim)] hover:text-white"
              }`}
            >
              {voiceOn ? <Mic size={17} /> : <MicOff size={17} />}
            </button>
            <button
              type="button"
              aria-label="Quit run"
              onClick={exitRun}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[var(--dim)] transition hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        {/* Timer bar */}
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/40" role="timer" aria-label={`${Math.ceil(timeLeft)} seconds left`}>
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{ width: `${timePct}%`, background: timeLeft <= 5 ? "#ff6b81" : meta.color }}
          />
        </div>

        {/* Question */}
        <div key={`${stage}-${qIdx}`} className="kapagi-pop mt-5">
          {question.stage === 1 && (
            <div className="overflow-hidden rounded-3xl border border-white/12 bg-[#151b30]/95 shadow-2xl shadow-black/50">
              <div className="flex items-center justify-center bg-gradient-to-b from-white/8 to-transparent px-6 py-9">
                <img
                  src={FLAGS[question.target.code]}
                  alt="Flag of the mystery country"
                  className="max-h-52 w-auto max-w-full rounded-md object-contain shadow-xl shadow-black/50 ring-1 ring-white/20"
                  draggable={false}
                />
              </div>
              <p className="flex items-center justify-center gap-2 px-4 pb-7 text-center text-2xl font-semibold">
                <Flag size={22} style={{ color: meta.color }} /> Which country flies this flag?
              </p>
            </div>
          )}
          {question.stage === 2 && (
            <div className="overflow-hidden rounded-3xl border border-white/12 bg-[#151b30]/95 px-3 pt-3 shadow-2xl shadow-black/50">
              <MapStage question={question} />
              <p className="flex items-center justify-center gap-2 px-4 py-6 text-center text-2xl font-semibold">
                <MapIcon size={22} style={{ color: meta.color }} />
                Which country is highlighted{question.scope && question.scope !== "Full Globe" ? ` in ${question.scope}` : ""}?
              </p>
            </div>
          )}
          {question.stage === 3 && question.place && (
            <div className="overflow-hidden rounded-3xl border border-white/12 bg-[#151b30]/95 shadow-2xl shadow-black/50">
              <img
                src={question.place.image}
                alt="A famous place somewhere in the world"
                className="aspect-[16/10] w-full object-cover"
                draggable={false}
              />
              <p className="flex items-center justify-center gap-2 px-4 py-6 text-center text-2xl font-semibold">
                <MapPin size={22} style={{ color: meta.color }} /> Which country is this place in?
              </p>
            </div>
          )}
        </div>

        {/* Answers */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {question.options.map((opt) => {
            const isTarget = opt.code === question.target.code;
            const isPicked = selected === opt.code;
            let cls = "border-white/15 bg-[#10182e]/85 hover:bg-[#1b2340]/90 text-white backdrop-blur-md";
            if (answered && isTarget) cls = "border-[var(--green)] bg-[var(--green)]/25 text-white";
            else if (answered && isPicked) cls = "border-[#ff6b81] bg-[#7b1230]/60 text-white";
            else if (answered) cls = "border-white/8 bg-[#10182e]/60 text-[var(--dim)]";
            return (
              <button
                key={opt.code}
                type="button"
                disabled={answered}
                onPointerEnter={() => warmRoast(opt.code)}
                onPointerDown={() => warmRoast(opt.code)}
                onFocus={() => warmRoast(opt.code)}
                onClick={() => answer(opt)}
                className={`flex min-h-[68px] items-center justify-between rounded-2xl border px-6 py-4 text-left text-xl font-semibold shadow-lg shadow-black/25 transition ${cls}`}
              >
                {opt.name}
                {answered && isTarget && <Check size={22} className="shrink-0 text-[var(--green)]" />}
                {answered && isPicked && !isTarget && <X size={22} className="shrink-0 text-[#ff6b81]" />}
              </button>
            );
          })}
        </div>

        {/* Feedback line */}
        <div className="mt-4 min-h-[32px] text-center">
          {answered && (
            <p className="rise-in inline-block rounded-full bg-[#10182e]/85 px-4 py-1.5 text-base font-medium text-[var(--dim)] backdrop-blur-md">
              {selected === "timeout" ? (
                <>Time up. </>
              ) : wasCorrect ? (
                <span className="text-[var(--green)]">Correct. </span>
              ) : (
                <span className="text-[#ff6b81]">Not that one. </span>
              )}
              {question.stage === 3 && question.place
                ? `${question.place.name} · ${question.target.name} — capital ${question.target.capital}.`
                : `${question.target.name} — capital ${question.target.capital}.`}
            </p>
          )}
        </div>

        {/* Host line: spoken aloud by the host voice and captioned
            here, so it lands even with the sound off. */}
        <div aria-live="polite">
          {answered && hostLine && (
            <div
              className={`rise-in mx-auto mt-3 flex max-w-xl items-start gap-3 rounded-3xl border px-4 py-3 text-left shadow-lg shadow-black/25 backdrop-blur-md ${
                hostLine.kind === "fact"
                  ? "border-[var(--gold)]/40 bg-[#10182e]/85"
                  : "border-[#ff6b81]/40 bg-[#2a0f1c]/85"
              }`}
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  hostLine.kind === "fact"
                    ? "bg-[var(--gold)]/20 text-[var(--gold)]"
                    : "bg-[#ff6b81]/20 text-[#ff6b81]"
                }`}
              >
                <Mic size={15} />
              </span>
              <p className="text-base leading-snug text-white">
                <span
                  className={`font-mono2 mr-2 text-[11px] font-bold uppercase tracking-widest ${
                    hostLine.kind === "fact" ? "text-[var(--gold)]" : "text-[#ff6b81]"
                  }`}
                >
                  {hostLine.kind === "fact" ? "Host · fun fact" : "Host · roast"}
                </span>
                {hostLine.text}
              </p>
            </div>
          )}
        </div>

        {/* Live standings (multiplayer mock) */}
        {mode === "multi" && (
          <div className="mt-3 rounded-2xl border border-white/10 bg-[#10182e]/80 px-4 py-3 backdrop-blur-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">Live standings{live ? ` · ${lobby?.playingNow ?? 0} racing` : " · mock race"}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {standingsLive.map((s, i) => (
                <span key={`${s.name}-${i}`} className={`font-mono2 text-sm ${s.isYou ? "font-bold text-white" : "text-[var(--dim)]"}`}>
                  {s.rank ?? i + 1}. {s.isYou ? "You" : s.name}
                  {s.ai ? (live ? " (sim)" : " (AI)") : ""} · {s.score}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="sr-only">Chapter backdrop: {chapterMeta.name} scene photo</p>
      </div>
    </div>
  );
}
