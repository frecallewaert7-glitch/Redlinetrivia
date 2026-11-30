/* REDLINE — game engine v2: datasets, free-text answer matching, round generation, fairness, scoring, seeds. */
(function (G) {
  'use strict';
  const D = G.RL_DATA;

  /* ---------- utils ---------- */
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i')
    .replace(/&/g, ' and ').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function rng(seed) {
    let a = xmur3(String(seed))();
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  function wpick(r, items, w) {
    const tot = items.reduce((s, x) => s + w(x), 0); let x = r() * tot;
    for (const it of items) { x -= w(it); if (x <= 0) return it; }
    return items[items.length - 1];
  }
  const splitAl = s => (s ? String(s).split('|').filter(Boolean) : []);
  const arr = v => (Array.isArray(v) ? v : [v]);
  function hav(a, b, c, d) {
    const R = 6371, t = Math.PI / 180, dLat = (c - a) * t, dLon = (d - b) * t;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const an = w => (/^[aeiou]/i.test(w) ? 'an' : 'a');

  /* ---------- answer keys (what a player may type) ---------- */
  const MTN_WORDS = /\b(mount|mt|mountain|mountains|peak|pk|volcano|volcan|monte|mont|mt|pic|pico|piz|pizzo|cerro|nevado|nevados|gunung|jebel|jabal|djebel|jbel|dag|dagi|shan|san|zan|yama|dake|massif|hill|the)\b/g;
  // primary keys: the name and its aliases as written; derived keys: shortcuts (surname, 'Kilimanjaro' for 'Mount Kilimanjaro'…)
  function keysFor(kind, name, aliases) {
    const prim = new Set([name, ...aliases].map(norm).filter(Boolean)), out = new Set();
    for (const s of [name, ...aliases]) {
      const k = norm(s); if (!k) continue;
      if (kind === 'mountains') { const b = k.replace(MTN_WORDS, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'lakes' || kind === 'rivers' || kind === 'islands') { const b = k.replace(/\b(lake|lakes|lago|lac|loch|lough|river|rio|riviere|fluss|island|islands|isle|isla|ile|the)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'clubs') { const b = k.replace(/\b(f ?c|c ?f|a ?f ?c|s ?c|s ?v|f ?k|club|de|futbol|football|calcio|fussball|association|athletic|ac|as|cd|ss|sl|ca|cr|se|kv|rsc|vfl|vfb|tsg|bv|afc|cf|fc)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'albums' || kind === 'games' || kind === 'bands' || kind === 'companies') { const b = k.replace(/^the /, '').replace(/\b(inc|ltd|plc|corporation|corp|company|co|group|ag|sa|gmbh|llc|holdings)\b/g, kind === 'companies' ? ' ' : '$&').replace(/\s+/g, ' ').trim(); if (b.length >= 2 && b !== k) out.add(b); }
      if (kind === 'films') {
        const b = k.replace(/^(the|a|an) /, ''); if (b.length >= 2) out.add(b);
        const c = norm(String(s).split(/[:–—]/)[0]); if (c.length >= 3 && c !== k) out.add(c);
      }
      if (kind === 'people') {
        const w = k.split(' '); if (w.length > 1) {
          const last = w[w.length - 1];
          if (last.length >= 3 && !/^(ii|iii|jr|sr)$/.test(last)) out.add(last);
          if (w.length > 2 && /^(van|von|de|da|di|du|del|la|le|ter|ten)$/.test(w[w.length - 2])) out.add(w.slice(-2).join(' '));
        }
      }
      if (kind === 'countries' || kind === 'states' || kind === 'elements') { const b = k.replace(/^(the|republic of|kingdom of|state of) /, ''); if (b) out.add(b); }
    }
    for (const k of prim) out.delete(k);
    return { prim: [...prim], der: [...out] };
  }

  /* ---------- datasets ---------- */
  // big datasets load on demand; RL_CONFIG.DATA can point them elsewhere (e.g. artifact asset URLs)
  const FILES = Object.assign({ mountains: 'data/mountains.json', people: 'data/people.json', films: 'data/films.json', lakes: 'data/lakes.json', rivers: 'data/rivers.json', islands: 'data/islands.json', buildings: 'data/buildings.json', cities: 'data/cities.json', stadiums: 'data/stadiums.json', clubs: 'data/clubs.json', albums: 'data/albums.json', bands: 'data/bands.json', spacecraft: 'data/spacecraft.json', companies: 'data/companies.json', games: 'data/games.json' }, (G.RL_CONFIG && G.RL_CONFIG.DATA) || {});
  const REGION_OF_CONT = { Europe: 'EU', Asia: 'AS', Africa: 'AF', 'North America': 'NA', 'South America': 'SA', Oceania: 'OC', 'Australian continent': 'OC', Australia: 'OC', Antarctica: 'AN', 'Insular Oceania': 'OC', Zealandia: 'OC' };
  const BUILD = {
    countries: () => D.COUNTRIES.map(r => ({ name: r[0], reg: r[1].split(' '), pop: arr(r[2]), area: r[3], lat: r[4], lon: r[5], al: splitAl(r[6]), x: r[7] || {}, sl: 500 })),
    states: () => D.STATES.map(r => ({ name: r[0], abbr: r[1], pop: r[2] / 1e6, y: r[3], al: [r[1]], sl: 300 })),
    presidents: () => D.PRESIDENTS.map(r => ({ name: r[0], office: r[1], born: r[2], al: splitAl(r[3]), sl: 300 })),
    elements: () => D.ELEMENTS.map(r => ({ name: r[0], sym: r[1], mp: arr(r[2]), al: [r[1], ...splitAl(r[3]), ...({ Aluminium: ['Aluminum'], Caesium: ['Cesium'], Sulfur: ['Sulphur'] }[r[0]] || [])], sl: 300 })),
    // [name, aliases, elevation(s), sitelinks, country index or -1, region codes]
    mountains: j => j.r.map(r => ({ name: r[0], al: splitAl(r[1]), h: arr(r[2]), sl: r[3], note: r[4] >= 0 ? j.c[r[4]] : '', reg: (r[5] || '').split(' ').filter(Boolean) })),
    // [name, aliases, birth year(s), sitelinks, fields (c a s w)]
    people: j => j.r.map(r => ({ name: r[0], al: splitAl(r[1]), y: arr(r[2]), sl: r[3], f: r[4], note: r[5] || '' })),
    // [title, aliases, first release year(s), sitelinks, director]
    films: j => j.r.map(r => ({ name: r[0], al: splitAl(r[1]), y: arr(r[2]), sl: r[3], note: r[4] || '' })),
    // geography files: [name, aliases, value(s), sitelinks, country index or -1, region codes, lat, lon]
    lakes: j => geo(j), rivers: j => geo(j), islands: j => geo(j), buildings: j => geo(j), cities: j => geo(j),
    // same row shape for the newer themes (value = capacity or year; note = country, artist, operator or developer)
    stadiums: j => geo(j), clubs: j => geo(j), albums: j => geo(j), bands: j => geo(j), spacecraft: j => geo(j), companies: j => geo(j), games: j => geo(j)
  };
  function geo(j) { return j.r.map(r => ({ name: r[0], al: splitAl(r[1]), v: arr(r[2]), sl: r[3], note: r[4] >= 0 ? j.c[r[4]] : '', reg: (r[5] || '').split(' ').filter(Boolean), lat: r[6] == null ? null : r[6], lon: r[7] == null ? null : r[7] })); }
  const DS = {};
  let loader = async path => { const res = await fetch(path); if (!res.ok) throw new Error('load ' + path); return res.json(); };
  const pending = {};
  // corrections list: entries to leave out (wrong or misleading), extendable via RL_CONFIG.EXCLUDE
  const EXCLUDE = {};
  Object.entries((G.RL_CONFIG && G.RL_CONFIG.EXCLUDE) || {}).forEach(([k, v]) => { EXCLUDE[k] = (EXCLUDE[k] || []).concat(v); });
  function finalize(name, ents) {
    if (EXCLUDE[name]) { const x = new Set(EXCLUDE[name]); ents = ents.filter(e => !x.has(e.name)); }
    const idx = new Map(), idx2 = new Map();
    const put = (m, k, i) => { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); };
    const nameIdx = new Map();
    ents.forEach((e, i) => {
      e.i = i; const k = keysFor(name, e.name, e.al || []);
      k.prim.forEach(x => put(idx, x, i)); k.der.forEach(x => put(idx2, x, i));
      const nk = norm(e.name); if (nk) put(nameIdx, nk, i);
      keysFor(name, e.name, []).der.forEach(x => put(nameIdx, x, i));
    });
    DS[name] = { ents, idx, idx2, nameIdx, keyList: [...new Set([...idx.keys(), ...idx2.keys()])] };
    return DS[name];
  }
  function ensure(name) {
    if (DS[name]) return Promise.resolve(DS[name]);
    if (!pending[name]) pending[name] = (FILES[name] ? loader(FILES[name]).then(j => finalize(name, BUILD[name](j))) : Promise.resolve(finalize(name, BUILD[name]())))
      .catch(e => { delete pending[name]; throw e; });
    return pending[name];
  }
  const ents = name => DS[name].ents;

  /* ---------- free-text resolution ---------- */
  function dl(a, b, max) { // Damerau-Levenshtein (optimal string alignment), early exit
    const la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    let p2 = null, p = Array.from({ length: lb + 1 }, (_, j) => j);
    for (let i = 1; i <= la; i++) {
      const c = [i]; let rowMin = i;
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      p2 = p; p = c;
    }
    return p[lb];
  }
  // returns {kind:'exact', e} | {kind:'choose', list} | {kind:'fuzzy', e} | {kind:'none'}
  function resolve(dsName, text) {
    const d = DS[dsName], q = norm(text); if (!q) return { kind: 'none' };
    const pickList = ids => {
      const l = [...new Set(ids)].map(i => d.ents[i]).sort((a, b) => b.sl - a.sl);
      if (l.length === 1 || l[0].sl >= 3 * l[1].sl) return { kind: 'exact', e: l[0] };
      return { kind: 'choose', list: l.slice(0, 5) };
    };
    // the real name of something beats an alternative name of something else ("Nile" is the Nile, not a creek nicknamed Nile)
    const qKeys = [q, ...keysFor(dsName, text, []).der];
    for (const k of qKeys) { const h = d.nameIdx && d.nameIdx.get(k); if (h) return pickList(h); }
    for (const k of qKeys) { const hit = d.idx.get(k) || d.idx2.get(k); if (hit) return pickList(hit); }
    if (dsName === 'mountains') { const b = q.replace(MTN_WORDS, ' ').replace(/\s+/g, ' ').trim(); const h2 = b && (d.idx.get(b) || d.idx2.get(b)); if (h2) return pickList(h2); }
    if (q.length < 4) return { kind: 'none' };
    const max = q.length >= 8 ? 2 : 1;
    let best = max + 1, ids = [];
    for (const k of d.keyList) {
      if (Math.abs(k.length - q.length) > max || k.length < 4) continue;
      const v = dl(q, k, best < max + 1 ? best : max), hits = d.idx.get(k) || d.idx2.get(k);
      if (v < best) { best = v; ids = hits.slice(); } else if (v === best && v <= max) ids.push(...hits);
    }
    if (best > max) return { kind: 'none' };
    const l = [...new Set(ids)].map(i => d.ents[i]).filter(e => e.sl >= 10).sort((a, b) => b.sl - a.sl);
    // only suggest reasonably well-known things; an obscure lookalike is worse than "we don't recognise that"
    return l.length ? { kind: 'fuzzy', e: l[0] } : { kind: 'none' };
  }

  /* ---------- formatting ---------- */
  const nf = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const MINUS = '−';
  const sgn = (s, v) => (v < 0 ? MINUS + s.replace('-', '') : s);
  const FMT = {
    pop: v => v >= 1000 ? nf(v / 1000, 2) + 'B' : v >= 100 ? nf(v, 0) + 'M' : v >= 1 ? nf(v, v >= 10 ? 1 : 2) + 'M' : v >= 0.01 ? nf(v * 1000, 0) + 'K' : nf(v * 1e6, 0),
    popLong: v => v >= 1000 ? nf(v / 1000, 2) + ' billion' : v >= 1 ? nf(v, 2) + ' million' : nf(Math.round(v * 1e6)),
    popTick: v => v >= 1000 ? nf(v / 1000, 1) + 'B' : v >= 1 ? nf(v, 1) + 'M' : v === 0 ? '0' : nf(v * 1000, 0) + 'K',
    area: v => (v < 10 ? nf(v, 2) : nf(v, 0)) + ' km²',
    areaTick: v => v >= 1e6 ? nf(v / 1e6, 1) + 'M' : v >= 1000 ? nf(v / 1000, 0) + 'K' : nf(v, 0),
    km: v => nf(v, 0) + ' km', kmTick: v => (v >= 1000 ? nf(v / 1000, 1) + 'K' : nf(v, 0)),
    m: v => nf(v, 0) + ' m', mTick: v => nf(v, 0),
    cap: v => nf(v, 0) + ' people', capTick: v => (v >= 1000 ? nf(v / 1000, 0) + 'K' : nf(v, 0)),
    year: v => String(Math.round(v)), yearTick: v => String(Math.round(v)),
    c: v => sgn(nf(v, 1) + ' °C', v), cTick: v => sgn(nf(v, 0) + '°', v),
    deg: v => nf(v, 2) + '°', degTick: v => nf(v, 0) + '°',
    len: v => nf(v, v < 10 ? 1 : 0) + ' km', lenTick: v => (v >= 1000 ? nf(v / 1000, 1) + 'K' : nf(v, 0)),
    cpop: v => v >= 1e6 ? nf(v / 1e6, 2) + 'M' : nf(v / 1000, 0) + 'K', cpopLong: v => (v >= 1e6 ? nf(v / 1e6, 2) + ' million' : nf(v)), cpopTick: v => v >= 1e6 ? nf(v / 1e6, 1) + 'M' : v === 0 ? '0' : nf(v / 1000, 0) + 'K'
  };
  const fmt = (k, v) => FMT[k](v);
  const fmtTick = (k, v) => FMT[k + 'Tick'](v);
  const fmtRed = (k, v) => (k === 'pop' ? FMT.popLong(v) : k === 'cpop' ? FMT.cpopLong(v) : fmt(k, v));
  function fmtGap(k, d) {
    if (k === 'year') { const y = Math.round(d); return y === 0 ? 'same year' : `${y} year${y === 1 ? '' : 's'}`; }
    if (k === 'c') return nf(d, 1) + ' °C';
    if (k === 'deg') return nf(d, 2) + '°';
    return fmt(k, d);
  }

  /* ---------- templates ---------- */
  const REG = {
    world: { adj: '', test: () => true },
    EU: { adj: 'European', note: 'Transcontinental countries count', test: e => e.reg.includes('EU') },
    AF: { adj: 'African', test: e => e.reg.includes('AF') },
    AS: { adj: 'Asian', note: 'Transcontinental countries count', test: e => e.reg.includes('AS') },
    NA: { adj: 'North American', note: 'Central America & the Caribbean count', test: e => e.reg.includes('NA') },
    SA: { adj: 'South American', test: e => e.reg.includes('SA') },
    AM: { adj: 'American', note: 'Anywhere in the Americas', test: e => e.reg.includes('NA') || e.reg.includes('SA') }
  };
  const countryNoun = adj => (adj ? `${an(adj)} ${adj} country` : 'a country');
  const regPick = (r, w) => wpick(r, Object.keys(w), k => w[k]);
  const countryInelig = (g, e) => (g.test(e) ? null : `${e.name} isn't ${an(g.adj)} ${g.adj} country here.`);
  const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
  // value of a named thing in another dataset (most notable match), for creative limits like "smaller than Lake Geneva"
  function valueOf(ds, name, f) {
    if (!DS[ds]) return null;
    const e = DS[ds].ents.filter(x => x.name === name).sort((a, b) => b.sl - a.sl)[0]; // exact names only: aliases can point at the wrong thing
    if (!e) return null; const vs = f(e); if (!vs || !vs.length) return null;
    if (Math.max(...vs) - Math.min(...vs) > Math.abs(median(vs)) * 0.01) return null; // only clear-cut values make limits
    return { v: median(vs), i: e.i };
  }
  const anchorsFrom = (ds, names, f, label) => names.map(nm => { const [n, dn] = nm.split('='); const x = valueOf(ds, dn || n, f); return x == null ? null : { text: label ? label(n) : n, v: x.v, self: x.i, sds: ds }; }).filter(Boolean);
  const EVENTS = [['the Declaration of Independence', 1776], ['the French Revolution', 1789], ['Napoleon became emperor', 1804], ['the Battle of Waterloo', 1815],
    ['the first photograph of a person', 1838], ['the American Civil War began', 1861], ['the Eiffel Tower opened', 1889], ['the Wright brothers first flew', 1903],
    ['the Titanic sank', 1912], ['World War I began', 1914], ['World War II ended', 1945], ['the first Moon landing', 1969], ['the Berlin Wall fell', 1989],
    ['the World Wide Web went public', 1991], ['the first iPhone', 2007], ['Mozart died', 1791], ['Shakespeare died', 1616], ['Columbus reached the Americas', 1492]];
  const yearAnchors = lo => EVENTS.filter(e => e[1] >= lo).map(([t, v]) => ({ text: t, v }));
  const BIG_C = ['Tokyo', 'Paris', 'London', 'New York City', 'Mexico City', 'Cairo', 'Lagos', 'Mumbai', 'Istanbul', 'Moscow', 'Berlin', 'Madrid', 'Rome', 'Seoul', 'Bangkok', 'Sydney', 'Toronto', 'Buenos Aires', 'Amsterdam', 'Dubai'];
  const FAMOUS_C = ['Canada', 'France', 'Germany', 'Italy', 'Spain', 'Japan', 'Brazil', 'Mexico', 'United Kingdom', 'Australia', 'Argentina', 'Egypt', 'South Korea', 'Netherlands',
    'Sweden', 'Greece', 'Portugal', 'Poland', 'Turkey', 'Nigeria', 'Kenya', 'Thailand', 'Vietnam', 'Peru', 'Chile', 'Norway', 'Ireland', 'New Zealand', 'Switzerland', 'Belgium',
    'Iran', 'Saudi Arabia', 'Colombia', 'South Africa', 'Ethiopia', 'Philippines', 'Indonesia', 'Morocco', 'Cuba', 'Austria', 'Denmark', 'Finland', 'Iceland', 'Jamaica', 'Luxembourg', 'Estonia', 'Malta'];
  const cPop = e => e.pop, cArea = e => [e.area].concat(e.x.aa || []);
  const geoV = e => e.v;
  const theName = n => (/^(Big Ben|Taipei 101|Burj Khalifa|Tokyo Skytree|Loch Ness|Lake |Manhattan|Sicily|Ireland|Iceland|Great Britain|Tasmania|Bali|Majorca|Corsica|Crete|Jamaica|Cyprus|Long Island|Sri Lanka|Taiwan)/.test(n) ? n : 'the ' + n);
  const where = { all: '', EU: ' in Europe', AS: ' in Asia', AF: ' in Africa', AM: ' in the Americas', OC: ' in Oceania' };
  const whereTest = { all: () => true, EU: e => e.reg.includes('EU'), AS: e => e.reg.includes('AS'), AF: e => e.reg.includes('AF'), AM: e => e.reg.includes('NA') || e.reg.includes('SA'), OC: e => e.reg.includes('OC') };
  const geoInelig = (k, e) => (whereTest[k](e) ? null : `${e.name}${e.note ? ` (${e.note})` : ''} isn't${where[k]}.`);
  const COMPANY_ANCH = ['Apple=Apple Inc.', 'Microsoft', 'Google', 'Amazon', 'Nike', 'The Coca-Cola Company', 'IKEA', 'Samsung', 'Nintendo', 'Ford Motor Company', 'The Lego Group', 'Netflix', 'Tesla, Inc.'];
  const GAME_ANCH = ['Pong', 'Tetris', 'Super Mario Bros.', 'Minecraft', 'Fortnite', 'Pac-Man', 'The Legend of Zelda', 'Grand Theft Auto V', 'Space Invaders', 'Doom', 'Pokémon Red and Blue', 'The Sims'];
  const peakNames = ['Mount Everest', 'K2', 'Mont Blanc', 'Matterhorn', 'Mount Kilimanjaro', 'Mount Fuji', 'Denali', 'Aconcagua', 'Mount Elbrus', 'Mount Whitney', 'Ben Nevis', 'Mount Kenya', 'Mount Kosciuszko', 'Zugspitze', 'Mount Olympus', 'Table Mountain', 'Mount Vesuvius'];

  const T = [
    { id: 'pop', ds: 'countries', deps: ['cities'], group: 'world', w: 2.6, title: 'Population', icon: 'globe', color: '#3ec7ff', fmt: 'pop', ratio: true,
      note: 'Whole-country population (UN ≈2023 estimate or latest census)', better: 'More people = closer',
      redlines: [0.1, 0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 100, 125, 150, 200, 250, 300, 500, 1000],
      margin: R => R * 0.03,
      config(r) { const k = regPick(r, { world: 4, EU: 2, AF: 2, AS: 2, NA: 1, SA: 1, AM: 1 }); const g = REG[k];
        return { elig: g.test, vals: cPop, range: e => (e.x.pa ? [Math.min(...e.pop) * 0.88, Math.max(...e.pop) * 1.12] : null), note: g.note, inelig: e => countryInelig(g, e),
          prompt: a => a ? `Name ${countryNoun(g.adj)} with fewer people than ${a.text} ({R}).` : `Name ${countryNoun(g.adj)} with fewer than {R} people.`,
          anchors: () => anchorsFrom('countries', FAMOUS_C, cPop).concat(anchorsFrom('cities', BIG_C, geoV, n => `the city of ${n}`).map(a => ({ text: a.text, v: a.v / 1e6 }))) }; } },
    { id: 'area', ds: 'countries', deps: ['lakes', 'islands'], group: 'world', w: 2, title: 'Country Size', icon: 'map', color: '#57e389', fmt: 'area', ratio: true,
      note: 'Total area incl. inland water', better: 'Bigger = closer',
      redlines: [500, 1000, 5000, 10000, 20000, 30000, 50000, 75000, 100000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000],
      margin: R => R * 0.025,
      config(r) { const k = regPick(r, { world: 4, EU: 2, AF: 2, AS: 2, NA: 1, SA: 1, AM: 1 }); const g = REG[k];
        return { elig: g.test, vals: e => [e.area], range: e => (e.x.aa ? [Math.min(e.area, ...e.x.aa), Math.max(e.area, ...e.x.aa)] : null), note: g.note, inelig: e => countryInelig(g, e),
          prompt: a => a ? `Name ${countryNoun(g.adj)} smaller than ${a.text} ({R}).` : `Name ${countryNoun(g.adj)} smaller than {R}.`,
          anchors: () => anchorsFrom('countries', FAMOUS_C, cArea).concat(anchorsFrom('lakes', ['Lake Victoria', 'Lake Superior', 'Lake Baikal', 'Lake Titicaca=Titicaca', 'Lake Michigan', 'Lake Geneva', 'Lake Tanganyika'], geoV),
            anchorsFrom('islands', ['Greenland', 'Great Britain', 'Iceland', 'Sicily', 'Borneo', 'Madagascar', 'Hawaii (island)'], geoV, n => `the island of ${n.replace(' (island)', '')}`)) }; } },
    { id: 'dist', ds: 'countries', group: 'world', w: 1.6, title: 'Capital Distance', icon: 'compass', color: '#ffb84d', fmt: 'km', ratio: true,
      note: 'Straight-line distance between capitals', better: 'Farther = closer to the limit',
      redlines: [300, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7500, 10000],
      margin: R => Math.max(R * 0.025, 30),
      config(r) {
        const [hn, city] = pick(r, D.HUBS); const hub = ents('countries').find(e => e.name === hn);
        const d = (lat, lon) => hav(hub.lat, hub.lon, lat, lon);
        return { elig: e => e !== hub, vals: e => [d(e.lat, e.lon)], city,
          range: e => { if (!e.x.cap) return null; const a = d(e.lat, e.lon), b = d(e.x.cap[0], e.x.cap[1]); return [Math.min(a, b), Math.max(a, b)]; },
          inelig: e => (e === hub ? `${city} is the start line. Pick another country.` : null),
          prompt: () => `Name a country whose capital is less than {R} from ${city}.` }; } },
    { id: 'peak', ds: 'mountains', deps: ['buildings'], group: 'nature', w: 2.2, title: 'Mountains', icon: 'peak', color: '#9ad0ff', fmt: 'm', ratio: true, minUnder: 25,
      note: 'Summit elevation above sea level', better: 'Taller = closer',
      redlines: [1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500],
      config(r) {
        const k = wpick(r, ['all', 'AM', 'EU', 'AF', 'AS'], x => ({ all: 4, AM: 1.5, EU: 1.5, AF: 0.6, AS: 1 })[x]);
        return { elig: whereTest[k], vals: e => e.h, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a mountain${where[k]} lower than ${a.text} ({R}).` : `Name a mountain${where[k]} lower than {R}.`,
          anchors: () => anchorsFrom('mountains', peakNames, e => e.h).concat(anchorsFrom('buildings', ['Burj Khalifa', 'Eiffel Tower', 'Empire State Building', 'Tokyo Skytree', 'CN Tower'], geoV, n => `the height of ${theName(n)}`)) }; } },
    { id: 'lake', ds: 'lakes', deps: ['countries'], group: 'nature', w: 1.8, title: 'Lakes', icon: 'lake', color: '#4dd0e1', fmt: 'area', ratio: true, minUnder: 20,
      note: 'Surface area of the lake itself', better: 'Bigger = closer',
      redlines: [5, 10, 25, 50, 100, 200, 300, 500, 750, 1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS', 'AF'], x => ({ all: 4, EU: 1.5, AM: 1.5, AS: 1, AF: 0.6 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a lake${where[k]} smaller than ${a.text} ({R}).` : `Name a lake${where[k]} smaller than {R}.`,
          anchors: () => anchorsFrom('lakes', ['Lake Geneva', 'Lake Constance', 'Loch Ness', 'Lake Garda', 'Lake Tahoe', 'Lake Titicaca=Titicaca', 'Lake Baikal', 'Lake Victoria', 'Lake Michigan', 'Lake Erie', 'Dead Sea'], geoV, theName)
            .concat(anchorsFrom('countries', ['Luxembourg', 'Malta', 'Singapore', 'Andorra', 'Belgium', 'Cyprus', 'Jamaica', 'Netherlands', 'Switzerland'], cArea)) }; } },
    { id: 'river', ds: 'rivers', deps: ['countries'], group: 'nature', w: 1.8, title: 'Rivers', icon: 'river', color: '#64b5f6', fmt: 'len', ratio: true, minUnder: 20,
      note: 'Total length (when sources differ, any listed length counts)', better: 'Longer = closer',
      redlines: [50, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS', 'AF'], x => ({ all: 4, EU: 1.5, AM: 1.5, AS: 1, AF: 0.6 })[x]);
        const C = DS.countries ? DS.countries.ents : [], by = n => C.find(e => e.name === n);
        const trips = [['Paris', 'France', 'London', 'United Kingdom'], ['Rome', 'Italy', 'Paris', 'France'], ['Berlin', 'Germany', 'Paris', 'France'], ['Madrid', 'Spain', 'Lisbon', 'Portugal'], ['Tokyo', 'Japan', 'Seoul', 'South Korea'], ['Washington, D.C.', 'United States', 'Ottawa', 'Canada'], ['Cairo', 'Egypt', 'Athens', 'Greece'], ['Moscow', 'Russia', 'Berlin', 'Germany']];
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a river${where[k]} shorter than ${a.text} ({R}).` : `Name a river${where[k]} shorter than {R}.`,
          anchors: () => anchorsFrom('rivers', ['Thames=River Thames', 'Seine', 'Rhine', 'Danube', 'Nile', 'Amazon River', 'Mississippi River', 'Rhône', 'Loire', 'Tiber', 'Ganges', 'Volga', 'Zambezi=Zambezi River', 'Colorado River', 'Hudson River'], geoV, theName)
            .concat(trips.map(([a, ac, b, bc]) => { const x = by(ac), y = by(bc); return x && y ? { text: `the distance from ${a} to ${b}`, v: Math.round(hav(x.lat, x.lon, y.lat, y.lon)) } : null; }).filter(Boolean)) }; } },
    { id: 'island', ds: 'islands', deps: ['countries'], group: 'nature', w: 1.6, title: 'Islands', icon: 'island', color: '#81c784', fmt: 'area', ratio: true, minUnder: 20,
      note: 'Area of the island itself, not the country it belongs to', better: 'Bigger = closer',
      redlines: [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS', 'OC'], x => ({ all: 4, EU: 1.5, AM: 1.2, AS: 1.2, OC: 1 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name an island${where[k]} smaller than ${a.text} ({R}).` : `Name an island${where[k]} smaller than {R}.`,
          anchors: () => anchorsFrom('islands', ['Sicily', 'Iceland', 'Great Britain', 'Bali', 'Majorca=Mallorca', 'Corsica', 'Crete', 'Manhattan', 'Jamaica', 'Cyprus', 'Long Island', 'Sri Lanka', 'Taiwan'], geoV)
            .concat(anchorsFrom('countries', ['Luxembourg', 'Belgium', 'Netherlands', 'Switzerland', 'Denmark', 'Portugal', 'Austria', 'Ireland', 'Greece'], cArea, n => `the country ${n}`)) }; } },
    { id: 'tower', ds: 'buildings', deps: ['mountains'], group: 'urban', w: 1.6, title: 'Buildings & Towers', icon: 'tower', color: '#ffcc80', fmt: 'm', ratio: true, minUnder: 20,
      note: 'Height (structure, roof or tip: any listed height counts)', better: 'Taller = closer',
      redlines: [50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS'], x => ({ all: 4, EU: 1.3, AM: 1.3, AS: 1.3 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a building or tower${where[k]} shorter than ${a.text} ({R}).` : `Name a building or tower${where[k]} shorter than {R}.`,
          anchors: () => anchorsFrom('buildings', ['Eiffel Tower', 'Statue of Liberty', 'Big Ben', 'Empire State Building', 'Leaning Tower of Pisa', 'Space Needle', 'Petronas Towers', 'Burj Khalifa', 'Taipei 101', 'The Shard', 'Chrysler Building', 'Gateway Arch'], geoV, theName) }; } },
    { id: 'citypop', ds: 'cities', deps: ['countries'], group: 'urban', w: 2, title: 'Cities', icon: 'city', color: '#f48fb1', fmt: 'cpop', ratio: true, minUnder: 20,
      note: 'City proper: people within the official city limits, not the metro area. When sources differ, either figure counts.', better: 'More people = closer',
      redlines: [100000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 8000000, 10000000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS', 'AF'], x => ({ all: 3, EU: 1.5, AM: 1.5, AS: 1.2, AF: 0.8 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a city${where[k]} whose city proper has fewer people than ${a.text} ({R}).` : `Name a city${where[k]} whose city proper has fewer than {R} people.`,
          anchors: () => anchorsFrom('countries', ['Iceland', 'Luxembourg', 'Malta', 'Estonia', 'Cyprus', 'Montenegro', 'Slovenia', 'Latvia', 'Bahamas', 'Fiji', 'Jamaica', 'Ireland', 'Norway', 'New Zealand', 'Denmark'], e => e.pop.map(p => p * 1e6), n => `the whole of ${n}`) }; } },
    { id: 'citylat', ds: 'cities', group: 'urban', w: 1.6, title: 'Equator Race', icon: 'compass', color: '#ffab91', fmt: 'deg', ratio: true, minUnder: 20,
      note: 'Distance from the equator in degrees of latitude, north or south', better: 'Farther from the equator = closer',
      redlines: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60],
      config() { return { elig: e => e.lat != null, vals: e => [Math.abs(e.lat)], inelig: e => `We can't place ${e.name} on the map precisely enough.`,
        prompt: a => a ? `Name a city closer to the equator than ${a.text} ({R}).` : `Name a city less than {R} from the equator.`,
        anchors: () => ['Rome', 'Paris', 'London', 'New York City', 'Tokyo', 'Cairo', 'Mexico City', 'Mumbai', 'Sydney', 'Buenos Aires', 'Cape Town', 'Madrid', 'Berlin', 'Moscow', 'Los Angeles', 'Bangkok', 'Lima', 'Oslo', 'Dubai', 'Havana']
          .map(n => { const e = DS.cities && DS.cities.ents.filter(x => x.name === n && x.lat != null).sort((a, b) => b.sl - a.sl)[0]; return e ? { text: n, v: Math.abs(e.lat), self: e.i } : null; }).filter(Boolean) }; } },
    { id: 'citydist', ds: 'cities', group: 'urban', w: 1.4, title: 'City Distance', icon: 'compass', color: '#ce93d8', fmt: 'km', ratio: true, minUnder: 20,
      note: 'Straight-line distance between city centres', better: 'Farther = closer to the limit',
      redlines: [50, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000],
      config(r) { const hubs = ['Paris', 'London', 'Berlin', 'Rome', 'Madrid', 'New York City', 'Tokyo', 'Cairo', 'Mumbai', 'Mexico City', 'Sydney', 'Moscow', 'Istanbul', 'Lagos', 'São Paulo', 'Toronto', 'Chicago', 'Amsterdam', 'Vienna', 'Bangkok'];
        const hn = pick(r, hubs); const hub = DS.cities && DS.cities.ents.filter(x => x.name === hn && x.lat != null).sort((a, b) => b.sl - a.sl)[0];
        if (!hub) return { elig: () => false, vals: () => [], prompt: () => '' };
        const d = e => hav(hub.lat, hub.lon, e.lat, e.lon);
        return { elig: e => e.lat != null && e !== hub, vals: e => [d(e)], inelig: e => (e === hub ? `${hn} is the start line. Pick another city.` : `We can't place ${e.name} on the map precisely enough.`),
          prompt: () => `Name a city less than {R} from ${hn}.` }; } },
    { id: 'born', ds: 'people', group: 'culture', w: 2.4, title: 'Birth Years', icon: 'quill', color: '#ff8fd0', fmt: 'year', scale: () => 80, minUnder: 25,
      note: 'Year of birth', better: 'Later = closer',
      redlines: [1500, 1600, 1650, 1700, 1725, 1750, 1775, 1800, 1810, 1825, 1840, 1850, 1860, 1870, 1875, 1880, 1890, 1900, 1910, 1920, 1925, 1930, 1940, 1950, 1960],
      config(r) {
        const k = wpick(r, ['all', 'c', 'a', 's', 'w'], x => ({ all: 1, c: 1, a: 1, s: 1, w: 1 })[x]);
        const noun = { all: 'composer, artist, scientist or writer', c: 'composer', a: 'painter or sculptor', s: 'scientist or inventor', w: 'writer or poet' }[k];
        const test = k === 'all' ? () => true : e => e.f.includes(k);
        return { elig: test, vals: e => e.y, inelig: e => (test(e) ? null : `${e.name} isn't listed as ${an(noun)} ${noun}.`),
          prompt: a => a ? `Name ${an(noun)} ${noun} born before ${a.text} ({R}).` : `Name ${an(noun)} ${noun} born before {R}.`,
          anchors: () => yearAnchors(1490) }; } },
    { id: 'film', ds: 'films', group: 'culture', w: 2, title: 'Movies', icon: 'film', color: '#c49bff', fmt: 'year', scale: () => 25, minUnder: 25,
      note: 'Year of first release', better: 'Later = closer',
      redlines: [1930, 1940, 1950, 1960, 1965, 1970, 1975, 1980, 1983, 1985, 1987, 1990, 1992, 1995, 1997, 2000, 2002, 2005, 2008, 2010, 2012, 2015, 2018, 2020, 2023],
      config() { return { elig: () => true, vals: e => e.y,
        prompt: a => a ? `Name a movie released before ${a.text} ({R}).` : `Name a movie released before {R}.`,
        anchors: () => yearAnchors(1912) }; } },
    { id: 'melt', ds: 'elements', group: 'science', w: 1, title: 'Melting Points', icon: 'flask', color: '#ff7b54', fmt: 'c', scale: R => Math.max(400, 0.5 * Math.abs(R)),
      note: 'Melting point at standard pressure', better: 'Hotter = closer',
      redlines: [-150, -100, -50, 0, 50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 1600, 1800, 2000, 2500, 3000],
      margin: () => 4,
      config() { return { elig: () => true, vals: e => e.mp,
        prompt: a => a ? `Name an element that melts below ${a.text} ({R}).` : `Name an element that melts below {R}.`,
        anchors: () => [{ text: 'the boiling point of water', v: 100 }, { text: 'human body temperature', v: 37 }, { text: 'the hottest temperature ever recorded on Earth', v: 56.7 }, { text: "Venus's surface temperature", v: 464 }]
          .concat(anchorsFrom('elements', ['Gold', 'Silver', 'Iron', 'Copper', 'Lead', 'Tin', 'Aluminium', 'Platinum', 'Titanium'], e => e.mp, n => n.toLowerCase())) }; } },
    { id: 'spop', ds: 'states', group: 'us', w: 0.7, title: 'US States', icon: 'star', color: '#ff6b6b', fmt: 'pop', ratio: true,
      note: '2020 US Census', better: 'More people = closer',
      redlines: [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 25, 30, 35],
      margin: R => R * 0.02,
      config() { return { elig: () => true, vals: e => [e.pop],
        prompt: a => a ? `Name a US state with fewer people than ${a.text} ({R}).` : `Name a US state with fewer than {R} people.`,
        anchors: () => anchorsFrom('states', ['California', 'Texas', 'Florida', 'New York', 'Ohio', 'Georgia', 'Arizona', 'Colorado', 'Oregon'], e => [e.pop]) }; } },
    { id: 'syear', ds: 'states', group: 'us', w: 0.5, title: 'Statehood', icon: 'star', color: '#ff6b6b', fmt: 'year', scale: () => 60, margin: () => 0,
      note: 'Year admitted (original 13: ratification)', better: 'Later = closer',
      redlines: [1789, 1790, 1795, 1800, 1805, 1810, 1815, 1820, 1825, 1830, 1840, 1845, 1850, 1855, 1860, 1865, 1870, 1880, 1889, 1890, 1900, 1910, 1950],
      config() { return { elig: () => true, vals: e => [e.y], prompt: a => a ? `Name a US state that joined the Union before ${a.text} ({R}).` : `Name a US state that joined the Union before {R}.`,
        anchors: () => yearAnchors(1790).filter(a => a.v <= 1960) }; } },
    { id: 'poff', ds: 'presidents', group: 'us', w: 0.5, title: 'Presidents', icon: 'seal', color: '#6c9cff', fmt: 'year', scale: () => 40, margin: () => 0,
      note: 'Year of first inauguration', better: 'Later = closer',
      redlines: [1820, 1830, 1840, 1850, 1860, 1870, 1880, 1890, 1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000],
      config() { return { elig: () => true, vals: e => [e.office], prompt: a => a ? `Name a US president who first took office before ${a.text} ({R}).` : `Name a US president who first took office before {R}.`,
        anchors: () => yearAnchors(1800) }; } },
    /* ----- sports ----- */
    { id: 'stadium', ds: 'stadiums', deps: ['countries'], group: 'sports', w: 1.6, title: 'Stadiums', icon: 'ball', color: '#7ee081', fmt: 'cap', ratio: true, minUnder: 20,
      note: 'Spectator capacity (when sources list several, any of them counts)', better: 'Bigger = closer',
      redlines: [5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 70000, 80000, 100000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS', 'AF'], x => ({ all: 3, EU: 2, AM: 1.5, AS: 1, AF: 0.7 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a stadium or arena${where[k]} that holds fewer people than ${a.text} ({R}).` : `Name a stadium or arena${where[k]} with room for fewer than {R}.`,
          anchors: () => anchorsFrom('stadiums', ['Wembley Stadium', 'Camp Nou', 'Santiago Bernabéu Stadium', 'Old Trafford', 'Allianz Arena', 'San Siro', 'Maracanã Stadium', 'Signal Iduna Park', 'Anfield', 'Madison Square Garden', 'Melbourne Cricket Ground', 'Stade de France'], geoV)
            .concat(anchorsFrom('countries', ['Monaco', 'Liechtenstein', 'San Marino', 'Tuvalu', 'Nauru', 'Palau', 'Andorra', 'Greenland'], e => e.pop.map(p => p * 1e6), n => `the whole population of ${n}`)) }; } },
    { id: 'club', ds: 'clubs', group: 'sports', w: 1.6, title: 'Football Clubs', icon: 'ball', color: '#4cd38a', fmt: 'year', scale: () => 40, minUnder: 25,
      note: 'Year the club was founded', better: 'Later = closer',
      redlines: [1870, 1875, 1880, 1885, 1890, 1895, 1900, 1905, 1910, 1920, 1930, 1945, 1960, 1980, 2000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM'], x => ({ all: 3, EU: 1.5, AM: 1 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a football club${where[k]} founded before ${a.text} ({R}).` : `Name a football club${where[k]} founded before {R}.`,
          anchors: () => yearAnchors(1850) }; } },
    /* ----- music ----- */
    { id: 'album', ds: 'albums', deps: ['films'], group: 'music', w: 1.8, title: 'Albums', icon: 'music', color: '#ff9ecf', fmt: 'year', scale: () => 20, minUnder: 25,
      note: 'Year of first release', better: 'Later = closer',
      redlines: [1960, 1965, 1968, 1970, 1973, 1975, 1978, 1980, 1983, 1985, 1988, 1990, 1993, 1995, 1998, 2000, 2005, 2010, 2015, 2020],
      config() { return { elig: () => true, vals: geoV,
        prompt: a => a ? `Name an album released before ${a.text} ({R}).` : `Name an album released before {R}.`,
        anchors: () => yearAnchors(1955).concat(anchorsFrom('films', ['Titanic', 'Jurassic Park', 'The Lion King', 'Back to the Future', 'Pulp Fiction', 'The Matrix', 'Jaws', 'Toy Story', 'Forrest Gump', 'The Godfather'], e => e.y, n => `the movie ${n}`)) }; } },
    { id: 'band', ds: 'bands', group: 'music', w: 1.4, title: 'Bands', icon: 'music', color: '#f78fb3', fmt: 'year', scale: () => 25, minUnder: 25,
      note: 'Year the band formed', better: 'Later = closer',
      redlines: [1960, 1963, 1965, 1968, 1970, 1973, 1975, 1978, 1980, 1985, 1990, 1995, 2000, 2005, 2010],
      config() { return { elig: () => true, vals: geoV,
        prompt: a => a ? `Name a band formed before ${a.text} ({R}).` : `Name a band formed before {R}.`,
        anchors: () => yearAnchors(1955).concat(anchorsFrom('bands', ['The Beatles', 'The Rolling Stones', 'Queen', 'ABBA', 'Nirvana', 'Coldplay', 'U2', 'Metallica', 'Radiohead', 'Oasis', 'Pink Floyd', 'Led Zeppelin', 'BTS'], geoV)) }; } },
    /* ----- space & science ----- */
    { id: 'launch', ds: 'spacecraft', group: 'science', w: 1.3, title: 'Space Missions', icon: 'rocket', color: '#8ab4ff', fmt: 'year', scale: () => 20, minUnder: 25,
      note: 'Year of launch', better: 'Later = closer',
      redlines: [1960, 1962, 1965, 1968, 1970, 1973, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015],
      config() { return { elig: () => true, vals: geoV,
        prompt: a => a ? `Name a spacecraft or satellite launched before ${a.text} ({R}).` : `Name a spacecraft or satellite launched before {R}.`,
        anchors: () => yearAnchors(1958) }; } },
    /* ----- companies & tech ----- */
    { id: 'company', ds: 'companies', group: 'biz', w: 1.8, title: 'Companies', icon: 'brief', color: '#ffd166', fmt: 'year', scale: () => 60, minUnder: 25,
      note: 'Year the company was founded', better: 'Later = closer',
      redlines: [1700, 1800, 1850, 1870, 1890, 1900, 1910, 1920, 1930, 1945, 1960, 1970, 1980, 1990, 2000],
      config(r) { const k = wpick(r, ['all', 'EU', 'AM', 'AS'], x => ({ all: 3, EU: 1.2, AM: 1.2, AS: 1 })[x]);
        return { elig: whereTest[k], vals: geoV, inelig: e => geoInelig(k, e),
          prompt: a => a ? `Name a company${where[k]} founded before ${a.text} ({R}).` : `Name a company${where[k]} founded before {R}.`,
          anchors: () => yearAnchors(1490).concat(anchorsFrom('companies', COMPANY_ANCH, geoV)) }; } },
    { id: 'game', ds: 'games', group: 'biz', w: 1.6, title: 'Video Games', icon: 'game', color: '#b388ff', fmt: 'year', scale: () => 15, minUnder: 25,
      note: 'Year of first release, on any platform', better: 'Later = closer',
      redlines: [1980, 1985, 1990, 1993, 1995, 1997, 2000, 2003, 2005, 2008, 2010, 2013, 2015, 2018],
      config() { return { elig: () => true, vals: geoV,
        prompt: a => a ? `Name a video game released before ${a.text} ({R}).` : `Name a video game released before {R}.`,
        anchors: () => yearAnchors(1975).concat(anchorsFrom('games', GAME_ANCH, geoV)) }; } }
  ];
  // minimum number of valid answers per question type (big lists need plenty; country-sized lists are small by nature)
  const MIN_ANSWERS = { club: 75, company: 75, album: 75, band: 75, game: 75, launch: 60, stadium: 75, lake: 75, river: 75, island: 75, tower: 60,
    citypop: 75, citylat: 75, citydist: 60, peak: 75, born: 75, film: 75, pop: 8, area: 8, dist: 8, melt: 10, poff: 10, syear: 10, spop: 10 };
  T.forEach(t => { if (MIN_ANSWERS[t.id]) t.minUnder = MIN_ANSWERS[t.id]; });
  const TPL = Object.fromEntries(T.map(t => [t.id, t]));

  /* ---------- rounds ---------- */
  const scaleOf = (tpl, R) => (tpl.ratio ? R : tpl.scale(R));
  // best value strictly under the limit (benefit of the doubt when sources disagree), or null
  function bestUnder(vs, R) { let b = null; for (const x of vs) if (x < R && (b === null || x > b)) b = x; return b; }

  function genRound(tid, r) {
    const tpl = TPL[tid], E = ents(tpl.ds);
    for (let t = 0; t < 150; t++) {
      const cfg = tpl.config(r);
      let R, anchor = null;
      const as = cfg.anchors ? cfg.anchors() : [];
      if (as.length && r() < 0.5) { anchor = pick(r, as); R = anchor.v; } else R = pick(r, tpl.redlines);
      if (!(R > 0) && tpl.ratio) continue;
      const bu = new Map(), under = [], over = [];
      let fair = true;
      const m = tpl.margin ? tpl.margin(R) : null;
      for (const e of E) {
        if (!cfg.elig(e) || (anchor && anchor.self === e.i && (anchor.sds || tpl.ds) === tpl.ds)) continue; // the reference itself is not an answer
        const vs = cfg.vals(e); if (!vs || !vs.length) continue;
        if (m !== null) {
          for (const x of vs) if (m > 0 && Math.abs(x - R) < m) fair = false;
          const rg = cfg.range && cfg.range(e);
          if (rg && R >= Math.min(rg[0], ...vs) - m && R <= Math.max(rg[1], ...vs) + m) fair = false;
          if (!fair) break;
        }
        const b = bestUnder(vs, R);
        if (b === null) over.push(e); else { bu.set(e.i, b); under.push(e); }
      }
      if (!fair || under.length < (tpl.minUnder || 5) || over.length < 2) continue;
      under.sort((a, b) => bu.get(b.i) - bu.get(a.i) || b.sl - a.sl);
      const minOf = e => Math.min(...cfg.vals(e));
      over.sort((a, b) => minOf(a) - minOf(b) || b.sl - a.sl);
      const S = scaleOf(tpl, R), F = tpl.ratio ? 0 : R - S, M = R + S * 0.32;
      return {
        tid, ds: tpl.ds, title: tpl.title, icon: tpl.icon, color: tpl.color, fmt: tpl.fmt, note: [tpl.note, cfg.note].filter(Boolean).join(' · '),
        better: tpl.better, R, S, F, M, prompt: cfg.prompt(anchor), Rtext: fmtRed(tpl.fmt, R), anchor: anchor ? anchor.text : '', anchorSelf: anchor && (anchor.sds || tpl.ds) === tpl.ds ? anchor.self : -1,
        city: cfg.city || '', cfg, bu, best: bu.get(under[0].i),
        under: under.map(e => e.i), over: over.slice(0, 25).map(e => e.i), nUnder: under.length
      };
    }
    return null;
  }
  const basePts = (round, v) => { const g = Math.min(1, Math.max(0, (round.R - v) / round.S)); return Math.max(10, Math.round(1000 * Math.pow(1 - g, 3) / 10) * 10); };
  const PERFECT = 200;
  function judge(round, e) {
    const cfg = round.cfg;
    if (round.anchorSelf === e.i) return { ok: false, msg: `${e.name} is the limit itself. Name something else.` };
    if (!cfg.elig(e)) return { ok: false, msg: (cfg.inelig && cfg.inelig(e)) || `${e.name} doesn't count this lap.` };
    const vs = cfg.vals(e);
    if (!vs || !vs.length) return { ok: false, msg: `We don't have a reliable value for ${e.name}. Try another.` };
    const b = bestUnder(vs, round.R);
    if (b === null) { const v = Math.min(...vs); return { ok: true, over: true, v, pts: 0 }; }
    const perfect = b >= round.best;
    return { ok: true, over: false, v: b, pts: basePts(round, b), perfect };
  }
  function lapScore(lap, mult) {
    if (lap.status === 'blown') return 0;
    const safe = lap.answers.filter(a => !a.over); if (!safe.length) return 0;
    const best = Math.max(...safe.map(a => a.pts)), perfect = safe.some(a => a.perfect);
    return Math.round((best + (perfect ? PERFECT : 0)) * mult);
  }
  const bestAnswer = lap => lap.answers.filter(a => !a.over).sort((a, b) => b.pts - a.pts)[0] || null;
  function tier(a) {
    if (!a || a.over) return { k: 'tx', label: 'Blown', emoji: '💥' };
    if (a.perfect) return { k: 't1', label: 'Perfect', emoji: '🟪' };
    if (a.pts >= 850) return { k: 't2', label: 'Close call', emoji: '🟩' };
    if (a.pts >= 600) return { k: 't3', label: 'Good', emoji: '🟨' };
    return { k: 't4', label: 'Safe', emoji: '🟧' };
  }
  const lapTier = lap => (lap.status === 'blown' ? tier(null) : tier(bestAnswer(lap)));

  /* ---------- schedules ---------- */
  const EPOCH = [2026, 10, 29]; // 29 Nov 2026 (the day Redline was built) = Daily #1
  // One reset moment for everyone: RESET_HOUR o'clock in RESET_TZ (default midnight, Brussels time)
  const CFG = (typeof window !== 'undefined' && window.RL_CONFIG) || {};
  const RESET_TZ = CFG.RESET_TZ || 'Europe/Brussels', RESET_HOUR = CFG.RESET_HOUR || 0;
  let tzFmt = null; try { tzFmt = new Intl.DateTimeFormat('en-CA', { timeZone: RESET_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (e) { /* old browser: local time */ }
  function dayNumber(d = new Date()) {
    const t = new Date(+d - RESET_HOUR * 36e5); let a;
    if (tzFmt) { const p = {}; tzFmt.formatToParts(t).forEach(x => { p[x.type] = +x.value; }); a = Date.UTC(p.year, p.month - 1, p.day); }
    else a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.floor((a - Date.UTC(...EPOCH)) / 864e5) + 1;
  }
  function msToReset(now = Date.now()) { // next moment the day number changes (to the second)
    const n = dayNumber(new Date(now)); let lo = now, hi = now + 26 * 36e5;
    while (hi - lo > 500) { const m = (lo + hi) / 2; if (dayNumber(new Date(m)) > n) hi = m; else lo = m; }
    return hi - now;
  }
  function dayDate(n) { const d = new Date(EPOCH[0], EPOCH[1], EPOCH[2]); d.setDate(d.getDate() + n - 1); return d; }
  const needs = t => [...new Set(['countries', t.ds, ...(t.deps || [])])];
  // geography vs everything else: each daily has 2 geography laps and 3 from other themes
  const GEO = new Set(['pop', 'area', 'dist', 'peak', 'lake', 'river', 'island', 'tower', 'citypop', 'citylat', 'citydist', 'spop']);
  // Days are chosen in order from Daily #1, so each day can avoid what the previous days just had:
  // a question type from the last 3 days is much less likely, and so is a theme (group) from yesterday.
  const dayMemo = [];
  function dailyTemplates(n) {
    if (n < 1) return { chosen: [] };
    for (let d = dayMemo.length + 1; d <= n; d++) dayMemo[d - 1] = pickDay(d);
    return { chosen: dayMemo[n - 1] };
  }
  function pickDay(n) {
    const r = rng('redline5-daily-' + n);
    const recent = new Map(), yGroups = new Set();
    for (let k = 1; k <= 3; k++) { const p = dayMemo[n - 1 - k]; if (!p) continue; p.forEach(t => recent.set(t.id, Math.max(recent.get(t.id) || 0, 4 - k))); if (k === 1) p.forEach(t => yGroups.add(t.group)); }
    const weight = t => t.w * (recent.has(t.id) ? [1, 0.35, 0.15, 0.06][recent.get(t.id)] : 1) * (yGroups.has(t.group) ? 0.6 : 1);
    const chosen = [], groups = {};
    const take = (geo, k) => { for (let j = 0; j < k; j++) {
      const pool = T.filter(t => GEO.has(t.id) === geo && !chosen.includes(t) && !groups[t.group] && !chosen.some(c => c.ds === t.ds));
      if (!pool.length) break; const t = wpick(r, pool, weight); chosen.push(t); groups[t.group] = 1; } };
    take(true, 2); take(false, 3);
    for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }
    return chosen;
  }
  async function dailyPlan(n) {
    const { chosen } = dailyTemplates(n);
    await Promise.all([...new Set(chosen.flatMap(needs))].map(ensure));
    return chosen.map((t, i) => {
      let round = genRound(t.id, rng(`d3-${n}:${i}`));
      if (!round) round = genRound(t.id, rng(`d3-${n}:${i}b`));
      if (!round) round = genRound('pop', rng(`d3-${n}:${i}c`));
      round.mult = i === 4 ? 2 : 1;
      round.tag = i === 4 ? 'Final lap ×2' : '';
      return round;
    });
  }
  const pace = i => 1 + 0.25 * Math.min(8, Math.floor(i / 4));
  async function enduranceLap(seed, i, prevTid) {
    const r = rng(`e3-${seed}:${i}`);
    const t = wpick(r, T.filter(x => x.id !== prevTid), x => x.w);
    await Promise.all(needs(t).map(ensure));
    let round = genRound(t.id, r) || genRound(t.id, rng(`e3-${seed}:${i}b`)) || genRound('pop', rng(`e3-${seed}:${i}c`));
    const p = pace(i);
    round.mult = p;
    round.tag = p > 1 ? `Pace ×${p}` : '';
    return round;
  }

  /* ---------- challenge codes (letters + digits only) ---------- */
  const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let n = 1n; for (const b of bytes) n = (n << 8n) | BigInt(b);
    let s = ''; while (n > 0n) { s = B62[Number(n % 62n)] + s; n /= 62n; }
    return s;
  }
  function decode(s) {
    try {
      let n = 0n; for (const ch of s) { const k = B62.indexOf(ch); if (k < 0) return null; n = n * 62n + BigInt(k); }
      const bytes = []; while (n > 1n) { bytes.unshift(Number(n & 255n)); n >>= 8n; }
      if (n !== 1n) return null;
      return JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
    } catch (e) { return null; }
  }

  G.RL = { DS, T, TPL, norm, rng, ensure, ents, resolve, genRound, judge, basePts, PERFECT, lapScore, bestAnswer, tier, lapTier,
    fmt, fmtTick, fmtGap, dayNumber, msToReset, dayDate, dailyTemplates, dailyPlan, enduranceLap, encode, decode, an, keysFor,
    setLoader: f => { loader = f; } };
})(typeof window !== 'undefined' ? window : globalThis);
