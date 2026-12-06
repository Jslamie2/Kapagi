// The game-show hosts a player can pick from. Shared by the client
// (picker, scripts) and the /api/tts route (voice id + delivery tags).
// Voice ids are ElevenLabs premade voices.

export type HostId = "lily" | "daniel" | "harry" | "callum";

export interface Host {
  id: HostId;
  name: string;
  tagline: string;
  color: string;
  voiceId: string;
  /** Eleven v3 audio tags prepended to the long, dramatic lines. */
  tags: { story: string };
  /** Opening speech. {player} is the player's username. */
  welcome: string;
  /** Chapter recap lines by performance. {title} {correct} {total} {score} */
  recap: { great: string; ok: string; rough: string };
  /** Sample line for the picker. */
  preview: string;
}

export const HOSTS: Host[] = [
  {
    id: "lily",
    name: "Lady Lumière",
    tagline: "Velvety, glamorous, devastatingly polite",
    color: "#ff5c9e",
    voiceId: "pFZP5JQG7iQjIQuC4Bku",
    tags: {
      story: "[dramatic, velvety stage actress, captivating storyteller] ",
    },
    welcome:
      "Welcome, darling {player}! This is the game where you prove whether you truly know your way around the world. I am Lady Lumière, your game show host, and I shall be taking you through the test, chapter by chapter. Answer well and I will dazzle you with facts. Answer badly, and I will be fabulous about it.",
    recap: {
      great: "Chapter complete, and what a performance! {correct} out of {total} in {title}. I am almost moved.",
      ok: "Chapter complete. {correct} out of {total} in {title}. Respectable, darling, but the world expects more.",
      rough: "Chapter complete. {correct} out of {total} in {title}. Oh dear. Take a breath, and perhaps an atlas.",
    },
    preview: "Welcome, darling. I am Lady Lumière, and I will be judging your geography tonight.",
  },
  {
    id: "daniel",
    name: "Sir Reginald Pomp",
    tagline: "Pompous British broadcaster, impeccable diction",
    color: "#2f7bff",
    voiceId: "onwK4e9ZLuTAKqWW03F9",
    tags: {
      story: "[grand British broadcaster, dramatic documentary narrator] ",
    },
    welcome:
      "Good evening, {player}, and welcome! This is the game where you prove whether you truly know your way around the world. I am Sir Reginald Pomp, your game show host, and I shall be taking you through the test, one chapter at a time. Correct answers earn a fascinating fact. Wrong answers earn my deepest disappointment.",
    recap: {
      great: "And that concludes the chapter! {correct} from {total} in {title}. Magnificent. Positively magnificent.",
      ok: "The chapter concludes. {correct} from {total} in {title}. Adequate, though I have seen better.",
      rough: "The chapter concludes. {correct} from {total} in {title}. Dreadful. I shall pretend I did not see that.",
    },
    preview: "Good evening. I am Sir Reginald Pomp, and I shall be your host this evening.",
  },
  {
    id: "harry",
    name: "Captain Havoc",
    tagline: "Fierce warrior host, zero mercy",
    color: "#ff7a1a",
    voiceId: "SOYHLrjzK2X1ezoPC6cr",
    tags: {
      story: "[intense, fierce war-chief, epic storyteller] ",
    },
    welcome:
      "Welcome to the arena, {player}! This is the game where you prove whether you truly know your way around the world. I am Captain Havoc, your game show host, and I will be marching you through the test, chapter by chapter. Get it right and you earn glory and a fact. Get it wrong, and I roast you. No mercy!",
    recap: {
      great: "Chapter conquered! {correct} out of {total} in {title}. A true warrior of the map!",
      ok: "Chapter done! {correct} out of {total} in {title}. You survived. Barely. Fight harder!",
      rough: "Chapter done! {correct} out of {total} in {title}. A massacre! Sharpen your mind, soldier!",
    },
    preview: "I am Captain Havoc! Choose me, and I will show you no mercy!",
  },
  {
    id: "callum",
    name: "Cheeky Cal",
    tagline: "Husky trickster with a wicked sense of humour",
    color: "#8b5cf6",
    voiceId: "N2lVS1w4EtoT3dr4eOWO",
    tags: {
      story: "[husky, mischievous storyteller, whispering conspiratorially] ",
    },
    welcome:
      "Well, well, well. Welcome, {player}! This is the game where you prove whether you truly know your way around the world. I am Cheeky Cal, your game show host, and I will be taking you through the test, chapter by chapter. Get it right, and I will share a juicy fact. Get it wrong, and, oh, I will enjoy it.",
    recap: {
      great: "Chapter's done! {correct} out of {total} in {title}. Okay, okay, I am impressed. Do not let it go to your head.",
      ok: "Chapter's done! {correct} out of {total} in {title}. Not bad. Not great. Perfectly in the middle. Typical.",
      rough: "Chapter's done! {correct} out of {total} in {title}. Ha! Were you guessing, or just pointing at random?",
    },
    preview: "Hello there. I am Cheeky Cal. Pick me, and I promise to be very, very rude.",
  },
];

export const HOST_BY_ID: Record<string, Host> = Object.fromEntries(HOSTS.map((h) => [h.id, h]));
export const DEFAULT_HOST_ID: HostId = "lily";

export function getHost(id: string | null | undefined): Host {
  return (id && HOST_BY_ID[id]) || HOST_BY_ID[DEFAULT_HOST_ID]!;
}

export function recapLine(host: Host, title: string, correct: number, total: number, score: number): string {
  const pct = total > 0 ? correct / total : 0;
  const tpl = pct >= 0.8 ? host.recap.great : pct >= 0.5 ? host.recap.ok : host.recap.rough;
  return tpl
    .replaceAll("{title}", title)
    .replaceAll("{correct}", String(correct))
    .replaceAll("{total}", String(total))
    .replaceAll("{score}", String(score));
}
