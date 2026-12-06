import {
COUNTRIES,
SUBREGION_BY_CODE,
chapterPlaces,
deckCountries,
getDeck,
type Country,
type Place,
} from "../data/countries";
import { MAP_SHAPES } from "../data/mapPaths";

export type StageId = 1 | 2 | 3;
/** Stage 2 map framing: "Full Globe", or the display name of the deck
 *  whose member countries frame the map (a continent or sub-region). */
export type MapScope = string;

export const QUESTION_SECONDS = 15;

/** How many questions a stage holds inside a deck: every country (or
 *  place) in the deck gets asked exactly once. Decks are continents,
 *  sub-region chapters, or the World Tour. */
export function chapterQuestionCount(stage: StageId, deckId: string): number {
  if (stage === 1) return deckCountries(deckId).length;
  if (stage === 2) return deckCountries(deckId).filter((c) => MAP_SHAPES[c.code]).length;
  return chapterPlaces(deckId).length;
}

export interface Question {
  stage: StageId;
  target: Country;
  options: Country[];
  place?: Place;
  scope?: MapScope;
  /** Country codes that frame the Stage 2 map (the deck's members). */
  scopeCodes?: string[];
}

export const STAGE_META: Record<
  StageId,
  { name: string; short: string; color: string; blurb: string }
> = {
  1: {
    name: "Flag Match",
    short: "Flags",
    color: "#ff5c9e",
    blurb: "A flag goes up. Name the country that flies it. Fast and right wins the most points.",
  },
  2: {
    name: "Map Shapes",
    short: "Map",
    color: "#2f7bff",
    blurb: "A country lights up on the map. Say where in the world you are looking.",
  },
  3: {
    name: "Famous Places",
    short: "Places",
    color: "#ff7a1a",
    blurb: "A real place, a real photo. Pick the country it belongs to.",
  },
};

/** Random source for question building. Multiplayer swaps in a seeded
 *  generator so every player in a lobby gets the same questions in the
 *  same order, with the same option order. */
let rand: () => number = Math.random;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Answer options for a question. Distractors prefer the target's own
 * sub-region, then its continent, then the rest of the world — so a
 * small sub-region deck (2–5 countries) still gets a full set of four
 * options, drawn from its neighbours.
 */
function pickOptions(target: Country, pool: Country[]): Country[] {
  const targetSub = SUBREGION_BY_CODE[target.code]?.id;
  const inPool = (c: Country) => pool.some((p) => p.code === c.code);
  const tiers: Country[][] = [
    // Same sub-region, inside the deck first, then the sub-region's
    // other members when the deck is a bigger chapter.
    COUNTRIES.filter(
      (c) => c.code !== target.code && SUBREGION_BY_CODE[c.code]?.id === targetSub && inPool(c),
    ),
    COUNTRIES.filter(
      (c) => c.code !== target.code && SUBREGION_BY_CODE[c.code]?.id === targetSub && !inPool(c),
    ),
    COUNTRIES.filter(
      (c) =>
        c.code !== target.code &&
        c.continent === target.continent &&
        SUBREGION_BY_CODE[c.code]?.id !== targetSub,
    ),
    COUNTRIES.filter((c) => c.code !== target.code && c.continent !== target.continent),
  ];
  const distractors: Country[] = [];
  for (const tier of tiers) {
    if (distractors.length >= 3) break;
    const shuffled = shuffle(tier.filter((c) => !distractors.includes(c)));
    distractors.push(...shuffled.slice(0, 3 - distractors.length));
  }
  return shuffle([target, ...distractors]);
}

/**
 * Build one stage inside a deck (a continent, a sub-region chapter, or
 * the World Tour). The deck covers all of its own countries: Stage 1
 * asks every country in the deck once, Stage 2 highlights every
 * mappable country once, Stage 3 asks every country once through its
 * famous place (one place per country, all 197 covered).
 */
export function buildStageQuestions(stage: StageId, deckId: string, seed?: number): Question[] {
  if (seed === undefined) return buildStageQuestionsRandom(stage, deckId);
  const prev = rand;
  rand = mulberry32(seed);
  try {
    return buildStageQuestionsRandom(stage, deckId);
  } finally {
    rand = prev;
  }
}

function buildStageQuestionsRandom(stage: StageId, deckId: string): Question[] {
  const pool = deckCountries(deckId);
  if (stage === 1) {
    return shuffle(pool).map((target) => ({
      stage,
      target,
      options: pickOptions(target, pool),
    }));
  }
  if (stage === 2) {
    const isWorld = deckId === "World Tour";
    const scope: MapScope = isWorld ? "Full Globe" : getDeck(deckId).name;
    const scopeCodes = pool.map((c) => c.code);
    const mappable = pool.filter((c) => MAP_SHAPES[c.code]);
    return shuffle(mappable).map((target) => ({
      stage,
      target,
      options: pickOptions(target, pool),
      scope,
      scopeCodes,
    }));
  }
  return shuffle(chapterPlaces(deckId)).map((place) => {
    const target = COUNTRIES.find((c) => c.code === place.countryCode)!;
    return { stage, target, options: pickOptions(target, pool), place };
  });
}



/** Points for an answer. Correct: 100 base + up to 100 speed + streak bonus. Wrong: −25. */
export function scoreAnswer(correct: boolean, secondsLeft: number, streakBefore: number): number {
  if (!correct) return -25;
  const speed = Math.round((Math.max(0, secondsLeft) / QUESTION_SECONDS) * 100);
  const streakBonus = Math.min(streakBefore * 10, 50);
  return 100 + speed + streakBonus;
}

/** One simulated question for a mock rival: returns points gained. */
export function rivalGain(skill: number): number {
  if (Math.random() > skill) return Math.random() < 0.5 ? -25 : 0;
  const speed = Math.round(Math.random() * 100);
  return 100 + speed + Math.floor(Math.random() * 4) * 10;
}
