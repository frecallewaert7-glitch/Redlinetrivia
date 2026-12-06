/* Builds the daily content for Pit Board, Radar Trap, Time Trial and Pole Position.
   Sources: the site's checked data files (data/*.json, js/data.js: Wikidata checked against Wikipedia)
   plus hand-checked extras in dev/raw/modes_curated.js. Writes data/pitboard.json, radar.json, timetrial.json, pole.json.
   Run: node dev/build/modes.js [days]   (paths are relative to the repo, so it works from any folder)
   Every run with the same seed gives the same schedule. Never rebuild after a mode is live without freezing past days:
   pass FREEZE=1 to keep the days before today exactly as they are in the existing files. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const DAYS = +process.argv[2] || 160;
const START = '2026-12-07';
const CUR = require(path.join(ROOT, 'dev/raw/modes_curated.js'));
const CENT = JSON.parse(fs.readFileSync(path.join(ROOT, 'dev/raw/country_centroids.json')));

// ---------- helpers ----------
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (r, a, w) => { const ws = a.map(w), t = ws.reduce((x, y) => x + y, 0); let u = r() * t; for (let i = 0; i < a.length; i++) { u -= ws[i]; if (u <= 0) return a[i]; } return a[a.length - 1]; };
const nf = (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^the /, '').replace(/[^a-z0-9]+/g, '');
const one = v => (Array.isArray(v) ? null : v);
function load(ds) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', ds + '.json')));
  return d.r.map(x => ({ n: x[0], v: x[2], sl: x[3] || 0, note: typeof x[4] === 'string' ? x[4] : (d.c && x[4] >= 0 ? d.c[x[4]] : ''), reg: x[5], lat: x[6], lon: x[7] }));
}
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'), ctx);
const RL = ctx.RL_DATA;
const COUNTRIES = RL.COUNTRIES.map(c => ({ n: c[0], reg: c[1], pop: one(c[2]), area: c[3], lat: c[4], lon: c[5], x: c[7] || {} }));
const TH = { geo: 'Geography', nature: 'Nature', sport: 'Sport', music: 'Music', film: 'Film', tv: 'TV', games: 'Games', science: 'Science', space: 'Space', history: 'History', tech: 'Tech', business: 'Business', books: 'Books', culture: 'Culture' };
const dateOf = i => { const d = new Date(Date.UTC(...START.split('-').map((x, k) => +x - (k === 1 ? 1 : 0))) + i * 864e5); return d.toISOString().slice(0, 10); };

// ---------- year facts (shared by Pit Board and Time Trial) ----------
// k: chip on a Time Trial card; q: Pit Board question; sub: Pit Board subtitle
const by = e => (e.note && e.note !== '-1' ? e.note : '');
const YEAR_SPECS = [
  { ds: 'films', th: 'film', sl: 75, k: () => 'Film released', sub: e => 'Film' + (by(e) ? ' by ' + by(e) : ''), q: 'In which year was it released?' },
  { ds: 'albums', th: 'music', sl: 40, need: by, k: e => 'Album · ' + by(e), sub: e => 'Album by ' + by(e), q: 'In which year was it released?' },
  { ds: 'songs', th: 'music', sl: 30, need: by, k: e => 'Song · ' + by(e), sub: e => 'Song by ' + by(e), q: 'In which year was it released?' },
  { ds: 'novels', th: 'books', sl: 70, need: by, k: e => 'Book · ' + by(e), sub: e => 'Book by ' + by(e), q: 'In which year was it first published?' },
  { ds: 'games', th: 'games', sl: 45, k: () => 'Video game released', sub: () => 'Video game', q: 'In which year was it released?' },
  { ds: 'tvseries', th: 'tv', sl: 60, k: () => 'TV series first airs', sub: e => 'TV series' + (by(e) ? ' · ' + by(e) : ''), q: 'In which year did it first air?' },
  { ds: 'characters', th: 'culture', sl: 70, k: () => 'First appearance', sub: () => 'Fictional character', q: 'In which year did it first appear?' },
  { ds: 'proglangs', th: 'tech', sl: 60, k: () => 'Programming language', sub: () => 'Programming language', q: 'In which year did it first appear?' },
  { ds: 'metro', th: 'geo', sl: 150, name: e => { const n = e.note.split(' · ')[0]; return /,/.test(n) || !n.includes(e.n) ? e.n + ' metro' : n; }, k: () => 'Metro opens', sub: e => 'Metro in ' + e.n, q: 'In which year did it open?' },
  { ds: 'iphone', th: 'tech', sl: 0, k: () => 'Goes on sale', sub: () => 'Apple phone', q: 'In which year did it go on sale?' },
  { ds: 'bestpic', th: 'film', sl: 60, k: () => 'Best Picture winner released', sub: () => 'Oscar winner for Best Picture', q: 'In which year was it released?' },
  { ds: 'pixar', th: 'film', sl: 0, k: () => 'Pixar film released', sub: () => 'Pixar film', q: 'In which year was it released?' },
  { ds: 'disney', th: 'film', sl: 60, k: () => 'Disney film released', sub: () => 'Walt Disney Animation film', q: 'In which year was it released?' },
  { ds: 'bond', th: 'film', sl: 0, k: () => 'Bond film released', sub: () => 'James Bond film', q: 'In which year was it released?' },
  { ds: 'mcu', th: 'film', sl: 0, k: () => 'Marvel film released', sub: () => 'Marvel Cinematic Universe film', q: 'In which year was it released in the US?' },
  { ds: 'f1champs', th: 'sport', sl: 0, k: () => 'First F1 world title', sub: () => 'Formula 1 world champion', q: 'In which year did he win his first title?' },
  { ds: 'ballondor', th: 'sport', sl: 0, k: () => "First Ballon d'Or", sub: () => "Ballon d'Or winner", q: "In which year did he win his first Ballon d'Or?" },
  { ds: 'clwinners', th: 'sport', sl: 0, k: () => 'First European Cup', sub: () => 'European Cup / Champions League winner', q: 'In which year did it first win the trophy?' },
  { ds: 'tour', th: 'sport', sl: 0, k: () => 'First Tour de France win', sub: () => 'Tour de France winner', q: 'In which year did he first win the Tour?' },
  { ds: 'ukpm', th: 'history', sl: 0, k: () => 'Becomes UK prime minister', sub: () => 'British prime minister', q: 'In which year did they first take office?' },
  { ds: 'popes', th: 'history', sl: 0, k: () => 'Elected pope', sub: () => 'Pope', q: 'In which year was he elected?' },
  { ds: 'frpres', th: 'history', sl: 0, k: () => 'Becomes French president', sub: () => 'President of France', q: 'In which year did he take office?' },
  { ds: 'dechanc', th: 'history', sl: 0, k: () => 'Becomes German chancellor', sub: () => 'German chancellor', q: 'In which year did they take office?' },
  { ds: 'unsg', th: 'history', sl: 0, k: () => 'Becomes UN Secretary-General', sub: () => 'UN Secretary-General', q: 'In which year did he take office?' },
  { ds: 'ukmon', th: 'history', sl: 0, k: () => 'Becomes English or British monarch', sub: () => 'English or British monarch', q: 'In which year did they come to the throne?' },
  { ds: 'nato', th: 'geo', sl: 0, k: () => 'Joins NATO', sub: () => 'NATO member', q: 'In which year did it join NATO?' },
  { ds: 'euroz', th: 'geo', sl: 0, k: () => 'Adopts the euro', sub: () => 'Eurozone country', q: 'In which year did it adopt the euro?' },
  { ds: 'eu', th: 'geo', sl: 0, k: () => 'Joins the EU', sub: () => 'EU member', q: 'In which year did it join the EU?' },
  { ds: 'unjoin', th: 'geo', sl: 0, need: e => COUNTRIES.find(c => c.n === e.n && c.area > 100000), k: () => 'Joins the United Nations', sub: () => 'UN member', q: 'In which year did it join the UN?' },
  { ds: 'e8', th: 'nature', sl: 0, k: () => 'First climbed', sub: () => 'One of the 14 mountains over 8,000 m', q: 'In which year was it first climbed?' },
  { ds: 'spacec', th: 'space', sl: 0, need: e => one(e.v) < 2000, k: () => 'First astronaut in space', sub: () => 'Country', q: 'In which year did its first astronaut go to space?' },
  { ds: 'disneyp', th: 'culture', sl: 0, k: () => 'Disney park opens', sub: () => 'Disney theme park', q: 'In which year did it open?' },
  { ds: 'natparks', th: 'nature', sl: 60, name: e => e.n + ' National Park', k: () => 'Becomes a national park', sub: () => 'US national park', q: 'In which year did it become a national park?' },
  { ds: 'people', th: 'history', sl: 200, k: () => 'Born', sub: () => 'Famous person', q: 'In which year were they born?' },
  { ds: 'hpbooks', th: 'books', sl: 0, k: () => 'Harry Potter book published', sub: () => 'Harry Potter book', q: 'In which year was it first published?' },
  { ds: 'tintin', th: 'books', sl: 0, k: () => 'Tintin album published', sub: () => 'Tintin album', q: 'In which year was it first published as an album?' },
  { ds: 'asterix', th: 'books', sl: 0, k: () => 'Asterix album published', sub: () => 'Asterix album', q: 'In which year was it first published?' },
  { ds: 'dahl', th: 'books', sl: 0, k: () => 'Roald Dahl book published', sub: () => 'Roald Dahl book', q: 'In which year was it first published?' },
  { ds: 'brown', th: 'books', sl: 0, k: () => 'Dan Brown novel published', sub: () => 'Dan Brown novel', q: 'In which year was it first published?' },
  { ds: 'gta', th: 'games', sl: 0, k: () => 'GTA game released', sub: () => 'Grand Theft Auto game', q: 'In which year was it released?' },
  { ds: 'mkart', th: 'games', sl: 0, k: () => 'Mario Kart game released', sub: () => 'Mario Kart game', q: 'In which year was it released?' },
  { ds: 'zelda', th: 'games', sl: 0, k: () => 'Zelda game released (Japan)', sub: () => 'Legend of Zelda game', q: 'In which year was it first released in Japan?' },
  { ds: 'pkmngames', th: 'games', sl: 0, k: () => 'Pokémon game released (Japan)', sub: () => 'Main-series Pokémon game', q: 'In which year was it first released in Japan?' },
  { ds: 'trek', th: 'tv', sl: 0, k: () => 'Star Trek series premieres', sub: () => 'Star Trek TV series', q: 'In which year did it premiere?' },
  { ds: 'windows', th: 'tech', sl: 0, k: () => 'Windows version released', sub: () => 'Microsoft Windows', q: 'In which year was it released?' },
  { ds: 'boardgames', th: 'culture', sl: 60, k: () => 'Board game published', sub: () => 'Board or card game', q: 'In which year was it first published?' },
  { ds: 'food', th: 'business', sl: 60, k: () => 'Restaurant chain founded', sub: () => 'Restaurant chain', q: 'In which year was it founded?' },
  { ds: 'esccountries', th: 'music', sl: 0, k: () => 'First Eurovision win', sub: () => 'Eurovision country', q: 'In which year did it first win Eurovision?' },
  { ds: 'eurovision', th: 'music', sl: 0, need: e => e.note, name: e => e.n, k: e => 'Wins Eurovision · ' + e.note.split(' · ')[0], sub: e => 'Eurovision winner by ' + e.note.replace(' · ', ' for '), q: 'In which year did it win Eurovision?' },
  { ds: 'grammy', th: 'music', sl: 0, k: e => 'Wins Album of the Year · ' + e.note, sub: e => 'Album by ' + e.note, q: 'At which year\'s Grammys did it win Album of the Year?', len: 40 },
  { ds: 'masters', th: 'sport', sl: 0, k: () => 'First Masters win', sub: () => 'Masters golf champion', q: 'In which year did he first win the Masters?' },
  { ds: 'wchosts', th: 'sport', sl: 0, k: () => "First hosts the men's World Cup", sub: () => 'World Cup host', q: "In which year did it first host the men's World Cup?" },
  { ds: 'animos', th: 'film', sl: 0, k: () => 'Oscar-winning animated film released', sub: () => 'Best Animated Feature winner', q: 'In which year was it released?' },
  { ds: 'emmyc', th: 'tv', sl: 0, k: () => 'First Emmy for best comedy', sub: () => 'Emmy-winning comedy', q: 'In which year did it first win the top comedy Emmy?' },
  { ds: 'nobellit', th: 'books', sl: 0, k: () => 'Nobel Prize in Literature', sub: () => 'Writer', q: 'In which year did they win the Nobel Prize in Literature?' },
  { ds: 'battles', th: 'history', sl: 80, k: () => 'Battle', sub: () => 'Battle', q: 'In which year was it fought?' },
  { ds: 'topgrossyear', th: 'film', sl: 0, k: () => 'Film released', sub: () => 'One of the highest-grossing films', q: 'In which year was it released?' }
];
// Time Trial only uses facts most players will know: minimum Wikipedia sitelinks per data set (missing = never in Time Trial)
const TT = { films: 75, albums: 58, songs: 38, novels: 60, games: 45, tvseries: 60, characters: 60, companies: 80, proglangs: 100, metro: 290, iphone: 0, bestpic: 80,
  pixar: 0, disney: 80, bond: 0, mcu: 0, f1champs: 80, ballondor: 80, clwinners: 0, popes: 0, ukmon: 0, ukpm: 0, frpres: 0, dechanc: 0, nato: 0, euroz: 0, eu: 0, spacec: 0,
  disneyp: 0, people: 200, hpbooks: 0, gta: 0, mkart: 0, pkmngames: 0, trek: 0, windows: 0, boardgames: 65, food: 70, topgrossyear: 0, dahl: 0, brown: 0, battles: 90, wchosts: 0, animos: 0 };
const PBX = new Set(['nobellit', 'unjoin', 'masters', 'tour']); // too obscure for a guessing game
const PBF = { ukpm: (e, y) => y >= 1900, natparks: e => e.sl >= 70, grammy: (e, y) => y >= 1975, eurovision: (e, y) => y >= 1970, battles: e => e.sl >= 70 };
const YEAR = [];
// facts whose year depends on how you count (Athens: steam railway 1869, electric 1904): kept out
const AMBIG_YEAR = new Set(['metro:Athens', 'metro:Beijing']);
// kept out on purpose: five more Harry Potter characters (all 1997, a give-away), a near-copy of the Japanese Red and Green, and Mein Kampf (not a fun trivia item)
const SKIP_YEAR = new Set(['characters:Albus Dumbledore', 'characters:Hermione Granger', 'characters:Ron Weasley', 'characters:Lord Voldemort', 'characters:Severus Snape', 'games:Pokémon Red and Blue', 'novels:Mein Kampf']);
{
  const seen = new Set(), artistN = {};
  for (const ev of CUR.EVENTS) { const key = norm(ev[0]); seen.add(key); YEAR.push({ key, l: ev[0], k: TH[ev[2]], y: ev[1], th: ev[2], src: 'Wikipedia: ' + ev[3], curated: true, tt: true, pb: true }); }
  for (const sp of YEAR_SPECS) {
    for (const e of load(sp.ds)) {
      const y = one(e.v); if (y == null || !Number.isInteger(y) || y > 2026) continue;
      if (e.sl < sp.sl || (sp.need && !sp.need(e)) || AMBIG_YEAR.has(sp.ds + ':' + e.n) || SKIP_YEAR.has(sp.ds + ':' + e.n)) continue;
      const nm = sp.name ? sp.name(e) : e.n;
      if (CUR.EVENTS.some(ev => ev[0].startsWith(nm + ' '))) continue; // a hand-written event already covers it ('Pac-Man is released')
      if (!nm || nm.length > (sp.len || 44) || /\(|\)/.test(nm)) continue;
      const key = norm(nm) + ':' + y; const k2 = norm(nm);
      if (seen.has(key) || seen.has(k2)) continue; seen.add(key); seen.add(k2);
      const k = sp.k(e); if (k.length > 46) continue;
      if (sp.ds === 'songs' || sp.ds === 'albums') { const ak = sp.ds + ':' + by(e); artistN[ak] = (artistN[ak] || 0) + 1; if (artistN[ak] > 4) continue; }
      YEAR.push({ key, l: nm, k, y, th: sp.th, ds: sp.ds, sub: sp.sub(e), q: sp.q, sl: e.sl, src: 'Wikidata / Wikipedia: ' + nm, tt: TT[sp.ds] != null && e.sl >= TT[sp.ds], pb: !PBX.has(sp.ds) && (!PBF[sp.ds] || PBF[sp.ds](e, y)) });
    }
  }
}

// ---------- number facts (Pit Board) ----------
const tolPct = p => a => Math.max(1, Math.round(a * p));
const NUM = [];
const SIMPLE_RIVER = n => !/[-–]|Shatt|Plata|^Upper |^Lower |Blue Nile/.test(n);
const SHAKY = new Set(['hp:Saudi Arabia', 'cel:Tegucigalpa']); // sources disagree too much for an exact-answer game
function addNum(th, rows, f) { for (const e of rows) { const it = f(e); if (it && !SHAKY.has(it.key)) NUM.push(Object.assign({ th }, it)); } }
addNum('geo', COUNTRIES.filter(c => !c.x.aa && c.area >= 20000), c => ({ key: 'carea:' + c.n, s: c.n, sub: 'Country', q: 'How big is it, in square kilometres?', a: c.area, u: 'km²', tol: tolPct(0.05)(c.area), src: 'Wikipedia: ' + c.n }));
addNum('geo', COUNTRIES.filter(c => c.pop && !c.x.pa && c.pop >= 4), c => ({ key: 'cpop:' + c.n, s: c.n, sub: 'Country', q: 'Roughly how many people live there, in millions?', a: c.pop, u: 'million people', dec: 1, tol: Math.max(0.3, +(c.pop * 0.07).toFixed(1)), src: 'UN / World Bank estimate' }));
addNum('nature', load('highpoints').filter(e => one(e.v) && e.v > 500), e => ({ key: 'hp:' + e.n, s: e.n, sub: e.note || 'Country', q: 'How high is its highest point, in metres?', a: e.v, u: 'm', tol: tolPct(0.04)(e.v), src: 'Wikipedia: List of elevation extremes by country' }));
addNum('nature', load('volcanoes').filter(e => one(e.v) && e.sl >= 55), e => ({ key: 'volc:' + e.n, s: e.n, sub: 'Volcano' + (e.note ? ' · ' + e.note : ''), q: 'How high is it, in metres above sea level?', a: e.v, u: 'm', tol: tolPct(0.04)(e.v), src: 'Wikidata / Wikipedia: ' + e.n }));
addNum('culture', load('tallbuildings').filter(e => e.sl >= 30), e => ({ key: 'tall:' + e.n, s: e.n, sub: 'Skyscraper · ' + e.note, q: 'How tall is it, in metres?', a: Math.round(e.v), u: 'm', tol: tolPct(0.04)(e.v), src: 'Wikipedia: List of tallest buildings' }));
addNum('nature', load('waterfalls').filter(e => one(e.v) && e.sl >= 35 && e.v >= 20), e => ({ key: 'fall:' + e.n, s: e.n, sub: 'Waterfall' + (e.note ? ' · ' + e.note : ''), q: 'What is its total height, in metres?', a: Math.round(e.v), u: 'm', tol: tolPct(0.06)(e.v), src: 'Wikidata / Wikipedia: ' + e.n }));
addNum('nature', load('rivers1000').filter(e => one(e.v) && e.sl >= 70 && SIMPLE_RIVER(e.n)), e => ({ key: 'riv:' + e.n, s: e.n, sub: 'River · ' + e.note.replace(/ \([^)]*\)/g, '').split(', ').slice(0, 2).join(', '), q: 'How long is the whole river system, in kilometres?', a: e.v, u: 'km', tol: tolPct(0.08)(e.v), src: 'Wikipedia: List of river systems by length' }));
addNum('culture', load('bridges').filter(e => one(e.v) && e.sl >= 55 && e.v >= 300), e => ({ key: 'br:' + e.n, s: e.n, sub: 'Bridge' + (e.note ? ' · ' + e.note : ''), q: 'How long is it in total, in metres?', a: Math.round(e.v), u: 'm', tol: tolPct(0.05)(e.v), src: 'Wikidata / Wikipedia: ' + e.n }));
addNum('nature', load('biglakes').filter(e => e.sl >= 60), e => ({ key: 'lake:' + e.n, s: e.n, sub: 'Lake', q: 'How big is it, in square kilometres?', a: Math.round(e.v), u: 'km²', tol: tolPct(0.05)(e.v), src: 'Wikipedia: List of lakes by area' }));
addNum('geo', load('starea'), e => ({ key: 'sta:' + e.n, s: e.n, sub: 'US state', q: 'How big is the state, in square kilometres?', a: e.v, u: 'km²', tol: tolPct(0.05)(e.v), src: 'US Census Bureau' }));
addNum('space', load('planets'), e => ({ key: 'pl:' + e.n, s: e.n, sub: 'Planet', q: 'How wide is it, in kilometres?', a: e.v, u: 'km', tol: tolPct(0.04)(e.v), src: 'NASA planetary fact sheet' }));
addNum('space', load('moons2').filter(e => e.v >= 1000), e => ({ key: 'mo:' + e.n, s: e.n, sub: 'Moon', q: 'How wide is it, in kilometres?', a: e.v, u: 'km', tol: tolPct(0.04)(e.v), src: 'NASA' }));
addNum('science', load('elemz').filter(e => e.v <= 100), e => ({ key: 'z:' + e.n, s: e.n, sub: 'Chemical element', q: 'What is its atomic number?', a: e.v, u: '', tol: e.v < 20 ? 0 : e.v < 50 ? 1 : 2, src: 'IUPAC periodic table' }));
addNum('games', load('pokemon'), e => ({ key: 'dex:' + e.n, s: e.n, sub: 'Original Pokémon', q: 'What is its Pokédex number?', a: e.v, u: '', tol: e.v < 20 ? 0 : e.v < 50 ? 1 : 3, src: 'Bulbapedia / Wikipedia: List of Pokémon' }));
addNum('history', load('presh').filter(e => e.sl >= 150), e => ({ key: 'presh:' + e.n, s: e.n, sub: 'US president', q: 'How tall is or was he, in centimetres?', a: e.v, u: 'cm', tol: 2, src: 'Wikipedia: Heights of presidents of the United States' }));
addNum('geo', load('ushigh').filter(e => e.v >= 300), e => ({ key: 'ush:' + e.n, s: e.n, sub: 'US state', q: "How high is the state's highest point, in metres?", a: e.v, u: 'm', tol: tolPct(0.05)(e.v), src: 'USGS' }));
addNum('geo', load('capelev').filter(e => e.v >= 200 && e.sl >= 120), e => ({ key: 'cel:' + e.n, s: e.n, sub: 'Capital city', q: 'How high above sea level is it, in metres?', a: e.v, u: 'm', tol: Math.max(60, Math.round(e.v * 0.1)), src: 'Wikipedia: List of capital cities by elevation' }));
addNum('geo', load('coast').filter(e => e.v >= 1000), e => ({ key: 'co:' + e.n, s: e.n, sub: 'Country', q: 'How long is its coastline, in kilometres?', a: e.v, u: 'km', tol: tolPct(0.07)(e.v), src: 'CIA World Factbook' }));
addNum('sport', load('wcapps').filter(e => e.v >= 5), e => ({ key: 'wca:' + e.n, s: e.n, sub: 'National football team', q: "How many men's World Cups has it played at?", a: e.v, u: 'World Cups', tol: 0, src: 'Wikipedia: National team appearances in the FIFA World Cup' }));
addNum('geo', load('usev').filter(e => e.v >= 6), e => ({ key: 'ev:' + e.n, s: e.n, sub: 'US state · 2024 and 2028 elections', q: 'How many Electoral College votes does it have?', a: e.v, u: 'votes', tol: 0, src: 'US National Archives' }));
const RETIRED = new Set(['Joe Davis', 'Fred Davis', 'John Pulman', 'Stephen Hendry', 'Steve Davis', 'Ray Reardon', 'John Spencer', 'Alex Higgins',
  'Jack Nicklaus', 'Walter Hagen', 'Ben Hogan', 'Gary Player', 'Tom Watson', 'Arnold Palmer', 'Nick Faldo', 'Seve Ballesteros', 'Lee Trevino',
  'Michael Schumacher', 'Juan Manuel Fangio', 'Alain Prost', 'Sebastian Vettel', 'Jack Brabham', 'Jackie Stewart', 'Niki Lauda', 'Nelson Piquet', 'Ayrton Senna',
  'Jacques Anquetil', 'Eddy Merckx', 'Bernard Hinault', 'Miguel Induráin', 'Greg LeMond', 'Roger Federer', 'Rafael Nadal', 'Pete Sampras', 'Björn Borg', 'Rod Laver', 'Bill Tilden', 'Andre Agassi', 'Ivan Lendl', 'Jimmy Connors', 'John McEnroe']);
addNum('sport', load('snooker').filter(e => RETIRED.has(e.n)), e => ({ key: 'sn:' + e.n, s: e.n, sub: 'Snooker player', q: 'How many world titles did he win?', a: e.v, u: 'titles', tol: 0, src: 'Wikipedia: World Snooker Championship' }));
addNum('sport', load('golf').filter(e => RETIRED.has(e.n)), e => ({ key: 'gf:' + e.n, s: e.n, sub: 'Golfer', q: "How many men's major titles did he win?", a: e.v, u: 'majors', tol: 0, src: "Wikipedia: List of men's major championships winning golfers" }));
addNum('sport', load('f1dc').filter(e => RETIRED.has(e.n)), e => ({ key: 'f1:' + e.n, s: e.n, sub: 'Formula 1 driver', q: 'How many world titles did he win?', a: e.v, u: 'titles', tol: 0, src: 'Wikipedia: List of Formula One World Drivers\' Champions' }));
addNum('sport', load('tdfr').filter(e => RETIRED.has(e.n)), e => ({ key: 'tdf:' + e.n, s: e.n, sub: 'Cyclist', q: 'How many times did he win the Tour de France?', a: e.v, u: 'wins', tol: 0, src: 'Wikipedia: List of Tour de France general classification winners' }));
addNum('sport', load('tennis').filter(e => RETIRED.has(e.n)), e => ({ key: 'tn:' + e.n, s: e.n, sub: 'Tennis player', q: 'How many Grand Slam singles titles did he win?', a: e.v, u: 'titles', tol: 0, src: 'Wikipedia: List of Grand Slam men\'s singles champions' }));
addNum('games', load('consoles').filter(e => one(e.v) && !/still selling/.test(e.note)), e => ({ key: 'con:' + e.n, s: e.n, sub: e.note.split(' · ').slice(0, 2).join(' · '), q: 'How many units did it sell, in millions?', a: e.v, u: 'million', dec: 1, tol: Math.max(1, +(e.v * 0.06).toFixed(1)), src: 'Wikipedia: List of best-selling game consoles' }));

// ---------- Pole Position grids (biggest first) ----------
// gap: minimum ratio between neighbours (or abs: minimum difference) so the order is never a near tie
const fmt = {
  mil: v => nf(v, v < 10 ? 1 : 0) + ' million', km2: v => nf(v) + ' km²', m: v => nf(v) + ' m', km: v => nf(v) + ' km', cnt: u => v => nf(v) + ' ' + (v === 1 ? u.replace(/s$/, '') : u),
  bn: v => '$' + nf(v, 2) + ' billion', musd: v => '$' + nf(v, v < 100 ? 1 : 0) + ' million', usdbn: v => '$' + nf(v) + ' billion', pct: v => nf(v, 1) + '%',
  ppl: v => nf(v) + ' people', kmh: v => nf(v) + ' km/h', cm: v => nf(v) + ' cm', yrs: v => nf(v, 1) + ' years', c: v => nf(v, 1) + ' °C', mm: v => nf(v) + ' mm', gcm: v => Number(v).toLocaleString('en-US', { maximumFractionDigits: v < 1 ? 3 : 2 }) + ' g/cm³', tn: v => '$' + nf(v / 1e6, 2) + ' trillion'
};
const P = [];
const pspec = (id, th, w, k, rows, f, o = {}) => P.push(Object.assign({ id, th, w, k, rows: rows.filter(x => x.v != null && !Array.isArray(x.v) && x.v > (o.min0 != null ? o.min0 : 0)), f, gap: 1.1 }, o));
const cRows = (key, ok = () => true) => COUNTRIES.filter(c => c[key] != null && ok(c) && FAMOUS.has(c.n)).map(c => ({ n: c.n, v: c[key], sl: 300 }));
const FAMOUS = new Set(COUNTRIES.filter(c => (c.pop && c.pop >= 9) || (/EU/.test(c.reg) && c.pop && c.pop >= 1.5) || c.area >= 1e6).map(c => c.n));
const yrOf = {}; load('topgrossyear').forEach(e => { yrOf[e.n] = e.v; });
pspec('cpop', 'geo', 'Countries', 'Most people first', cRows('pop', c => !c.x.pa && c.pop >= 3), fmt.mil, { gap: 1.12, src: 'UN / World Bank estimates' });
pspec('carea', 'geo', 'Countries', 'Biggest area first', cRows('area', c => !c.x.aa && c.area >= 20000), fmt.km2, { gap: 1.12, src: 'Wikipedia: List of countries by area' });
pspec('cappop', 'geo', 'Capital cities', 'Most people first (city proper)', load('capitals').filter(e => e.sl >= 150).map(e => ({ n: e.n, d: e.note, v: e.v, sl: e.sl })), fmt.mil, { gap: 1.25, src: 'Wikidata city populations' });
pspec('highpt', 'nature', 'Countries', 'Highest mountain first', load('highpoints').filter(e => e.v > 500 && !Array.isArray(e.v)).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.m, { gap: 1.08, src: 'Wikipedia: List of elevation extremes by country' });
pspec('tall', 'culture', 'Skyscrapers', 'Tallest first', load('tallbuildings').map(e => ({ n: e.n, d: e.note.split(',')[0], v: e.v, sl: e.sl })), fmt.m, { gap: 1.05, src: 'Wikipedia: List of tallest buildings' });
pspec('volc', 'nature', 'Volcanoes', 'Highest first', load('volcanoes').filter(e => e.sl >= 45), fmt.m, { gap: 1.08, src: 'Wikidata / Wikipedia' });
pspec('falls', 'nature', 'Waterfalls', 'Tallest drop first', load('waterfalls').filter(e => e.sl >= 25), fmt.m, { gap: 1.2, src: 'Wikidata / Wikipedia' });
pspec('river', 'nature', 'Rivers', 'Longest first (whole river system)', load('rivers1000').filter(e => e.sl >= 50 && SIMPLE_RIVER(e.n)), fmt.km, { gap: 1.08, src: 'Wikipedia: List of river systems by length' });
pspec('bridge', 'culture', 'Bridges', 'Longest first', load('bridges').filter(e => e.sl >= 40 && one(e.v) >= 200), v => fmt.m(Math.round(v)), { gap: 1.15, src: 'Wikidata / Wikipedia' });
pspec('lake', 'nature', 'Lakes', 'Biggest first', load('biglakes').filter(e => e.sl >= 40), v => fmt.km2(Math.round(v)), { gap: 1.12, src: 'Wikipedia: List of lakes by area' });
pspec('island', 'nature', 'Islands', 'Biggest first', load('bigislands').sort((a, b) => b.v - a.v).slice(0, 70).map(e => ({ n: e.n, v: Math.round(e.v), sl: 100 })), fmt.km2, { gap: 1.12, src: 'Wikipedia: List of islands by area' });
pspec('desert', 'nature', 'Deserts', 'Biggest first', load('deserts2').filter(e => !/Antarctic|Arctic/.test(e.n)), fmt.km2, { gap: 1.15, src: 'Wikipedia: List of deserts by area' });
pspec('usarea', 'geo', 'US states', 'Biggest area first', load('starea'), fmt.km2, { gap: 1.08, src: 'US Census Bureau' });
pspec('stcap', 'geo', 'US state capitals', 'Most people first', load('stcap'), fmt.ppl, { gap: 1.15, src: 'US Census 2020' });
for (const [grp, lab] of [['German state', 'German states'], ['Canadian province or territory', 'Canadian provinces and territories'], ['Australian state or territory', 'Australian states and territories'], ['Belgian province', 'Belgian provinces']])
  pspec('reg' + lab.slice(0, 4), 'geo', lab, 'Most people first', load('regpop').filter(e => e.note === grp), fmt.ppl, { gap: 1.12, src: 'Latest official census or count' });
pspec('coast', 'geo', 'Countries', 'Longest coastline first', load('coast').filter(e => e.v >= 500).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.km, { gap: 1.15, src: 'CIA World Factbook' });
pspec('planets', 'space', 'Planets', 'Widest first', load('planets'), fmt.km, { gap: 1.04, src: 'NASA' });
pspec('moons', 'space', 'Moons', 'Widest first', load('moons2'), fmt.km, { gap: 1.04, src: 'NASA' });
pspec('consoles', 'games', 'Game consoles', 'Most sold first', load('consoles').map(e => ({ n: e.n, d: e.note.split(' · ')[0], v: e.v, sl: 50 })), v => nf(v, 1) + ' million', { gap: 1.08, src: 'Wikipedia: List of best-selling game consoles' });
// Tetris counts every version and phone download, so it isn't a fair single game
pspec('gamesales', 'games', 'Video games', 'Most copies sold first', load('gamesales').filter(e => e.n !== 'Tetris').map(e => e.n === 'Mario Kart 8 / Deluxe' ? Object.assign(e, { n: 'Mario Kart 8' }) : e), v => nf(v) + ' million', { gap: 1.15, src: 'Wikipedia: List of best-selling video games' });
pspec('franch', 'games', 'Game series', 'Most copies sold first', load('franch').filter(e => e.n !== 'Wii'), v => nf(v) + ' million', { gap: 1.15, src: 'Wikipedia: List of best-selling video game franchises' });
pspec('albums', 'music', 'Albums', 'Most copies sold first', load('albums2').map(e => ({ n: e.n, d: e.note.split(' · ')[0].split(' / ')[0], v: e.v, sl: e.sl })), v => nf(v) + ' million', { gap: 1.18, src: 'Wikipedia: List of best-selling albums' });
pspec('books', 'books', 'Books', 'Most copies sold first', load('booksales').map(e => ({ n: e.n, d: e.note.split(' · ')[0], v: e.v, sl: e.sl })), v => nf(v) + ' million', { gap: 1.2, src: 'Wikipedia: List of best-selling books' });
pspec('series', 'books', 'Book series', 'Most copies sold first', load('series').map(e => ({ n: e.n, d: e.note.split(',')[0], v: e.v, sl: e.sl })), v => nf(v) + ' million', { gap: 1.2, src: 'Wikipedia: List of best-selling books' });
pspec('gross', 'film', 'Movies', 'Biggest box office first', load('topgross').filter(e => yrOf[e.n] && yrOf[e.n] <= 2024).map(e => ({ n: e.n, d: String(yrOf[e.n]), v: e.v, sl: e.sl })), fmt.bn, { gap: 1.06, src: 'Wikipedia: List of highest-grossing films' });
pspec('anim', 'film', 'Animated movies', 'Biggest box office first', load('anim').filter(e => !/202[56]/.test(e.note)).map(e => ({ n: e.n, d: e.note.replace('Released ', ''), v: e.v, sl: e.sl })), fmt.musd, { gap: 1.06, src: 'Wikipedia: List of highest-grossing animated films' });
pspec('pixar', 'film', 'Pixar movies', 'Biggest box office first', load('pixarbox').filter(e => !['Toy Story 5', 'Hoppers', 'Elio'].includes(e.n)), fmt.musd, { gap: 1.08, src: 'Box Office Mojo via Wikipedia' });
pspec('bond', 'film', 'James Bond movies', 'Biggest box office first', load('bondbox'), fmt.musd, { gap: 1.1, src: 'Wikipedia: James Bond in film' });
pspec('tours', 'music', 'Concert tours', 'Highest-grossing first', load('tours').filter(e => !/2023–2025|Arirang/.test(e.note)).map(e => ({ n: e.n, d: e.note, v: e.v, sl: e.sl })), fmt.musd, { gap: 1.1, src: 'Wikipedia: List of highest-grossing concert tours' });
pspec('companies', 'business', 'Companies', 'Biggest yearly revenue first', load('companies2').map(e => ({ n: e.n, d: e.note.split(' · ')[0], v: e.v, sl: e.sl })), fmt.usdbn, { gap: 1.15, src: 'Fortune Global 500 via Wikipedia' });
pspec('fastfood', 'business', 'Restaurant chains', 'Most locations first', load('fastfood').filter(e => e.sl >= 40).map(e => ({ n: e.n, d: e.note.replace('From ', ''), v: e.v, sl: e.sl })), fmt.cnt('locations'), { gap: 1.2, src: 'Company reports via Wikipedia' });
pspec('museums', 'culture', 'Museums', 'Most visitors first', load('museums').filter(e => e.sl >= 40).map(e => ({ n: e.n, d: e.note.split(', ').slice(-1)[0], v: e.v, sl: e.sl })), v => nf(v, 1) + ' million a year', { gap: 1.15, src: 'Wikipedia: List of most-visited museums' });
pspec('parks', 'culture', 'Theme parks', 'Most visitors first', load('themeparks').map(e => ({ n: e.n, d: e.note.split(', ').slice(-1)[0], v: e.v, sl: e.sl })), v => nf(v, 1) + ' million a year', { gap: 1.08, src: 'TEA / AECOM report via Wikipedia' });
pspec('airports', 'geo', 'Airports', 'Most passengers first', load('airports').map(e => ({ n: e.n.replace(/ International Airport| Airport/, ''), d: e.note.split(' · ')[0].split(', ').slice(-1)[0], v: e.v, sl: e.sl })), v => nf(v, 1) + ' million a year', { gap: 1.08, src: 'ACI via Wikipedia' });
pspec('langs', 'culture', 'Languages', 'Most speakers first', load('langs'), v => nf(v) + ' million', { gap: 1.15, src: 'Ethnologue via Wikipedia' });
pspec('stadiums', 'sport', 'Stadiums', 'Most seats first', load('stadiums2').filter(e => e.sl >= 40).map(e => ({ n: e.n, d: e.note.split(', ')[0], v: e.v, sl: e.sl })), fmt.cnt('seats'), { gap: 1.08, src: 'Wikipedia: List of European stadiums by capacity' });
pspec('broadway', 'culture', 'Broadway shows', 'Most performances first', load('broadway2').filter(e => e.sl >= 25), fmt.cnt('shows'), { gap: 1.15, src: 'Wikipedia: List of the longest-running Broadway shows' });
pspec('f1wins', 'sport', 'F1 drivers', 'Most Grand Prix wins first', load('f1wins').filter(e => e.v >= 8), fmt.cnt('wins'), { gap: 1.15, src: 'Wikipedia: List of Formula One Grand Prix winners' });
pspec('f1dc', 'sport', 'F1 champions', 'Most world titles first', load('f1dc'), fmt.cnt('titles'), { gap: 1.01, src: "Wikipedia: List of Formula One World Drivers' Champions" });
pspec('oly', 'sport', 'Olympians', 'Most gold medals first', load('oly5'), fmt.cnt('golds'), { gap: 1.01, src: 'Wikipedia: List of multiple Olympic gold medalists' });
pspec('clgoals', 'sport', 'Footballers', 'Most Champions League goals first', load('clgoals'), fmt.cnt('goals'), { gap: 1.12, src: 'UEFA via Wikipedia' });
pspec('intgoals', 'sport', 'Footballers', 'Most goals for their country first', load('intgoals').filter(e => e.sl >= 60), fmt.cnt('goals'), { gap: 1.1, src: 'Wikipedia: List of top international men\'s football goalscorers' });
pspec('wcgoals', 'sport', 'Footballers', "Most men's World Cup goals first", load('wcgoals').filter(e => e.sl >= 60), fmt.cnt('goals'), { gap: 1.01, src: 'FIFA via Wikipedia' });
pspec('plgoals', 'sport', 'Footballers', 'Most Premier League goals first', load('plgoals'), fmt.cnt('goals'), { gap: 1.08, src: 'Premier League via Wikipedia' });
pspec('golf', 'sport', 'Golfers', "Most men's majors first", load('golf').filter(e => e.v >= 3), fmt.cnt('majors'), { gap: 1.01, src: 'Wikipedia' });
pspec('snooker', 'sport', 'Snooker players', 'Most world titles first', load('snooker'), fmt.cnt('titles'), { gap: 1.01, src: 'Wikipedia: World Snooker Championship' });
pspec('engch', 'sport', 'English clubs', 'Most league titles first', load('engch'), fmt.cnt('titles'), { gap: 1.01, src: 'Wikipedia: List of English football champions' });
pspec('nba', 'sport', 'NBA teams', 'Most championships first', load('nbat'), fmt.cnt('titles'), { gap: 1.01, min0: 0, src: 'NBA via Wikipedia' });
pspec('mlb', 'sport', 'Baseball teams', 'Most World Series titles first', load('mlbws'), fmt.cnt('titles'), { gap: 1.01, src: 'MLB via Wikipedia' });
pspec('nfl', 'sport', 'NFL teams', 'Most Super Bowl wins first', load('nflsb'), fmt.cnt('wins'), { gap: 1.01, src: 'NFL via Wikipedia' });
pspec('nhl', 'sport', 'NHL teams', 'Most Stanley Cups first', load('nhlsc'), fmt.cnt('cups'), { gap: 1.01, src: 'NHL via Wikipedia' });
pspec('wcapps', 'sport', 'National teams', "Most men's World Cups played first", load('wcapps').filter(e => e.v >= 3).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.cnt('World Cups'), { gap: 1.01, src: 'FIFA via Wikipedia' });
pspec('nobel', 'science', 'Countries', 'Most Nobel laureates first', load('nobelc').filter(e => e.v >= 3).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.cnt('laureates'), { gap: 1.12, src: 'Wikipedia: List of Nobel laureates by country' });
pspec('golds', 'sport', 'Countries', 'Most Summer Olympic golds first', load('olympgold').filter(e => e.v >= 10).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.cnt('golds'), { gap: 1.12, src: 'Wikipedia: All-time Olympic Games medal table' });
pspec('presh', 'history', 'US presidents', 'Tallest first', load('presh'), fmt.cm, { gap: 1.005, abs: 2, src: 'Wikipedia: Heights of presidents of the United States' });
pspec('animals', 'nature', 'Animals', 'Fastest first', load('animals'), fmt.kmh, { gap: 1.12, src: 'Wikipedia: Fastest animals' });
pspec('dens', 'science', 'Elements', 'Densest first', load('elemdens').filter(e => e.v >= 0.5).map(e => ({ n: e.n, v: e.v, sl: 200 })), fmt.gcm, { gap: 1.15, src: 'CRC Handbook via Wikipedia' });
pspec('gdp', 'business', 'Countries', 'Biggest economy first', load('gdp').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.tn, { gap: 1.12, src: 'IMF estimate for 2026' });
pspec('lifeexp', 'geo', 'Countries', 'Longest life expectancy first', load('lifeexp').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.yrs, { gap: 1.0, abs: 1.5, src: 'UN World Population Prospects' });
pspec('medage', 'geo', 'Countries', 'Oldest population first (median age)', load('medage').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.yrs, { gap: 1.0, abs: 2, src: 'CIA World Factbook' });
pspec('temp', 'geo', 'Countries', 'Hottest on average first', load('temp').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.c, { gap: 1.0, abs: 2, min0: 0, src: 'World Bank climate data (1991–2020)' });
pspec('rain', 'geo', 'Countries', 'Most rain first', load('rain').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), v => fmt.mm(v) + ' a year', { gap: 1.2, src: 'World Bank' });
pspec('forest', 'nature', 'Countries', 'Most forest first (share of land)', load('forest').filter(e => e.v >= 2).filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.pct, { gap: 1.0, abs: 6, src: 'FAO, 2020' });
pspec('capelev', 'geo', 'Capital cities', 'Highest above sea level first', load('capelev').filter(e => e.v >= 50 && e.sl >= 100).map(e => ({ n: e.n, v: e.v, sl: e.sl })), fmt.m, { gap: 1.2, abs: 80, src: 'Wikipedia: List of capital cities by elevation' });
pspec('usev', 'geo', 'US states', 'Most electoral votes first', load('usev'), fmt.cnt('votes'), { gap: 1.01, src: 'US National Archives' });
pspec('ushigh', 'geo', 'US states', 'Highest point first', load('ushigh'), fmt.m, { gap: 1.12, src: 'USGS' });
pspec('mount', 'nature', 'Mountains', 'Highest first', load('mountains').filter(e => one(e.v) && e.sl >= 60), fmt.m, { gap: 1.05, src: 'Wikidata / Wikipedia' });
pspec('insta', 'culture', 'Instagram accounts', 'Most followers first', load('insta').map(e => ({ n: e.n, d: e.note, v: e.v, sl: e.sl })), v => nf(v) + ' million', { gap: 1.3, src: 'Instagram via Wikipedia (late 2026)' });
pspec('ytch', 'tech', 'YouTube channels', 'Most subscribers first', load('ytch').filter(e => e.sl >= 30), v => nf(v) + ' million', { gap: 1.3, src: 'YouTube via Wikipedia (late 2026)' });
pspec('spotify', 'music', 'Songs', 'Most Spotify streams first', load('spotify').map(e => ({ n: e.n, d: e.note.split(' · ')[0], v: e.v, sl: e.sl })), v => nf(v, 2) + ' billion', { gap: 1.12, src: 'Spotify via Wikipedia (late 2026)' });
pspec('social', 'tech', 'Apps', 'Most monthly users first', load('social').filter(e => e.v >= 300), v => nf(v) + ' million', { gap: 1.25, src: 'Company figures via Wikipedia' });
pspec('transfers', 'sport', 'Football transfers', 'Biggest fee first', load('transfers').filter(e => e.sl >= 50), v => '€' + nf(v, 1) + ' million', { gap: 1.12, src: 'Wikipedia: List of most expensive association football transfers' });
pspec('hdi', 'geo', 'Countries', 'Highest Human Development Index first', load('hdi').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), v => nf(v, 3), { gap: 1.0, abs: 0.04, src: 'UNDP Human Development Report' });
pspec('fert', 'geo', 'Countries', 'Most children per woman first', load('fert').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), v => nf(v, 2) + ' children', { gap: 1.0, abs: 0.4, src: 'UN estimate' });
pspec('elev', 'geo', 'Countries', 'Highest average elevation first', load('elev').filter(e => FAMOUS.has(e.n)).map(e => ({ n: e.n, v: e.v, sl: 300 })), fmt.m, { gap: 1.2, src: 'Wikipedia: List of countries by average elevation' });

// ---------- radar targets ----------
const CNAME = { 'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo', 'Central African Rep.': 'Central African Republic', 'S. Sudan': 'South Sudan', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Dominican Rep.': 'Dominican Republic', 'Eq. Guinea': 'Equatorial Guinea', 'eSwatini': 'Eswatini', 'Macedonia': 'North Macedonia', 'Côte d\'Ivoire': "Côte d'Ivoire" };
const CENTR = {}; for (const [k, v] of Object.entries(CENT)) CENTR[CNAME[k] || k] = v;
const ARCHI = new Set(['Indonesia', 'Philippines', 'Malaysia', 'Japan', 'New Zealand', 'Fiji', 'Chile', 'Norway', 'Vietnam', 'Panama', 'Gambia', 'Bahamas', 'Solomon Islands', 'Papua New Guinea', 'Russia', 'United States', 'Canada', 'Croatia', 'Greece', 'Italy', 'Denmark', 'Oman', 'Azerbaijan']);
const RADAR = [];
for (const c of COUNTRIES) {
  if (c.area < 60000 || ARCHI.has(c.n) || !CENTR[c.n]) continue;
  const [lat, lon] = CENTR[c.n];
  RADAR.push({ key: 'country:' + c.n, p: c.n, a: c.n, lat, lon, pad: Math.round(Math.sqrt(c.area / Math.PI) * 0.55), th: 'geo', kind: 'country', lvl: c.area > 600000 ? 1 : c.area > 200000 ? 2 : 3 });
}
const CAP = load('capitals');
const capByCountry = {};
for (const e of CAP) {
  const ctry = e.note, c = COUNTRIES.find(x => x.n === ctry);
  if (!c || c.area < 25000 || e.lat == null) continue;
  capByCountry[ctry] = e.n;
  RADAR.push({ key: 'city:' + norm(e.n), p: 'the capital of ' + ctry, a: e.n + ', ' + ctry, lat: e.lat, lon: e.lon, pad: 0, th: 'geo', kind: 'capital', lvl: e.sl >= 250 ? 1 : e.sl >= 170 ? 2 : 3 });
}
{
  const seen = new Set(RADAR.map(x => x.key)); const caps = new Set(CAP.map(e => norm(e.n)));
  const BAD = /Sevastopol|Simferopol|Luhansk|Donetsk|Brooklyn|Bronx|Manhattan|Queens|Babylon|Yaren|Gaza|Province/;
  const pop = e => (Array.isArray(e.v) ? Math.max(...e.v) : e.v);
  const cities = load('cities').filter(e => e.lat != null && !caps.has(norm(e.n)) && e.note && !/ \/ /.test(e.note) && !/,/.test(e.n) && !BAD.test(e.n))
    .filter(e => e.note === 'United States' ? pop(e) >= 400000 && e.sl >= 75 : (e.sl >= 115 && pop(e) >= 80000) || (pop(e) >= 8e5 && e.sl >= 50) || (pop(e) >= 4e5 && e.sl >= 80))
    .sort((a, b) => b.sl - a.sl);
  const perC = {};
  for (const e of cities) {
    const key = 'city:' + norm(e.n); if (seen.has(key)) continue;
    const cap = e.note === 'United States' ? 28 : /^(China|India)$/.test(e.note) ? 26 : 18; if ((perC[e.note] || 0) >= cap) continue;
    if (RADAR.filter(x => x.kind === 'city').length >= 520) break;
    seen.add(key); perC[e.note] = (perC[e.note] || 0) + 1;
    RADAR.push({ key, p: e.n + ', ' + e.note, a: e.n + ', ' + e.note, lat: e.lat, lon: e.lon, pad: 0, th: 'geo', kind: 'city', lvl: e.sl >= 200 ? 2 : 3 });
  }
  const USC = JSON.parse(fs.readFileSync(path.join(ROOT, 'dev/raw/us_state_centroids.json')));
  for (const e of load('starea')) {
    if (!USC[e.n]) continue; const [lat, lon] = USC[e.n];
    RADAR.push({ key: 'state:' + e.n, p: e.n + ' (US state)', a: e.n, lat, lon, pad: Math.round(Math.sqrt(e.v / Math.PI) * 0.55), th: 'geo', kind: 'country', lvl: 2 });
  }
  for (const p of CUR.PLACES) {
    const key = 'place:' + norm(p[0]); if (seen.has(key) || RADAR.some(x => x.p === p[0])) continue; seen.add(key);
    RADAR.push({ key, p: p[0], a: p[0].replace(/^the /, 'The ') + ' · ' + p[3], lat: p[1], lon: p[2], pad: p[5], th: p[4], kind: 'place', lvl: 2 });
  }
}

// ---------- schedulers ----------
function themeOk(list, th, max) { return list.filter(x => x === th).length < max; }

function buildPole(r) {
  const days = [], lastSpec = {}, lastItem = {}, sigs = new Set();
  const counts = {};
  for (let d = 0; d < DAYS; d++) {
    const out = [], ths = [];
    for (let k = 0; k < 3; k++) {
      let grid = null;
      for (let tries = 0; tries < 400 && !grid; tries++) {
        const sp = wpick(r, P, s => 1 / (1 + (counts[s.id] || 0)));
        const rest = sp.rows.length < 25 ? 30 : 16;
        if (lastSpec[sp.id] != null && d - lastSpec[sp.id] < rest) continue;
        if (ths.includes(sp.th)) continue;
        if (out.some(g => g.id === sp.id)) continue;
        const pool = sp.rows.filter(x => !(lastItem[sp.id + ':' + x.n] != null && d - lastItem[sp.id + ':' + x.n] < 40));
        if (pool.length < 5) continue;
        // best-known items only, then a random window of neighbours in the ranking so the grid is a real puzzle
        const famous = pool.slice().sort((a, b) => (b.sl || 0) - (a.sl || 0)).slice(0, Math.max(12, Math.ceil(pool.length * 0.6))).sort((a, b) => b.v - a.v);
        for (let t2 = 0; t2 < 60; t2++) {
          const chosen = [];
          const W = Math.min(famous.length, 8 + Math.floor(r() * 7)), s0 = Math.floor(r() * (famous.length - W + 1));
          const cand = shuffle(r, famous.slice(s0, s0 + W));
          for (const x of cand) {
            if (chosen.length === 5) break;
            if (chosen.some(y => y.n === x.n)) continue;
            const all = chosen.concat([x]).sort((a, b) => b.v - a.v);
            let ok = true;
            for (let i = 1; i < all.length; i++) { const a = all[i - 1].v, b = all[i].v; if (!(a / b >= sp.gap && a - b >= (sp.abs || (Number.isInteger(a) && Number.isInteger(b) ? 1 : 0)) && a !== b)) { ok = false; break; } }
            if (ok) chosen.push(x);
          }
          if (chosen.length === 5 && !sigs.has(sp.id + '|' + chosen.map(x => x.n).sort().join(','))) { grid = { sp, items: chosen.sort((a, b) => b.v - a.v) }; break; }
        }
      }
      if (!grid) throw new Error('Pole: no grid for day ' + d);
      const { sp, items } = grid;
      sigs.add(sp.id + '|' + items.map(x => x.n).sort().join(',')); lastSpec[sp.id] = d; counts[sp.id] = (counts[sp.id] || 0) + 1; ths.push(sp.th);
      items.forEach(x => { lastItem[sp.id + ':' + x.n] = d; });
      out.push({ id: sp.id, c: TH[sp.th], w: sp.w, k: sp.k, items: items.map(x => {
        let n = x.n, d = x.d; const m = n.match(/^(.*) \(([^)]+)\)$/); if (m) { n = m[1]; d = d || m[2]; }
        return d ? { n, d, s: sp.f(x.v), v: x.v } : { n, s: sp.f(x.v), v: x.v };
      }), src: sp.src });
    }
    days.push(out.map(g => { const o = Object.assign({}, g); delete o.id; return o; }));
  }
  return days;
}

function niceHi(a, r) { const t = a * (1.25 + r() * 1.6); const p = Math.pow(10, Math.floor(Math.log10(t))); for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= t) return m * p; return 10 * p; }
// Dec 2026 (owner): no kind of board (Pokédex number, atomic number, country area…) may come back (almost) every day.
// So the builder picks the kind first, then an item: every kind rests PIT_REST days, and all kinds get a fair share.
const PIT_REST = 7;
const pitKind = c => c.curated ? 'event:' + c.th : (c.ds || c.key.split(':')[0]) + '|' + c.q;
function buildPit(r, usedOut) {
  const days = []; const used = new Set(), usedS = new Set(); const lastTh = {}, lastKind = {}, nKind = {};
  const yearPool = YEAR.filter(x => x.pb && (x.y >= 1000 || x.curated));
  const kinds = {}; for (const c of yearPool) (kinds[pitKind(c)] = kinds[pitKind(c)] || { kind: 'year', items: [] }).items.push(c);
  for (const c of NUM) (kinds[pitKind(c)] = kinds[pitKind(c)] || { kind: 'num', items: [] }).items.push(c);
  let relaxed = 0;
  for (let d = 0; d < DAYS; d++) {
    const out = [], ths = [], dayKinds = new Set();
    const plan = shuffle(r, ['year', 'num', r() < 0.5 ? 'year' : 'num']);
    for (const kind of plan) {
      let it = null;
      for (let tries = 0; tries < 600 && !it; tries++) {
        const restOk = k => !(lastKind[k] != null && d - lastKind[k] < (tries < 400 ? PIT_REST : 3));
        const free = c => !used.has(c.key) && !usedS.has(norm(c.s || c.l)) && !ths.includes(c.th) && !(c.tt && tries < 450); // leave Time Trial's facts to Time Trial
        const ks = Object.keys(kinds).filter(k => kinds[k].kind === kind && !dayKinds.has(k) && restOk(k) && kinds[k].items.some(free));
        if (!ks.length) continue;
        // fair share: kinds that have shown up less often (for their size) come first
        const k = wpick(r, ks, k => Math.sqrt(Math.min(kinds[k].items.filter(free).length, 30)) / (1 + (nKind[k] || 0)));
        const c = pick(r, kinds[k].items.filter(free));
        if (lastTh[c.th] != null && d - lastTh[c.th] < 1 && r() < 0.7) continue;
        it = c; if (tries >= 400) relaxed++;
      }
      if (!it) throw new Error('Pit: day ' + d);
      const k = pitKind(it); lastKind[k] = d; nKind[k] = (nKind[k] || 0) + 1; dayKinds.add(k);
      used.add(it.key); usedS.add(norm(it.s || it.l)); ths.push(it.th); lastTh[it.th] = d; usedOut.add(it.key);
      if (kind === 'year') {
        const span = it.y < 1500 ? 400 : it.y < 1800 ? 160 : 70 + Math.floor(r() * 50);
        let lo = Math.floor((it.y - span * (0.15 + r() * 0.7)) / 10) * 10, hi = lo + span;
        if (hi > 2026) { hi = 2026; lo = hi - span; }
        if (hi < it.y) hi = Math.min(2026, it.y + 5);
        out.push({ c: TH[it.th], s: it.l, sub: it.curated ? it.k + ' event' : it.sub, q: it.curated ? 'In which year did it happen?' : it.q, a: it.y, u: '', tol: 2, lo, hi, yr: 1, src: it.src });
      } else {
        out.push({ c: TH[it.th], s: it.s, sub: it.sub, q: it.q, a: it.a, u: it.u, tol: it.tol, lo: 0, hi: niceHi(it.a, r), dec: it.dec || 0, src: it.src });
      }
    }
    days.push(out);
  }
  if (relaxed) console.log('pit: rest rule relaxed', relaxed, 'times');
  return days;
}

// Dec 2026 (owner): no kind of event (Bond film, UK prime minister, Pokémon game…) almost every day.
// A kind rests TT_REST days; plain films and video games skip a day; general categories (history, born, sport…: every event a different subject) may follow each other. At most one event per family (games, film, TV, leaders, books, music) a day.
const ttKind = x => x.k.replace(/^(Book|Song|Album) · .*/, '$1').replace(/ \(.*\)$/, '');
const ttFam = k => /Video game|Pokémon game|Mario Kart|GTA|^Games$/.test(k) ? 'games' : /film|Best Picture|^Film$/.test(k) ? 'film' : /TV series|Star Trek/.test(k) ? 'tv'
  : /prime minister|monarch|chancellor|president|pope/.test(k) ? 'leaders' : /^Book$|book|novel|^Books$/.test(k) ? 'books' : /^Song$|^Album$|^Music$/.test(k) ? 'music' : k;
const TT_REST = 6, TT_BROAD = new Set(['Film released', 'Video game released']), TT_GENERAL = new Set(['History', 'Born', 'Sport', 'Science', 'Tech', 'Space', 'Music', 'Culture', 'Nature', 'Business', 'Games', 'Film', 'Books']); // general: every event is a different subject
function buildTime(r, avoid) {
  console.log('time pool', YEAR.filter(x => x.tt && !avoid.has(x.key)).length, JSON.stringify(Object.entries(YEAR.filter(x => x.tt && !avoid.has(x.key)).reduce((o, x) => { const b = x.y < 1900 ? 'pre1900' : x.y < 1950 ? '1900-49' : x.y < 1975 ? '1950-74' : x.y < 2000 ? '1975-99' : '2000+'; o[b] = (o[b] || 0) + 1; return o; }, {}))));
  const days = []; const used = new Set(avoid); const lastK = {}; let relaxedT = 0;
  const ERAS = [['Modern times', 1975, 2025, 34], ['The 20th century', 1900, 2000, 26], ['Two centuries', 1820, 2025, 22], ['Long ago', 1000, 1960, 10], ['Since 1950', 1950, 2025, 8]];
  for (let d = 0; d < DAYS; d++) {
    let best = null;
    for (let tries = 0; tries < 500 && !best; tries++) {
      const era = wpick(r, ERAS, e => e[3]);
      const pool = YEAR.filter(x => x.tt && !used.has(x.key) && x.y >= era[1] && x.y <= era[2]);
      const ev = []; const dsCount = {}; const ths = {}; const fams = {};
      const strict = tries < 220;
      for (const x of shuffle(r, pool)) {
        if (ev.length === 6) break;
        if (ev.some(y => Math.abs(y.y - x.y) < 2)) continue;
        const k = ttKind(x), f = ttFam(k);
        if (lastK[k] != null && d - lastK[k] < (tries >= 350 || TT_GENERAL.has(k) ? 1 : TT_BROAD.has(k) ? 2 : strict ? TT_REST : 3)) continue;
        if (ev.some(y => ttKind(y) === k) || (fams[f] || 0) >= (strict ? 1 : 2)) continue;
        const ds = x.ds || 'cur'; if ((dsCount[ds] || 0) >= (ds === 'cur' ? 3 : tries > 150 ? 2 : 1)) continue;
        if ((ths[x.th] || 0) >= (tries > 150 ? 3 : 2)) continue;
        ev.push(x); dsCount[ds] = (dsCount[ds] || 0) + 1; ths[x.th] = (ths[x.th] || 0) + 1; fams[f] = (fams[f] || 0) + 1;
      }
      if (ev.length < 6) continue;
      const ys = ev.map(x => x.y), mn = Math.min(...ys), mx = Math.max(...ys);
      if (mx - mn < (era[2] - era[1]) * (tries > 150 ? 0.3 : 0.45)) continue;
      if (Object.keys(ths).length < (tries > 150 ? 3 : 4)) continue;
      const step = mx - mn > 300 ? 50 : mx - mn > 120 ? 20 : 10;
      const lo = Math.floor((mn - step * (0.3 + r())) / step) * step, hi = Math.min(2030, Math.ceil((mx + step * (0.3 + r())) / step) * step);
      best = { t: era[0], lo, hi, e: ev.sort((a, b) => a.y - b.y).map(x => ({ l: x.l, k: x.k, y: x.y, c: TH[x.th], src: x.src })) };
      ev.forEach(x => { used.add(x.key); lastK[ttKind(x)] = d; });
      if (!strict) relaxedT++;
    }
    if (!best) throw new Error('Time: day ' + d);
    days.push(best);
  }
  if (relaxedT) console.log('time: rest rule relaxed on', relaxedT, 'days');
  return days;
}

function buildRadar(r) {
  console.log('radar pool', RADAR.length, ['country', 'capital', 'city', 'place'].map(k => k + ' ' + RADAR.filter(x => x.kind === k).length).join(', '));
  const days = []; const used = new Set(), spots = [], names = new Set();
  const nm = c => norm(c.a.split(/, | · /)[0]);
  const near = c => spots.some(([a, o]) => Math.abs(a - c.lat) < 0.45 && Math.abs(((o - c.lon + 540) % 360) - 180) < 0.45 / Math.max(0.2, Math.cos(c.lat * Math.PI / 180)));
  for (let d = 0; d < DAYS; d++) {
    const out = [];
    // spread every kind over all days: pick kinds in proportion to what is left, with at least one country or capital
    const left = k => RADAR.filter(c => c.kind === k && !used.has(c.key) && !names.has(nm(c))).length;
    const slots = [left('country') / (DAYS - d) >= left('capital') / (DAYS - d) ? 'country' : 'capital'];
    while (slots.length < 5) slots.push(wpick(r, ['country', 'capital', 'city', 'place'], k => left(k) - slots.filter(s => s === k).length + 0.01));
    for (const kind of slots) {
      let it = null;
      for (let tries = 0; tries < 600 && !it; tries++) {
        const c = pick(r, RADAR);
        if (c.kind !== kind || used.has(c.key) || names.has(nm(c)) || (c.pad < 100 && near(c))) continue;
        if (out.some(o => Math.hypot(o.lat - c.lat, o.lon - c.lon) < 8)) continue;
        if (/^state:/.test(c.key) && out.some(o => / \(US state\)$/.test(o.p))) continue;
        if (kind === 'place' && out.some(o => o.th === c.th) && tries < 400) continue;
        it = c;
      }
      if (!it) { // pool for this kind is running low: take any unused target
        it = RADAR.find(c => !used.has(c.key) && !names.has(nm(c)) && !(c.pad < 100 && near(c)) && !out.some(o => Math.hypot(o.lat - c.lat, o.lon - c.lon) < 8));
      }
      if (!it) throw new Error('Radar: day ' + d);
      used.add(it.key); names.add(nm(it)); spots.push([it.lat, it.lon]);
      out.push({ p: it.p, a: it.a, lat: it.lat, lon: it.lon, pad: it.pad, c: TH[it.th], k: it.kind });
    }
    // easy to hard: countries first, then the rest by level
    const lv = { country: 0, capital: 1, place: 2, city: 3 };
    days.push(out.sort((a, b) => lv[a.k] - lv[b.k]));
  }
  return days;
}

// ---------- write ----------
module.exports = { P, NUM, YEAR, TH, COUNTRIES, load, norm };
if (require.main === module) {
const pitUsed = new Set();
const pole = buildPole(rng(101)), pit = buildPit(rng(202), pitUsed), time = buildTime(rng(303), pitUsed), radar = buildRadar(rng(404));
const write = (f, o) => { fs.writeFileSync(path.join(ROOT, 'data', f), JSON.stringify(o)); console.log(f, (fs.statSync(path.join(ROOT, 'data', f)).size / 1024).toFixed(0) + ' KB'); };
write('pole.json', { start: START, days: pole });
write('pitboard.json', { start: START, days: pit });
write('timetrial.json', { start: START, days: time });
write('radar.json', { start: START, days: radar });
console.log('pools: year facts', YEAR.length, '· number facts', NUM.length, '· pole specs', P.length, '· radar targets', RADAR.length, '(' + ['country', 'capital', 'city', 'place'].map(k => k + ' ' + RADAR.filter(x => x.kind === k).length).join(', ') + ')');
console.log('days', DAYS, 'from', START, 'to', dateOf(DAYS - 1));
}
