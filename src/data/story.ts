// Chapter stories. A run through a continent (or the World Tour) is a
// journey of chapters — one per sub-region — each with its own title and
// a short story the host reads aloud, with a score recap in between.

import type { Host } from "./hosts";
import { SUBREGIONS, SUBREGION_BY_ID, subregionsOf, type Continent, type SubRegion } from "./countries";

export interface ChapterStory {
  title: string;
  story: string;
}

export const STORIES: Record<string, ChapterStory> = {
  "north-africa": { title: "Pharaohs and Sahara Sands", story: "Our caravan leaves Cairo at dawn. Pyramids, Roman ruins and an endless ocean of dunes lie ahead. Keep your water close and your wits closer." },
  "west-africa": { title: "The Empires of Gold", story: "Drums echo along the Niger River. Medieval gold kingdoms, bustling Atlantic ports and the loudest, liveliest rhythms on the continent await." },
  "central-africa": { title: "Heart of the Rainforest", story: "The canopy closes overhead and a mighty river thunders through the green. Gorillas watch from the mist. Do not lose your way." },
  "east-africa": { title: "The Great Rift", story: "This is the cradle of humankind. Follow the great migration across the Serengeti, past snow-capped peaks and spice-scented islands." },
  "south-africa-region": { title: "The Southern Cross Safari", story: "Diamond country, burning deserts and a mountain kingdom hidden in the clouds. This is the final stretch of the safari. Make it count." },
  "north-europe": { title: "Vikings and Northern Lights", story: "Longships cut through icy fjords while the sky glows green above. Sagas, midnight suns and stubborn islands are waiting for you." },
  "west-europe": { title: "Cafés, Canals and Chocolate", story: "Cobbled squares, bicycle bells and the smell of fresh pastry. Small countries, big history. Do not be fooled by the size of the map." },
  "central-europe": { title: "Castles and Concert Halls", story: "Fairytale castles crown the hills and waltzes drift from grand ballrooms. This is the very heart of the old continent." },
  "east-europe": { title: "The Frozen Crossroads", story: "Onion domes, endless forests and the largest country on Earth. Empires have rolled across this land for centuries. Tread carefully." },
  "south-europe": { title: "Sun-Drenched Empires", story: "Marble ruins, blue seas and a thousand years of glory. From Roman roads to Moorish palaces, history is buried under every olive grove." },
  "west-asia": { title: "Crossroads of Civilisations", story: "Spice bazaars, desert kingdoms and the first cities ever built. Three continents meet here, and everyone has passed through." },
  "central-asia": { title: "The Silk Road", story: "Camel trains wind between mountain passes, carrying silk, secrets and stories. The steppe is vast, and the horizon never ends." },
  "south-asia": { title: "Spice, Monsoon and Mountains", story: "Rooftop of the world above, roaring monsoon below. Palaces, temples and the most colourful markets you will ever see." },
  "east-asia": { title: "Dragons, Samurai and Neon", story: "Ancient walls and bullet trains, tea ceremonies and glowing city streets. Old and new collide here, at top speed." },
  "southeast-asia": { title: "Island Hopping the Monsoon Seas", story: "Thousands of islands, steaming jungles and street food on every corner. Hop aboard. Our boat leaves with the tide." },
  "northern-north-america": { title: "Maple Leaves and Stars and Stripes", story: "Two giants share one continent. Endless forests, towering skyscrapers and highways that run from ocean to ocean." },
  "central-america": { title: "Jungle Ruins and Volcano Trails", story: "Lost Mayan temples rise from the jungle, volcanoes smoulder, and a narrow strip of land joins two great continents." },
  caribbean: { title: "Pirate Waters", story: "Turquoise seas, hidden coves and treasure maps. Pirates once ruled these islands, and the rhythm of the music has never stopped." },
  "north-south-america": { title: "The Gateway to the Amazon", story: "Emerald coasts, Andean foothills and the mouth of the mightiest river on Earth. The South American adventure begins here." },
  "andean-west": { title: "Peaks of the Andes", story: "Condors circle above the longest mountain range in the world. Ancient Inca stone, salt flats and a desert that never sees rain." },
  "brazil-and-the-south": { title: "Samba, Tango and the Pampas", story: "Carnival drums, tango halls and gauchos riding across endless grasslands. The finale of South America is loud and proud." },
  "australia-new-zealand": { title: "Down Under", story: "Red deserts, kangaroos, glowing fjords and flightless birds. Everything here is a little upside down, and you will love it." },
  melanesia: { title: "Islands of Fire and Coral", story: "Smoking volcanoes, coral reefs and a thousand languages. Warm lagoons hide the oldest cultures in the Pacific." },
  micronesia: { title: "A Thousand Tiny Atolls", story: "Scattered like confetti across the Pacific, these tiny islands are the smallest dots on the map. Squint carefully." },
  polynesia: { title: "The Triangle of Voyagers", story: "Long ago, navigators crossed the open ocean by the stars alone. Their island kingdoms are the last stop on our journey." },
};

export function storyFor(sub: SubRegion): ChapterStory {
  return STORIES[sub.id] ?? { title: sub.name, story: `Next stop: ${sub.name}. Keep your eyes on the map.` };
}

export interface ChapterLeg {
  /** Deck id the questions are built from (a sub-region). */
  deckId: string;
  title: string;
  story: string;
  /** Display name of the area, e.g. "West Africa". */
  area: string;
}

const CONTINENT_NAMES = new Set<string>(["Africa", "Europe", "Asia", "North America", "South America", "Oceania"]);

/** A run's chapters: a sub-region plays as one chapter; a continent
 *  splits into its sub-regions; the World Tour visits all 27. */
export function chapterPlan(deckId: string): ChapterLeg[] {
  const subs: SubRegion[] = SUBREGION_BY_ID[deckId]
    ? [SUBREGION_BY_ID[deckId]!]
    : CONTINENT_NAMES.has(deckId)
      ? subregionsOf(deckId as Continent)
      : SUBREGIONS;
  return subs.map((s) => {
    const st = storyFor(s);
    return { deckId: s.id, title: st.title, story: st.story, area: s.name };
  });
}

/** What the host says when a chapter opens. */
export function chapterSpeech(leg: ChapterLeg, index: number, total: number): string {
  return total > 1 ? `Chapter ${index + 1}: ${leg.title}. ${leg.story}` : `${leg.title}. ${leg.story}`;
}

/** The very first thing the host says: the welcome, then chapter one. */
export function openingSpeech(host: Host, playerName: string, legs: ChapterLeg[]): string {
  const welcome = host.welcome.replaceAll("{player}", playerName);
  return `${welcome} ${chapterSpeech(legs[0]!, 0, legs.length)}`;
}
