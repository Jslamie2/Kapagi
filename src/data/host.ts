// Kapagi host content: one fun fact per country (spoken by the host
// voice when the player answers correctly) plus the praise and roast
// lines the host delivers. Facts are short, well-established facts
// about each country in the game's 197-country dataset, keyed by the
// same ISO codes as data/countries.ts.

import type { Country } from "./countries";

export const FACTS: Record<string, string> = {
  // ---- Africa ----
  dz: "Algeria is the largest country in Africa, and most of its land is Sahara desert.",
  ao: "Angola's giant sable antelope is so rare it was once thought to be extinct.",
  bj: "Benin is the birthplace of Vodun, which even has an official national holiday there.",
  bw: "Botswana is home to more elephants than any other country on Earth.",
  bf: "Burkina Faso hosts FESPACO, Africa's biggest film festival, in its capital Ouagadougou.",
  bi: "Burundi's royal drummers are so celebrated that their tradition sits on UNESCO's heritage list.",
  cv: "Cabo Verde has no permanent rivers at all. Its water comes from rain and the sea.",
  cm: "Cameroon is nicknamed Africa in miniature, because it packs nearly every African landscape into one country.",
  cf: "The Central African Republic is one of the best places on Earth to see lowland gorillas in the wild.",
  td: "Lake Chad has shrunk to about a tenth of the size it was in the 1960s.",
  km: "Comoros is one of the world's biggest producers of ylang-ylang, a key perfume ingredient.",
  cg: "The Congo River is the deepest river in the world, plunging over 220 metres in places.",
  cd: "DR Congo is the only home of the bonobo, an ape that shares about 98.7 percent of its DNA with humans.",
  ci: "Côte d'Ivoire produces more cocoa than any other country, about 40 percent of the world's supply.",
  dj: "Lake Assal in Djibouti is the lowest point in Africa, 155 metres below sea level.",
  eg: "The Great Pyramid of Giza was the tallest human-made structure on Earth for more than 3,800 years.",
  gq: "Equatorial Guinea is the only African country where Spanish is an official language.",
  er: "Asmara, Eritrea's capital, is a UNESCO site famous for its Italian modernist architecture.",
  sz: "Eswatini is one of the last absolute monarchies in the world.",
  et: "Ethiopia runs on its own calendar with 13 months, so it is about seven years behind the calendar most of the world uses.",
  ga: "About 90 percent of Gabon is covered in rainforest.",
  gm: "The Gambia is almost entirely surrounded by Senegal. Only its coastline touches the Atlantic.",
  gh: "Lake Volta in Ghana is one of the largest artificial lakes in the world.",
  gn: "Guinea is called the water tower of West Africa, because several great rivers begin in its highlands.",
  gw: "The Bijagós Islands of Guinea-Bissau are a UNESCO biosphere reserve, home to rare saltwater hippos.",
  ke: "Kenya's Great Rift Valley has yielded some of the oldest human fossils ever found.",
  ls: "Lesotho is the only country in the world that lies entirely above 1,000 metres of elevation.",
  lr: "Liberia was founded by formerly enslaved people from the United States, and its flag echoes the American flag.",
  ly: "Libya's Sahara is one of the hottest and driest places on Earth, with dunes taller than skyscrapers.",
  mg: "About 90 percent of Madagascar's wildlife exists nowhere else on Earth.",
  mw: "Lake Malawi holds more species of fish than any other lake in the world.",
  ml: "Timbuktu in Mali was once a great centre of learning, holding hundreds of thousands of ancient manuscripts.",
  mr: "Mauritania's Richat Structure, the Eye of the Sahara, is so big that astronauts use it as a landmark from orbit.",
  mu: "Mauritius was the only home of the dodo, the famously extinct flightless bird.",
  ma: "Morocco is home to the world's oldest existing university, founded in Fez in the year 859.",
  mz: "Mozambique's flag features an AK-47, the only national flag in the world with a modern firearm on it.",
  na: "Namibia's Namib is considered the oldest desert in the world.",
  ne: "Niger's Sahara dinosaur graveyards have revealed species found nowhere else.",
  ng: "Nigeria is Africa's most populous country, with over 200 million people and more than 500 languages.",
  rw: "Rwanda banned plastic bags in 2008, one of the first countries in the world to do it.",
  st: "São Tomé and Príncipe sits almost exactly on the equator, in the Gulf of Guinea.",
  sn: "Lake Retba in Senegal turns bright pink, thanks to a salt-loving algae.",
  sc: "Seychelles is the smallest African country, with fewer than 100,000 people.",
  sl: "Freetown, Sierra Leone's capital, was watched over for centuries by a giant cotton tree, a beloved national symbol.",
  so: "Somalia has the longest coastline of mainland Africa.",
  za: "South Africa has three capital cities: Pretoria, Cape Town and Bloemfontein.",
  ss: "South Sudan is the world's newest country. It gained independence in 2011.",
  sd: "Sudan has more pyramids than Egypt, over 200 of them, built by the ancient Nubian kingdoms.",
  tz: "Tanzania's Serengeti hosts the largest land animal migration on Earth.",
  tg: "Togo is one of Africa's narrowest countries, only about 115 kilometres at its widest.",
  tn: "Tunisia's ancient city of Carthage once rivalled Rome itself.",
  ug: "Uganda protects more than half of the world's remaining mountain gorillas.",
  zm: "Zambia shares Victoria Falls with Zimbabwe, one of the largest waterfalls in the world.",
  zw: "Great Zimbabwe, a medieval stone city, is the largest ancient structure in sub-Saharan Africa.",
  // ---- Europe ----
  al: "Albania is dotted with around 170,000 concrete bunkers built during the Cold War era.",
  ad: "Andorra has no airport. Visitors arrive by road through the Pyrenees mountains.",
  at: "The croissant was inspired by the Austrian kipferl, a crescent-shaped roll from Vienna.",
  by: "Belarus's Belovezhskaya Pushcha is one of Europe's last primeval forests, home to wild European bison.",
  be: "Belgium produces around 220,000 tonnes of chocolate every year.",
  ba: "Sarajevo, the capital of Bosnia and Herzegovina, hosted the 1984 Winter Olympics.",
  bg: "Bulgaria is one of Europe's oldest states, founded in the year 681, and Bulgarians traditionally shake their heads for yes and nod for no.",
  hr: "Croatia has over 1,200 islands, islets and reefs along its Adriatic coast.",
  cz: "Czechia has one of the highest densities of castles in the world.",
  dk: "Denmark is the birthplace of LEGO, and it is regularly ranked among the happiest countries on Earth.",
  ee: "Estonia is one of the most digital societies on Earth. Its citizens can even vote online.",
  fi: "Finland has roughly one sauna for every two people.",
  fr: "France is the most visited country in the world.",
  de: "The printing press was invented in Germany by Johannes Gutenberg, around 1440.",
  gr: "Greece has more archaeological museums than any other country.",
  hu: "Lake Hévíz in Hungary is the world's largest swimmable thermal lake.",
  is: "Iceland has no mosquitoes. It is too cold for them to complete their life cycle.",
  ie: "Ireland is the only country in the world with a musical instrument, the harp, as its national emblem.",
  it: "Italy has the most UNESCO World Heritage Sites of any country.",
  xk: "Kosovo is one of Europe's youngest countries. It declared independence in 2008.",
  lv: "More than half of Latvia is covered by forest.",
  li: "Liechtenstein is doubly landlocked. It is surrounded entirely by countries that are themselves landlocked.",
  lt: "Lithuania was the last pagan country in Europe, officially converting to Christianity in 1387.",
  lu: "Luxembourg made all public transport free in 2020, the first country in the world to do it.",
  mt: "Malta's megalithic temples are older than the pyramids of Egypt.",
  md: "Moldova's Mileștii Mici wine cellars hold around two million bottles, the largest collection in the world.",
  mc: "Monaco is so small you could walk across the whole country in under an hour.",
  me: "Montenegro's Bay of Kotor cuts deep into the mountains, like a fjord on the Mediterranean.",
  nl: "About a third of the Netherlands lies below sea level.",
  mk: "Lake Ohrid in North Macedonia is one of Europe's oldest and deepest lakes, around two million years old.",
  no: "In parts of Norway, the summer sun does not set for weeks. It is called the midnight sun.",
  pl: "Copernicus, who placed the Sun at the centre of the solar system, was Polish.",
  pt: "Portugal is the world's largest producer of cork.",
  ro: "Romania's Palace of the Parliament is the heaviest building in the world.",
  ru: "Russia spans eleven time zones and is the largest country on Earth.",
  sm: "San Marino is the world's oldest surviving republic, founded in the year 301.",
  rs: "Belgrade, Serbia's capital, is one of Europe's oldest cities, destroyed and rebuilt dozens of times through history.",
  sk: "Slovakia is the world's biggest car producer per person.",
  si: "Slovenia is one of Europe's greenest countries, with forests covering about 60 percent of it.",
  es: "Spain's La Tomatina festival is the world's biggest tomato fight.",
  se: "The Nobel Prizes have been awarded in Stockholm, Sweden, since 1901.",
  ch: "Switzerland has four national languages: German, French, Italian and Romansh.",
  ua: "Ukraine is the largest country lying entirely within Europe.",
  gb: "The London Underground, opened in 1863, was the world's first underground railway.",
  va: "Vatican City is the smallest country in the world. You can walk across it in minutes.",
  // ---- Asia ----
  af: "Afghanistan's traditional sport is buzkashi, where horse riders compete over a goat carcass.",
  am: "Armenia was the first country to adopt Christianity as a state religion, in the year 301.",
  az: "Azerbaijan is nicknamed the Land of Fire, for gas vents that burn straight out of the ground.",
  bh: "Bahrain's name means two seas in Arabic.",
  bd: "Bangladesh is the most densely populated large country in the world.",
  bt: "Bhutan measures its progress by Gross National Happiness instead of GDP.",
  bn: "The Sultan of Brunei lives in the largest residential palace in the world.",
  kh: "Angkor Wat in Cambodia is the largest religious monument on Earth.",
  cn: "China's Great Wall, counting all its branches, stretches over 21,000 kilometres.",
  cy: "Cyprus is the legendary birthplace of Aphrodite, the Greek goddess of love.",
  ge: "Georgia is one of the oldest winemaking countries in the world, with 8,000 years of vintages.",
  in: "India runs the world's largest postal service, with over 150,000 post offices.",
  id: "Indonesia is the world's largest archipelago nation, with over 17,000 islands.",
  ir: "The word paradise comes from the ancient Persian word for a walled garden, in what is now Iran.",
  iq: "Iraq's Mesopotamia is called the cradle of civilisation. Writing and the wheel emerged there.",
  il: "The Dead Sea, on Israel's border, is the lowest land on Earth's surface.",
  jp: "Japan is made up of more than 14,000 islands.",
  jo: "Petra, Jordan's rose-red city, was carved into rock over 2,000 years ago.",
  kz: "Kazakhstan is the largest landlocked country in the world.",
  kw: "Kuwait holds around six percent of the world's oil reserves.",
  kg: "Kyrgyzstan's Epic of Manas is one of the longest epic poems in the world, over 500,000 lines.",
  la: "Laos is the most heavily bombed country in history per person, from the Vietnam War era.",
  lb: "Byblos in Lebanon is one of the oldest continuously inhabited cities in the world.",
  my: "Malaysia is home to the rafflesia, the world's largest flower, which smells like rotting meat.",
  mv: "The Maldives is the flattest country on Earth, averaging just 1.5 metres above sea level.",
  mn: "Mongolia is the least densely populated country in the world.",
  mm: "Myanmar's Bagan plain holds over 2,000 ancient Buddhist temples.",
  np: "Nepal is the only country whose flag is not a rectangle. It is made of two triangles.",
  kp: "North Korea keeps its own calendar, counting years from the birth of its founder, Kim Il-sung.",
  om: "Oman's frankincense trees have perfumed trade routes for 5,000 years.",
  pk: "Pakistan is home to K2, the world's second-highest mountain, and one of the most dangerous to climb.",
  ps: "Jericho, in Palestine, is among the oldest continuously inhabited cities on Earth.",
  ph: "The Philippines is made up of about 7,641 islands.",
  qa: "Qatar was the first Middle Eastern country to host the FIFA World Cup, in 2022.",
  sa: "Saudi Arabia is the largest country in the world with no permanent river.",
  sg: "Singapore is one of only three surviving city-states in the world.",
  kr: "South Korea has some of the fastest average internet speeds on Earth.",
  lk: "Sri Lanka is nicknamed the Pearl of the Indian Ocean, and was a historic source of cinnamon.",
  sy: "Damascus, Syria's capital, is often called the oldest continuously inhabited capital city in the world.",
  tw: "Taipei 101 in Taiwan was the world's tallest building from 2004 to 2010.",
  tj: "Tajikistan is 93 percent mountains, and its Pamirs are called the Roof of the World.",
  th: "Thailand is the only Southeast Asian country never colonised by a European power.",
  tl: "Timor-Leste was the first new sovereign state of the 21st century, in 2002.",
  tr: "Istanbul, in Turkey, straddles two continents: Europe and Asia.",
  tm: "Turkmenistan's Darvaza gas crater has been burning in the desert since 1971.",
  ae: "The Burj Khalifa in Dubai, in the United Arab Emirates, is the tallest building in the world at 828 metres.",
  uz: "Uzbekistan is one of only two doubly landlocked countries in the world.",
  vn: "Vietnam's Ha Long Bay has around 1,600 limestone islands and islets.",
  ye: "Socotra, an island of Yemen, has plants found nowhere else on Earth, including the dragon blood tree.",
  // ---- North America ----
  ag: "Locals say Antigua has a beach for every day of the year: 365 of them.",
  bs: "The Bahamas is famous for its swimming pigs, which paddle out to boats in the Exuma cays.",
  bb: "Barbados is the birthplace of rum. Mount Gay has been distilled there since 1703.",
  bz: "Belize created the world's first jaguar preserve, at Cockscomb Basin.",
  ca: "Canada has more lakes than the rest of the world combined.",
  cr: "Costa Rica abolished its army in 1948, and put the money into parks and schools instead.",
  cu: "Cuba is the largest island in the Caribbean.",
  dm: "Dominica has the world's second-largest hot spring, a steaming place called Boiling Lake.",
  do: "Santo Domingo, in the Dominican Republic, is the oldest European-founded city in the Americas.",
  sv: "El Salvador is known as the Land of Volcanoes, with over 170 volcanic cones.",
  gd: "Grenada is called the Spice Isle, for its nutmeg, mace and cinnamon.",
  gt: "Guatemala's Tikal was one of the great cities of the ancient Maya.",
  ht: "Haiti became the first independent Black republic in 1804.",
  hn: "The Copán ruins in Honduras hold the longest known Maya inscription, a stairway carved with over 2,000 glyphs.",
  jm: "Jamaica gave the world reggae music, and Bob Marley.",
  mx: "Mexico introduced chocolate, corn and tomatoes to the world.",
  ni: "Lake Nicaragua was famous for its freshwater sharks, bull sharks that adapted to the lake.",
  pa: "The Panama Canal lets a ship cross between the Atlantic and Pacific oceans in about ten hours.",
  kn: "Saint Kitts and Nevis is the smallest country in the Americas.",
  lc: "Saint Lucia is the only country in the world named after a woman.",
  vc: "Parts of Pirates of the Caribbean were filmed in Saint Vincent and the Grenadines.",
  tt: "Trinidad's Pitch Lake is the largest natural deposit of asphalt in the world.",
  us: "The United States made the bison its national mammal in 2016.",
  // ---- South America ----
  ar: "Argentina's Aconcagua is the highest mountain in the world outside Asia.",
  bo: "Bolivia's Salar de Uyuni is the world's largest salt flat, and it is visible from space.",
  br: "Brazil holds about 60 percent of the Amazon rainforest.",
  cl: "Chile is the longest, narrowest country in the world, stretching over 4,300 kilometres.",
  co: "Colombia produces most of the world's emeralds.",
  ec: "Ecuador's Galápagos Islands inspired Charles Darwin's theory of evolution.",
  gy: "Guyana's Kaieteur Falls drops 226 metres in a single leap.",
  py: "Paraguay's Itaipú Dam is one of the largest power stations in the world.",
  pe: "Peru is home to Machu Picchu, and to over 3,000 varieties of potato.",
  sr: "Suriname is the most forested country in the world. About 93 percent of it is jungle.",
  uy: "Uruguay won the very first FIFA World Cup, in 1930.",
  ve: "Venezuela's Angel Falls is the tallest waterfall in the world, dropping 979 metres.",
  // ---- Oceania ----
  au: "Australia is home to more kangaroos than people.",
  fj: "Fiji is made up of more than 300 islands.",
  ki: "Kiribati is the only country that sits in all four hemispheres of the globe.",
  mh: "The bikini swimsuit was named after Bikini Atoll in the Marshall Islands.",
  fm: "On Yap, in Micronesia, giant stone discs were once used as money, some of them taller than a person.",
  nr: "Nauru is the world's smallest island nation.",
  nz: "New Zealand was the first country to grant women the vote, in 1893.",
  pw: "Palau created the world's first shark sanctuary, in 2009.",
  pg: "Papua New Guinea has over 800 living languages, the most of any country.",
  ws: "Samoa sits near the International Date Line, so it is among the first places to greet each new day.",
  sb: "The Solomon Islands saw some of the fiercest fighting of the Second World War, around Guadalcanal.",
  to: "Tonga is the only Pacific country that was never colonised. It kept its own monarchy throughout.",
  tv: "Tuvalu is one of the smallest and most remote countries on Earth, with about 11,000 people.",
  vu: "Bungee jumping was inspired by the land-diving ritual of Vanuatu's Pentecost Island.",
};

/** Spoken + shown when the player answers correctly: praise, the
 *  country's name, then its fun fact. */
export function factFor(country: Country): string {
  return FACTS[country.code] ?? `${country.name}'s capital is ${country.capital}.`;
}

export const PRAISES: string[] = [
  "Nailed it!",
  "Sharp eyes!",
  "That's the one!",
  "World class!",
  "You know your map!",
  "Boom. Correct!",
  "The globe approves!",
  "Spot on!",
];

/** Spoken + shown on a wrong pick. {picked} is the country the player
 *  chose, {answer} is the correct one. Playful, never mean. */
export const ROASTS: string[] = [
  "{picked}? Bold choice. Wrong, but bold. That was {answer}.",
  "Ooh, {picked}. The map just filed a complaint. It was {answer}.",
  "{picked}? Somewhere, a geography teacher just felt a disturbance. The answer was {answer}.",
  "Not it. {picked} is minding its own business. That was {answer}.",
  "Swing and a miss! {picked} sends its regards. The correct answer was {answer}.",
  "{picked}? Your compass needs a holiday. That was {answer}.",
  "The globe is spinning in disbelief. {picked}, really? It was {answer}.",
  "Wrong continent energy there. {picked} is not it. {answer} is.",
  "That guess just got deported. The answer was {answer}, not {picked}.",
  "Confident guess. Confidence was the only accurate part. It was {answer}.",
  "{picked}? Even the pin is shaking its head. That was {answer}.",
  "Somewhere, {picked} just said, don't drag me into this. It was {answer}.",
];

/** Spoken + shown when the timer runs out before the player answers. */
export const TIMEOUT_ROASTS: string[] = [
  "Too slow! The answer packed its bags and left. It was {answer}.",
  "The clock wins that round. That was {answer}. Faster next time.",
  "Hello? Still thinking? It was {answer}. The tour moves on.",
  "Time waits for no traveller. That was {answer}.",
];

let lastRoast = -1;
let lastPraise = -1;

function pick<T>(pool: T[], last: number, set: (n: number) => void): T {
  let i = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && i === last) i = (i + 1) % pool.length;
  set(i);
  return pool[i]!;
}

export function praiseLine(country: Country): string {
  const praise = pick(PRAISES, lastPraise, (n) => { lastPraise = n; });
  return `${praise} That's ${country.name}. ${factFor(country)}`;
}

export function roastLine(picked: Country | null, answer: Country): string {
  if (!picked) {
    const line = pick(TIMEOUT_ROASTS, lastRoast, (n) => { lastRoast = n; });
    return line.replaceAll("{answer}", answer.name);
  }
  const line = pick(ROASTS, lastRoast, (n) => { lastRoast = n; });
  return line.replaceAll("{picked}", picked.name).replaceAll("{answer}", answer.name);
}
