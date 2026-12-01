// Wave 5 (Dec 2026): the three-level theme tree. Writes data files + build/wave5.gen.js (templates) + build/wave5.ids.json
const fs = require('fs'), vm = require('vm');
const R = '/home/claude/redlinetrivia/';
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(R + 'js/data.js', 'utf8'), ctx); const D = ctx.RL_DATA;
const W = require('/home/claude/raw/wave5.js');
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const C = D.COUNTRIES; const cIdx = new Map(); C.forEach((r, i) => [r[0], ...(r[6] || '').split('|')].filter(Boolean).forEach(n => cIdx.set(norm(n), i)));
const EX = { 'czech republic': 'Czechia', 'czechia': 'Czech Republic', 'ivory coast': "Côte d'Ivoire", 'dr congo': 'Democratic Republic of the Congo', 'republic of the congo': 'Congo', 'micronesia': 'Federated States of Micronesia', 'gambia': 'The Gambia', 'bahamas': 'The Bahamas', 'timor leste': 'East Timor', 'eswatini': 'Swaziland', 'turkey': 'Türkiye', 'cape verde': 'Cabo Verde', 'palestine': 'State of Palestine', 'vatican city': 'Vatican' };
const findC = n => { const k = norm(n); if (cIdx.has(k)) return cIdx.get(k); if (EX[k] && cIdx.has(norm(EX[k]))) return cIdx.get(norm(EX[k])); return -1; };
const rep = {}, miss = {};
function out(file, rows) {
  const c = [], ci = new Map(); const seen = new Set();
  const r = rows.filter(x => { const k = norm(x.note || '') + '|' + norm(x.name); if (seen.has(k)) return false; seen.add(k); return true; }).map(x => {
    let ni = -1; if (x.note) { if (!ci.has(x.note)) { ci.set(x.note, c.length); c.push(x.note); } ni = ci.get(x.note); }
    return [x.name, [...new Set((x.al || []).filter(a => a && a !== x.name))].join('|'), x.v, x.sl || 30, ni, x.reg || '', x.lat == null ? null : x.lat, x.lon == null ? null : x.lon]; });
  fs.writeFileSync(R + 'data/' + file + '.json', JSON.stringify({ c, r })); rep[file] = r.length; return r;
}
const cRow = (i, v, note) => ({ name: C[i][0], al: (C[i][6] || '').split('|'), v, sl: 500, note, reg: C[i][1], lat: C[i][4], lon: C[i][5] });
const VALS = {};
const countries = (key, list, fmt) => { const rows = [], seen = new Set(); miss[key] = []; for (const [n, v] of list) { const i = findC(n); if (i < 0) { miss[key].push(n); continue; } if (seen.has(i)) continue; seen.add(i); rows.push(cRow(i, v, fmt ? fmt(v) : '')); } VALS[key] = rows.map(r => r.v); return out(key, rows); };
const al = s => (s ? s.split('|') : []);
const simple = (key, list, note, slf) => { const rows = list.map(([n, v, a]) => ({ name: n, al: al(a), v, sl: slf ? slf(n) : 100, note: note(v, n) })); VALS[key] = rows.map(r => r.v); return out(key, rows); };
const nf = v => v.toLocaleString('en-US');

// ---------- limits ----------
// year lists: "before R" where at least lo answers count and at least 2 don't
const yearLines = (ys0, lo) => { const ys = [...new Set(ys0)].sort((a, b) => a - b); const L = []; for (const y of ys) { const r = y + 1; const u = ys0.filter(v => v < r).length, o = ys0.filter(v => v >= r).length; if (u >= lo && o >= 2) L.push(r); } return [...new Set(L)]; };
// whole-number counts: "fewer than R"
const countLines = (vs, lo) => { const L = []; for (let r = 1; r <= Math.max(...vs); r++) { const u = vs.filter(v => v < r).length, o = vs.filter(v => v >= r).length; if (u >= lo && o >= 2 && vs.includes(r)) L.push(r); } return L; };
// measurements: round limits with a clear gap to the nearest value
const NICE = []; for (let e = -1; e <= 8; e++) for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8]) NICE.push(+(m * 10 ** e).toPrecision(3));
const niceLines = (vs, lo, gap = 0.01, max = 12) => { const L = NICE.filter(r => { const u = vs.filter(v => v < r).length, o = vs.filter(v => v >= r).length; return u >= lo && o >= 2 && !vs.some(v => Math.abs(v - r) < Math.abs(r) * gap); });
  if (L.length <= max) return L; const out = []; for (let i = 0; i < max; i++) out.push(L[Math.round(i * (L.length - 1) / (max - 1))]); return [...new Set(out)]; };

const T = [], IDS = { geo: [], country: [], all: [] };
const J = JSON.stringify;
function tpl(kind, o, flags = {}) {
  const parts = Object.entries(o).map(([k, v]) => (typeof v === 'string' && v.startsWith('@')) ? `${k}: ${v.slice(1)}` : `${k}: ${J(v)}`);
  T.push(`    ${kind}({ ${parts.join(', ')} }),`);
  IDS.all.push(o.id); if (flags.geo) IDS.geo.push(o.id); if (flags.country) IDS.country.push(o.id);
}
const yq = (o, lo, f) => { const L = o.redlines || yearLines(VALS[o.ds], lo); if (L.length < 2) { console.log('SKIP', o.id, L); return; } tpl('yearQ', { known: 0, w: 0.8, scale: 8, min: lo, ...o, redlines: L }, f); };
const nq = (o, L, f) => { if (L.length < 2) { console.log('SKIP', o.id, L); return; } tpl('numQ', { known: 0, w: 0.9, letters: false, better: 'More = closer', ...o, redlines: L }, f); };

// ---------- MUSIC: albums by band / by solo star ----------
const BANDS = new Set(['Oasis', 'Red Hot Chili Peppers', 'AC/DC', 'Bon Jovi', 'Green Day', 'Foo Fighters', 'Arctic Monkeys', 'Imagine Dragons', 'Maroon 5', 'One Direction', 'Muse', 'Radiohead', "Guns N' Roses"]);
const slug = s => norm(s).replace(/ /g, '');
{ const rows = [];
  for (const [artist, list] of Object.entries(W.disc2)) {
    list.forEach(([t, y, a]) => rows.push({ name: t, al: [...al(a), t.replace(/^The /, '')], v: y, sl: 20, note: artist }));
    const L = yearLines(list.map(x => x[1]), 3); if (L.length < 2) { console.log('SKIP disc', artist); continue; }
    tpl('yearQ', { id: 'disc_' + slug(artist), ds: 'discog2', group: 'music', topic: BANDS.has(artist) ? 'bands' : 'popstars', title: artist, icon: 'music', color: '#f48fb1', noun: 'album', variants: [[artist + ' studio album', artist]], lead: (/^[AEIOU]/.test(artist) ? 'an ' : 'a ') + artist + ' studio album', verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: L });
  }
  out('discog2', rows); }
// ---------- MOVIES: film series ----------
const FTOP = { 'Rocky and Creed': 'action-sequels', 'Indiana Jones': 'action-sequels', 'Terminator': 'action-sequels', 'Transformers': 'action-sequels', 'John Wick': 'action-sequels', 'The Matrix': 'action-sequels',
  'Middle-earth': 'sagas', 'The Hunger Games': 'sagas', 'Twilight': 'sagas', 'Despicable Me and Minions': 'animation-sequels', 'Ice Age': 'animation-sequels', 'Madagascar': 'animation-sequels', 'Kung Fu Panda': 'animation-sequels', 'Toy Story': 'pixar', 'Spider-Man': 'mcu' };
const FLEAD = { 'Rocky and Creed': 'a Rocky or Creed movie', 'Middle-earth': 'a Lord of the Rings or Hobbit movie', 'Despicable Me and Minions': 'a Despicable Me or Minions movie', 'Toy Story': 'a Toy Story movie (Lightyear counts)', 'Spider-Man': 'a Spider-Man movie (live-action or Spider-Verse)', 'The Matrix': 'a Matrix movie', 'The Hunger Games': 'a Hunger Games movie', 'Indiana Jones': 'an Indiana Jones movie', 'Ice Age': 'an Ice Age movie' };
{ const rows = [];
  for (const [series, list] of Object.entries(W.films2)) {
    list.forEach(([t, y, a]) => rows.push({ name: t, al: al(a), v: y, sl: 60, note: series }));
    const L = yearLines(list.map(x => x[1]), 2); if (L.length < 2) { console.log('SKIP film', series); continue; }
    tpl('yearQ', { id: 'film_' + slug(series), ds: 'serfilms2', group: 'movies', topic: FTOP[series], title: series, icon: 'film', color: '#ffd180', noun: 'movie', variants: [[series + ' movie', series]], lead: FLEAD[series] || 'a ' + series + ' movie', verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 0, w: 0.5, redlines: L });
  }
  out('serfilms2', rows); }


// team nicknames: "Los Angeles Lakers" → "Lakers"; extra old names
const OLD = { 'Washington Wizards': 'Washington Bullets', 'Oklahoma City Thunder': 'Seattle SuperSonics|SuperSonics|Sonics', 'Brooklyn Nets': 'New Jersey Nets', 'Washington Commanders': 'Washington Redskins|Redskins|Washington Football Team', 'Las Vegas Raiders': 'Oakland Raiders|Los Angeles Raiders', 'Los Angeles Rams': 'St. Louis Rams', 'Los Angeles Chargers': 'San Diego Chargers', 'Indianapolis Colts': 'Baltimore Colts', 'Tennessee Titans': 'Houston Oilers', 'Athletics': "Oakland Athletics|Oakland A's|A's|Philadelphia Athletics", 'Cleveland Guardians': 'Cleveland Indians|Indians', 'Utah Mammoth': 'Utah Hockey Club', 'Philadelphia 76ers': 'Sixers', 'Tampa Bay Rays': 'Tampa Bay Devil Rays' };
const teams = list => { const suf = n => { const w = n.split(' '); const o = []; for (let i = 1; i < w.length; i++) o.push(w.slice(i).join(' ')); return o; };
  const cnt = {}; list.forEach(([n]) => suf(n).forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }));
  return list.map(([n, v]) => [n, v, [...suf(n).filter(x => cnt[x] === 1 && !/^(City|Bay|York|Angeles|Louis|Jersey|Orleans|Diego|Francisco|State)\b/.test(x)), ...(OLD[n] ? OLD[n].split('|') : [])].join('|')]); };

// people: a unique surname also counts ("Senna", "Bolt")
const people = list => { const last = n => n.replace(/ (Jr\.|Sr\.)$/, '').split(' ').pop(); const c = {}; list.forEach(([n]) => { c[last(n)] = (c[last(n)] || 0) + 1; });
  return list.map(([n, v, a]) => [n, v, [a, c[last(n)] === 1 && last(n).length > 2 ? last(n) : ''].filter(Boolean).join('|')]); };
// ---------- SPORTS ----------
const cntNote = (w1, w) => v => v + ' ' + (v === 1 ? w1 : w);
simple('nbat', teams(W.nba), cntNote('NBA title', 'NBA titles'));
nq({ id: 'nbat', ds: 'nbat', group: 'sports', topic: 'us-sports', title: 'NBA Champions', icon: 'trophy', color: '#ff8a65', fmt: 'titles', noun: 'team', lead: 'an NBA team', how: 'with fewer than {R}', howA: 'with fewer titles than the {A} ({R})', note: 'NBA championships, whole franchise history; never won counts as 0', min: 6,
  anchors: "@() => anchorsFrom('nbat', ['Chicago Bulls', 'Golden State Warriors', 'San Antonio Spurs'], geoV)" }, countLines(VALS.nbat, 6));
simple('nflsb', teams(W.nfl), cntNote('Super Bowl win', 'Super Bowl wins'));
nq({ id: 'nflsb', ds: 'nflsb', group: 'sports', topic: 'us-sports', title: 'Super Bowl Winners', icon: 'trophy', color: '#a1887f', fmt: 'sbw', noun: 'team', lead: 'an NFL team', how: 'with fewer than {R}', howA: 'with fewer Super Bowl wins than the {A} ({R})', note: 'Super Bowls won; never won counts as 0', min: 8 }, countLines(VALS.nflsb, 8));
simple('f1dc', people(W.f1dc), cntNote("drivers' title", "drivers' titles"), n => ['Michael Schumacher', 'Lewis Hamilton', 'Ayrton Senna', 'Max Verstappen', 'Alain Prost', 'Niki Lauda', 'Sebastian Vettel', 'Fernando Alonso'].includes(n) ? 200 : 80);
nq({ id: 'f1dc', ds: 'f1dc', group: 'sports', topic: 'f1', title: 'F1 World Champions', icon: 'flag', color: '#ef5350', fmt: 'wtitles', noun: 'driver', lead: 'a Formula 1 world champion', how: 'with fewer than {R}', howA: 'with fewer titles than {A} ({R})', note: "Drivers' world championships", min: 8,
  anchors: "@() => anchorsFrom('f1dc', ['Ayrton Senna', 'Alain Prost', 'Juan Manuel Fangio'], geoV)" }, countLines(VALS.f1dc, 8));
simple('f1cc', W.f1cc, cntNote("constructors' title", "constructors' titles"));
nq({ id: 'f1cc', ds: 'f1cc', group: 'sports', topic: 'f1', title: 'F1 Constructors', icon: 'flag', color: '#e57373', fmt: 'titles', noun: 'team', lead: "a Formula 1 team that has won the constructors' title", how: 'but fewer than {R}', howA: 'but fewer times than {A} ({R})', note: "Constructors' championships (since 1958)", min: 5,
  anchors: "@() => anchorsFrom('f1cc', ['Red Bull', 'Lotus', 'Williams'], geoV)" }, countLines(VALS.f1cc, 5));
simple('oly5', people(W.oly), cntNote('gold medal', 'gold medals'), n => ['Michael Phelps', 'Usain Bolt', 'Carl Lewis', 'Simone Biles', 'Katie Ledecky', 'Mark Spitz', 'Nadia Comăneci', 'Ian Thorpe', 'Chris Hoy', 'Bradley Wiggins', 'Teddy Riner', 'Paavo Nurmi', 'Ryan Lochte', 'Larisa Latynina', 'Marit Bjørgen', 'Ole Einar Bjørndalen', 'Steve Redgrave', 'Allyson Felix', 'Johnny Weissmuller', 'Martin Fourcade', 'Ireen Wüst', 'Eric Heiden', 'Viktor Ahn', 'Missy Franklin', 'Caeleb Dressel', 'Emma McKeon', 'Birgit Fischer', 'Jenny Thompson', 'Matt Biondi', 'Bjørn Dæhlie', 'Johannes Høsflot Klæbo', 'Ma Long', 'Sue Bird', 'Diana Taurasi', 'Jason Kenny', 'Laura Kenny', 'Elaine Thompson-Herah', 'Hubert Van Innis'].includes(n) ? 200 : 40);
nq({ id: 'oly5', ds: 'oly5', group: 'sports', topic: 'olympics', title: 'Olympic Legends', icon: 'trophy', color: '#ffd54f', fmt: 'golds', noun: 'athlete', lead: 'an Olympian with 5 or more gold medals', how: 'but fewer than {R}', howA: 'but fewer than {A} ({R})', note: 'Olympic gold medals, Summer and Winter Games', min: 8, known: 4,
  anchors: "@() => anchorsFrom('oly5', ['Usain Bolt', 'Carl Lewis', 'Mark Spitz', 'Simone Biles'], geoV)" }, countLines(VALS.oly5, 8).filter(r => r >= 6));
simple('davis', W.davis.map(([n, v]) => [n, v, { 'Australia': 'Australasia', 'Great Britain': 'United Kingdom|British Isles|UK|England', 'Czech Republic': 'Czechoslovakia|Czechia', 'Germany': 'West Germany', 'Russia': 'RTF' }[n]]), cntNote('Davis Cup title', 'Davis Cup titles'));
nq({ id: 'davis', ds: 'davis', group: 'sports', topic: 'tennis', title: 'Davis Cup', icon: 'trophy', color: '#dce775', fmt: 'titles', noun: 'country', lead: 'a Davis Cup-winning country', how: 'with fewer than {R}', howA: 'with fewer titles than {A} ({R})', note: "Davis Cup titles (men's team tennis); earlier names such as Australasia and Czechoslovakia count", min: 5 }, countLines(VALS.davis, 5));
simple('darts', people(W.darts), cntNote('world title', 'world titles'));
simple('snooker', people(W.snook), cntNote('world title', 'world titles'));
nq({ id: 'darts', ds: 'darts', group: 'sports', topic: 'darts-snooker', title: 'Darts World Champions', icon: 'trophy', color: '#4db6ac', fmt: 'titles', noun: 'player', lead: 'a PDC world darts champion', how: 'with fewer than {R}', howA: 'with fewer titles than {A} ({R})', note: 'PDC World Darts Championship titles (since 1994)', min: 5 }, countLines(VALS.darts, 5));
nq({ id: 'snooker', ds: 'snooker', group: 'sports', topic: 'darts-snooker', title: 'Snooker World Champions', icon: 'trophy', color: '#66bb6a', fmt: 'titles', noun: 'player', lead: 'a world snooker champion', how: 'with fewer than {R}', howA: 'with fewer titles than {A} ({R})', note: 'World Snooker Championship titles, 1927 to today', min: 8,
  anchors: "@() => anchorsFrom('snooker', ['Steve Davis', 'John Higgins', 'Mark Selby'], geoV)" }, countLines(VALS.snooker, 8));
// football leagues
const LG = [['laliga', W.laliga, 'La Liga', 'a La Liga champion club', 'Spanish league titles', { 'Atlético Madrid': 'Atletico Madrid|Atlético de Madrid', 'Athletic Bilbao': 'Athletic Club', 'Barcelona': 'FC Barcelona|Barca', 'Deportivo La Coruña': 'Deportivo', 'Sevilla': 'Sevilla FC|Seville' }],
  ['seriea', W.seriea, 'Serie A', 'an Italian champion club', 'Italian league titles (Serie A and earlier)', { 'Internazionale': 'Inter Milan|Inter', 'Milan': 'AC Milan', 'Roma': 'AS Roma', 'Napoli': 'SSC Napoli', 'Hellas Verona': 'Verona' }],
  ['bund', W.bund, 'German Champions', 'a German champion club', 'German championships, including those before the Bundesliga', { 'Bayern Munich': 'Bayern|FC Bayern|Bayern München', '1. FC Nürnberg': 'Nürnberg|Nuremberg', 'Borussia Dortmund': 'Dortmund|BVB', 'Schalke 04': 'Schalke', 'Hamburger SV': 'Hamburg|HSV', 'VfB Stuttgart': 'Stuttgart', 'Borussia Mönchengladbach': 'Gladbach|Mönchengladbach', 'Werder Bremen': 'Bremen', '1. FC Kaiserslautern': 'Kaiserslautern', '1. FC Köln': 'Köln|Cologne|FC Köln', 'Bayer Leverkusen': 'Leverkusen', 'VfL Wolfsburg': 'Wolfsburg', 'Eintracht Frankfurt': 'Frankfurt', 'Hertha BSC': 'Hertha Berlin|Hertha', '1860 Munich': 'TSV 1860', 'Fortuna Düsseldorf': 'Düsseldorf', 'Eintracht Braunschweig': 'Braunschweig', 'Hannover 96': 'Hannover', 'Greuther Fürth': 'SpVgg Fürth|Fürth' }],
  ['belch', W.bel, 'Belgian Champions', 'a Belgian champion club', 'Belgian league titles', { 'Anderlecht': 'RSC Anderlecht', 'Club Brugge': 'Club Bruges|Bruges', 'Union Saint-Gilloise': 'Union SG|Union', 'Standard Liège': 'Standard|Standard Luik', 'Antwerp': 'Royal Antwerp|Antwerp FC', 'Genk': 'KRC Genk|Racing Genk', 'Gent': 'KAA Gent|Ghent', 'Cercle Brugge': 'Cercle', 'Lierse': 'Lierse SK|Lier', 'KV Mechelen': 'Mechelen', 'Beveren': 'KSK Beveren', 'Beerschot': 'Beerschot VAC' }]];
for (const [id, list, title, lead, note, A] of LG) {
  simple(id, list.map(([n, v]) => [n, v, A[n]]), cntNote('title', 'titles'), n => list[0][0] === n ? 200 : 60);
  nq({ id, ds: id, group: 'football', topic: 'league-titles', title, icon: 'trophy', color: '#90caf9', fmt: 'titles', noun: 'club', lead, how: 'with fewer than {R}', howA: 'with fewer titles than {A} ({R})', note, min: 5 }, countLines(VALS[id], 5));
}

// ---------- MUSIC / BOOKS / GAMES / TECH / HISTORY / CULTURE (years) ----------
simple('escdeb', W.escdebut.map(([n, v]) => [n, v, { 'Czech Republic': 'Czechia', 'North Macedonia': 'Macedonia', 'Turkey': 'Türkiye' }[n]]), v => 'First took part in ' + v, () => 200);
yq({ id: 'escdeb', ds: 'escdeb', group: 'music', topic: 'eurovision', title: 'Eurovision Debuts', icon: 'music', color: '#ce93d8', noun: 'country', lead: 'a Eurovision country', verb: 'that first took part before', verbFull: 'that first took part before', note: 'Year of its first Eurovision Song Contest entry; past countries like Yugoslavia count', known: 4 }, 8);
simple('bna', W.bna, v => 'Best New Artist ' + v);
yq({ id: 'bna', ds: 'bna', group: 'music', topic: 'grammy', title: 'Best New Artist', icon: 'music', color: '#ffab91', noun: 'artist', lead: 'a Grammy winner for Best New Artist', verb: 'who won before', verbFull: 'who won before', note: 'Year of the Grammy ceremony', scale: 12,
  redlines: [1980, 1985, 1990, 1995, 2000, 2003, 2006, 2009, 2012, 2015, 2018, 2020, 2022, 2024] }, 8);
const BK = [['asterix', W.asterix, 'Asterix', 'an Asterix album', 'Year of the original French album', 'comics'], ['tintin', W.tintin, 'Tintin', 'a Tintin album', 'Year of the first album edition', 'comics'],
  ['dahl', W.dahl, 'Roald Dahl', "a Roald Dahl children's book", 'Year first published', 'novels'], ['hpbooks', W.hp, 'Harry Potter Books', 'a Harry Potter book', 'Year first published', 'novels']];
for (const [id, list, title, lead, note, topic] of BK) { simple(id, list, v => 'Published ' + v); yq({ id, ds: id, group: 'books', topic, title, icon: 'book', color: '#bcaaa4', noun: 'book', lead, verb: 'published before', verbFull: 'published before', note }, id === 'hpbooks' ? 2 : 5); }
const GM = [['mkart', W.mk, 'Mario Kart', 'a Mario Kart game', 'Year of first release'], ['gta', W.gta, 'Grand Theft Auto', 'a Grand Theft Auto game', 'Main series and spin-offs, year of first release'],
  ['zelda', W.zelda, 'The Legend of Zelda', 'a Legend of Zelda game', 'Main series, year of first release (Japan)'], ['pkmngames', W.pkmn, 'Pokémon Games', 'a main-series Pokémon game', 'Year of first release (Japan); paired versions count as one game']];
for (const [id, list, title, lead, note] of GM) { simple(id, list, v => 'Released ' + v); yq({ id, ds: id, group: 'games', topic: id === 'pkmngames' ? 'pokemon' : 'game-series', title, icon: 'game', color: '#ffee58', noun: 'game', lead, verb: 'released before', verbFull: 'released before', note }, 4); }
simple('iphone', W.iphone, v => 'Released ' + v);
yq({ id: 'iphone', ds: 'iphone', group: 'internet', topic: 'gadgets', title: 'iPhone Models', icon: 'star', color: '#b0bec5', noun: 'iPhone', lead: 'an iPhone model', verb: 'released before', verbFull: 'released before', note: 'Year it went on sale; Plus, Max and mini sizes count with their main model' }, 6);
simple('windows', W.windows, v => 'Released ' + v);
yq({ id: 'windows', ds: 'windows', group: 'internet', topic: 'gadgets', title: 'Windows Versions', icon: 'star', color: '#81d4fa', noun: 'version', lead: 'a version of Microsoft Windows', verb: 'released before', verbFull: 'released before', note: 'Desktop versions, year of release' }, 4);
const LD = [['popes', W.popes, 'Popes', 'a pope since 1900', 'who was elected before', 'Year he was elected pope'], ['frpres', W.frpres, 'French Presidents', "a president of France's Fifth Republic", 'who took office before', 'Year first in office (acting presidents not included)'],
  ['dechanc', W.dechanc, 'German Chancellors', 'a German chancellor since 1949', 'who took office before', 'Year first in office'], ['unsg', W.unsg, 'UN Secretaries-General', 'a UN Secretary-General', 'who took office before', 'Year first in office']];
for (const [id, list, title, lead, verb, note] of LD) { simple(id, list, v => 'From ' + v, () => 200); yq({ id, ds: id, group: 'history', topic: 'leaders', title, icon: 'seal', color: '#ffd54f', noun: 'leader', lead, verb, verbFull: verb, note, scale: 15 }, 2); }
simple('ukmon', W.ukmon.map(([n, v, a]) => [n, v, [a, n.replace(/ VIII$/, ' 8').replace(/ VII$/, ' 7').replace(/ VI$/, ' 6').replace(/ IV$/, ' 4').replace(/ V$/, ' 5').replace(/ III$/, ' 3').replace(/ II$/, ' 2').replace(/ I$/, ' 1'), (/^(Lady Jane Grey|Mary I|Elizabeth I|Mary II|Anne|Victoria|Elizabeth II)$/.test(n) ? 'Queen ' : 'King ') + n].filter(Boolean).join('|')]), v => 'Came to the throne in ' + v, () => 150);
yq({ id: 'ukmon', ds: 'ukmon', group: 'history', topic: 'royals', title: 'English & British Monarchs', icon: 'seal', color: '#ffd54f', noun: 'monarch', lead: 'an English or British monarch since 1066', verb: 'who came to the throne before', verbFull: 'who came to the throne before', note: 'Year of becoming monarch (Charles II from the Restoration, 1660)', scale: 40,
  redlines: [1200, 1300, 1400, 1450, 1500, 1550, 1600, 1650, 1700, 1750, 1800, 1850, 1900] }, 6);
simple('spacec', W.space.map(([n, v]) => [n, v, { 'Soviet Union': 'USSR|Russia', 'Germany': 'East Germany|West Germany', 'Czechoslovakia': 'Czech Republic|Czechia', 'United States': 'USA|US', 'United Kingdom': 'UK|Britain' }[n]]), v => 'First astronaut flew in ' + v, () => 200);
yq({ id: 'spacec', ds: 'spacec', group: 'science', topic: 'space', title: 'Astronaut Nations', icon: 'flask', color: '#9fa8da', noun: 'country', lead: 'a country', verb: 'whose first astronaut flew before', verbFull: 'whose first astronaut flew before', note: 'Year the first citizen of that country went to space (Soviet Union and Germany count as one country each)', scale: 10, known: 4 }, 6);
simple('disneyp', W.disney, v => 'Opened ' + v);
yq({ id: 'disneyp', ds: 'disneyp', group: 'culture', topic: 'themeparks', title: 'Disney Parks', icon: 'star', color: '#f48fb1', noun: 'park', lead: 'a Disney theme park', verb: 'that opened before', verbFull: 'that opened before', note: 'The 12 Disney theme parks (not water parks), opening year', scale: 10 }, 3);

// ---------- GEOGRAPHY ----------
countries('fert', W.fert, v => v + ' children per woman');
nq({ id: 'fert', ds: 'fert', group: 'world', topic: 'c-births', title: 'Birth Rates', icon: 'globe', color: '#f8bbd0', fmt: 'kids', noun: 'country', lead: 'a country', how: 'where women have fewer than {R} on average', howA: 'with a lower birth rate than {A} ({R})', note: 'Children per woman (UN estimate)', min: 8, known: 4, regions: true, margin: '@() => 0.005',
  anchors: "@() => anchorsFrom('fert', ['Belgium', 'France', 'India', 'Nigeria', 'Japan', 'United States'], geoV, theC)" }, [1.2, 1.25, 1.3, 1.4, 1.5, 1.6, 1.75, 1.8, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 4.5, 5].filter(r => !VALS.fert.some(v => Math.abs(v - r) < 0.0049)));
countries('coast', W.coast, v => nf(v) + ' km of coastline');
nq({ id: 'coast', ds: 'coast', group: 'world', topic: 'c-coast', title: 'Coastlines', icon: 'globe', color: '#4fc3f7', fmt: 'len', noun: 'country', lead: 'a country by the sea', how: 'with a coastline shorter than {R}', howA: 'with a shorter coastline than {A} ({R})', note: 'Length of coastline (CIA World Factbook); landlocked countries are not on the list', min: 8, known: 4, regions: true, margin: '@(R) => R * 0.01',
  anchors: "@() => anchorsFrom('coast', ['Belgium', 'Netherlands', 'France', 'Italy', 'Greece', 'Norway'], geoV, theC)" }, niceLines(VALS.coast, 8, 0.01));
countries('temp', W.temp, v => v + ' °C on average');
nq({ id: 'ctemp', ds: 'temp', group: 'world', topic: 'c-climate', title: 'Hot & Cold Countries', icon: 'globe', color: '#ffb74d', fmt: 'c', noun: 'country', lead: 'a country', how: 'with an average yearly temperature below {R}', howA: 'that is colder on average than {A} ({R})', note: 'Average yearly temperature across the whole country (1991–2020)', min: 8, known: 4, regions: true, margin: '@() => 0.05',
  anchors: "@() => anchorsFrom('temp', ['Belgium', 'Spain', 'Sweden', 'Egypt', 'Brazil'], geoV, theC)" }, [5, 7, 8, 10, 11, 12, 15, 23, 25, 27]);
countries('rain', W.rain, v => nf(v) + ' mm a year');
nq({ id: 'rain', ds: 'rain', group: 'world', topic: 'c-climate', title: 'Wet & Dry Countries', icon: 'globe', color: '#64b5f6', fmt: 'mm', noun: 'country', lead: 'a country', how: 'that gets less than {R} of rain a year', howA: 'that gets less rain than {A} ({R})', note: 'Average yearly precipitation (World Bank)', min: 8, known: 4, regions: true, margin: '@(R) => R * 0.005',
  anchors: "@() => anchorsFrom('rain', ['Belgium', 'United Kingdom', 'Spain', 'Australia', 'Brazil'], geoV, theC)" }, niceLines(VALS.rain, 8, 0.005));
countries('gdp', W.gdp, v => '$' + nf(Math.round(v / 1000)) + ' billion');
nq({ id: 'gdp', ds: 'gdp', group: 'world', topic: 'c-gdp', title: 'Economies', icon: 'globe', color: '#a5d6a7', fmt: 'usdt', noun: 'country', lead: 'a country', how: 'with a GDP below {R}', howA: 'with a smaller economy than {A} ({R})', note: 'Nominal GDP in US dollars (IMF estimate for 2026)', min: 8, known: 4, regions: true, margin: '@(R) => R * 0.01',
  anchors: "@() => anchorsFrom('gdp', ['Belgium', 'Netherlands', 'Switzerland', 'Spain', 'Canada', 'Germany'], geoV, theC)" }, [10000, 25000, 50000, 100000, 200000, 300000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 4000000]);
countries('euroz', W.euroz, v => 'Euro since ' + v);
yq({ id: 'euroz', ds: 'euroz', group: 'world', topic: 'eu', title: 'Eurozone', icon: 'globe', color: '#64b5f6', noun: 'country', lead: 'a country', verb: 'that adopted the euro before', verbFull: 'that adopted the euro before', qualNote: 'Eurozone members only', note: 'Year it joined the eurozone (1999 for the founders, cash came in 2002)', known: 4, w: 1 }, 5, { geo: 1, country: 1 });
countries('schengen', W.schengen, v => 'Schengen since ' + v);
yq({ id: 'schengen', ds: 'schengen', group: 'world', topic: 'eu', title: 'Schengen Area', icon: 'globe', color: '#4dd0e1', noun: 'country', lead: 'a country', verb: 'that joined the Schengen Area before', verbFull: 'that joined the Schengen Area before', qualNote: 'Schengen members only', note: 'Year passport-free travel first applied there', known: 4, w: 1 }, 5, { geo: 1, country: 1 });
for (const id of ['fert', 'coast', 'ctemp', 'rain', 'gdp']) { IDS.geo.push(id); IDS.country.push(id); }
// regions of countries
{ const rows = []; const RG = { 'German state': ['destates', 'German States'], 'Canadian province or territory': ['caprov', 'Canadian Provinces'], 'Australian state or territory': ['austates', 'Australian States'], 'Belgian province': ['beprov', 'Belgian Provinces'] };
  for (const [kind, list] of Object.entries(W.regions)) {
    list.forEach(([n, v, a]) => rows.push({ name: n, al: al(a), v, sl: 100, note: kind }));
    const vs = list.map(x => x[1]), [id, title] = RG[kind];
    nq({ id, ds: 'regpop', group: 'world', topic: 'regions', title, icon: 'globe', color: '#c5e1a5', fmt: 'cpop', noun: kind, variants: [[kind, kind]], lead: (/^[AEIOU]/.test(kind) ? 'an ' : 'a ') + kind, how: 'with fewer than {R} people', howA: 'with fewer people than {A} ({R})', note: 'Population (latest official count)', better: 'More = closer', min: 3, margin: '@(R) => R * 0.01' }, niceLines(vs, 3, 0.01, 8), { geo: 1 });
  }
  out('regpop', rows); }
simple('usev', W.ev.map(([n, v]) => [n, v]), v => v + ' electoral votes', () => 100);
nq({ id: 'usev', ds: 'usev', group: 'us', topic: 'us-politics', title: 'Electoral Votes', icon: 'star', color: '#ffab91', fmt: 'ev', noun: 'US state', lead: 'a US state', how: 'with fewer than {R}', howA: 'with fewer electoral votes than {A} ({R})', note: 'Electoral College votes for the 2024 and 2028 elections (Washington, D.C. not included)', min: 8 }, countLines(VALS.usev, 8), { geo: 1 });
simple('e8', W.e8, v => 'First climbed in ' + v, () => 100);
yq({ id: 'e8', ds: 'e8', group: 'nature', topic: 'mountains', title: 'Eight-Thousanders', icon: 'globe', color: '#b0bec5', noun: 'mountain', lead: 'one of the 14 mountains over 8,000 m', verb: 'that was first climbed before', verbFull: 'that was first climbed before', note: 'Year of the first ascent to the summit', scale: 3 }, 3, { geo: 1 });


// ---------- extra specific questions for thin sub-themes ----------
simple('mlbws', teams(W.mlb), cntNote('World Series title', 'World Series titles'));
nq({ id: 'mlbws', ds: 'mlbws', group: 'sports', topic: 'us-sports', title: 'World Series Champions', icon: 'trophy', color: '#90a4ae', fmt: 'titles', noun: 'team', lead: 'a Major League Baseball team', how: 'with fewer than {R} World Series titles', howA: 'with fewer World Series titles than the {A} ({R})', note: 'World Series won, whole franchise history; never won counts as 0', min: 8 }, countLines(VALS.mlbws, 8));
simple('nhlsc', teams(W.nhl), cntNote('Stanley Cup', 'Stanley Cups'));
nq({ id: 'nhlsc', ds: 'nhlsc', group: 'sports', topic: 'us-sports', title: 'Stanley Cup Champions', icon: 'trophy', color: '#80cbc4', fmt: 'cups', noun: 'team', lead: 'an NHL team', how: 'with fewer than {R}', howA: 'with fewer Stanley Cups than the {A} ({R})', note: 'Stanley Cups won (current NHL teams); never won counts as 0', min: 8 }, countLines(VALS.nhlsc, 8));
simple('tdfr', people(W.tdr), cntNote('Tour win', 'Tour wins'), () => 150);
nq({ id: 'tdfr', ds: 'tdfr', group: 'sports', topic: 'cycling', title: 'Tour de France Legends', icon: 'trophy', color: '#fff176', fmt: 'wins2', noun: 'cyclist', lead: 'a cyclist with two or more Tour de France wins', how: 'but fewer than {R} in total', howA: 'but fewer than {A} ({R})', note: 'Overall Tour de France wins (yellow jersey at the finish)', min: 6 }, countLines(VALS.tdfr, 6));
simple('tdfc', W.tdc.map(([n, v]) => [n, v, { 'United Kingdom': 'Great Britain|UK|Britain', 'United States': 'USA|US' }[n]]), cntNote('Tour win', 'Tour wins'), () => 200);
nq({ id: 'tdfc', ds: 'tdfc', group: 'sports', topic: 'cycling', title: 'Tour de France Nations', icon: 'trophy', color: '#ffee58', fmt: 'wins2', noun: 'country', lead: 'a country with Tour de France winners', how: 'but fewer than {R} in total', howA: 'but fewer wins than {A} ({R})', note: 'Overall Tour de France wins by riders from that country', min: 5 }, countLines(VALS.tdfc, 5));
simple('emmyc', W.emmyc, v => 'First won in ' + v, () => 150);
yq({ id: 'emmyc', ds: 'emmyc', group: 'tv', topic: 'emmy', title: 'Emmy Comedies', icon: 'star', color: '#ce93d8', noun: 'show', lead: 'a TV show that has won the Emmy for Outstanding Comedy Series', verb: 'for the first time before', verbFull: 'for the first time before', note: 'Year of its first win (winners since 1971)', scale: 8, known: 0 }, 6);
simple('trek', W.trek, v => 'Premiered ' + v);
yq({ id: 'trek', ds: 'trek', group: 'tv', topic: 'scifi-tv', title: 'Star Trek', icon: 'rocket', color: '#90caf9', noun: 'series', lead: 'a Star Trek TV series', verb: 'that premiered before', verbFull: 'that premiered before', note: 'Year of the first episode (TV series only, not the movies)' }, 3);
simple('brown', W.brown, v => 'Published ' + v);
yq({ id: 'brown', ds: 'brown', group: 'books', topic: 'novels', title: 'Dan Brown', icon: 'book', color: '#bcaaa4', noun: 'novel', lead: 'a Dan Brown novel', verb: 'published before', verbFull: 'published before', note: 'Year first published' }, 2);
simple('nlmon', W.nlmon, v => 'From ' + v, () => 150);
yq({ id: 'nlmon', ds: 'nlmon', group: 'history', topic: 'royals', title: 'Dutch Monarchs', icon: 'seal', color: '#ffb74d', noun: 'monarch', lead: 'a king or queen of the Netherlands', verb: 'who came to the throne before', verbFull: 'who came to the throne before', note: 'Year of becoming monarch (since the kingdom began in 1815)', scale: 20 }, 2);
simple('moons2', W.moons, v => nf(v) + ' km across', () => 100);
nq({ id: 'moons', ds: 'moons2', group: 'science', topic: 'space', title: 'Big Moons', icon: 'rocket', color: '#b39ddb', fmt: 'len', noun: 'moon', lead: 'a moon in the Solar System at least 1,000 km across', how: 'but smaller than {R}', howA: 'but smaller than {A} ({R})', note: 'Mean diameter (NASA)', min: 4, margin: '@(R) => R * 0.01' }, niceLines(VALS.moons2, 4, 0.01));


// ---------- more geography side branches ----------
countries('elev', W.elev, v => 'Average elevation ' + nf(v) + ' m');
nq({ id: 'celev', ds: 'elev', group: 'world', topic: 'c-elev', title: 'Flat & Mountainous Countries', icon: 'peak', color: '#a1887f', fmt: 'm', noun: 'country', lead: 'a country', how: 'with an average elevation below {R}', howA: 'that lies lower on average than {A} ({R})', note: 'Average height of the land above sea level', min: 8, known: 4, regions: true, margin: '@(R) => R * 0.01',
  anchors: "@() => anchorsFrom('elev', ['Belgium', 'Switzerland', 'Spain', 'Netherlands', 'Nepal'], geoV, theC)" }, [100, 150, 200, 250, 350, 450, 550, 700, 800, 900, 1200, 1500, 2000].filter(r => !VALS.elev.some(v => Math.abs(v - r) < r * 0.01)), { geo: 1, country: 1 });
countries('forest', W.forest, v => v + '% forest');
nq({ id: 'forest', ds: 'forest', group: 'world', topic: 'c-forest', title: 'Forest Countries', icon: 'globe', color: '#81c784', fmt: 'pct', noun: 'country', lead: 'a country', how: 'with less than {R} of its land covered by forest', howA: 'with less forest than {A} ({R})', note: 'Share of land area that is forest (FAO, 2020)', min: 8, known: 4, regions: true, margin: '@() => 0.05',
  anchors: "@() => anchorsFrom('forest', ['Belgium', 'Finland', 'Brazil', 'Germany', 'Japan'], geoV, theC)" }, [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90].filter(r => !VALS.forest.some(v => Math.abs(v - r) < 0.05)), { geo: 1, country: 1 });
countries('hdi', W.hdi, v => 'HDI ' + v);
nq({ id: 'hdi', ds: 'hdi', group: 'world', topic: 'c-hdi', title: 'Human Development', icon: 'globe', color: '#9575cd', fmt: 'hdi', noun: 'country', lead: 'a country', how: 'with a Human Development Index below {R}', howA: 'with a lower Human Development Index than {A} ({R})', note: 'UN Human Development Index (health, schooling and income, 0 to 1)', min: 8, known: 4, regions: true, margin: '@() => 0.0005',
  anchors: "@() => anchorsFrom('hdi', ['Belgium', 'France', 'Brazil', 'India', 'China', 'Japan'], geoV, theC)" }, [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.925, 0.95].filter(r => !VALS.hdi.some(v => Math.abs(v - r) < 0.0005)), { geo: 1, country: 1 });
simple('ushigh', W.ushigh.map(([n, v, p]) => [n, v]), (v, n) => 'Highest point ' + nf(v) + ' m (' + W.ushigh.find(x => x[0] === n)[2] + ')', () => 100);
nq({ id: 'ushigh', ds: 'ushigh', group: 'us', topic: 'us-heights', title: 'State High Points', icon: 'peak', color: '#bcaaa4', fmt: 'm', noun: 'US state', lead: 'a US state', how: 'whose highest point is lower than {R}', howA: 'whose highest point is lower than in {A} ({R})', note: 'Height of the highest natural point in the state', min: 8, margin: '@(R) => R * 0.01' }, niceLines(VALS.ushigh, 8, 0.01), { geo: 1 });

fs.writeFileSync('/home/claude/build/wave5.gen.js', T.join('\n') + '\n');
fs.writeFileSync('/home/claude/build/wave5.ids.json', JSON.stringify({ ...IDS, files: Object.keys(rep) }));
console.log(JSON.stringify({ rep, miss, templates: T.length }));
