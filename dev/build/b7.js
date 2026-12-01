// Builds the third wave of closed-set answer lists (2026-12-01) from /home/claude/raw/redline-lists3.json
const fs = require('fs'), vm = require('vm');
const R = '/home/claude/redlinetrivia/';
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(R + 'js/data.js', 'utf8'), ctx); const D = ctx.RL_DATA;
const RAW = JSON.parse(fs.readFileSync('/home/claude/raw/redline-lists3.json', 'utf8')); const N = RAW.N, S = RAW.S;
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)|\*/g, '').replace(/^the /, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const C = D.COUNTRIES; const cIdx = new Map();
C.forEach((r, i) => { [r[0], ...(r[6] || '').split('|')].filter(Boolean).forEach(n => cIdx.set(norm(n), i)); });
const EXTRA = { 'dr congo': 'Democratic Republic of the Congo', 'congo': 'Republic of the Congo', 'congo dr': 'Democratic Republic of the Congo', 'congo rep': 'Republic of the Congo', 'czechia': 'Czech Republic', 'ivory coast': 'Ivory Coast', 'cote d ivoire': 'Ivory Coast', 'federated states of micronesia': 'Micronesia', 'timor leste': 'Timor-Leste', 'east timor': 'Timor-Leste', 'the gambia': 'Gambia', 'the bahamas': 'Bahamas', 'vatican city': 'Vatican City', 'holy see': 'Vatican City', 'north macedonia': 'North Macedonia', 'eswatini': 'Eswatini', 'swaziland': 'Eswatini', 'sao tome and principe': 'São Tomé and Príncipe', 'korea south': 'South Korea', 'republic of korea': 'South Korea', 'korea north': 'North Korea', 'turkiye': 'Turkey', 'cabo verde': 'Cape Verde', 'myanmar burma': 'Myanmar', 'burma': 'Myanmar', 'united states of america': 'United States', 'russian federation': 'Russia', 'viet nam': 'Vietnam', 'lao pdr': 'Laos', 'brunei darussalam': 'Brunei', 'great britain': 'United Kingdom', 'kyrgyz republic': 'Kyrgyzstan', 'slovak republic': 'Slovakia', 'micronesia fed sts': 'Micronesia', 'st lucia': 'Saint Lucia', 'st kitts and nevis': 'Saint Kitts and Nevis', 'st vincent and the grenadines': 'Saint Vincent and the Grenadines', 'egypt arab rep': 'Egypt', 'iran islamic rep': 'Iran', 'yemen rep': 'Yemen', 'venezuela rb': 'Venezuela', 'gambia the': 'Gambia', 'bahamas the': 'Bahamas', 'republic of ireland': 'Ireland', 'chinese taipei': 'Taiwan', 'state of palestine': 'Palestine', 'f s micronesia': 'Micronesia', 'micronesia federated states of': 'Micronesia', 'russia ussr': 'Russia' };
const findC = name => { const n = norm(name); if (cIdx.has(n)) return cIdx.get(n); if (n in EXTRA) { const t = EXTRA[n]; return t == null ? -1 : (cIdx.has(norm(t)) ? cIdx.get(norm(t)) : -1); } return -1; };
const SLv = (link, d = 10) => { const x = link && S[link.split('#')[0]]; return x ? x[1] : d; };
const ALS = link => { const x = link && S[link.split('#')[0]]; return x ? x[2] : []; };
const unpar = s => (s || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
const r2 = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
function out(file, rows) {
  const c = [], ci = new Map(); const seen = new Set();
  const r = rows.filter(x => { const k = norm(x.name); if (!k || seen.has(k)) return false; seen.add(k); return true; }).map(x => {
    let ni = -1; if (x.note) { if (!ci.has(x.note)) { ci.set(x.note, c.length); c.push(x.note); } ni = ci.get(x.note); }
    const al = [...new Set((x.al || []).filter(a => a && a !== x.name && a.length < 60 && !/^Q\d+$/.test(a)))].slice(0, 12).join('|');
    const v = [...new Set([].concat(x.v).filter(y => y != null && !Number.isNaN(y)))].sort((a, b) => a - b);
    return [x.name, al, v.length === 1 ? v[0] : v, x.sl || 10, ni, x.reg || '', x.lat == null ? null : x.lat, x.lon == null ? null : x.lon]; }).filter(r => [].concat(r[2]).length);
  fs.writeFileSync(R + 'data/' + file + '.json', JSON.stringify({ c, r })); report[file] = r.length; return r;
}
const report = {}, miss = {};
const cRow = (i, v, note, extraAl) => ({ name: C[i][0], al: [...(C[i][6] || '').split('|'), ...(extraAl || [])], v, sl: 500, note, reg: C[i][1], lat: C[i][4], lon: C[i][5] });
const countries = (key, list, nameF, valF, noteF) => { const rows = [], seen = new Set(); miss[key] = []; for (const x of list) { const i = findC(nameF(x)); if (i < 0) { miss[key].push(nameF(x)); continue; } if (seen.has(i)) continue; seen.add(i); const v = valF(x); if (v == null || [].concat(v).every(y => y == null || Number.isNaN(y))) continue; rows.push(cRow(i, v, noteF ? noteF(x) : '')); } return out(key, rows); };
const person = (x, extra) => ({ name: unpar(x.name || x.link), al: [x.link && unpar(x.link.split('#')[0]), ...ALS(x.link), ...(extra || [])], sl: SLv(x.link) });

/* ---------- countries & capitals (geography) ---------- */
countries('lifeexp', N.life, x => x.name, x => r2(x.v, 1), () => '');
countries('gdppc', N.gdppc, x => x.name, x => [x.imf, x.wb].filter(v => v > 0).map(v => Math.round(v)), x => [x.imf ? 'IMF $' + x.imf.toLocaleString('en-US') : '', x.wb ? 'World Bank $' + x.wb.toLocaleString('en-US') : ''].filter(Boolean).join(' · '));
countries('olympgold', N.olymp, x => x.name, x => x.sg, x => `${x.sg} Summer gold${x.sg === 1 ? '' : 's'} · ${x.st} medals in all`);
{ const HIST = ['Soviet Union', 'East Germany', 'West Germany', 'United Team of Germany', 'Yugoslavia', 'Czechoslovakia', 'Unified Team', 'Russian Empire', 'Serbia and Montenegro', 'Bohemia', 'Australasia', 'ROC', 'Olympic Athletes from Russia'];
  const extra = N.olymp.filter(x => HIST.includes(x.name)).map(x => ({ name: x.name, al: { 'Soviet Union': ['USSR', 'Sovjet Union'], 'East Germany': ['GDR', 'DDR'], 'West Germany': ['FRG'], 'ROC': ['Russian Olympic Committee'] }[x.name] || [], v: x.sg, sl: ['Soviet Union', 'East Germany', 'West Germany', 'Yugoslavia', 'Czechoslovakia'].includes(x.name) ? 500 : 100, note: `former team · ${x.sg} Summer gold${x.sg === 1 ? '' : 's'} · ${x.st} medals in all` }));
  const base = JSON.parse(fs.readFileSync(R + 'data/olympgold.json')); const rows0 = base.r.map(r => ({ name: r[0], al: r[1].split('|'), v: r[2], sl: r[3], note: base.c[r[4]], reg: r[5], lat: r[6], lon: r[7] })); const have = new Set(rows0.map(r => r.name)); const zero = C.map((r, i) => i).filter(i => !have.has(C[i][0]) && C[i][0] !== 'Vatican City').map(i => cRow(i, 0, 'No Olympic medal yet'));
  out('olympgold', rows0.concat(extra, zero)); }
{ countries('nobelc', N.nobelc, x => x.name, x => x.v, x => `${x.v} Nobel laureates`);
  const base = JSON.parse(fs.readFileSync(R + 'data/nobelc.json')); const rows0 = base.r.map(r => ({ name: r[0], al: r[1].split('|'), v: r[2], sl: r[3], note: base.c[r[4]], reg: r[5], lat: r[6], lon: r[7] }));
  const have = new Set(rows0.map(r => r.name)); out('nobelc', rows0.concat(C.map((r, i) => i).filter(i => !have.has(C[i][0])).map(i => cRow(i, 0, 'No Nobel laureate yet')))); }
{ const CAP = require(R + 'data/capitals.json'); const capBy = new Map(CAP.r.map(r => [CAP.c[r[4]], r])); const rows = []; miss.capelev = [];
  for (const x of N.capelev) { const i = findC(x.country); if (i < 0) { miss.capelev.push(x.country); continue; } const nm = unpar(x.name).replace(/,? (government seat|de jure capital).*/i, '');
    const cr = capBy.get(C[i][0]); const same = cr && norm(cr[0]) === norm(nm);
    rows.push({ name: same ? cr[0] : nm, al: [...(same ? cr[1].split('|') : []), ...ALS(x.link)], v: x.m, sl: same ? cr[3] : SLv(x.link, 60), note: C[i][0], reg: C[i][1], lat: C[i][4], lon: C[i][5] }); }
  out('capelev', rows); }

/* ---------- places ---------- */
{ const rows = N.metroCity.map(m => { const y = Math.min(...m.yrs); const v = m.name === 'London' ? [1863, 1890] : y; return { name: m.name, al: [m.name.replace(/ City$/, ''), m.name.split(',')[0], ...ALS(m.link), ...m.sys], v, sl: SLv(m.link), note: m.sys.slice(0, 2).join(', ') + (m.name === 'London' ? ' (first line 1863; first electric tube 1890)' : '') + ' · ' + m.country }; }); out('metro', rows); }
out('deserts2', N.deserts.map(d => ({ name: d.name, al: [d.name.replace(/ Desert$/, ''), ...ALS(d.link)], v: d.km2, sl: SLv(d.link), note: d.loc.replace(/([a-z])([A-Z])/g, '$1, $2').slice(0, 70) })));
out('ecoc', (() => { const m = new Map(); for (const e of N.ecoc) { const nm = e.name.replace(/\d+$/, '').replace(/\/.*$/, '').replace(/ joint bid$/, '').trim(); const k = norm(nm); if (!m.has(k)) m.set(k, { name: nm, al: [...ALS(e.link), ...(e.name.includes('/') ? [e.name.split('/')[1].replace(/ joint bid$/, '')] : [])], v: [], sl: SLv(e.link), note: e.country }); m.get(k).v.push(e.yr); } return [...m.values()]; })());
out('stcap', N.stcap.map(s => ({ name: s.name, al: [unpar(s.link || ''), s.link && s.link.split(',')[0], ...ALS(s.link)], v: s.pop, sl: SLv(s.link), note: s.state })));
out('natparks', N.parks.map(p => ({ name: p.name, al: [p.name + ' National Park', unpar(p.link || ''), ...ALS(p.link)], v: p.yr, sl: SLv(p.link), note: p.state + (p.km2 ? ' · ' + Math.round(p.km2).toLocaleString('en-US') + ' km²' : '') })));
{ const cityCount = {}; N.airports.forEach(a => { const c = a.city.split(',')[0]; cityCount[c] = (cityCount[c] || 0) + 1; });
  out('airports', N.airports.map(a => { const c = a.city.split(',')[0]; const short = a.name.replace(/ (International )?Airport$/, '').replace(/^.*\//, ''); return { name: a.name, al: [a.code, short, a.name.replace(/ International Airport$/, ' Airport'), ...ALS(a.link), ...(cityCount[c] === 1 ? [c, c + ' Airport'] : [])], v: r2(a.pax / 1e6, 1), sl: SLv(a.link), note: a.city.split(',').slice(-1)[0].trim() + ', ' + a.country + ' · ' + a.code }; })); }
out('olyhost', N.olyhost.map(o => ({ name: o.name, al: ALS(o.link), v: o.years, sl: SLv(o.link), note: (o.s.includes('/') ? 'Summer & Winter' : o.s) + ' · ' + o.years.join(', ') })));

/* ---------- leisure & business ---------- */
out('museums', N.museums.map(m => ({ name: m.name, al: ALS(m.link), v: r2(m.vis / 1e6, 2), sl: SLv(m.link), note: m.where })));
out('themeparks', N.parksTheme.map(p => { const nm = p.name.replace(/ at .*$/, ''); const AL = { 'Disneyland Park': ['Disneyland Paris', 'Disneyland Park Paris'], 'De Efteling': ['Efteling'], 'Disney Adventure World': ['Walt Disney Studios Park', 'Disney Adventure World Paris'] }[nm] || [];
  return { name: nm === 'Disneyland Park' ? 'Disneyland Park (Paris)' : nm === 'Disneyland' ? 'Disneyland (California)' : nm, al: [p.name, ...AL, ...ALS(p.link)], v: r2(p.v / 1e6, 2), sl: SLv(p.link), note: p.loc.split(',').slice(-2).join(',').trim() }; }));
out('companies2', N.companies.map(c => ({ name: c.name, al: [...({ Alphabet: ['Google', 'Alphabet Inc.'], 'Meta Platforms': ['Meta', 'Facebook'], 'Volkswagen Group': ['Volkswagen', 'VW'], Toyota: ['Toyota Motor', 'Toyota Motor Corporation'], 'BMW Group': ['BMW'], 'Ford Motor Company': ['Ford'], 'Samsung Electronics': ['Samsung'], ExxonMobil: ['Exxon', 'Exxon Mobil'], Shell: ['Royal Dutch Shell', 'Shell plc'], 'Saudi Aramco': ['Aramco'], 'General Motors': ['GM'], 'Home Depot': ['The Home Depot'], Stellantis: [], 'JPMorgan Chase': ['JPMorgan', 'JP Morgan'], 'Berkshire Hathaway': [] }[c.name] || []), ...ALS(c.link)], v: c.rev, sl: SLv(c.link), note: c.ind + ' · ' + c.hq })));
out('fastfood', N.fastfood.map(f => ({ name: f.name, al: [...({ "McDonald's": ['McDonalds', 'Mcdonald'], "Domino's": ["Domino's Pizza", 'Dominos'], "Dunkin' Donuts": ['Dunkin', 'Dunkin Donuts'], 'KFC': ['Kentucky Fried Chicken'] }[f.name] || []), ...ALS(f.link)], v: f.loc, sl: SLv(f.link), note: 'From ' + f.country })));
out('social', N.social.map(s => ({ name: s.name, al: [...({ X: ['Twitter'], Messenger: ['Facebook Messenger'], Teams: ['Microsoft Teams'], Line: ['LINE'], QQ: ['Tencent QQ'], Douyin: [] }[s.name] || []), ...ALS(s.link).filter(a => a.length > 2)], v: s.mau, sl: SLv(s.link), note: s.co + (s.yr ? ' · launched ' + s.yr : '') })));
out('langs', N.langs.map(l => ({ name: l.name, al: [l.name.replace(/^(Standard|Modern Standard|Mandarin) /, ''), ...({ 'Mandarin Chinese': ['Mandarin', 'Chinese'], 'Hindi': [], 'Standard Arabic': ['Arabic'], 'Modern Standard Arabic': ['Arabic'], 'Bengali': ['Bangla'], 'Persian': ['Farsi'], 'Yue Chinese': ['Cantonese'], 'Western Punjabi': ['Punjabi'], 'Nigerian Pidgin': ['Pidgin'], 'Iranian Persian': ['Persian', 'Farsi'], 'Indonesian': ['Bahasa Indonesia'], 'Swahili': ['Kiswahili'] }[l.name] || [])], v: l.total, sl: 100, note: unpar(l.raw) === l.name ? '' : l.raw.replace(l.name, '').replace(/[()]/g, '').trim() })));

/* ---------- internet ---------- */
out('insta', N.insta.map(x => ({ name: x.name, al: [x.user, x.user.replace('@', ''), ...ALS(x.link)], v: x.m, sl: SLv(x.link), note: x.user })));
out('ytch', N.ytch.map(x => ({ name: x.name, al: ALS(x.link), v: x.m, sl: SLv(x.link, 5), note: x.country })));
out('ytvid', N.ytvid.map(x => ({ name: x.name, al: [x.link && unpar(x.link.split('#')[0]), ...ALS(x.link)], v: x.bn, sl: SLv(x.link), note: x.by + (x.yr ? ' · ' + x.yr : '') })));

/* ---------- sport ---------- */
out('intgoals', N.intgoals.map(x => ({ ...person(x), v: x.g })));
out('plgoals', N.plgoals.map(x => ({ ...person(x), v: x.g })));
out('wcgoals', N.wcgoals.map(x => ({ ...person(x), v: x.goals, note: x.team })));
out('transfers', N.transfers.map(x => ({ ...person(x), v: x.fees })));
out('engch', N.engch.map(x => ({ name: x.name, al: [...({ 'Manchester United': ['Man United', 'Man Utd'], 'Manchester City': ['Man City'], 'Tottenham Hotspur': ['Tottenham', 'Spurs'], 'Wolverhampton Wanderers': ['Wolves', 'Wolverhampton'], 'Newcastle United': ['Newcastle'], 'Sheffield Wednesday': [], 'West Bromwich Albion': ['West Brom'], 'Nottingham Forest': ['Forest'], 'Leicester City': ['Leicester'], 'Leeds United': ['Leeds'], 'Ipswich Town': ['Ipswich'], 'Blackburn Rovers': ['Blackburn'], 'Huddersfield Town': ['Huddersfield'], 'Derby County': ['Derby'], 'Preston North End': ['Preston'] }[x.name] || []), ...ALS(x.link)], v: x.v, sl: SLv(x.link), note: x.v + ' title' + (x.v > 1 ? 's' : '') })));
out('stadiums2', N.stadiums.map(x => ({ name: x.name, al: ALS(x.link), v: ({ 6801362500: [62500, 68013], 3179319845: [19845, 31793], 3002327670: [27670, 30023] })[x.cap] || x.cap, sl: SLv(x.link), note: x.city + ', ' + x.country })));
{ const rows = []; miss.wcapps = []; for (const x of N.wcapps) { const i = findC(x.name); const home = { England: 1, Scotland: 1, Wales: 1, 'Northern Ireland': 1 }[x.name];
    const PRE = { Russia: ['Soviet Union', 'USSR'], Serbia: ['Yugoslavia', 'Serbia and Montenegro'], Czechia: ['Czechoslovakia'], Germany: ['West Germany'], Indonesia: ['Dutch East Indies'] }[x.name];
    if (i >= 0 && !home) rows.push(cRow(i, x.apps, `${x.apps} World Cup${x.apps > 1 ? 's' : ''} · debut ${x.debut}` + (PRE ? ` (counting ${PRE[0]})` : ''), PRE)); else { if (!home) miss.wcapps.push(x.name); rows.push({ name: x.name, al: ALS(x.link).filter(a => !/national/i.test(a)), v: x.apps, sl: home ? 500 : 200, note: `${x.apps} World Cup${x.apps > 1 ? 's' : ''} · debut ${x.debut}` }); } }
  const have = new Set(rows.map(r => r.name)); C.forEach((r, i) => { if (!have.has(r[0]) && !['United Kingdom', 'Vatican City'].includes(r[0])) rows.push(cRow(i, 0, 'Never played at a World Cup')); });
  out('wcapps', rows); }
out('tennis', [...N.slamM.map(x => ({ ...x, g: 'men' })), ...N.slamW.map(x => ({ ...x, g: 'women' }))].filter(x => x.t >= 4).map(x => ({ ...person(x, { 'Margaret Smith Court': ['Margaret Court'], 'Billie Jean Moffitt King': ['Billie Jean King'], 'Helen Wills Moody': ['Helen Wills'], 'Evonne Goolagong Cawley': ['Evonne Goolagong'], 'Molla Bjurstedt Mallory': ['Molla Mallory'], 'Margaret Osborne duPont': ['Margaret Osborne'] }[x.name]), v: x.t, note: `${x.t} Grand Slam singles titles (${x.g})` })));
out('golf', N.golf.map(x => ({ ...person(x), v: x.tot, note: x.c })));
out('masters', N.masters.map(x => ({ ...person(x), v: x.first, note: x.n + ' Masters title' + (x.n > 1 ? 's' : '') })));
out('tour', N.tour.map(x => ({ ...person(x), v: x.first, note: x.n + ' Tour de France win' + (x.n > 1 ? 's' : '') })));

/* ---------- screen, stage, music, books, games ---------- */
const OSC = list => { const m = new Map(); for (const x of list) { const k = x.link || x.name; if (!m.has(k)) m.set(k, { ...person(x), v: [], films: [] }); m.get(k).v.push(x.first); m.get(k).films.push(x.film); } return [...m.values()].map(o => ({ ...o, v: Math.min(...o.v), note: 'First win: ' + o.films[0] })); };
out('actor', OSC(N.actor)); out('actress', OSC(N.actress));
out('anim', N.anim.map(x => ({ name: x.name, al: [x.link && unpar(x.link), ...ALS(x.link)], v: r2(x.gross, 1), sl: SLv(x.link, 30), note: 'Released ' + x.year })));
{ const m = new Map(); for (const e of N.emmy) { const nm = e.name.replace(/\s+/g, ' ').trim(); const k = norm(nm); if (!m.has(k)) m.set(k, { name: nm, al: [], v: [], sl: SLv(e.link, 20) }); const o = m.get(k); o.v.push(...e.yrs); o.al.push(...ALS(e.link).filter(a => !/season|seizoen|saison|staffel|^\d/i.test(a))); o.sl = Math.max(o.sl, SLv(e.link, 20)); }
  out('emmy', [...m.values()].map(o => ({ ...o, note: 'Won ' + [...new Set(o.v)].sort().join(', ') }))); }
{ const m = new Map(); for (const b of N.broadway) { const nm = b.name.replace(/\s*\((\d{4} )?revival\)|\s*\(\d{4}\)/i, '').trim(); const k = norm(nm); if (!m.has(k) || m.get(k).v < b.perf) m.set(k, { name: nm, al: [unpar(b.link || ''), ...ALS(b.link)], v: b.perf, sl: SLv(b.link, 20), note: (b.type === 'M' ? 'Musical' : b.type === 'P' ? 'Play' : 'Show') + ', opened ' + b.open }); } out('broadway2', [...m.values()]); }
out('billboard', N.billboard.map(x => ({ name: x.song, al: [x.link && unpar(x.link.split('#')[0]), ...ALS(x.link)], v: x.year, sl: SLv(x.link, 20), note: x.artist })));
out('spotify', N.spotify.map(x => ({ name: x.song, al: [x.link && unpar(x.link.split('#')[0]), ...ALS(x.link)], v: x.bn, sl: SLv(x.link, 20), note: x.artist + ' · ' + x.year })));
out('albums2', N.albums.map(x => ({ name: x.album, al: [x.link && unpar(x.link), ...ALS(x.link)], v: x.sales, sl: SLv(x.link, 20), note: x.artist + ' · ' + x.year })));
{ const m = new Map(); for (const t of N.tours) { const k = t.artist; if (!m.has(k)) m.set(k, { name: t.artist.replace(' · E Street Band', ''), al: [...ALS(t.alink), t.artist], v: [], sl: SLv(t.alink), tours: [] }); m.get(k).v.push(Math.round(t.gross)); m.get(k).tours.push(t.tour); }
  out('tours', [...m.values()].map(o => ({ ...o, note: o.tours.join(' / ') }))); }
out('franch', N.franch.map(x => ({ name: x.name, al: [x.link && unpar(x.link), ...ALS(x.link), ...({ FIFA: ['EA Sports FC', 'EA FC'], 'Grand Theft Auto': ['GTA'], 'Call of Duty': ['COD'], Mario: ['Super Mario'], 'Pro Evolution Soccer': ['PES', 'eFootball'], Wii: ['Wii Sports'], 'Red Dead': ['Red Dead Redemption'], 'The Sims': ['Sims'], 'Sonic the Hedgehog': ['Sonic'] }[x.name] || [])], v: x.m, sl: SLv(x.link, 20), note: 'Since ' + x.yr })));
out('pokemon', N.pokemon.map(x => ({ name: x.name === 'Nidoran♀' ? 'Female Nidoran' : x.name === 'Nidoran♂' ? 'Male Nidoran' : x.name, extra: /Nidoran/.test(x.name) ? ['Nidoran', x.name, 'Nidoran ' + (x.name.endsWith('♀') ? 'female' : 'male')] : [], al: [...(/Nidoran/.test(x.name) ? ['Nidoran', 'Nidoran ' + (x.name.endsWith('♀') ? 'female' : 'male')] : []), ...ALS(x.link).filter(a => !/pok/i.test(a) || a.length > 12)], v: x.no, sl: SLv(x.link, 15), note: '#' + String(x.no).padStart(3, '0') + ' · ' + (x.type || '').trim() })));
out('books', N.books.map(x => ({ name: x.name, al: [/^Harry Potter/.test(x.name) ? 'Harry Potter' : '', x.full !== x.name ? unpar(x.full) : '', (x.full.match(/\((.*)\)/) || [])[1], x.link && unpar(x.link), ...ALS(x.link)], v: x.m, sl: SLv(x.link, 20), note: x.by + ' · ' + x.yr })));
out('series', N.series.filter(x => x.m).map(x => ({ name: x.name, al: [x.link && unpar(x.link), ...ALS(x.link)], v: x.m, sl: SLv(x.link, 20), note: x.by })));
{ const mv = s => { const m = (s || '').replace(/,/g, '').match(/([\d.]+)\s*(billion|million)/i); return m ? +m[1] * (/billion/i.test(m[2]) ? 1000 : 1) : null; };
  out('authors', N.authors.map(x => ({ ...person(x), v: [mv(x.lo), mv(x.hi)].filter(v => v), note: [x.lo, x.hi].filter(Boolean).join('–') + ' copies' }))); }

/* ---------- science & history ---------- */
const ELAL = { Aluminium: ['Aluminum'], Sulfur: ['Sulphur'], Caesium: ['Cesium'] };
out('elemz', N.elements.map(e => ({ name: e.name, al: [e.sym, ...(ELAL[e.name] || [])], v: e.z, sl: e.z <= 30 || [47, 50, 53, 78, 79, 80, 82, 92, 94, 86].includes(e.z) ? 200 : 60, note: e.sym })));
out('elemdens', N.elements.filter(e => e.d > 0).map(e => ({ name: e.name, al: [e.sym, ...(ELAL[e.name] || [])], v: e.d < 0.01 ? r2(e.d, 6) : r2(e.d, 3), sl: e.z <= 30 || [47, 50, 53, 78, 79, 80, 82, 92, 94, 86].includes(e.z) ? 200 : 60, note: e.sym + (e.d < 0.01 ? ' (a gas)' : '') })));
const PL = [['Mercury', 4879, 57.9, 88], ['Venus', 12104, 108.2, 224.7], ['Earth', 12742, 149.6, 365.25], ['Mars', 6779, 227.9, 687], ['Jupiter', 139820, 778.5, 4333], ['Saturn', 116460, 1432, 10759], ['Uranus', 50724, 2867, 30687], ['Neptune', 49244, 4515, 60190]];
out('planets', PL.map(p => ({ name: p[0], v: p[1], sl: 300, note: `${p[2].toLocaleString('en-US')} million km from the Sun · a year lasts ${p[3].toLocaleString('en-US')} Earth days` })));
out('presh', N.presH.map(x => ({ ...person(x), v: x.cm })));
out('ukpm', (() => { const m = new Map(); for (const x of N.pms) { const nm = unpar(x.link).replace(/,.*$/, ''); if (!m.has(x.link)) m.set(x.link, { name: nm, al: [x.link, ...ALS(x.link)], v: [], sl: SLv(x.link) }); m.get(x.link).v.push(x.year); } return [...m.values()].map(o => ({ ...o, v: Math.min(...o.v), note: 'First took office ' + Math.min(...o.v) })); })());
{ const m = new Map(); for (const x of N.peace) { const k = x.link || x.name; if (!m.has(k)) m.set(k, { ...person(x), v: [] }); m.get(k).v.push(x.year); } out('peace', [...m.values()].map(o => ({ ...o, note: 'Won ' + o.v.join(', ') }))); }
out('nobellit', N.nobelLit.map(x => ({ ...person(x), v: x.yr, note: x.c.replace(/\(/, ' (') })));

const inF = f => new Set(JSON.parse(fs.readFileSync(R + 'data/' + f + '.json')).r.map(r => r[0]));
miss.notInLife = C.map(r => r[0]).filter(n => !inF('lifeexp').has(n)); miss.notInGdp = C.map(r => r[0]).filter(n => !inF('gdppc').has(n)); miss.notInOly = C.map(r => r[0]).filter(n => !inF('olympgold').has(n)); miss.nC = C.length;
console.log(JSON.stringify({ report, miss }));
