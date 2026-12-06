/* Staircase content builder (Dec 2026). Keeps the 10 hand-made puzzles and appends generated puzzles up to DAYS,
   so every day has 8 new questions and no question is ever repeated.
   Step k needs an answer of exactly k letters/digits (same normalisation as js/staircase.js).
   Questions come from the site's checked data (capitals, Pokédex, F1 champions, elements…) and complete hand lists
   (planets, EU members, US postal codes…), so every answer that fits is listed. Run: node dev/build/stairs.js [days] */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const DAYS = +process.argv[2] || 100;
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const len = s => norm(s).length;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const load = ds => { const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', ds + '.json'))); return d.r.map(x => ({ n: x[0], al: x[1] ? String(x[1]).split('|') : [], v: x[2], sl: x[3] || 0, note: typeof x[4] === 'string' ? x[4] : (d.c && x[4] >= 0 ? d.c[x[4]] : '') })); };
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'), ctx);
const COUNTRIES = ctx.RL_DATA.COUNTRIES.map(c => ({ n: c[0], reg: c[1], pop: Array.isArray(c[2]) ? c[2][0] : c[2], al: c[6] ? String(c[6]).split('|').filter(Boolean) : [] }));
const STAIR = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/staircase.json')));
const KEEP = STAIR.puzzles.slice(0, 2); // days 1-2 were already played; everything after is rebuilt
const oldQ = new Set(KEEP.flat().map(s => s.q));

// ---------- hand lists (each checked; complete where used as "name a …") ----------
const ELEMENTS = [[1, 'H', 'Hydrogen'], [2, 'He', 'Helium'], [3, 'Li', 'Lithium'], [4, 'Be', 'Beryllium'], [5, 'B', 'Boron'], [6, 'C', 'Carbon'], [7, 'N', 'Nitrogen'], [8, 'O', 'Oxygen'], [9, 'F', 'Fluorine'], [10, 'Ne', 'Neon'],
  [11, 'Na', 'Sodium'], [12, 'Mg', 'Magnesium'], [14, 'Si', 'Silicon'], [15, 'P', 'Phosphorus'], [17, 'Cl', 'Chlorine'], [18, 'Ar', 'Argon'], [19, 'K', 'Potassium'], [20, 'Ca', 'Calcium'], [22, 'Ti', 'Titanium'],
  [24, 'Cr', 'Chromium'], [25, 'Mn', 'Manganese'], [26, 'Fe', 'Iron'], [27, 'Co', 'Cobalt'], [28, 'Ni', 'Nickel'], [29, 'Cu', 'Copper'], [30, 'Zn', 'Zinc'], [33, 'As', 'Arsenic'], [35, 'Br', 'Bromine'], [36, 'Kr', 'Krypton'],
  [47, 'Ag', 'Silver'], [50, 'Sn', 'Tin'], [53, 'I', 'Iodine'], [54, 'Xe', 'Xenon'], [56, 'Ba', 'Barium'], [74, 'W', 'Tungsten'], [78, 'Pt', 'Platinum'], [79, 'Au', 'Gold'], [80, 'Hg', 'Mercury'], [82, 'Pb', 'Lead'],
  [83, 'Bi', 'Bismuth'], [86, 'Rn', 'Radon'], [88, 'Ra', 'Radium'], [92, 'U', 'Uranium'], [94, 'Pu', 'Plutonium']];
const FACTS = [ // [question, answer, theme, source]
  ['How many players does a basketball team have on court?', '5', 'Sport', 'Wikipedia: Basketball'],
  ['How many players does an ice hockey team have on the ice, goalie included?', '6', 'Sport', 'Wikipedia: Ice hockey'],
  ['How many players does a water polo team have in the pool, goalkeeper included?', '7', 'Sport', 'Wikipedia: Water polo'],
  ['How many players does a baseball team have on the field?', '9', 'Sport', 'Wikipedia: Baseball'],
  ['How many players does a netball team have on court?', '7', 'Sport', 'Wikipedia: Netball'],
  ['How many periods are there in an ice hockey game?', '3', 'Sport', 'Wikipedia: Ice hockey'],
  ['How many points is a try worth in rugby union?', '5', 'Sport', 'Wikipedia: Try (rugby)'],
  ['How many points is a touchdown worth in American football?', '6', 'Sport', 'Wikipedia: Touchdown'],
  ['How many points is a field goal worth in American football?', '3', 'Sport', 'Wikipedia: Field goal'],
  ['How many strings does a standard violin have?', '4', 'Music', 'Wikipedia: Violin'],
  ['How many strings does a standard guitar have?', '6', 'Music', 'Wikipedia: Guitar'],
  ['How many legs does a spider have?', '8', 'Nature', 'Wikipedia: Spider'],
  ['How many legs does an insect have?', '6', 'Nature', 'Wikipedia: Insect'],
  ['How many sides does a hexagon have?', '6', 'Science', 'Wikipedia: Hexagon'],
  ['How many sides does a heptagon have?', '7', 'Science', 'Wikipedia: Heptagon'],
  ['How many sides does a nonagon have?', '9', 'Science', 'Wikipedia: Nonagon'],
  ['How many books are in the main Harry Potter series?', '7', 'Books', 'Wikipedia: Harry Potter'],
  ['How many Infinity Stones are there in the Marvel films?', '6', 'Film', 'Wikipedia: Infinity Stones'],
  ['How many members did ABBA have?', '4', 'Music', 'Wikipedia: ABBA'],
  ['How many Spice Girls were there?', '5', 'Music', 'Wikipedia: Spice Girls'],
  ['How many Wonders of the Ancient World were there?', '7', 'History', 'Wikipedia: Seven Wonders of the Ancient World'],
  ['How many tennis Grand Slam tournaments are played each year?', '4', 'Sport', 'Wikipedia: Grand Slam (tennis)'],
  ['How many stars are on the flag of China?', '5', 'Geography', 'Wikipedia: Flag of China'],
  ['How many pawns does each player start with in chess?', '8', 'Culture', 'Wikipedia: Chess'],
  ['How many faces does a standard die have?', '6', 'Culture', 'Wikipedia: Dice'],
  ['How many pieces does each player start with in chess?', '16', 'Culture', 'Wikipedia: Chess'],
  ['How many minutes does each half of a football match last?', '45', 'Sport', 'Wikipedia: Laws of the Game (association football)'],
  ['How many players does a cricket team have?', '11', 'Sport', 'Wikipedia: Cricket'],
  ['How many players does a rugby union team have on the field?', '15', 'Sport', 'Wikipedia: Rugby union'],
  ['How many players does a rugby league team have on the field?', '13', 'Sport', 'Wikipedia: Rugby league'],
  ['How many minutes long is a quarter in an NBA game?', '12', 'Sport', 'Wikipedia: National Basketball Association'],
  ['How many pins are set up in ten-pin bowling?', '10', 'Sport', 'Wikipedia: Ten-pin bowling'],
  ['How many stripes are on the flag of the United States?', '13', 'Geography', 'Wikipedia: Flag of the United States'],
  ['How many stars are on the flag of the European Union?', '12', 'Geography', 'Wikipedia: Flag of Europe'],
  ['How many stars are on the flag of the United States?', '50', 'Geography', 'Wikipedia: Flag of the United States'],
  ['How many keys does a standard piano have?', '88', 'Music', 'Wikipedia: Piano'],
  ['How many squares does a chessboard have?', '64', 'Culture', 'Wikipedia: Chessboard'],
  ['How many cards are in a standard deck, without jokers?', '52', 'Culture', 'Wikipedia: Standard 52-card deck'],
  ['How many teeth does an adult human usually have, wisdom teeth included?', '32', 'Science', 'Wikipedia: Human tooth'],
  ['How many dots are there on a standard die in total?', '21', 'Culture', 'Wikipedia: Dice'],
  ['How many bones are in the adult human body?', '206', 'Science', 'Wikipedia: Human skeleton'],
  ['What is the highest possible break in snooker, without a free ball?', '147', 'Sport', 'Wikipedia: Maximum break'],
  ['What is a perfect score in ten-pin bowling?', '300', 'Sport', 'Wikipedia: Perfect game (bowling)'],
  ['What is the highest score you can throw with three darts?', '180', 'Sport', 'Wikipedia: Darts'],
  ['How many degrees are there in a full circle?', '360', 'Science', 'Wikipedia: Degree (angle)'],
  ['At how many degrees Fahrenheit does water boil at sea level?', '212', 'Science', 'Wikipedia: Fahrenheit'],
  ['How many days are there in a leap year?', '366', 'Science', 'Wikipedia: Leap year'],
  ['How many seconds are there in one hour?', '3600', 'Science', 'Wikipedia: Hour'],
  ['How many minutes are there in one day?', '1440', 'Science', 'Wikipedia: Day'],
  ['How many months of the year have 31 days?', '7', 'Science', 'Wikipedia: Month'],
  ['How many dots make up one Braille cell?', '6', 'Culture', 'Wikipedia: Braille'],
  ['How many arms does a common starfish have?', '5', 'Nature', 'Wikipedia: Starfish'],
  ['How many chambers does the human heart have?', '4', 'Science', 'Wikipedia: Heart'],
  ['How many bits are there in a byte?', '8', 'Tech', 'Wikipedia: Byte'],
  ['How many players does a polo team have on the field?', '4', 'Sport', 'Wikipedia: Polo'],
  ['How many zeros does one million have?', '6', 'Science', 'Wikipedia: Million'],
  ['How many zeros does one billion have?', '9', 'Science', 'Wikipedia: Billion'],
  ['How many corners does a cube have?', '8', 'Science', 'Wikipedia: Cube'],
  ['How many degrees are there in a right angle?', '90', 'Science', 'Wikipedia: Right angle'],
  ['How many weeks are there in a year, rounded down?', '52', 'Science', 'Wikipedia: Week'],
  ['How many metres long is an Olympic swimming pool?', '50', 'Sport', 'Wikipedia: Olympic-size swimming pool'],
  ['What is the most points you can score in one frame of ten-pin bowling?', '30', 'Sport', 'Wikipedia: Ten-pin bowling'],
  ['How many holes are played in a standard round of golf?', '18', 'Sport', 'Wikipedia: Golf'],
  ['How many lines does a sonnet have?', '14', 'Books', 'Wikipedia: Sonnet'],
  ['How many sides does a dodecagon have?', '12', 'Science', 'Wikipedia: Dodecagon'],
  ['How many edges does a cube have?', '12', 'Science', 'Wikipedia: Cube'],
  ['How many days are there in a year that is not a leap year?', '365', 'Science', 'Wikipedia: Year'],
  ['How many centimetres are there in one metre?', '100', 'Science', 'Wikipedia: Metre'],
  ['How many Dalmatians are in the title of the classic Disney film?', '101', 'Film', "Wikipedia: One Hundred and One Dalmatians"],
  ["Which number is in the title of Ray Bradbury's novel about burning books?", '451', 'Books', 'Wikipedia: Fahrenheit 451'],
  ['What is the emergency phone number in the United States?', '911', 'Culture', 'Wikipedia: 9-1-1'],
  ['What is the emergency phone number in the United Kingdom?', '999', 'Culture', 'Wikipedia: 999 (emergency telephone number)'],
  ['What is the emergency phone number that works across the European Union?', '112', 'Culture', 'Wikipedia: 112 (emergency telephone number)'],
  ['How many hours are there in a week?', '168', 'Science', 'Wikipedia: Week'],
  ['How many yards apart are the goal lines on an American football field?', '100', 'Sport', 'Wikipedia: American football field'],
  ["Over how many metres did Usain Bolt set his 9.58-second world record?", '100', 'Sport', 'Wikipedia: Usain Bolt'],
  ["Which year is in the title of George Orwell's novel about Big Brother?", '1984', 'Books', 'Wikipedia: Nineteen Eighty-Four']
];
const POSTAL = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY' };
const EU27 = ['Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain', 'Sweden'];
const LISTS = [ // [question, members, theme, source]  — complete lists only
  ['Name one of the eight planets of the Solar System.', ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'], 'Space', 'Wikipedia: Planet'],
  ['Name a sign of the zodiac.', ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], 'Culture', 'Wikipedia: Astrological sign'],
  ['Name a chess piece.', ['King', 'Queen', 'Rook', 'Bishop', 'Knight', 'Pawn'], 'Culture', 'Wikipedia: Chess piece'],
  ["Name one of the world's five oceans.", ['Pacific', 'Atlantic', 'Indian', 'Arctic', 'Southern'], 'Geography', 'Wikipedia: Ocean'],
  ['Name one of the Beatles by first name.', ['John', 'Paul', 'George', 'Ringo'], 'Music', 'Wikipedia: The Beatles'],
  ['Name one of the Beatles by surname.', ['Lennon', 'McCartney', 'Harrison', 'Starr'], 'Music', 'Wikipedia: The Beatles'],
  ["Name one of the seven dwarfs from Disney's Snow White.", ['Doc', 'Grumpy', 'Happy', 'Sleepy', 'Bashful', 'Sneezy', 'Dopey'], 'Film', 'Wikipedia: Seven Dwarfs'],
  ['Name a Teenage Mutant Ninja Turtle.', ['Leonardo', 'Raphael', 'Donatello', 'Michelangelo'], 'Culture', 'Wikipedia: Teenage Mutant Ninja Turtles'],
  ['Name an actor who played James Bond in the official Eon films. Surname only.', ['Connery', 'Lazenby', 'Moore', 'Dalton', 'Brosnan', 'Craig'], 'Film', 'Wikipedia: James Bond in film'],
  ['Name a suit in a standard deck of cards.', ['Hearts', 'Spades', 'Clubs', 'Diamonds'], 'Culture', 'Wikipedia: Suit (cards)'],
  ['Name a city that hosts one of the four tennis Grand Slams.', ['Melbourne', 'Paris', 'London', 'New York'], 'Sport', 'Wikipedia: Grand Slam (tennis)'],
  ['Name a colour of the Olympic rings.', ['Blue', 'Yellow', 'Black', 'Green', 'Red'], 'Sport', 'Wikipedia: Olympic symbols'],
  ['Name a member country of the European Union.', EU27, 'Geography', 'Wikipedia: Member state of the European Union'],
  ['Name a US state.', Object.keys(POSTAL), 'Geography', 'Wikipedia: U.S. state'],
  ['Name one of the original 151 Pokémon.', load('pokemon').map(e => e.n), 'Games', 'Wikipedia: List of generation I Pokémon'],
  ['Name a Formula 1 world champion. Surname only.', [...new Set(load('f1dc').map(e => e.n.split(' ').slice(-1)[0]))], 'Sport', 'Wikipedia: List of Formula One World Drivers\' Champions'],
  ['Name a chemical element.', ELEMENTS.map(e => e[2]).concat(['Sulfur', 'Gallium', 'Cadmium', 'Indium', 'Osmium', 'Cerium', 'Erbium', 'Iridium', 'Thorium', 'Selenium', 'Antimony', 'Rubidium', 'Thallium', 'Polonium', 'Scandium', 'Vanadium', 'Yttrium', 'Rhodium', 'Hafnium', 'Holmium', 'Terbium', 'Europium', 'Fermium', 'Nobelium', 'Curium', 'Dubnium', 'Bohrium', 'Hassium', 'Astatine', 'Actinium', 'Francium', 'Lanthanum', 'Neodymium', 'Ruthenium', 'Palladium', 'Tellurium', 'Germanium', 'Niobium', 'Samarium', 'Thulium', 'Lutetium', 'Tantalum', 'Rhenium', 'Caesium', 'Strontium', 'Zirconium', 'Molybdenum', 'Technetium', 'Gadolinium', 'Dysprosium', 'Ytterbium', 'Promethium', 'Praseodymium', 'Protactinium', 'Neptunium', 'Americium', 'Berkelium', 'Californium', 'Einsteinium', 'Mendelevium', 'Lawrencium', 'Rutherfordium', 'Seaborgium', 'Meitnerium', 'Darmstadtium', 'Roentgenium', 'Copernicium', 'Nihonium', 'Flerovium', 'Moscovium', 'Livermorium', 'Tennessine', 'Oganesson', 'Aluminium']), 'Science', 'IUPAC periodic table'],
  ['Name a country in Africa.', COUNTRIES.filter(c => /AF/.test(c.reg)).map(c => c.n), 'Geography', 'Wikipedia: List of African countries'],
  ['Name a country in South America.', COUNTRIES.filter(c => /SA/.test(c.reg)).map(c => c.n), 'Geography', 'Wikipedia: South America'],
  ['Name a country in Asia.', COUNTRIES.filter(c => /AS/.test(c.reg)).map(c => c.n), 'Geography', 'Wikipedia: List of Asian countries'],
  ['Name a country in Europe.', COUNTRIES.filter(c => /EU/.test(c.reg)).map(c => c.n), 'Geography', 'Wikipedia: List of European countries'],
  ['Name a Scandinavian country.', ['Denmark', 'Norway', 'Sweden'], 'Geography', 'Wikipedia: Scandinavia'],
  ['Name a G7 country.', ['Canada', 'France', 'Germany', 'Italy', 'Japan', 'United Kingdom', 'United States'], 'Geography', 'Wikipedia: G7'],
  ['Name one of the three Baltic states.', ['Estonia', 'Latvia', 'Lithuania'], 'Geography', 'Wikipedia: Baltic states'],
  ['Name one of the four countries of the United Kingdom.', ['England', 'Scotland', 'Wales', 'Northern Ireland'], 'Geography', 'Wikipedia: Countries of the United Kingdom'],
  ['Name a Benelux country.', ['Belgium', 'Netherlands', 'Luxembourg'], 'Geography', 'Wikipedia: Benelux'],
  ['Name a planet that has rings.', ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], 'Space', 'Wikipedia: Ring system'],
  ['Name one of the four Gospels of the New Testament.', ['Matthew', 'Mark', 'Luke', 'John'], 'Culture', 'Wikipedia: Gospel'],
  ['Name a day of the week.', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], 'Culture', 'Wikipedia: Week'],
  ['Name a month of the year.', ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], 'Culture', 'Wikipedia: Month'],
  ['Name a primary colour of light.', ['Red', 'Green', 'Blue'], 'Science', 'Wikipedia: RGB color model'],
  ['Name a country that borders Germany.', ['Denmark', 'Poland', 'Czechia', 'Austria', 'Switzerland', 'France', 'Luxembourg', 'Belgium', 'Netherlands'], 'Geography', 'Wikipedia: Borders of Germany'],
  ['Name a country that borders Belgium.', ['France', 'Luxembourg', 'Germany', 'Netherlands'], 'Geography', 'Wikipedia: Borders of Belgium'],
  ['Name a country that borders Switzerland.', ['Germany', 'France', 'Italy', 'Austria', 'Liechtenstein'], 'Geography', 'Wikipedia: Borders of Switzerland'],
  ['Name a country that borders Italy.', ['France', 'Switzerland', 'Austria', 'Slovenia', 'San Marino', 'Vatican City'], 'Geography', 'Wikipedia: Borders of Italy'],
  ['Name a country that borders China.', ['Afghanistan', 'Bhutan', 'India', 'Kazakhstan', 'North Korea', 'Kyrgyzstan', 'Laos', 'Mongolia', 'Myanmar', 'Nepal', 'Pakistan', 'Russia', 'Tajikistan', 'Vietnam'], 'Geography', 'Wikipedia: Borders of China'],
  ['Name a country that borders Russia.', ['Norway', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Poland', 'Belarus', 'Ukraine', 'Georgia', 'Azerbaijan', 'Kazakhstan', 'China', 'Mongolia', 'North Korea'], 'Geography', 'Wikipedia: Borders of Russia'],
  ['Name a country that borders Argentina.', ['Chile', 'Bolivia', 'Paraguay', 'Brazil', 'Uruguay'], 'Geography', 'Wikipedia: Borders of Argentina'],
  ['Name a country in Oceania.', COUNTRIES.filter(c => /OC/.test(c.reg)).map(c => c.n), 'Geography', 'Wikipedia: Oceania']
];

// ---------- candidate pools by step length ----------
const POOL = {}; for (let k = 1; k <= 8; k++) POOL[k] = [];
const add = (type, ent, th, q, a, x, src) => { const k = len(a[0]); if (k < 1 || k > 8 || oldQ.has(q) || /[()[\]]/.test(q)) return; if (a.some(v => len(v) !== k)) return; x = (x || []).filter(v => len(v) === k && !a.map(norm).includes(norm(v))); POOL[k].push({ type, ent, th, q, a, x: [...new Set(x)], src }); };
const THE = n => (/^(United|Solomon|Marshall|Central African|Dominican Republic|Czech Republic|Philippines|Netherlands|Bahamas|Gambia|Maldives|Comoros|Seychelles)/.test(n) ? 'the ' + n : n);
const AMBIG = new Set(['South Africa', 'Bolivia', "Côte d'Ivoire", 'Sri Lanka', 'Eswatini', 'Benin', 'Tanzania', 'Israel', 'Palestine', 'Burundi', 'Equatorial Guinea', 'Kazakhstan', 'Myanmar', 'Czechia', 'North Macedonia', 'Türkiye', 'Turkey', 'Timor-Leste', 'Cape Verde', 'DR Congo', 'Republic of the Congo', 'Kosovo', 'Taiwan', 'Western Sahara', 'Vatican City', 'Monaco', 'Singapore', 'San Marino', 'Luxembourg', 'Djibouti', 'Kuwait', 'Guatemala', 'Panama', 'Mexico', 'Andorra']);
const capRows = load('capitals');
for (const e of capRows) {
  const c = COUNTRIES.find(x => x.n === e.note); if (!c || AMBIG.has(c.n) || !(c.pop >= 0.1)) continue;
  if (c.pop >= 0.3) add('capOf', 'country:' + c.n, 'Geography', `What is the capital of ${THE(c.n)}?`, [e.n], e.al, 'Wikipedia: List of national capitals');
  add('countryOf', 'country:' + c.n, 'Geography', `${e.n} is the capital of which country?`, [c.n], c.al, 'Wikipedia: List of national capitals');
}
for (const [z, sym, name] of ELEMENTS) {
  add('symbol', 'el:' + name, 'Science', `What is the chemical symbol for ${name.toLowerCase()}?`, [sym], [], 'IUPAC periodic table');
  if (!['Sulfur', 'Caesium', 'Aluminium'].includes(name)) add('elemOf', 'el:' + name, 'Science', `Which chemical element has the symbol ${sym}?`, [name], [], 'IUPAC periodic table');
  add('atomic', 'el:' + name, 'Science', `What is the atomic number of ${name.toLowerCase()}?`, [String(z)], [], 'IUPAC periodic table');
}
for (const e of load('pokemon')) {
  add('dex', 'pk:' + e.n, 'Games', `What number is ${e.n} in the original Pokédex?`, [String(e.v)], [], 'Wikipedia: List of generation I Pokémon');
  add('dexName', 'pk:' + e.n, 'Games', `Which original Pokémon is number ${e.v} in the Pokédex?`, [e.n], e.al.filter(a => /^[A-Za-z. ']+$/.test(a)), 'Wikipedia: List of generation I Pokémon');
}
const stc = load('stcap'), stNames = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stcap.json'))).c;
stc.forEach((e, i) => {
  const st = e.note; if (!st) return;
  add('stateCap', 'state:' + st, 'Geography', `What is the capital of the US state of ${st}?`, [e.n], [], 'Wikipedia: List of capitals in the United States');
  add('capState', 'state:' + st, 'Geography', `${e.n} is the capital of which US state?`, [st], [], 'Wikipedia: List of capitals in the United States');
});
for (const [st, code] of Object.entries(POSTAL)) add('stateByCode', 'state:' + st, 'Geography', `Which US state has the postal code ${code}?`, [st], [], 'USPS state abbreviations');
for (const pl of CUR_PLACES()) add('placeCountry', 'place:' + pl[0], 'Geography', `In which country is ${pl[0]}?`, [pl[3]], [], 'Wikipedia: ' + pl[0].replace(/^the /, ''));
const cityRows = load('cities').filter(e => e.note && !/ \/ /.test(e.note) && !Array.isArray(e.v) && e.v >= 4e5 && e.sl >= 185 && e.n !== 'Hong Kong' && !capRows.some(c => c.n === e.n));
const allCities = load('cities');
for (const e of cityRows) { const c = COUNTRIES.find(x => x.n === e.note); if (allCities.some(o => norm(o.n) === norm(e.n) && o.note !== e.note)) continue; if (c && !AMBIG.has(c.n)) add('cityCountry', 'city:' + e.n, 'Geography', `In which country is the city of ${e.n}?`, [c.n], c.al, 'Wikidata / Wikipedia: ' + e.n); }
for (const [st, code] of Object.entries(POSTAL)) add('postal', 'state:' + st, 'Geography', `What is the two-letter postal code of ${st}?`, [code], [], 'USPS state abbreviations');
for (const [reg, cap, kind] of [['Ontario', 'Toronto', 'Canadian province'], ['British Columbia', 'Victoria', 'Canadian province'], ['Alberta', 'Edmonton', 'Canadian province'], ['Manitoba', 'Winnipeg', 'Canadian province'], ['Saskatchewan', 'Regina', 'Canadian province'], ['Nova Scotia', 'Halifax', 'Canadian province'],
  ['New South Wales', 'Sydney', 'Australian state'], ['Queensland', 'Brisbane', 'Australian state'], ['Western Australia', 'Perth', 'Australian state'], ['South Australia', 'Adelaide', 'Australian state'], ['Tasmania', 'Hobart', 'Australian state'], ['the Northern Territory', 'Darwin', 'Australian territory']])
  add('regionCap', 'reg:' + reg, 'Geography', `What is the capital of ${reg.startsWith('the ') ? reg : 'the ' + kind + ' of ' + reg}?`, [cap], [], kind.startsWith('Canad') ? 'Wikipedia: Provinces and territories of Canada' : 'Wikipedia: States and territories of Australia');
const WHO = [ // [question, surname, theme, source]: famous works with one clear creator
  ['Who painted The Starry Night?', 'Van Gogh', 'Culture'], ['Who painted Guernica?', 'Picasso', 'Culture'], ['Who painted The Scream?', 'Munch', 'Culture'], ['Who painted Girl with a Pearl Earring?', 'Vermeer', 'Culture'],
  ['Who painted The Persistence of Memory, with its melting clocks?', 'Dali', 'Culture'], ['Who painted the Water Lilies series?', 'Monet', 'Culture'], ['Who painted American Gothic?', 'Wood', 'Culture'], ['Who painted The Garden of Earthly Delights?', 'Bosch', 'Culture'],
  ['Who painted The Son of Man, the man with an apple in front of his face?', 'Magritte', 'Culture'], ["Who made the Campbell's Soup Cans artwork?", 'Warhol', 'Culture'], ['Who painted the Arnolfini Portrait?', 'Van Eyck', 'Culture'], ['Who painted The Fighting Temeraire?', 'Turner', 'Culture'],
  ['Who made the print The Great Wave off Kanagawa?', 'Hokusai', 'Culture'], ['Who composed The Four Seasons?', 'Vivaldi', 'Music'], ['Who composed the opera The Magic Flute?', 'Mozart', 'Music'], ['Who composed the waltz The Blue Danube?', 'Strauss', 'Music'],
  ["Who composed Boléro?", 'Ravel', 'Music'], ['Who composed Clair de lune?', 'Debussy', 'Music'], ['Who composed The Planets suite?', 'Holst', 'Music'], ['Who composed the opera Carmen?', 'Bizet', 'Music'], ['Who composed the oratorio Messiah?', 'Handel', 'Music'],
  ['Who composed Rhapsody in Blue?', 'Gershwin', 'Music'], ['Who composed Ride of the Valkyries?', 'Wagner', 'Music'], ['Who composed the opera Aida?', 'Verdi', 'Music'], ['Who composed the opera Madama Butterfly?', 'Puccini', 'Music'],
  ['Who wrote Pride and Prejudice?', 'Austen', 'Books'], ['Who wrote the Harry Potter books?', 'Rowling', 'Books'], ['Who wrote The Hobbit?', 'Tolkien', 'Books'], ['Who wrote War and Peace?', 'Tolstoy', 'Books'], ['Who wrote Oliver Twist?', 'Dickens', 'Books'],
  ['Who wrote Frankenstein?', 'Shelley', 'Books'], ['Who wrote Dracula?', 'Stoker', 'Books'], ['Who wrote Moby-Dick?', 'Melville', 'Books'], ['Who wrote Les Misérables?', 'Hugo', 'Books'], ['Who wrote Charlie and the Chocolate Factory?', 'Dahl', 'Books'],
  ['Who wrote The Da Vinci Code?', 'Brown', 'Books'], ['Who wrote A Game of Thrones?', 'Martin', 'Books'], ['Who wrote Murder on the Orient Express?', 'Christie', 'Books'], ['Who wrote Animal Farm?', 'Orwell', 'Books'],
  ['Who discovered penicillin?', 'Fleming', 'Science'], ['Who came up with the theory of relativity?', 'Einstein', 'Science'], ['Who came up with evolution by natural selection?', 'Darwin', 'Science'], ['Who wrote down the three laws of motion?', 'Newton', 'Science'],
  ['Who invented dynamite?', 'Nobel', 'Science'], ['Who gave his name to pasteurisation?', 'Pasteur', 'Science'], ['Who was the first person in space?', 'Gagarin', 'Space'], ['Which scientist won Nobel Prizes in both physics and chemistry, discovering radium?', 'Curie', 'Science']
];
WHO.forEach(([q, a, th]) => add('who' + th, 'who:' + a, th, q + ' Surname only.', [a], a === 'Dali' ? ['Dalí'] : [], 'Wikipedia: ' + q.replace(/^Who |^Which /, '').replace(/\?.*$/, '')));
for (const [m, pl] of [['Titan', 'Saturn'], ['Europa', 'Jupiter'], ['Triton', 'Neptune'], ['Phobos', 'Mars'], ['Ganymede', 'Jupiter'], ['Titania', 'Uranus'], ['Enceladus', 'Saturn'], ['Callisto', 'Jupiter'], ['Deimos', 'Mars'], ['Miranda', 'Uranus'], ['Io', 'Jupiter'], ['Oberon', 'Uranus']])
  add('moon', 'moon:' + m, 'Space', `Which planet does the moon ${m} orbit?`, [pl], [], 'NASA: Moons');
FACTS.forEach(([q, a, th, src]) => add('count', 'fact:' + q, th, q, [a], [], src));
// the big hand-checked bank, one family per kind of question
for (const [fam, th, src0, items] of require(path.join(ROOT, 'dev/raw/stair_facts.js'))) for (const [q, a, src] of items) add(fam, 'fact:' + norm(q), th, q, a.split('|'), [], src || src0);
for (const [cur, code] of [['US dollar', 'USD'], ['euro', 'EUR'], ['British pound sterling', 'GBP'], ['Japanese yen', 'JPY'], ['Swiss franc', 'CHF'], ['Chinese yuan', 'CNY'], ['Indian rupee', 'INR'], ['Australian dollar', 'AUD'], ['Canadian dollar', 'CAD'], ['Brazilian real', 'BRL'], ['Swedish krona', 'SEK'], ['Norwegian krone', 'NOK'], ['Danish krone', 'DKK'], ['Polish złoty', 'PLN'], ['Mexican peso', 'MXN'], ['South African rand', 'ZAR'], ['South Korean won', 'KRW']])
  add('currency', 'cur:' + code, 'Business', `What is the three-letter currency code of the ${cur}?`, [code], [], 'ISO 4217');
for (const [ap, code] of [['London Heathrow', 'LHR'], ['Paris Charles de Gaulle', 'CDG'], ["New York's JFK", 'JFK'], ['Los Angeles International', 'LAX'], ['Brussels Airport', 'BRU'], ['Amsterdam Schiphol', 'AMS'], ['Dubai International', 'DXB'], ['Frankfurt Airport', 'FRA'], ['Singapore Changi', 'SIN'], ['Hong Kong International', 'HKG'], ['Madrid-Barajas', 'MAD'], ['Rome Fiumicino', 'FCO'], ['Istanbul Airport', 'IST'], ['Sydney Airport', 'SYD'], ["Chicago O'Hare", 'ORD'], ['San Francisco International', 'SFO'], ['Munich Airport', 'MUC'], ['Barcelona-El Prat', 'BCN'], ['Zurich Airport', 'ZRH'], ['Vienna International', 'VIE'], ['Copenhagen Airport', 'CPH'], ['Dublin Airport', 'DUB'],
  ['Tokyo Narita', 'NRT'], ['Seoul Incheon', 'ICN'], ['Doha Hamad International', 'DOH'], ['Bangkok Suvarnabhumi', 'BKK'], ['Toronto Pearson', 'YYZ'], ['Lisbon Airport', 'LIS'], ['Athens International', 'ATH'], ['Oslo Airport', 'OSL'], ['Stockholm Arlanda', 'ARN'], ['Helsinki Airport', 'HEL'],
  ['Prague Airport', 'PRG'], ['Warsaw Chopin', 'WAW'], ['Milan Malpensa', 'MXP'], ['Manchester Airport', 'MAN'], ['Miami International', 'MIA'], ['Mexico City International', 'MEX'], ['São Paulo-Guarulhos', 'GRU'], ['Johannesburg O. R. Tambo', 'JNB'], ['Cairo International', 'CAI'], ['Delhi Indira Gandhi International', 'DEL'],
  ['Mumbai Chhatrapati Shivaji Maharaj International', 'BOM'], ['Shanghai Pudong', 'PVG'], ['Kuala Lumpur International', 'KUL'], ['Auckland Airport', 'AKL'], ['Vancouver International', 'YVR'], ['Montréal-Trudeau', 'YUL'], ['Denver International', 'DEN'], ['Boston Logan', 'BOS'], ['Dallas/Fort Worth International', 'DFW'], ['Brussels South Charleroi', 'CRL']])
  add('airport', 'ap:' + code, 'Geography', `What is the three-letter airport code of ${ap}?`, [code], [], 'IATA airport codes');
for (const [i, p] of ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].entries()) add('planet', 'planet:' + p, 'Space', `Counting out from the Sun, which number planet is ${p}?`, [String(i + 1)], [], 'NASA: Solar System');
const ACTIVE = new Set(['Lewis Hamilton', 'Max Verstappen', 'Fernando Alonso', 'Lando Norris', 'Kimi Antonelli', 'Oscar Piastri', 'Charles Leclerc', 'George Russell']);
for (const e of load('f1dc')) if (!ACTIVE.has(e.n)) add('wins', 'p:' + e.n, 'Sport', `How many Formula 1 world titles did ${e.n} win?`, [String(e.v)], [], "Wikipedia: List of Formula One World Drivers' Champions");
const RETIRED = new Set(['Stephen Hendry', 'Steve Davis', 'Ray Reardon', 'John Spencer', 'Alex Higgins', 'Jack Nicklaus', 'Walter Hagen', 'Ben Hogan', 'Gary Player', 'Tom Watson', 'Arnold Palmer', 'Nick Faldo', 'Seve Ballesteros', 'Lee Trevino', 'Jacques Anquetil', 'Eddy Merckx', 'Bernard Hinault', 'Miguel Induráin', 'Greg LeMond', 'Roger Federer', 'Rafael Nadal', 'Pete Sampras', 'Björn Borg', 'Rod Laver', 'Andre Agassi', 'Ivan Lendl', 'Jimmy Connors', 'John McEnroe']);
for (const [ds, what] of [['snooker', 'World Snooker Championship titles'], ['golf', "men's major golf titles"], ['tdfr', 'Tour de France wins'], ['tennis', 'Grand Slam singles titles']])
  for (const e of load(ds)) if (RETIRED.has(e.n)) add('wins', 'p:' + e.n, 'Sport', ds === 'tdfr' ? `How many times did ${e.n} win the Tour de France?` : `How many ${what} did ${e.n} win?`, [String(e.v)], [], 'Wikipedia');
function CUR_PLACES() { const C = require(path.join(ROOT, 'dev/raw/modes_curated.js')); return C.PLACES.filter(p => !/\/|\(/.test(p[3]) && COUNTRIES.some(c => c.n === p[3]) && !AMBIG.has(p[3]) && !/^(Iceland|Sri Lanka|Taiwan|Jamaica|Mauritius|Cyprus|Malta|Madagascar)$/.test(p[0])); }
const ROMAN = n => { let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; };
for (const n of [5, 10, 50, 100, 500, 1000, 4, 9, 40, 90, 400, 900, 12, 14, 19, 24, 44, 66, 99, 444, 1666, 1888, 1999, 2027, 1066, 1492, 1815, 1914, 1969, 2008, 1789, 3888, 1453, 1830, 1945, 2000, 1588, 1776, 3, 7, 30, 70, 160, 300, 1600, 2100, 3000, 8, 13, 23, 28, 33, 37, 77, 88, 333, 777, 1234, 2024, 1903, 1986, 1958])
  add('roman', 'roman:' + n, 'Culture', `How do you write ${n} in Roman numerals?`, [ROMAN(n)], [], 'Wikipedia: Roman numerals');
// year facts (step 4): the same well-known facts Time Trial uses, but only ones not already used by Pit Board or Time Trial
const used = new Set();
for (const f of ['pitboard', 'timetrial']) { const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json'))); d.days.flat().forEach(x => (x.e || [x]).forEach(e => used.add(norm(e.l || e.s)))); }
const CUR = require(path.join(ROOT, 'dev/raw/modes_curated.js'));
for (const [l, y, th, src] of CUR.EVENTS) if (!used.has(norm(l)) && y >= 1000) add('year', 'ev:' + norm(l), { science: 'Science', space: 'Space', history: 'History', tech: 'Tech', business: 'Business', culture: 'Culture', games: 'Games', sport: 'Sport', music: 'Music', film: 'Film', nature: 'Nature', books: 'Books', geo: 'Geography' }[th], `${l}. In which year did it happen?`, [String(y)], [], 'Wikipedia: ' + src);
const artistN = {};
for (const [ds, noun, verb, th, min] of [['films', 'film', 'come out', 'Film', 80], ['albums', 'album', 'come out', 'Music', 50], ['novels', 'book', 'first come out', 'Books', 60], ['games', 'video game', 'come out', 'Games', 50], ['tvseries', 'TV series', 'first air', 'TV', 60], ['songs', 'song', 'come out', 'Music', 45]])
  for (const e of load(ds)) {
    if (Array.isArray(e.v) || !(e.v > 1000) || e.sl < min || used.has(norm(e.n)) || /^\d+$/.test(e.n) || /[()[\]–]/.test(e.n) || e.n.length > 32) continue;
    const by = e.note && e.note !== '-1' && !(ds === 'films' && e.note.includes(' / ')) ? e.note.split(' / ')[0] : ''; // a film with two directors gets no 'by'
    if ((ds === 'albums' || ds === 'songs') && !by) continue; // an album or song is only clear with its artist
    if (by) { artistN[by] = (artistN[by] || 0) + 1; if (artistN[by] > 2) continue; }
    const who = by && ds !== 'games' && ds !== 'tvseries' ? ` by ${by}` : '';
    add('year', 'y:' + ds + norm(e.n), th, `In which year did the ${noun} ${e.n}${who} ${verb}?`, [String(e.v)], [], 'Wikidata / Wikipedia: ' + e.n);
  }
// complete lists: one "name a …" step per list, at a length with 1 to 8 answers that fit
const TRANS = new Set(COUNTRIES.filter(c => /\s/.test(String(c.reg).trim())).map(c => c.n));
for (const [q, members, th, src] of LISTS) {
  const cont = /^Name a country in /.test(q);
  const byK = {}; members.forEach(m => { const k = len(m); if (k >= 3 && k <= 8) (byK[k] = byK[k] || []).push(m); });
  for (const [k, a] of Object.entries(byK)) {
    const shown = cont ? a.filter(m => !TRANS.has(m)) : a, hidden = cont ? a.filter(m => TRANS.has(m)) : [];
    if (shown.length >= 1 && shown.length <= 8) add('list', 'list:' + q, th, q, [...new Set(shown)], hidden, src);
  }
}

// ---------- schedule ----------
if (process.env.POOLS) { for (let k = 1; k <= 8; k++) { const t = {}; POOL[k].forEach(c => { t[c.type] = (t[c.type] || 0) + 1; }); console.log(k, POOL[k].length, JSON.stringify(t)); } }
const r = rng(707);
const usedEnt = new Set(), usedQ = new Set(oldQ), usedList = new Set();
// entities already asked in the 10 hand-made puzzles
KEEP.flat().forEach(s => { const m = s.q.match(/symbol for (\w+)/); if (m) usedEnt.add('el:' + m[1][0].toUpperCase() + m[1].slice(1)); });
const lastType = {}, lastDay = {}, ansDay = {}, failK = {};
// a family is one kind of question; it rests REST days before it may come back, so no kind of question shows up (almost) every day
const FAM = (t, q = '') => {
  if (t === 'list') return /Pokémon/.test(q) ? 'pokedex' : /chemical element/.test(q) ? 'element' : /planet/.test(q) ? 'planet' : /^Name a country that borders/.test(q) ? 'listBorder' : /^Name a country in /.test(q) ? 'listCont' : /Beatles/.test(q) ? 'listBeatles' : /Formula 1|James Bond/.test(q) ? 'wins' : 'list';
  if (t === 'year') { const m = q.match(/^In which year did the (book|video game|album|film|song|TV series)\b/); return m ? 'year' + m[1] : 'year'; }
  return { symbol: 'element', elemOf: 'element', atomic: 'element', dex: 'pokedex', dexName: 'pokedex', capOf: 'capital', countryOf: 'capital',
    stateCap: 'usstate', capState: 'usstate', stateByCode: 'usstate', postal: 'usstate', cityCountry: 'whereis', placeCountry: 'whereis', landmark: 'whereis', nato1: 'nato', foodcountry: 'fromcountry', brandcountry: 'fromcountry', artistcountry: 'fromcountry', animalword2: 'animalword' }[t] || t;
};
// Dec 2026 (owner): a kind of question may come back about once a week, never (almost) every day. Broad geography (capitals, "where is") a bit more often.
const REST = { element: 12, pokedex: 8, usstate: 7, capital: 3, whereis: 3, wins: 6, airport: 7, currency: 7, roman: 7, planet: 8, moon: 7, regionCap: 6,
  carcode: 6, tld: 7, ioc: 7, nato: 7, vitamin: 10, bond: 10, snooker: 8, formula: 8, unit: 6, greek: 10, count: 0, year: 2, list: 0, listBorder: 7, listCont: 7, listBeatles: 20, math: 5, ballondor: 7, shirtnum: 8, letter: 5, fromcountry: 5, solfege: 12, short: 6, abbr: 5 };
const rest = f => (f in REST ? REST[f] : /^year/.test(f) ? 3 : 5);
const lastFam = { element: KEEP.length - 1 }; // day 2 asked for a chemical symbol
KEEP.flat().forEach(s => { if (s.a.length === 1) ansDay[norm(s.a[0])] = KEEP.length - 1; });
const out = KEEP.slice(), relaxed = [], types = KEEP.map(p => p.map(() => 'hand'));
for (let d = KEEP.length; d < DAYS; d++) {
  let puzzle = null;
  for (let tries = 0; tries < 900 && !puzzle; tries++) {
    const p = [], types = {}, ths = {}, ents = new Set(), fams = {}, ans = new Set(); let relaxStep = 0;
    for (let k = 1; k <= 8; k++) {
      const restOk = c => { const f = FAM(c.type, c.q); return !(lastFam[f] != null && d - lastFam[f] <= rest(f)); };
      const base = POOL[k].filter(c => !usedEnt.has(c.ent) && !ents.has(c.ent) && !usedQ.has(c.q) && !(c.type === 'list' && usedList.has(c.ent))
        && (types[c.type] || 0) < 1 && (fams[FAM(c.type, c.q)] || 0) < (FAM(c.type, c.q) === 'count' ? 2 : 1) && !c.a.some(v => ans.has(norm(v))) && (ths[c.th] || 0) < (c.th === 'Geography' ? 4 : 3) && !(lastType[k] === c.type && tries < 120) && !(c.type === 'roman' && lastDay.roman != null && d - lastDay.roman < 3) && !(/[A-Z]/.test(norm(c.a[0])) && c.a.length === 1 && ansDay[norm(c.a[0])] != null && d - ansDay[norm(c.a[0])] < 12));
      let cands = base.filter(restOk);
      // late in the schedule a step can run out of rested kinds: then (only for that step) take the kind that has rested longest for its rest period
      if (!cands.length && tries >= 400 && base.length) { const st = c => { const f = FAM(c.type, c.q); return lastFam[f] == null ? 1e9 : (d - lastFam[f]) / (rest(f) + 1); }; const best = Math.max(...base.map(st)); cands = base.filter(c => st(c) === best); relaxStep++; }
      if (!cands.length) { failK[k] = (failK[k] || 0) + 1; break; }
      // prefer rarer types so every kind of question keeps turning up
      const w = c => 1 / (1 + POOL[k].filter(x => FAM(x.type, x.q) === FAM(c.type, c.q) && !usedEnt.has(x.ent)).length) ** 0.6 * (c.type === 'list' ? 1.4 : 1);
      let t = r() * cands.reduce((s, c) => s + w(c), 0), pickC = cands[cands.length - 1];
      for (const c of cands) { t -= w(c); if (t <= 0) { pickC = c; break; } }
      p.push(pickC); types[pickC.type] = (types[pickC.type] || 0) + 1; fams[FAM(pickC.type, pickC.q)] = (fams[FAM(pickC.type, pickC.q)] || 0) + 1; pickC.a.forEach(v => ans.add(norm(v))); ths[pickC.th] = (ths[pickC.th] || 0) + 1; ents.add(pickC.ent);
    }
    if (p.length === 8) { puzzle = p; if (relaxStep) relaxed.push((d + 1) + 'x' + relaxStep); }
  }
  if (!puzzle) { for (const k of [3, 4, 5, 6, 7, 8]) { const t = {}; POOL[k].filter(c => !usedEnt.has(c.ent) && !usedQ.has(c.q)).forEach(c => { t[c.type] = (t[c.type] || 0) + 1; }); console.log('left', k, JSON.stringify(t)); } }
  if (!puzzle) throw new Error('Staircase: ran out of questions on day ' + (d + 1) + ' ' + JSON.stringify(failK));
  puzzle.forEach((c, i) => { lastDay[c.type] = d; lastFam[FAM(c.type, c.q)] = d; ansDay[norm(c.a[0])] = d; usedEnt.add(c.ent); usedQ.add(c.q); if (c.type === 'list') usedList.add(c.ent); lastType[i + 1] = c.type; });
  // two hard steps (two guesses): the long-answer list step if there is one, else step 8, plus one of steps 5–7
  const hardA = 7, hardB = 4 + Math.floor(r() * 3);
  out.push(puzzle.map((c, i) => { const s = { q: c.q, a: c.a }; if (c.x.length) s.x = c.x; if (i === hardA || i === hardB) s.hard = true; s.src = c.src; return s; }));
  types.push(puzzle.map(c => FAM(c.type, c.q)));
}
STAIR.puzzles = out;
STAIR.about = STAIR.about.replace(/ Puzzles 1.*$/, '') + ' Puzzles 1–2 are hand-made; 3 onwards come from dev/build/stairs.js (checked data and complete lists). Lists were checked against the source in \'src\'.';
fs.writeFileSync(path.join(ROOT, 'data/staircase.json'), JSON.stringify(STAIR));
const left = {}; for (let k = 1; k <= 8; k++) left[k] = POOL[k].filter(c => !usedEnt.has(c.ent) && !usedQ.has(c.q)).length;
if (process.env.STAIR_TYPES) fs.writeFileSync(process.env.STAIR_TYPES, JSON.stringify(types));
if (relaxed.length) console.log('rest rule relaxed on days', relaxed.join(','));
console.log('staircase:', out.length, 'puzzles · questions left per step', JSON.stringify(left));
