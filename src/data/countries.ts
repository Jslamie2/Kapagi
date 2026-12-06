export type Continent =
  | "Africa"
  | "Europe"
  | "Asia"
  | "North America"
  | "South America"
  | "Oceania";

export interface Country {
  code: string;
  name: string;
  capital: string;
  continent: Continent;
}

export const CONTINENTS: Continent[] = [
  "Africa",
  "Europe",
  "Asia",
  "North America",
  "South America",
  "Oceania",
];

/** Chapters: one per continent, plus the World Tour that covers them all. */
export type ChapterId = Continent | "World Tour";

export interface Chapter {
  id: ChapterId;
  tagline: string;
  color: string;
  scene: string;
}


export const CHAPTERS: Chapter[] = [
  { id: "Africa", tagline: "Savannas, deserts and 54 nations", color: "#ff7a1a", scene: "/assets/scenes/africa.jpg" },
  { id: "Europe", tagline: "Old towns and 45 nations", color: "#2f7bff", scene: "/assets/scenes/europe.jpg" },
  { id: "Asia", tagline: "Temples, towers and 49 nations", color: "#ff5c9e", scene: "/assets/scenes/asia.jpg" },
  { id: "North America", tagline: "Canyons, islands and 23 nations", color: "#ffc531", scene: "/assets/scenes/north-america.jpg" },
  { id: "South America", tagline: "Andes, falls and 12 nations", color: "#22c55e", scene: "/assets/scenes/south-america.jpg" },
  { id: "Oceania", tagline: "Lagoons and island nations", color: "#8b5cf6", scene: "/assets/scenes/oceania.jpg" },
  { id: "World Tour", tagline: "Every country on Earth, all 197", color: "#f472b6", scene: "/assets/earth-night.jpg" },
];

export const CHAPTER_BY_ID: Record<ChapterId, Chapter> = Object.fromEntries(
  CHAPTERS.map((c) => [c.id, c]),
) as Record<ChapterId, Chapter>;

/** Countries belonging to a chapter (World Tour = everything). */
export function chapterCountries(chapter: ChapterId): Country[] {
  return chapter === "World Tour"
    ? COUNTRIES
    : COUNTRIES.filter((c) => c.continent === chapter);
}

/* ------------------------------------------------------------------ */
/* Sub-region chapters                                                 */
/*                                                                     */
/* Every continent also breaks into smaller sub-region chapters        */
/* (North / South / East / West / Central where the continent has      */
/* them) so a run is a short deck instead of a whole-continent         */
/* marathon — Africa's 54 countries become five chapters of 5–18.      */
/* Groupings follow the UN geoscheme sub-regions, with two judgment    */
/* calls where the geoscheme has no matching split: Europe gets a      */
/* Central chapter (the widely used Central Europe grouping), and      */
/* South America splits into North / Andean West / Brazil & the        */
/* South so no chapter is a single country. Every country belongs to   */
/* exactly one sub-region of its own continent.                        */
/* ------------------------------------------------------------------ */

export interface SubRegion {
  /** Deck id, e.g. "north-africa". */
  id: string;
  /** Display name, e.g. "North Africa". */
  name: string;
  continent: Continent;
  /** Country codes in this sub-region. */
  codes: string[];
}

export const SUBREGIONS: SubRegion[] = [
  // ---- Africa (54): North 6 · West 16 · Central 9 · East 18 · South 5 ----
  { id: "north-africa", name: "North Africa", continent: "Africa", codes: ["dz", "eg", "ly", "ma", "sd", "tn"] },
  { id: "west-africa", name: "West Africa", continent: "Africa", codes: ["bj", "bf", "cv", "ci", "gm", "gh", "gn", "gw", "lr", "ml", "mr", "ne", "ng", "sn", "sl", "tg"] },
  { id: "central-africa", name: "Central Africa", continent: "Africa", codes: ["ao", "cm", "cf", "td", "cg", "cd", "gq", "ga", "st"] },
  { id: "east-africa", name: "East Africa", continent: "Africa", codes: ["bi", "km", "dj", "er", "et", "ke", "mg", "mw", "mu", "mz", "rw", "sc", "so", "ss", "tz", "ug", "zm", "zw"] },
  { id: "south-africa-region", name: "South Africa", continent: "Africa", codes: ["bw", "sz", "ls", "na", "za"] },
  // ---- Europe (45): North 10 · West 5 · Central 9 · East 6 · South 15 ----
  { id: "north-europe", name: "North Europe", continent: "Europe", codes: ["dk", "ee", "fi", "is", "ie", "lv", "lt", "no", "se", "gb"] },
  { id: "west-europe", name: "West Europe", continent: "Europe", codes: ["be", "fr", "lu", "mc", "nl"] },
  { id: "central-europe", name: "Central Europe", continent: "Europe", codes: ["at", "cz", "de", "hu", "li", "pl", "sk", "si", "ch"] },
  { id: "east-europe", name: "East Europe", continent: "Europe", codes: ["by", "bg", "md", "ro", "ru", "ua"] },
  { id: "south-europe", name: "South Europe", continent: "Europe", codes: ["al", "ad", "ba", "hr", "gr", "it", "xk", "mt", "me", "mk", "pt", "sm", "rs", "es", "va"] },
  // ---- Asia (49): West 18 · Central 5 · South 9 · East 6 · Southeast 11 ----
  { id: "west-asia", name: "West Asia", continent: "Asia", codes: ["am", "az", "bh", "cy", "ge", "iq", "il", "jo", "kw", "lb", "om", "ps", "qa", "sa", "sy", "tr", "ae", "ye"] },
  { id: "central-asia", name: "Central Asia", continent: "Asia", codes: ["kz", "kg", "tj", "tm", "uz"] },
  { id: "south-asia", name: "South Asia", continent: "Asia", codes: ["af", "bd", "bt", "in", "ir", "mv", "np", "pk", "lk"] },
  { id: "east-asia", name: "East Asia", continent: "Asia", codes: ["cn", "jp", "kp", "kr", "mn", "tw"] },
  { id: "southeast-asia", name: "Southeast Asia", continent: "Asia", codes: ["bn", "kh", "id", "la", "my", "mm", "ph", "sg", "th", "tl", "vn"] },
  // ---- North America (23): Northern 2 · Central 8 · Caribbean 13 ----
  { id: "northern-north-america", name: "Northern North America", continent: "North America", codes: ["ca", "us"] },
  { id: "central-america", name: "Central America", continent: "North America", codes: ["mx", "bz", "cr", "sv", "gt", "hn", "ni", "pa"] },
  { id: "caribbean", name: "The Caribbean", continent: "North America", codes: ["ag", "bs", "bb", "cu", "dm", "do", "gd", "ht", "jm", "kn", "lc", "vc", "tt"] },
  // ---- South America (12): North 4 · Andean West 4 · Brazil & the South 4 ----
  { id: "north-south-america", name: "North South America", continent: "South America", codes: ["co", "ve", "gy", "sr"] },
  { id: "andean-west", name: "Andean West", continent: "South America", codes: ["ec", "pe", "bo", "cl"] },
  { id: "brazil-and-the-south", name: "Brazil & the South", continent: "South America", codes: ["br", "ar", "py", "uy"] },
  // ---- Oceania (14): Australia & NZ 2 · Melanesia 4 · Micronesia 5 · Polynesia 3 ----
  { id: "australia-new-zealand", name: "Australia & New Zealand", continent: "Oceania", codes: ["au", "nz"] },
  { id: "melanesia", name: "Melanesia", continent: "Oceania", codes: ["fj", "pg", "sb", "vu"] },
  { id: "micronesia", name: "Micronesia", continent: "Oceania", codes: ["ki", "mh", "fm", "nr", "pw"] },
  { id: "polynesia", name: "Polynesia", continent: "Oceania", codes: ["ws", "to", "tv"] },
];

export const SUBREGION_BY_ID: Record<string, SubRegion> = Object.fromEntries(
  SUBREGIONS.map((s) => [s.id, s]),
);

export const SUBREGION_BY_CODE: Record<string, SubRegion> = Object.fromEntries(
  SUBREGIONS.flatMap((s) => s.codes.map((code) => [code, s])),
);

/** Sub-region chapters inside one continent, in display order. */
export function subregionsOf(continent: Continent): SubRegion[] {
  return SUBREGIONS.filter((s) => s.continent === continent);
}

/* ------------------------------------------------------------------ */
/* Decks: anything a run can be played on — a whole continent, one     */
/* sub-region chapter, or the World Tour. Deck ids are the continent   */
/* name / "World Tour" for the big chapters and the sub-region id      */
/* for the small ones.                                                 */
/* ------------------------------------------------------------------ */

export interface Deck {
  id: string;
  /** Display name: "Africa", "West Africa", "World Tour"… */
  name: string;
  /** Parent continent name for sub-region decks; null otherwise. */
  parentName: string | null;
  color: string;
  scene: string;
  tagline: string;
}

export function getDeck(id: string): Deck {
  const sub = SUBREGION_BY_ID[id];
  if (sub) {
    const parent = CHAPTER_BY_ID[sub.continent];
    const names = sub.codes
      .map((code) => COUNTRY_BY_CODE[code]?.name)
      .filter((n): n is string => Boolean(n));
    const preview = names.slice(0, 3).join(", ");
    return {
      id: sub.id,
      name: sub.name,
      parentName: sub.continent,
      color: parent.color,
      scene: parent.scene,
      tagline: names.length > 3 ? `${preview} and ${names.length - 3} more` : preview,
    };
  }
  const chapter = CHAPTER_BY_ID[id as ChapterId] ?? CHAPTER_BY_ID["World Tour"];
  return {
    id: chapter.id,
    name: chapter.id,
    parentName: null,
    color: chapter.color,
    scene: chapter.scene,
    tagline: chapter.tagline,
  };
}

/** Countries a deck covers: a sub-region's own list, a continent's
 *  countries, or every country for the World Tour. */
export function deckCountries(id: string): Country[] {
  const sub = SUBREGION_BY_ID[id];
  if (sub) {
    return sub.codes
      .map((code) => COUNTRY_BY_CODE[code])
      .filter((c): c is Country => Boolean(c));
  }
  return chapterCountries(id as ChapterId);
}

export const COUNTRIES: Country[] = [
  // ---- Africa (54) ----
  { code: "dz", name: "Algeria", capital: "Algiers", continent: "Africa" },
  { code: "ao", name: "Angola", capital: "Luanda", continent: "Africa" },
  { code: "bj", name: "Benin", capital: "Porto-Novo", continent: "Africa" },
  { code: "bw", name: "Botswana", capital: "Gaborone", continent: "Africa" },
  { code: "bf", name: "Burkina Faso", capital: "Ouagadougou", continent: "Africa" },
  { code: "bi", name: "Burundi", capital: "Gitega", continent: "Africa" },
  { code: "cv", name: "Cabo Verde", capital: "Praia", continent: "Africa" },
  { code: "cm", name: "Cameroon", capital: "Yaoundé", continent: "Africa" },
  { code: "cf", name: "Central African Republic", capital: "Bangui", continent: "Africa" },
  { code: "td", name: "Chad", capital: "N'Djamena", continent: "Africa" },
  { code: "km", name: "Comoros", capital: "Moroni", continent: "Africa" },
  { code: "cg", name: "Congo", capital: "Brazzaville", continent: "Africa" },
  { code: "cd", name: "DR Congo", capital: "Kinshasa", continent: "Africa" },
  { code: "ci", name: "Côte d'Ivoire", capital: "Yamoussoukro", continent: "Africa" },
  { code: "dj", name: "Djibouti", capital: "Djibouti City", continent: "Africa" },
  { code: "eg", name: "Egypt", capital: "Cairo", continent: "Africa" },
  { code: "gq", name: "Equatorial Guinea", capital: "Malabo", continent: "Africa" },
  { code: "er", name: "Eritrea", capital: "Asmara", continent: "Africa" },
  { code: "sz", name: "Eswatini", capital: "Mbabane", continent: "Africa" },
  { code: "et", name: "Ethiopia", capital: "Addis Ababa", continent: "Africa" },
  { code: "ga", name: "Gabon", capital: "Libreville", continent: "Africa" },
  { code: "gm", name: "Gambia", capital: "Banjul", continent: "Africa" },
  { code: "gh", name: "Ghana", capital: "Accra", continent: "Africa" },
  { code: "gn", name: "Guinea", capital: "Conakry", continent: "Africa" },
  { code: "gw", name: "Guinea-Bissau", capital: "Bissau", continent: "Africa" },
  { code: "ke", name: "Kenya", capital: "Nairobi", continent: "Africa" },
  { code: "ls", name: "Lesotho", capital: "Maseru", continent: "Africa" },
  { code: "lr", name: "Liberia", capital: "Monrovia", continent: "Africa" },
  { code: "ly", name: "Libya", capital: "Tripoli", continent: "Africa" },
  { code: "mg", name: "Madagascar", capital: "Antananarivo", continent: "Africa" },
  { code: "mw", name: "Malawi", capital: "Lilongwe", continent: "Africa" },
  { code: "ml", name: "Mali", capital: "Bamako", continent: "Africa" },
  { code: "mr", name: "Mauritania", capital: "Nouakchott", continent: "Africa" },
  { code: "mu", name: "Mauritius", capital: "Port Louis", continent: "Africa" },
  { code: "ma", name: "Morocco", capital: "Rabat", continent: "Africa" },
  { code: "mz", name: "Mozambique", capital: "Maputo", continent: "Africa" },
  { code: "na", name: "Namibia", capital: "Windhoek", continent: "Africa" },
  { code: "ne", name: "Niger", capital: "Niamey", continent: "Africa" },
  { code: "ng", name: "Nigeria", capital: "Abuja", continent: "Africa" },
  { code: "rw", name: "Rwanda", capital: "Kigali", continent: "Africa" },
  { code: "st", name: "São Tomé and Príncipe", capital: "São Tomé", continent: "Africa" },
  { code: "sn", name: "Senegal", capital: "Dakar", continent: "Africa" },
  { code: "sc", name: "Seychelles", capital: "Victoria", continent: "Africa" },
  { code: "sl", name: "Sierra Leone", capital: "Freetown", continent: "Africa" },
  { code: "so", name: "Somalia", capital: "Mogadishu", continent: "Africa" },
  { code: "za", name: "South Africa", capital: "Pretoria", continent: "Africa" },
  { code: "ss", name: "South Sudan", capital: "Juba", continent: "Africa" },
  { code: "sd", name: "Sudan", capital: "Khartoum", continent: "Africa" },
  { code: "tz", name: "Tanzania", capital: "Dodoma", continent: "Africa" },
  { code: "tg", name: "Togo", capital: "Lomé", continent: "Africa" },
  { code: "tn", name: "Tunisia", capital: "Tunis", continent: "Africa" },
  { code: "ug", name: "Uganda", capital: "Kampala", continent: "Africa" },
  { code: "zm", name: "Zambia", capital: "Lusaka", continent: "Africa" },
  { code: "zw", name: "Zimbabwe", capital: "Harare", continent: "Africa" },
  // ---- Europe (45) ----
  { code: "al", name: "Albania", capital: "Tirana", continent: "Europe" },
  { code: "ad", name: "Andorra", capital: "Andorra la Vella", continent: "Europe" },
  { code: "at", name: "Austria", capital: "Vienna", continent: "Europe" },
  { code: "by", name: "Belarus", capital: "Minsk", continent: "Europe" },
  { code: "be", name: "Belgium", capital: "Brussels", continent: "Europe" },
  { code: "ba", name: "Bosnia and Herzegovina", capital: "Sarajevo", continent: "Europe" },
  { code: "bg", name: "Bulgaria", capital: "Sofia", continent: "Europe" },
  { code: "hr", name: "Croatia", capital: "Zagreb", continent: "Europe" },
  { code: "cz", name: "Czechia", capital: "Prague", continent: "Europe" },
  { code: "dk", name: "Denmark", capital: "Copenhagen", continent: "Europe" },
  { code: "ee", name: "Estonia", capital: "Tallinn", continent: "Europe" },
  { code: "fi", name: "Finland", capital: "Helsinki", continent: "Europe" },
  { code: "fr", name: "France", capital: "Paris", continent: "Europe" },
  { code: "de", name: "Germany", capital: "Berlin", continent: "Europe" },
  { code: "gr", name: "Greece", capital: "Athens", continent: "Europe" },
  { code: "hu", name: "Hungary", capital: "Budapest", continent: "Europe" },
  { code: "is", name: "Iceland", capital: "Reykjavík", continent: "Europe" },
  { code: "ie", name: "Ireland", capital: "Dublin", continent: "Europe" },
  { code: "it", name: "Italy", capital: "Rome", continent: "Europe" },
  { code: "xk", name: "Kosovo", capital: "Pristina", continent: "Europe" },
  { code: "lv", name: "Latvia", capital: "Riga", continent: "Europe" },
  { code: "li", name: "Liechtenstein", capital: "Vaduz", continent: "Europe" },
  { code: "lt", name: "Lithuania", capital: "Vilnius", continent: "Europe" },
  { code: "lu", name: "Luxembourg", capital: "Luxembourg City", continent: "Europe" },
  { code: "mt", name: "Malta", capital: "Valletta", continent: "Europe" },
  { code: "md", name: "Moldova", capital: "Chișinău", continent: "Europe" },
  { code: "mc", name: "Monaco", capital: "Monaco", continent: "Europe" },
  { code: "me", name: "Montenegro", capital: "Podgorica", continent: "Europe" },
  { code: "nl", name: "Netherlands", capital: "Amsterdam", continent: "Europe" },
  { code: "mk", name: "North Macedonia", capital: "Skopje", continent: "Europe" },
  { code: "no", name: "Norway", capital: "Oslo", continent: "Europe" },
  { code: "pl", name: "Poland", capital: "Warsaw", continent: "Europe" },
  { code: "pt", name: "Portugal", capital: "Lisbon", continent: "Europe" },
  { code: "ro", name: "Romania", capital: "Bucharest", continent: "Europe" },
  { code: "ru", name: "Russia", capital: "Moscow", continent: "Europe" },
  { code: "sm", name: "San Marino", capital: "San Marino", continent: "Europe" },
  { code: "rs", name: "Serbia", capital: "Belgrade", continent: "Europe" },
  { code: "sk", name: "Slovakia", capital: "Bratislava", continent: "Europe" },
  { code: "si", name: "Slovenia", capital: "Ljubljana", continent: "Europe" },
  { code: "es", name: "Spain", capital: "Madrid", continent: "Europe" },
  { code: "se", name: "Sweden", capital: "Stockholm", continent: "Europe" },
  { code: "ch", name: "Switzerland", capital: "Bern", continent: "Europe" },
  { code: "ua", name: "Ukraine", capital: "Kyiv", continent: "Europe" },
  { code: "gb", name: "United Kingdom", capital: "London", continent: "Europe" },
  { code: "va", name: "Vatican City", capital: "Vatican City", continent: "Europe" },
  // ---- Asia (49) ----
  { code: "af", name: "Afghanistan", capital: "Kabul", continent: "Asia" },
  { code: "am", name: "Armenia", capital: "Yerevan", continent: "Asia" },
  { code: "az", name: "Azerbaijan", capital: "Baku", continent: "Asia" },
  { code: "bh", name: "Bahrain", capital: "Manama", continent: "Asia" },
  { code: "bd", name: "Bangladesh", capital: "Dhaka", continent: "Asia" },
  { code: "bt", name: "Bhutan", capital: "Thimphu", continent: "Asia" },
  { code: "bn", name: "Brunei", capital: "Bandar Seri Begawan", continent: "Asia" },
  { code: "kh", name: "Cambodia", capital: "Phnom Penh", continent: "Asia" },
  { code: "cn", name: "China", capital: "Beijing", continent: "Asia" },
  { code: "cy", name: "Cyprus", capital: "Nicosia", continent: "Asia" },
  { code: "ge", name: "Georgia", capital: "Tbilisi", continent: "Asia" },
  { code: "in", name: "India", capital: "New Delhi", continent: "Asia" },
  { code: "id", name: "Indonesia", capital: "Jakarta", continent: "Asia" },
  { code: "ir", name: "Iran", capital: "Tehran", continent: "Asia" },
  { code: "iq", name: "Iraq", capital: "Baghdad", continent: "Asia" },
  { code: "il", name: "Israel", capital: "Jerusalem", continent: "Asia" },
  { code: "jp", name: "Japan", capital: "Tokyo", continent: "Asia" },
  { code: "jo", name: "Jordan", capital: "Amman", continent: "Asia" },
  { code: "kz", name: "Kazakhstan", capital: "Astana", continent: "Asia" },
  { code: "kw", name: "Kuwait", capital: "Kuwait City", continent: "Asia" },
  { code: "kg", name: "Kyrgyzstan", capital: "Bishkek", continent: "Asia" },
  { code: "la", name: "Laos", capital: "Vientiane", continent: "Asia" },
  { code: "lb", name: "Lebanon", capital: "Beirut", continent: "Asia" },
  { code: "my", name: "Malaysia", capital: "Kuala Lumpur", continent: "Asia" },
  { code: "mv", name: "Maldives", capital: "Malé", continent: "Asia" },
  { code: "mn", name: "Mongolia", capital: "Ulaanbaatar", continent: "Asia" },
  { code: "mm", name: "Myanmar", capital: "Naypyidaw", continent: "Asia" },
  { code: "np", name: "Nepal", capital: "Kathmandu", continent: "Asia" },
  { code: "kp", name: "North Korea", capital: "Pyongyang", continent: "Asia" },
  { code: "om", name: "Oman", capital: "Muscat", continent: "Asia" },
  { code: "pk", name: "Pakistan", capital: "Islamabad", continent: "Asia" },
  { code: "ps", name: "Palestine", capital: "Ramallah", continent: "Asia" },
  { code: "ph", name: "Philippines", capital: "Manila", continent: "Asia" },
  { code: "qa", name: "Qatar", capital: "Doha", continent: "Asia" },
  { code: "sa", name: "Saudi Arabia", capital: "Riyadh", continent: "Asia" },
  { code: "sg", name: "Singapore", capital: "Singapore", continent: "Asia" },
  { code: "kr", name: "South Korea", capital: "Seoul", continent: "Asia" },
  { code: "lk", name: "Sri Lanka", capital: "Sri Jayawardenepura Kotte", continent: "Asia" },
  { code: "sy", name: "Syria", capital: "Damascus", continent: "Asia" },
  { code: "tw", name: "Taiwan", capital: "Taipei", continent: "Asia" },
  { code: "tj", name: "Tajikistan", capital: "Dushanbe", continent: "Asia" },
  { code: "th", name: "Thailand", capital: "Bangkok", continent: "Asia" },
  { code: "tl", name: "Timor-Leste", capital: "Dili", continent: "Asia" },
  { code: "tr", name: "Turkey", capital: "Ankara", continent: "Asia" },
  { code: "tm", name: "Turkmenistan", capital: "Ashgabat", continent: "Asia" },
  { code: "ae", name: "United Arab Emirates", capital: "Abu Dhabi", continent: "Asia" },
  { code: "uz", name: "Uzbekistan", capital: "Tashkent", continent: "Asia" },
  { code: "vn", name: "Vietnam", capital: "Hanoi", continent: "Asia" },
  { code: "ye", name: "Yemen", capital: "Sana'a", continent: "Asia" },
  // ---- North America (23) ----
  { code: "ag", name: "Antigua and Barbuda", capital: "Saint John's", continent: "North America" },
  { code: "bs", name: "Bahamas", capital: "Nassau", continent: "North America" },
  { code: "bb", name: "Barbados", capital: "Bridgetown", continent: "North America" },
  { code: "bz", name: "Belize", capital: "Belmopan", continent: "North America" },
  { code: "ca", name: "Canada", capital: "Ottawa", continent: "North America" },
  { code: "cr", name: "Costa Rica", capital: "San José", continent: "North America" },
  { code: "cu", name: "Cuba", capital: "Havana", continent: "North America" },
  { code: "dm", name: "Dominica", capital: "Roseau", continent: "North America" },
  { code: "do", name: "Dominican Republic", capital: "Santo Domingo", continent: "North America" },
  { code: "sv", name: "El Salvador", capital: "San Salvador", continent: "North America" },
  { code: "gd", name: "Grenada", capital: "St. George's", continent: "North America" },
  { code: "gt", name: "Guatemala", capital: "Guatemala City", continent: "North America" },
  { code: "ht", name: "Haiti", capital: "Port-au-Prince", continent: "North America" },
  { code: "hn", name: "Honduras", capital: "Tegucigalpa", continent: "North America" },
  { code: "jm", name: "Jamaica", capital: "Kingston", continent: "North America" },
  { code: "mx", name: "Mexico", capital: "Mexico City", continent: "North America" },
  { code: "ni", name: "Nicaragua", capital: "Managua", continent: "North America" },
  { code: "pa", name: "Panama", capital: "Panama City", continent: "North America" },
  { code: "kn", name: "Saint Kitts and Nevis", capital: "Basseterre", continent: "North America" },
  { code: "lc", name: "Saint Lucia", capital: "Castries", continent: "North America" },
  { code: "vc", name: "Saint Vincent and the Grenadines", capital: "Kingstown", continent: "North America" },
  { code: "tt", name: "Trinidad and Tobago", capital: "Port of Spain", continent: "North America" },
  { code: "us", name: "United States", capital: "Washington, D.C.", continent: "North America" },
  // ---- South America (12) ----
  { code: "ar", name: "Argentina", capital: "Buenos Aires", continent: "South America" },
  { code: "bo", name: "Bolivia", capital: "Sucre", continent: "South America" },
  { code: "br", name: "Brazil", capital: "Brasília", continent: "South America" },
  { code: "cl", name: "Chile", capital: "Santiago", continent: "South America" },
  { code: "co", name: "Colombia", capital: "Bogotá", continent: "South America" },
  { code: "ec", name: "Ecuador", capital: "Quito", continent: "South America" },
  { code: "gy", name: "Guyana", capital: "Georgetown", continent: "South America" },
  { code: "py", name: "Paraguay", capital: "Asunción", continent: "South America" },
  { code: "pe", name: "Peru", capital: "Lima", continent: "South America" },
  { code: "sr", name: "Suriname", capital: "Paramaribo", continent: "South America" },
  { code: "uy", name: "Uruguay", capital: "Montevideo", continent: "South America" },
  { code: "ve", name: "Venezuela", capital: "Caracas", continent: "South America" },
  // ---- Oceania (14) ----
  { code: "au", name: "Australia", capital: "Canberra", continent: "Oceania" },
  { code: "fj", name: "Fiji", capital: "Suva", continent: "Oceania" },
  { code: "ki", name: "Kiribati", capital: "Tarawa", continent: "Oceania" },
  { code: "mh", name: "Marshall Islands", capital: "Majuro", continent: "Oceania" },
  { code: "fm", name: "Micronesia", capital: "Palikir", continent: "Oceania" },
  { code: "nr", name: "Nauru", capital: "Yaren", continent: "Oceania" },
  { code: "nz", name: "New Zealand", capital: "Wellington", continent: "Oceania" },
  { code: "pw", name: "Palau", capital: "Ngerulmud", continent: "Oceania" },
  { code: "pg", name: "Papua New Guinea", capital: "Port Moresby", continent: "Oceania" },
  { code: "ws", name: "Samoa", capital: "Apia", continent: "Oceania" },
  { code: "sb", name: "Solomon Islands", capital: "Honiara", continent: "Oceania" },
  { code: "to", name: "Tonga", capital: "Nukuʻalofa", continent: "Oceania" },
  { code: "tv", name: "Tuvalu", capital: "Funafuti", continent: "Oceania" },
  { code: "vu", name: "Vanuatu", capital: "Port Vila", continent: "Oceania" },
];

export const COUNTRY_BY_CODE: Record<string, Country> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c]),
);

export interface Place {
  slug: string;
  name: string;
  countryCode: string;
  image: string;
}


export const PLACES: Place[] = [
  // Africa
  { slug: "casbah-algiers", name: "Casbah of Algiers", countryCode: "dz", image: "/assets/places/casbah-algiers.jpg" },
  { slug: "kalandula-falls", name: "Kalandula Falls", countryCode: "ao", image: "/assets/places/kalandula-falls.jpg" },
  { slug: "abomey-palaces", name: "Royal Palaces of Abomey", countryCode: "bj", image: "/assets/places/abomey-palaces.jpg" },
  { slug: "okavango-delta", name: "Okavango Delta", countryCode: "bw", image: "/assets/places/okavango-delta.jpg" },
  { slug: "bobo-dioulasso-mosque", name: "Grand Mosque of Bobo-Dioulasso", countryCode: "bf", image: "/assets/places/bobo-dioulasso-mosque.jpg" },
  { slug: "lake-tanganyika-burundi", name: "Lake Tanganyika, Burundi", countryCode: "bi", image: "/assets/places/lake-tanganyika-burundi.jpg" },
  { slug: "cidade-velha", name: "Cidade Velha", countryCode: "cv", image: "/assets/places/cidade-velha.jpg" },
  { slug: "mount-cameroon", name: "Mount Cameroon", countryCode: "cm", image: "/assets/places/mount-cameroon.jpg" },
  { slug: "bangui-cathedral", name: "Bangui Cathedral", countryCode: "cf", image: "/assets/places/bangui-cathedral.jpg" },
  { slug: "ennedi-plateau", name: "Ennedi Plateau", countryCode: "td", image: "/assets/places/ennedi-plateau.jpg" },
  { slug: "mount-karthala", name: "Mount Karthala", countryCode: "km", image: "/assets/places/mount-karthala.jpg" },
  { slug: "sainte-anne-brazzaville", name: "Sainte-Anne Basilica, Brazzaville", countryCode: "cg", image: "/assets/places/sainte-anne-brazzaville.jpg" },
  { slug: "nyiragongo", name: "Mount Nyiragongo", countryCode: "cd", image: "/assets/places/nyiragongo.jpg" },
  { slug: "yamoussoukro-basilica", name: "Basilica of Our Lady of Peace", countryCode: "ci", image: "/assets/places/yamoussoukro-basilica.jpg" },
  { slug: "lake-assal", name: "Lake Assal", countryCode: "dj", image: "/assets/places/lake-assal.jpg" },
  { slug: "pyramids", name: "Pyramids of Giza", countryCode: "eg", image: "/assets/places/pyramids.jpg" },
  { slug: "malabo-cathedral", name: "Malabo Cathedral", countryCode: "gq", image: "/assets/places/malabo-cathedral.jpg" },
  { slug: "fiat-tagliero", name: "Fiat Tagliero Building, Asmara", countryCode: "er", image: "/assets/places/fiat-tagliero.jpg" },
  { slug: "sibebe-rock", name: "Sibebe Rock", countryCode: "sz", image: "/assets/places/sibebe-rock.jpg" },
  { slug: "lalibela", name: "Rock Churches of Lalibela", countryCode: "et", image: "/assets/places/lalibela.jpg" },
  { slug: "kongou-falls", name: "Kongou Falls", countryCode: "ga", image: "/assets/places/kongou-falls.jpg" },
  { slug: "kunta-kinteh-island", name: "Kunta Kinteh Island", countryCode: "gm", image: "/assets/places/kunta-kinteh-island.jpg" },
  { slug: "cape-coast-castle", name: "Cape Coast Castle", countryCode: "gh", image: "/assets/places/cape-coast-castle.jpg" },
  { slug: "mount-nimba", name: "Mount Nimba", countryCode: "gn", image: "/assets/places/mount-nimba.jpg" },
  { slug: "bijagos-islands", name: "Bijagós Islands", countryCode: "gw", image: "/assets/places/bijagos-islands.jpg" },
  { slug: "maasai-mara", name: "Maasai Mara", countryCode: "ke", image: "/assets/places/maasai-mara.jpg" },
  { slug: "maletsunyane-falls", name: "Maletsunyane Falls", countryCode: "ls", image: "/assets/places/maletsunyane-falls.jpg" },
  { slug: "kpatawee-falls", name: "Kpatawee Falls", countryCode: "lr", image: "/assets/places/kpatawee-falls.jpg" },
  { slug: "leptis-magna", name: "Leptis Magna", countryCode: "ly", image: "/assets/places/leptis-magna.jpg" },
  { slug: "avenue-baobabs", name: "Avenue of the Baobabs", countryCode: "mg", image: "/assets/places/avenue-baobabs.jpg" },
  { slug: "lake-malawi", name: "Lake Malawi", countryCode: "mw", image: "/assets/places/lake-malawi.jpg" },
  { slug: "djenne-mosque", name: "Great Mosque of Djenné", countryCode: "ml", image: "/assets/places/djenne-mosque.jpg" },
  { slug: "chinguetti-mosque", name: "Chinguetti Mosque", countryCode: "mr", image: "/assets/places/chinguetti-mosque.jpg" },
  { slug: "le-morne", name: "Le Morne Brabant", countryCode: "mu", image: "/assets/places/le-morne.jpg" },
  { slug: "hassan-ii-mosque", name: "Hassan II Mosque", countryCode: "ma", image: "/assets/places/hassan-ii-mosque.jpg" },
  { slug: "island-of-mozambique", name: "Island of Mozambique", countryCode: "mz", image: "/assets/places/island-of-mozambique.jpg" },
  { slug: "sossusvlei", name: "Sossusvlei", countryCode: "na", image: "/assets/places/sossusvlei.jpg" },
  { slug: "agadez-mosque", name: "Grand Mosque of Agadez", countryCode: "ne", image: "/assets/places/agadez-mosque.jpg" },
  { slug: "zuma-rock", name: "Zuma Rock", countryCode: "ng", image: "/assets/places/zuma-rock.jpg" },
  { slug: "volcanoes-rwanda", name: "Volcanoes National Park", countryCode: "rw", image: "/assets/places/volcanoes-rwanda.jpg" },
  { slug: "pico-cao-grande", name: "Pico Cão Grande", countryCode: "st", image: "/assets/places/pico-cao-grande.jpg" },
  { slug: "goree-island", name: "Gorée Island", countryCode: "sn", image: "/assets/places/goree-island.jpg" },
  { slug: "anse-source-dargent", name: "Anse Source d'Argent", countryCode: "sc", image: "/assets/places/anse-source-dargent.jpg" },
  { slug: "freetown-cotton-tree", name: "Freetown Cotton Tree", countryCode: "sl", image: "/assets/places/freetown-cotton-tree.jpg" },
  { slug: "laas-geel", name: "Laas Geel", countryCode: "so", image: "/assets/places/laas-geel.jpg" },
  { slug: "table-mountain", name: "Table Mountain", countryCode: "za", image: "/assets/places/table-mountain.jpg" },
  { slug: "juba-nile", name: "Juba, on the Nile", countryCode: "ss", image: "/assets/places/juba-nile.jpg" },
  { slug: "meroe-pyramids", name: "Pyramids of Meroë", countryCode: "sd", image: "/assets/places/meroe-pyramids.jpg" },
  { slug: "kilimanjaro", name: "Mount Kilimanjaro", countryCode: "tz", image: "/assets/places/kilimanjaro.jpg" },
  { slug: "koutammakou", name: "Koutammakou", countryCode: "tg", image: "/assets/places/koutammakou.jpg" },
  { slug: "el-jem", name: "Amphitheatre of El Jem", countryCode: "tn", image: "/assets/places/el-jem.jpg" },
  { slug: "murchison-falls", name: "Murchison Falls", countryCode: "ug", image: "/assets/places/murchison-falls.jpg" },
  { slug: "kariba-dam", name: "Kariba Dam", countryCode: "zm", image: "/assets/places/kariba-dam.jpg" },
  { slug: "victoria-falls", name: "Victoria Falls", countryCode: "zw", image: "/assets/places/victoria-falls.jpg" },
  // Europe
  { slug: "berat-castle", name: "Berat Castle", countryCode: "al", image: "/assets/places/berat-castle.jpg" },
  { slug: "casa-de-la-vall", name: "Casa de la Vall", countryCode: "ad", image: "/assets/places/casa-de-la-vall.jpg" },
  { slug: "schonbrunn-palace", name: "Schönbrunn Palace", countryCode: "at", image: "/assets/places/schonbrunn-palace.jpg" },
  { slug: "mir-castle", name: "Mir Castle", countryCode: "by", image: "/assets/places/mir-castle.jpg" },
  { slug: "grand-place-brussels", name: "Grand Place, Brussels", countryCode: "be", image: "/assets/places/grand-place-brussels.jpg" },
  { slug: "stari-most", name: "Stari Most, Mostar", countryCode: "ba", image: "/assets/places/stari-most.jpg" },
  { slug: "rila-monastery", name: "Rila Monastery", countryCode: "bg", image: "/assets/places/rila-monastery.jpg" },
  { slug: "dubrovnik-walls", name: "Dubrovnik City Walls", countryCode: "hr", image: "/assets/places/dubrovnik-walls.jpg" },
  { slug: "charles-bridge", name: "Charles Bridge, Prague", countryCode: "cz", image: "/assets/places/charles-bridge.jpg" },
  { slug: "nyhavn", name: "Nyhavn, Copenhagen", countryCode: "dk", image: "/assets/places/nyhavn.jpg" },
  { slug: "tallinn-old-town", name: "Tallinn Old Town", countryCode: "ee", image: "/assets/places/tallinn-old-town.jpg" },
  { slug: "helsinki-cathedral", name: "Helsinki Cathedral", countryCode: "fi", image: "/assets/places/helsinki-cathedral.jpg" },
  { slug: "eiffel", name: "Eiffel Tower", countryCode: "fr", image: "/assets/places/eiffel.jpg" },
  { slug: "neuschwanstein", name: "Neuschwanstein Castle", countryCode: "de", image: "/assets/places/neuschwanstein.jpg" },
  { slug: "santorini", name: "Santorini", countryCode: "gr", image: "/assets/places/santorini.jpg" },
  { slug: "hungarian-parliament", name: "Hungarian Parliament", countryCode: "hu", image: "/assets/places/hungarian-parliament.jpg" },
  { slug: "gullfoss", name: "Gullfoss", countryCode: "is", image: "/assets/places/gullfoss.jpg" },
  { slug: "cliffs-of-moher", name: "Cliffs of Moher", countryCode: "ie", image: "/assets/places/cliffs-of-moher.jpg" },
  { slug: "colosseum", name: "The Colosseum", countryCode: "it", image: "/assets/places/colosseum.jpg" },
  { slug: "prizren-old-town", name: "Prizren Old Town", countryCode: "xk", image: "/assets/places/prizren-old-town.jpg" },
  { slug: "house-of-blackheads", name: "House of the Blackheads, Riga", countryCode: "lv", image: "/assets/places/house-of-blackheads.jpg" },
  { slug: "vaduz-castle", name: "Vaduz Castle", countryCode: "li", image: "/assets/places/vaduz-castle.jpg" },
  { slug: "trakai-castle", name: "Trakai Island Castle", countryCode: "lt", image: "/assets/places/trakai-castle.jpg" },
  { slug: "luxembourg-old-town", name: "Luxembourg Old Town", countryCode: "lu", image: "/assets/places/luxembourg-old-town.jpg" },
  { slug: "mdina", name: "Mdina, Malta", countryCode: "mt", image: "/assets/places/mdina.jpg" },
  { slug: "old-orhei", name: "Old Orhei", countryCode: "md", image: "/assets/places/old-orhei.jpg" },
  { slug: "monte-carlo-casino", name: "Monte Carlo Casino", countryCode: "mc", image: "/assets/places/monte-carlo-casino.jpg" },
  { slug: "bay-of-kotor", name: "Bay of Kotor", countryCode: "me", image: "/assets/places/bay-of-kotor.jpg" },
  { slug: "kinderdijk", name: "Kinderdijk Windmills", countryCode: "nl", image: "/assets/places/kinderdijk.jpg" },
  { slug: "lake-ohrid", name: "Lake Ohrid", countryCode: "mk", image: "/assets/places/lake-ohrid.jpg" },
  { slug: "geirangerfjord", name: "Geirangerfjord", countryCode: "no", image: "/assets/places/geirangerfjord.jpg" },
  { slug: "wawel-castle", name: "Wawel Castle, Kraków", countryCode: "pl", image: "/assets/places/wawel-castle.jpg" },
  { slug: "belem-tower", name: "Belém Tower", countryCode: "pt", image: "/assets/places/belem-tower.jpg" },
  { slug: "bran-castle", name: "Bran Castle", countryCode: "ro", image: "/assets/places/bran-castle.jpg" },
  { slug: "saint-basils", name: "Saint Basil's Cathedral", countryCode: "ru", image: "/assets/places/saint-basils.jpg" },
  { slug: "guaita-tower", name: "Guaita Tower, San Marino", countryCode: "sm", image: "/assets/places/guaita-tower.jpg" },
  { slug: "belgrade-fortress", name: "Belgrade Fortress", countryCode: "rs", image: "/assets/places/belgrade-fortress.jpg" },
  { slug: "spis-castle", name: "Spiš Castle", countryCode: "sk", image: "/assets/places/spis-castle.jpg" },
  { slug: "lake-bled", name: "Lake Bled", countryCode: "si", image: "/assets/places/lake-bled.jpg" },
  { slug: "sagrada", name: "Sagrada Família", countryCode: "es", image: "/assets/places/sagrada.jpg" },
  { slug: "gamla-stan", name: "Gamla Stan, Stockholm", countryCode: "se", image: "/assets/places/gamla-stan.jpg" },
  { slug: "matterhorn", name: "The Matterhorn", countryCode: "ch", image: "/assets/places/matterhorn.jpg" },
  { slug: "pechersk-lavra", name: "Kyiv Pechersk Lavra", countryCode: "ua", image: "/assets/places/pechersk-lavra.jpg" },
  { slug: "big-ben", name: "Big Ben", countryCode: "gb", image: "/assets/places/big-ben.jpg" },
  { slug: "st-peters-basilica", name: "St. Peter's Basilica", countryCode: "va", image: "/assets/places/st-peters-basilica.jpg" },
  // Asia
  { slug: "blue-mosque-mazar", name: "Blue Mosque, Mazar-i-Sharif", countryCode: "af", image: "/assets/places/blue-mosque-mazar.jpg" },
  { slug: "geghard-monastery", name: "Geghard Monastery", countryCode: "am", image: "/assets/places/geghard-monastery.jpg" },
  { slug: "flame-towers", name: "Flame Towers, Baku", countryCode: "az", image: "/assets/places/flame-towers.jpg" },
  { slug: "bahrain-fort", name: "Bahrain Fort", countryCode: "bh", image: "/assets/places/bahrain-fort.jpg" },
  { slug: "lalbagh-fort", name: "Lalbagh Fort", countryCode: "bd", image: "/assets/places/lalbagh-fort.jpg" },
  { slug: "tigers-nest", name: "Tiger's Nest Monastery", countryCode: "bt", image: "/assets/places/tigers-nest.jpg" },
  { slug: "omar-ali-mosque", name: "Omar Ali Saifuddien Mosque", countryCode: "bn", image: "/assets/places/omar-ali-mosque.jpg" },
  { slug: "angkor", name: "Angkor Wat", countryCode: "kh", image: "/assets/places/angkor.jpg" },
  { slug: "great-wall", name: "Great Wall", countryCode: "cn", image: "/assets/places/great-wall.jpg" },
  { slug: "hilarion-castle", name: "Saint Hilarion Castle", countryCode: "cy", image: "/assets/places/hilarion-castle.jpg" },
  { slug: "svetitskhoveli", name: "Svetitskhoveli Cathedral", countryCode: "ge", image: "/assets/places/svetitskhoveli.jpg" },
  { slug: "taj-mahal", name: "Taj Mahal", countryCode: "in", image: "/assets/places/taj-mahal.jpg" },
  { slug: "borobudur", name: "Borobudur", countryCode: "id", image: "/assets/places/borobudur.jpg" },
  { slug: "persepolis", name: "Persepolis", countryCode: "ir", image: "/assets/places/persepolis.jpg" },
  { slug: "ziggurat-of-ur", name: "Ziggurat of Ur", countryCode: "iq", image: "/assets/places/ziggurat-of-ur.jpg" },
  { slug: "dome-of-the-rock", name: "Dome of the Rock", countryCode: "il", image: "/assets/places/dome-of-the-rock.jpg" },
  { slug: "fuji", name: "Mount Fuji", countryCode: "jp", image: "/assets/places/fuji.jpg" },
  { slug: "petra", name: "Petra", countryCode: "jo", image: "/assets/places/petra.jpg" },
  { slug: "charyn-canyon", name: "Charyn Canyon", countryCode: "kz", image: "/assets/places/charyn-canyon.jpg" },
  { slug: "kuwait-towers", name: "Kuwait Towers", countryCode: "kw", image: "/assets/places/kuwait-towers.jpg" },
  { slug: "burana-tower", name: "Burana Tower", countryCode: "kg", image: "/assets/places/burana-tower.jpg" },
  { slug: "kuang-si-falls", name: "Kuang Si Falls", countryCode: "la", image: "/assets/places/kuang-si-falls.jpg" },
  { slug: "baalbek", name: "Baalbek", countryCode: "lb", image: "/assets/places/baalbek.jpg" },
  { slug: "petronas", name: "Petronas Towers", countryCode: "my", image: "/assets/places/petronas.jpg" },
  { slug: "male-friday-mosque", name: "Old Friday Mosque, Malé", countryCode: "mv", image: "/assets/places/male-friday-mosque.jpg" },
  { slug: "genghis-khan-statue", name: "Genghis Khan Statue", countryCode: "mn", image: "/assets/places/genghis-khan-statue.jpg" },
  { slug: "bagan", name: "Bagan", countryCode: "mm", image: "/assets/places/bagan.jpg" },
  { slug: "mount-everest", name: "Mount Everest", countryCode: "np", image: "/assets/places/mount-everest.jpg" },
  { slug: "juche-tower", name: "Juche Tower", countryCode: "kp", image: "/assets/places/juche-tower.jpg" },
  { slug: "sultan-qaboos-mosque", name: "Sultan Qaboos Grand Mosque", countryCode: "om", image: "/assets/places/sultan-qaboos-mosque.jpg" },
  { slug: "badshahi-mosque", name: "Badshahi Mosque", countryCode: "pk", image: "/assets/places/badshahi-mosque.jpg" },
  { slug: "church-of-nativity", name: "Church of the Nativity", countryCode: "ps", image: "/assets/places/church-of-nativity.jpg" },
  { slug: "chocolate-hills", name: "Chocolate Hills", countryCode: "ph", image: "/assets/places/chocolate-hills.jpg" },
  { slug: "museum-islamic-art-doha", name: "Museum of Islamic Art, Doha", countryCode: "qa", image: "/assets/places/museum-islamic-art-doha.jpg" },
  { slug: "hegra-alula", name: "Hegra, Al-Ula", countryCode: "sa", image: "/assets/places/hegra-alula.jpg" },
  { slug: "marina-bay-sands", name: "Marina Bay Sands", countryCode: "sg", image: "/assets/places/marina-bay-sands.jpg" },
  { slug: "gyeongbokgung", name: "Gyeongbokgung Palace", countryCode: "kr", image: "/assets/places/gyeongbokgung.jpg" },
  { slug: "sigiriya", name: "Sigiriya", countryCode: "lk", image: "/assets/places/sigiriya.jpg" },
  { slug: "umayyad-mosque", name: "Umayyad Mosque", countryCode: "sy", image: "/assets/places/umayyad-mosque.jpg" },
  { slug: "taipei-101", name: "Taipei 101", countryCode: "tw", image: "/assets/places/taipei-101.jpg" },
  { slug: "hisor-fortress", name: "Hisor Fortress", countryCode: "tj", image: "/assets/places/hisor-fortress.jpg" },
  { slug: "wat-arun", name: "Wat Arun", countryCode: "th", image: "/assets/places/wat-arun.jpg" },
  { slug: "cristo-rei-dili", name: "Cristo Rei, Dili", countryCode: "tl", image: "/assets/places/cristo-rei-dili.jpg" },
  { slug: "hagia-sophia", name: "Hagia Sophia", countryCode: "tr", image: "/assets/places/hagia-sophia.jpg" },
  { slug: "darvaza-crater", name: "Darvaza Gas Crater", countryCode: "tm", image: "/assets/places/darvaza-crater.jpg" },
  { slug: "burj-khalifa", name: "Burj Khalifa", countryCode: "ae", image: "/assets/places/burj-khalifa.jpg" },
  { slug: "registan", name: "Registan, Samarkand", countryCode: "uz", image: "/assets/places/registan.jpg" },
  { slug: "ha-long-bay", name: "Ha Long Bay", countryCode: "vn", image: "/assets/places/ha-long-bay.jpg" },
  { slug: "shibam", name: "Shibam, Yemen", countryCode: "ye", image: "/assets/places/shibam.jpg" },
  // North America
  { slug: "nelsons-dockyard", name: "Nelson's Dockyard", countryCode: "ag", image: "/assets/places/nelsons-dockyard.jpg" },
  { slug: "atlantis-bahamas", name: "Atlantis, Paradise Island", countryCode: "bs", image: "/assets/places/atlantis-bahamas.jpg" },
  { slug: "harrisons-cave", name: "Harrison's Cave", countryCode: "bb", image: "/assets/places/harrisons-cave.jpg" },
  { slug: "great-blue-hole", name: "Great Blue Hole", countryCode: "bz", image: "/assets/places/great-blue-hole.jpg" },
  { slug: "cn-tower", name: "CN Tower", countryCode: "ca", image: "/assets/places/cn-tower.jpg" },
  { slug: "arenal-volcano", name: "Arenal Volcano", countryCode: "cr", image: "/assets/places/arenal-volcano.jpg" },
  { slug: "morro-castle-havana", name: "Morro Castle, Havana", countryCode: "cu", image: "/assets/places/morro-castle-havana.jpg" },
  { slug: "boiling-lake", name: "Boiling Lake, Dominica", countryCode: "dm", image: "/assets/places/boiling-lake.jpg" },
  { slug: "alcazar-de-colon", name: "Alcázar de Colón", countryCode: "do", image: "/assets/places/alcazar-de-colon.jpg" },
  { slug: "joya-de-ceren", name: "Joya de Cerén", countryCode: "sv", image: "/assets/places/joya-de-ceren.jpg" },
  { slug: "grand-anse", name: "Grand Anse Beach", countryCode: "gd", image: "/assets/places/grand-anse.jpg" },
  { slug: "tikal", name: "Tikal", countryCode: "gt", image: "/assets/places/tikal.jpg" },
  { slug: "citadelle-laferriere", name: "Citadelle Laferrière", countryCode: "ht", image: "/assets/places/citadelle-laferriere.jpg" },
  { slug: "copan-ruins", name: "Copán Ruins", countryCode: "hn", image: "/assets/places/copan-ruins.jpg" },
  { slug: "dunns-river-falls", name: "Dunn's River Falls", countryCode: "jm", image: "/assets/places/dunns-river-falls.jpg" },
  { slug: "chichen-itza", name: "Chichen Itza", countryCode: "mx", image: "/assets/places/chichen-itza.jpg" },
  { slug: "masaya-volcano", name: "Masaya Volcano", countryCode: "ni", image: "/assets/places/masaya-volcano.jpg" },
  { slug: "panama-canal", name: "Panama Canal", countryCode: "pa", image: "/assets/places/panama-canal.jpg" },
  { slug: "brimstone-hill", name: "Brimstone Hill Fortress", countryCode: "kn", image: "/assets/places/brimstone-hill.jpg" },
  { slug: "the-pitons", name: "The Pitons", countryCode: "lc", image: "/assets/places/the-pitons.jpg" },
  { slug: "la-soufriere-vc", name: "La Soufrière, St Vincent", countryCode: "vc", image: "/assets/places/la-soufriere-vc.jpg" },
  { slug: "maracas-bay", name: "Maracas Bay", countryCode: "tt", image: "/assets/places/maracas-bay.jpg" },
  { slug: "liberty", name: "Statue of Liberty", countryCode: "us", image: "/assets/places/liberty.jpg" },
  // South America
  { slug: "iguazu", name: "Iguazu Falls", countryCode: "ar", image: "/assets/places/iguazu.jpg" },
  { slug: "salar-de-uyuni", name: "Salar de Uyuni", countryCode: "bo", image: "/assets/places/salar-de-uyuni.jpg" },
  { slug: "christ-redeemer", name: "Christ the Redeemer", countryCode: "br", image: "/assets/places/christ-redeemer.jpg" },
  { slug: "moai", name: "Moai of Easter Island", countryCode: "cl", image: "/assets/places/moai.jpg" },
  { slug: "cartagena-old-town", name: "Cartagena Old Town", countryCode: "co", image: "/assets/places/cartagena-old-town.jpg" },
  { slug: "galapagos", name: "Galápagos Islands", countryCode: "ec", image: "/assets/places/galapagos.jpg" },
  { slug: "kaieteur-falls", name: "Kaieteur Falls", countryCode: "gy", image: "/assets/places/kaieteur-falls.jpg" },
  { slug: "trinidad-mission-paraguay", name: "Trinidad Jesuit Mission", countryCode: "py", image: "/assets/places/trinidad-mission-paraguay.jpg" },
  { slug: "machu-picchu", name: "Machu Picchu", countryCode: "pe", image: "/assets/places/machu-picchu.jpg" },
  { slug: "paramaribo-old-town", name: "Paramaribo Old Town", countryCode: "sr", image: "/assets/places/paramaribo-old-town.jpg" },
  { slug: "colonia-del-sacramento", name: "Colonia del Sacramento", countryCode: "uy", image: "/assets/places/colonia-del-sacramento.jpg" },
  { slug: "angel-falls", name: "Angel Falls", countryCode: "ve", image: "/assets/places/angel-falls.jpg" },
  // Oceania
  { slug: "sydney-opera", name: "Sydney Opera House", countryCode: "au", image: "/assets/places/sydney-opera.jpg" },
  { slug: "mamanuca-islands", name: "Mamanuca Islands", countryCode: "fj", image: "/assets/places/mamanuca-islands.jpg" },
  { slug: "kiritimati", name: "Kiritimati", countryCode: "ki", image: "/assets/places/kiritimati.jpg" },
  { slug: "majuro-atoll", name: "Majuro Atoll", countryCode: "mh", image: "/assets/places/majuro-atoll.jpg" },
  { slug: "nan-madol", name: "Nan Madol", countryCode: "fm", image: "/assets/places/nan-madol.jpg" },
  { slug: "anibare-bay", name: "Anibare Bay", countryCode: "nr", image: "/assets/places/anibare-bay.jpg" },
  { slug: "milford", name: "Milford Sound", countryCode: "nz", image: "/assets/places/milford.jpg" },
  { slug: "rock-islands-palau", name: "Rock Islands, Palau", countryCode: "pw", image: "/assets/places/rock-islands-palau.jpg" },
  { slug: "mount-wilhelm", name: "Mount Wilhelm", countryCode: "pg", image: "/assets/places/mount-wilhelm.jpg" },
  { slug: "to-sua-trench", name: "To Sua Ocean Trench", countryCode: "ws", image: "/assets/places/to-sua-trench.jpg" },
  { slug: "marovo-lagoon", name: "Marovo Lagoon", countryCode: "sb", image: "/assets/places/marovo-lagoon.jpg" },
  { slug: "vaea-blowholes", name: "Mapu'a 'a Vaea Blowholes", countryCode: "to", image: "/assets/places/vaea-blowholes.jpg" },
  { slug: "funafuti-atoll", name: "Funafuti Atoll", countryCode: "tv", image: "/assets/places/funafuti-atoll.jpg" },
  { slug: "mount-yasur", name: "Mount Yasur", countryCode: "vu", image: "/assets/places/mount-yasur.jpg" },
];

/** Places that belong to a deck: a continent chapter, a sub-region
 *  chapter, or the World Tour (all places). */
export function chapterPlaces(deckId: string): Place[] {
  const codes = new Set(deckCountries(deckId).map((c) => c.code));
  return PLACES.filter((p) => codes.has(p.countryCode));
}

/** Template players for the mocked multiplayer lobby and leaderboard. */
export interface MockPlayer {
  name: string;
  color: string;
  skill: number; // 0..1 — drives simulated pace and accuracy
  /** Home country, shown as a flag on the scoreboard and in the lobby. */
  countryCode: string;
  /** Standing total on the preview scoreboard. */
  boardScore: number;
  ai?: boolean;
}

export const MOCK_PLAYERS: MockPlayer[] = [
  { name: "Maya", color: "#ff5c9e", skill: 0.82, countryCode: "mx", boardScore: 12400 },
  { name: "Jordan", color: "#2f7bff", skill: 0.74, countryCode: "jo", boardScore: 10950 },
  { name: "Sam", color: "#ff7a1a", skill: 0.66, countryCode: "us", boardScore: 9870 },
  { name: "Noor", color: "#22c55e", skill: 0.78, countryCode: "eg", boardScore: 11320 },
  { name: "Priya", color: "#ffc531", skill: 0.6, countryCode: "in", boardScore: 8940 },
  { name: "Nova", color: "#8b5cf6", skill: 0.88, countryCode: "jp", boardScore: 13150, ai: true },
];
