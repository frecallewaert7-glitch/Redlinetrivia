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
  const an = w => (/^(eu|uni|use|one|us )/i.test(w) ? 'a' : /^[aeiou]/i.test(w) ? 'an' : 'a');

  /* ---------- answer keys (what a player may type) ---------- */
  const MTN_WORDS = /\b(mount|mt|mountain|mountains|peak|pk|volcano|volcan|monte|mont|mt|pic|pico|piz|pizzo|cerro|nevado|nevados|gunung|jebel|jabal|djebel|jbel|dag|dagi|shan|san|zan|yama|dake|massif|hill|the)\b/g;
  // primary keys: the name and its aliases as written; derived keys: shortcuts (surname, 'Kilimanjaro' for 'Mount Kilimanjaro'…)
  function keysFor(kind, name, aliases) {
    const prim = new Set([name, ...aliases].map(norm).filter(Boolean)), out = new Set();
    for (const s of [name, ...aliases]) {
      const k = norm(s); if (!k) continue;
      if (kind === 'mountains') { const b = k.replace(MTN_WORDS, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'lakes' || kind === 'rivers' || kind === 'islands' || kind === 'rivers1000' || kind === 'biglakes' || kind === 'bigislands') { const b = k.replace(/\b(lake|lakes|lago|lac|loch|lough|river|rio|riviere|fluss|island|islands|isle|isla|ile|the)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'clubs' || kind === 'clwinners' || kind === 'engch') { const b = k.replace(/\b(f ?c|c ?f|a ?f ?c|s ?c|s ?v|f ?k|club|de|futbol|football|calcio|fussball|association|athletic|ac|as|cd|ss|sl|ca|cr|se|kv|rsc|vfl|vfb|tsg|bv|afc|cf|fc)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (kind === 'albums' || kind === 'games' || kind === 'bands' || kind === 'companies' || kind === 'companies2' || kind === 'albums2') { const b = k.replace(/^the /, '').replace(/\b(inc|ltd|plc|corporation|corp|company|co|group|ag|sa|gmbh|llc|holdings)\b/g, kind === 'companies' || kind === 'companies2' ? ' ' : '$&').replace(/\s+/g, ' ').trim(); if (b.length >= 2 && b !== k) out.add(b); }
      if (kind === 'volcanoes') { const b = k.replace(MTN_WORDS, ' ').replace(/\b(volcano|volcan|vulcano)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      const STRIP = { waterfalls: /\b(falls|fall|waterfall|cascade|cascada|chutes|the)\b/g, deserts: /\b(desert|the)\b/g, bridges: /\b(bridge|viaduct|the)\b/g, castles: /\b(castle|chateau|schloss|burg|castillo|castello|the)\b/g,
        battles: /\b(battle|siege|of|the)\b/g, broadway: /\b(the|musical)\b/g, food: /\b(the|restaurants?|inc|co|company)\b/g,
        deserts2: /\b(desert|the)\b/g, broadway2: /\b(the|musical)\b/g, stadiums2: /\b(stadium|stadion|stadio|estadio|stade|arena|the)\b/g, natparks: /\b(national|park|the)\b/g, airports: /\b(international|airport|the)\b/g, museums: /\b(museum|the|of|national)\b/g, fastfood: /\b(the|restaurants?|inc|co|company|pizza|coffee)\b/g, themeparks: /\b(the|park|theme)\b/g };
      if (STRIP[kind]) { const b = k.replace(STRIP[kind], ' ').replace(/\s+/g, ' ').trim(); if (b.length >= 3) out.add(b); }
      if (['films', 'songs', 'novels', 'tvseries', 'broadway', 'boardgames', 'gamesales', 'booksales', 'landmarks', 'pixarbox', 'bondbox', 'bestpic', 'topgross', 'topgrossyear', 'pixar', 'disney', 'bond', 'mcu', 'eurovision', 'grammy', 'tallbuildings', 'anim', 'emmy', 'billboard', 'spotify', 'albums2', 'books', 'series', 'ytvid', 'franch', 'broadway2'].includes(kind)) {
        const b = k.replace(/^(the|a|an) /, ''); if (b.length >= 2) out.add(b);
        const c = norm(String(s).split(/[:–—]/)[0]); if (c.length >= 3 && c !== k) out.add(c);
      }
      if (['people', 'athletes', 'f1champs', 'ballondor', 'f1wins', 'clgoals', 'tennisno1', 'insta', 'intgoals', 'plgoals', 'wcgoals', 'transfers', 'tennis', 'golf', 'masters', 'tour', 'actor', 'actress', 'authors', 'presh', 'ukpm', 'peace', 'nobellit'].includes(kind)) {
        const w = k.split(' '); if (w.length > 1) {
          const last = w[w.length - 1];
          if (last.length >= 3 && !/^(ii|iii|jr|sr)$/.test(last)) out.add(last);
          if (w.length > 2 && /^(van|von|de|da|di|du|del|la|le|ter|ten)$/.test(w[w.length - 2])) out.add(w.slice(-2).join(' '));
        }
      }
      if (['countries', 'states', 'elements', 'highpoints', 'eu', 'nato', 'wchosts', 'esccountries', 'lifeexp', 'gdppc', 'olympgold', 'nobelc', 'wcapps', 'unjoin', 'medage'].includes(kind)) { const b = k.replace(/^(the|republic of|kingdom of|state of) /, ''); if (b) out.add(b); }
    }
    for (const k of prim) out.delete(k);
    return { prim: [...prim], der: [...out] };
  }

  /* ---------- datasets ---------- */
  // big datasets load on demand; RL_CONFIG.DATA can point them elsewhere (e.g. artifact asset URLs)
  // third wave of closed lists (Dec 2026): all share the generic row shape
  const WAVE3 = ['lifeexp', 'gdppc', 'olympgold', 'nobelc', 'capelev', 'metro', 'deserts2', 'ecoc', 'stcap', 'natparks', 'airports', 'museums', 'themeparks', 'companies2', 'fastfood', 'social', 'langs', 'insta', 'ytch', 'ytvid', 'intgoals', 'plgoals', 'wcgoals', 'transfers', 'engch', 'stadiums2', 'wcapps', 'tennis', 'golf', 'masters', 'tour', 'actor', 'actress', 'anim', 'emmy', 'broadway2', 'billboard', 'spotify', 'albums2', 'tours', 'franch', 'pokemon', 'books', 'series', 'authors', 'elemz', 'elemdens', 'planets', 'presh', 'ukpm', 'peace', 'nobellit', 'discog', 'serfilms', 'f1wins', 'clgoals', 'animos', 'tennisno1', 'bekings', 'unjoin', 'medage', 'starea', 'elemdisc'];
  const WAVE5 = ['discog2', 'serfilms2', 'nbat', 'nflsb', 'f1dc', 'f1cc', 'oly5', 'davis', 'darts', 'snooker', 'laliga', 'seriea', 'bund', 'belch', 'escdeb', 'bna', 'asterix', 'tintin', 'dahl', 'hpbooks', 'mkart', 'gta', 'zelda', 'pkmngames', 'iphone', 'windows', 'popes', 'frpres', 'dechanc', 'unsg', 'ukmon', 'spacec', 'disneyp', 'fert', 'coast', 'temp', 'rain', 'gdp', 'euroz', 'schengen', 'regpop', 'usev', 'e8', 'mlbws', 'nhlsc', 'tdfr', 'tdfc', 'emmyc', 'trek', 'brown', 'nlmon', 'moons2', 'elev', 'forest', 'hdi', 'ushigh'];
  const FILES = Object.assign(Object.fromEntries(WAVE3.concat(WAVE5).map(k => [k, 'data/' + k + '.json'])), { mountains: 'data/mountains.json', people: 'data/people.json', films: 'data/films.json', lakes: 'data/lakes.json', rivers: 'data/rivers.json', islands: 'data/islands.json', buildings: 'data/buildings.json', cities: 'data/cities.json', stadiums: 'data/stadiums.json', clubs: 'data/clubs.json', albums: 'data/albums.json', bands: 'data/bands.json', spacecraft: 'data/spacecraft.json', companies: 'data/companies.json', games: 'data/games.json',
    athletes: 'data/athletes.json', songs: 'data/songs.json', moons: 'data/moons.json', discovery: 'data/discovery.json', proglangs: 'data/proglangs.json', consoles: 'data/consoles.json', volcanoes: 'data/volcanoes.json', waterfalls: 'data/waterfalls.json', deserts: 'data/deserts.json', bridges: 'data/bridges.json', novels: 'data/novels.json', tvseries: 'data/tvseries.json', animals: 'data/animals.json', characters: 'data/characters.json', carbrands: 'data/carbrands.json', highpoints: 'data/highpoints.json', capitals: 'data/capitals.json', eu: 'data/eu.json', nato: 'data/nato.json', wchosts: 'data/wchosts.json', rivers1000: 'data/rivers1000.json', biglakes: 'data/biglakes.json', bigislands: 'data/bigislands.json', tallbuildings: 'data/tallbuildings.json', bestpic: 'data/bestpic.json', topgross: 'data/topgross.json', topgrossyear: 'data/topgrossyear.json', pixar: 'data/pixar.json', disney: 'data/disney.json', bond: 'data/bond.json', mcu: 'data/mcu.json', eurovision: 'data/eurovision.json', esccountries: 'data/esccountries.json', grammy: 'data/grammy.json', f1champs: 'data/f1champs.json', clwinners: 'data/clwinners.json', ballondor: 'data/ballondor.json', pixarbox: 'data/pixarbox.json', bondbox: 'data/bondbox.json', food: 'data/food.json', boardgames: 'data/boardgames.json', artists: 'data/artists.json', gamesales: 'data/gamesales.json', booksales: 'data/booksales.json', broadway: 'data/broadway.json', castles: 'data/castles.json', battles: 'data/battles.json', hosts: 'data/hosts.json' }, (G.RL_CONFIG && G.RL_CONFIG.DATA) || {});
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
    stadiums: j => geo(j), clubs: j => geo(j), albums: j => geo(j), bands: j => geo(j), spacecraft: j => geo(j), companies: j => geo(j), games: j => geo(j),
    athletes: j => geo(j), songs: j => geo(j), moons: j => geo(j), discovery: j => geo(j), proglangs: j => geo(j), consoles: j => geo(j), volcanoes: j => geo(j), waterfalls: j => geo(j), deserts: j => geo(j), bridges: j => geo(j), novels: j => geo(j), tvseries: j => geo(j), animals: j => geo(j), characters: j => geo(j), carbrands: j => geo(j), highpoints: j => geo(j), capitals: j => geo(j), eu: j => geo(j), nato: j => geo(j), wchosts: j => geo(j), rivers1000: j => geo(j), biglakes: j => geo(j), bigislands: j => geo(j), tallbuildings: j => geo(j), bestpic: j => geo(j), topgross: j => geo(j), topgrossyear: j => geo(j), pixar: j => geo(j), disney: j => geo(j), bond: j => geo(j), mcu: j => geo(j), eurovision: j => geo(j), esccountries: j => geo(j), grammy: j => geo(j), f1champs: j => geo(j), clwinners: j => geo(j), ballondor: j => geo(j), pixarbox: j => geo(j), bondbox: j => geo(j), food: j => geo(j), boardgames: j => geo(j), artists: j => geo(j), gamesales: j => geo(j), booksales: j => geo(j), broadway: j => geo(j), castles: j => geo(j), battles: j => geo(j), hosts: j => geo(j)
  };
  WAVE3.concat(WAVE5).forEach(k => { BUILD[k] = j => geo(j); });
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
    year: v => (v === 1 ? 'ancient times' : String(Math.round(v))), yearTick: v => String(Math.round(v)),
    c: v => sgn(nf(v, 1) + ' °C', v), cTick: v => sgn(nf(v, 0) + '°', v),
    deg: v => nf(v, 2) + '°', degTick: v => nf(v, 0) + '°',
    len: v => nf(v, v < 10 ? 1 : 0) + ' km', lenTick: v => (v >= 1000 ? nf(v / 1000, 1) + 'K' : nf(v, 0)),
    cpop: v => v >= 1e6 ? nf(v / 1e6, 2) + 'M' : nf(v / 1000, 0) + 'K', cpopLong: v => (v >= 1e6 ? nf(v / 1e6, 2) + ' million' : nf(v)), cpopTick: v => v >= 1e6 ? nf(v / 1e6, 1) + 'M' : v === 0 ? '0' : nf(v / 1000, 0) + 'K'
  };
  FMT.dens = v => nf(v, v < 10 ? 1 : 0) + ' people/km²'; FMT.densTick = v => nf(v, 0);
  FMT.age = v => nf(v, 0) + ' years old'; FMT.ageTick = v => nf(v, 0);
  FMT.usdm = v => (v >= 1000 ? '$' + nf(v / 1000, 2) + ' billion' : '$' + nf(v, 0) + ' million'); FMT.usdmTick = v => '$' + nf(v, 0) + 'M';
  FMT.usdbn = v => '$' + nf(v, 2) + ' billion'; FMT.usdbnTick = v => '$' + nf(v, 1) + 'B';
  FMT.inh = v => (v >= 1 ? nf(v, 2) + ' million' : nf(Math.round(v * 1e6))) + ' inhabitants'; FMT.inhTick = v => (v >= 1 ? nf(v, 1) + 'M' : nf(v * 1000, 0) + 'K');
  FMT.kmh = v => nf(v, 1) + ' km/h'; FMT.kmhTick = v => nf(v, 0);
  FMT.msold = v => nf(v, 2) + ' million'; FMT.msoldTick = v => nf(v, 0) + 'M';
  FMT.perf = v => nf(v, 0) + ' performances'; FMT.perfTick = v => (v >= 1000 ? nf(v / 1000, 1) + 'K' : nf(v, 0));
  FMT.mtx = v => nf(v, v < 10 ? 1 : 0) + ' m'; FMT.mtxTick = v => nf(v, 0);
  { const U = (k, f, t) => { FMT[k] = f; FMT[k + 'Tick'] = t; };
    const big = (v, w) => (v >= 1000 ? nf(v / 1000, 2) + ' billion ' : nf(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' million ') + w;
    const bigT = v => (v >= 1000 ? nf(v / 1000, 1) + 'B' : nf(v, 0) + 'M');
    const cnt = w => v => nf(v, 0) + ' ' + (v === 1 ? w.replace(/s$/, '') : w), plain = v => nf(v, 0), kT = v => (v >= 1000 ? nf(v / 1000, 0) + 'K' : nf(v, 0));
    U('yrs', v => nf(v, 1) + ' years', v => nf(v, 0)); U('usd', v => '$' + nf(v, 0), v => (v >= 1000 ? '$' + nf(v / 1000, 0) + 'K' : '$' + nf(v, 0)));
    U('mpax', v => nf(v, 1) + ' million passengers', v => nf(v, 0) + 'M'); U('bn', v => nf(v, 2) + ' billion streams', v => nf(v, 1) + 'B');
    U('mcop', v => big(v, 'copies'), bigT); U('goals', cnt('goals'), plain); U('eurm', v => '€' + nf(v, 1) + ' million', v => '€' + nf(v, 0) + 'M');
    U('titles', cnt('titles'), plain); U('seats', cnt('seats'), kT); U('wcs', cnt('World Cups'), plain); U('golds', cnt('gold medals'), plain);
    U('dex', v => '#' + nf(v, 0), plain); U('laur', cnt('Nobel laureates'), plain); U('cm', v => nf(v, 0) + ' cm', plain); U('z', v => nf(v, 0), plain);
    U('gcm', v => (v < 0.01 ? nf(v, 5) : nf(v, 2)) + ' g/cm³', v => nf(v, v < 1 ? 1 : 0)); U('mfol', v => big(v, 'followers'), bigT); U('msub', v => big(v, 'subscribers'), bigT);
    U('bnv', v => nf(v, 2) + ' billion views', v => nf(v, 1) + 'B'); U('musr', v => big(v, 'users'), bigT); U('locs', cnt('locations'), kT);
    U('wins', cnt('Grand Prix wins'), plain); U('weeks', cnt('weeks'), plain);
    U('sbw', cnt('Super Bowl wins'), plain); U('cups', cnt('Stanley Cups'), plain); U('pct', v => nf(v, v < 10 ? 1 : 0) + '%', v => nf(v, 0) + '%'); U('hdi', v => v.toFixed(3), v => v.toFixed(2)); U('wins2', cnt('wins'), plain); U('wtitles', cnt('world titles'), plain); U('ev', cnt('electoral votes'), plain); U('mm', v => nf(v, 0) + ' mm', kT);
    U('kids', v => nf(v, Number.isInteger(v) ? 0 : 2) + ' children', v => nf(v, 1)); U('usdt', v => (v >= 1e6 ? '$' + nf(v / 1e6, v % 1e6 ? 2 : 0) + ' trillion' : '$' + nf(v / 1000, 0) + ' billion'), v => (v >= 1e6 ? '$' + nf(v / 1e6, 1) + 'T' : '$' + nf(v / 1000, 0) + 'B'));
    U('mvis', v => nf(v, 2) + ' million visitors', v => nf(v, v < 10 ? 1 : 0) + 'M'); U('mspk', v => big(v, 'speakers'), bigT); }
  // "more than X" laps run on negated values internally; these formats show the real (positive) numbers
  Object.keys(FMT).forEach(k => { if (k.endsWith('Tick')) { const b = k.slice(0, -4); FMT[b + 'RTick'] = v => FMT[k](-v); } else FMT[k + 'R'] = v => FMT[k](-v); });
  const fmt = (k, v) => FMT[k](v);
  const fmtTick = (k, v) => FMT[k + 'Tick'](v);
  // A value that rounds to the limit itself ("75 people/km²" in a "fewer than 75" lap) looks like a mistake.
  // Show it with just enough decimals to see which side of the limit it is on, never rounding across the limit.
  function fmtVs(k, v, R) {
    const s = fmt(k, v);
    if (v === R || !(v > 0) || !(R > 0) || s !== fmt(k, R)) return s;
    const m = s.match(/\d[\d,]*(?:\.\d+)?/); if (!m) return s;
    const shown = parseFloat(m[0].replace(/,/g, '')); if (!(shown > 0)) return s;
    const f = Math.pow(10, Math.round(Math.log10(shown / v))), x = v * f, L = R * f;
    for (let d = 1; d <= 4; d++) {
      const p = Math.pow(10, d); let y = Math.round(x * p) / p;
      if (d === 4 && y === Math.round(L * p) / p) y = v < R ? Math.floor(x * p) / p : Math.ceil(x * p) / p;
      if (y !== Math.round(L * p) / p || d === 4) return s.replace(m[0], y.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
    }
    return s;
  }
  const fmtRed = (k, v) => (k.endsWith('R') ? fmtRed(k.slice(0, -1), -v) : k === 'pop' ? FMT.popLong(v) : k === 'cpop' ? FMT.cpopLong(v) : fmt(k, v));
  function fmtGap(k, d) {
    if (k.endsWith('R') && FMT[k.slice(0, -1)]) return fmtGap(k.slice(0, -1), d);
    if (k === 'year') { const y = Math.round(d); return y === 0 ? 'same year' : `${y} year${y === 1 ? '' : 's'}`; }
    if (k === 'c') return nf(d, 1) + ' °C';
    if (k === 'deg') return nf(d, 2) + '°';
    if (k === 'z' || k === 'dex') return nf(d, 0);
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
  // extra reference events, used only by the newer question types (the older ones keep their exact draws for Daily #1-#3)
  const EVENTS2 = [['the euro coins and notes arrived', 2002], ['Facebook was founded', 2004], ['YouTube launched', 2005], ['the first Harry Potter book', 1997], ['the Beatles split up', 1970], ['Elvis Presley died', 1977], ['the Soviet Union broke up', 1991], ['the COVID-19 pandemic began', 2020], ['the 2008 financial crisis', 2008]];
  const EVENTS3 = [['the first modern Olympic Games', 1896], ['the Wall Street Crash', 1929], ['the first FIFA World Cup', 1930], ['Queen Elizabeth II was crowned', 1953], ['the Chernobyl disaster', 1986],
    ['Nelson Mandela walked free', 1990], ['the Channel Tunnel opened', 1994], ['Google was founded', 1998], ['Wikipedia launched', 2001], ['Instagram launched', 2010], ['the first Star Wars movie came out', 1977], ['Pac-Man arrived in arcades', 1980]];
  // ev: a general reference event (as opposed to one from the question's own list); these are rationed across days, see dayRound
  const yearAnchors2 = lo => EVENTS.concat(EVENTS2).filter(e => e[1] >= lo).map(([t, v]) => ({ text: t, v, ev: true }));
  const yearAnchors3 = lo => EVENTS.concat(EVENTS2, EVENTS3).filter(e => e[1] >= lo).map(([t, v]) => ({ text: t, v, ev: true }));
  const yearAnchors = lo => EVENTS.filter(e => e[1] >= lo).map(([t, v]) => ({ text: t, v, ev: true }));
  const BIG_C = ['Tokyo', 'Paris', 'London', 'New York City', 'Mexico City', 'Cairo', 'Lagos', 'Mumbai', 'Istanbul', 'Moscow', 'Berlin', 'Madrid', 'Rome', 'Seoul', 'Bangkok', 'Sydney', 'Toronto', 'Buenos Aires', 'Amsterdam', 'Dubai'];
  const FAMOUS_C = ['Canada', 'France', 'Germany', 'Italy', 'Spain', 'Japan', 'Brazil', 'Mexico', 'United Kingdom', 'Australia', 'Argentina', 'Egypt', 'South Korea', 'Netherlands',
    'Sweden', 'Greece', 'Portugal', 'Poland', 'Turkey', 'Nigeria', 'Kenya', 'Thailand', 'Vietnam', 'Peru', 'Chile', 'Norway', 'Ireland', 'New Zealand', 'Switzerland', 'Belgium',
    'Iran', 'Saudi Arabia', 'Colombia', 'South Africa', 'Ethiopia', 'Philippines', 'Indonesia', 'Morocco', 'Cuba', 'Austria', 'Denmark', 'Finland', 'Iceland', 'Jamaica', 'Luxembourg', 'Estonia', 'Malta'];
  const cPop = e => e.pop, cArea = e => [e.area].concat(e.x.aa || []);
  const geoV = e => e.v;
  const theC = n => (/^(United States|United Kingdom|Netherlands|Philippines|Czech Republic|United Arab Emirates|Bahamas|Gambia|Maldives|Dominican Republic)$/.test(n) ? 'the ' + n : n);
  const theName = n => (/^(Big Ben|Taipei 101|Burj Khalifa|Tokyo Skytree|Loch Ness|Lake |Manhattan|Sicily|Ireland|Iceland|Great Britain|Tasmania|Bali|Majorca|Corsica|Crete|Jamaica|Cyprus|Long Island|Sri Lanka|Taiwan)/.test(n) ? n : 'the ' + n);
  const where = { all: '', EU: ' in Europe', AS: ' in Asia', AF: ' in Africa', AM: ' in the Americas', OC: ' in Oceania' };
  const whereTest = { all: () => true, EU: e => e.reg.includes('EU'), AS: e => e.reg.includes('AS'), AF: e => e.reg.includes('AF'), AM: e => e.reg.includes('NA') || e.reg.includes('SA'), OC: e => e.reg.includes('OC') };
  const geoInelig = (k, e) => (whereTest[k](e) ? null : `${e.name}${e.note ? ` (${e.note})` : ''} isn't${where[k]}.`);
  const COMPANY_ANCH = ['Apple=Apple Inc.', 'Microsoft', 'Google', 'Amazon', 'Nike', 'The Coca-Cola Company', 'IKEA', 'Samsung', 'Nintendo', 'Ford Motor Company', 'The Lego Group', 'Netflix', 'Tesla, Inc.'];
  const GAME_ANCH = ['Pong', 'Tetris', 'Super Mario Bros.', 'Minecraft', 'Fortnite', 'Pac-Man', 'The Legend of Zelda', 'Grand Theft Auto V', 'Space Invaders', 'Doom', 'Pokémon Red and Blue', 'The Sims'];
  const peakNames = ['Mount Everest', 'K2', 'Mont Blanc', 'Matterhorn', 'Mount Kilimanjaro', 'Mount Fuji', 'Denali', 'Aconcagua', 'Mount Elbrus', 'Mount Whitney', 'Ben Nevis', 'Mount Kenya', 'Mount Kosciuszko', 'Zugspitze', 'Mount Olympus', 'Table Mountain', 'Mount Vesuvius'];

  // fun units: "10 Belgiums", "3 Eiffel Towers stacked"
  const units = list => list.flatMap(([label, size, ns]) => ns.map(n => ({ text: `${n} ${label}`, v: n * size })));
  const RL_norm = t => norm(t);
  // starts-with test that forgives a leading "The"
  const startsWith = (e, L) => { const n = RL_norm(e.name).toUpperCase(); return n.startsWith(L) || n.replace(/^THE /, '').startsWith(L); };
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T', 'W'];
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  // twists keep the same kind of list from feeling samey: a letter, a window ("from the 1980s"), a floor ("but at least ..."), or a flipped line
  const Q = o => (o.qual ? ` (${o.qual})` : '');
  const NO_LIMITERS = true; // no 'from the 1980s' / 'but at least …' extra limits: every answer on the list counts, the scoring does the rest
  function yearQ(o) {
    const flip = !!o.flip, sg = flip ? -1 : 1;
    return { id: o.id, ds: o.ds, deps: o.deps, group: o.group, fam: o.fam, topic: o.topic, known: o.known, w: o.w || 1.2, title: flip ? o.title + ', flipped' : o.title, icon: o.icon, color: o.color, fmt: flip ? 'yearR' : 'year',
      scale: () => o.scale || 25, minUnder: flip ? Math.min(o.min || 40, 15) : o.min || 40, flip, _o: o,
      note: o.qualNote ? o.qualNote + ' · ' + o.note : o.note, better: flip ? 'Earlier = closer' : 'Later = closer',
      redlines: flip ? (o.redlinesF || o.redlines).map(x => -x) : o.redlines,
      config(r) {
        const v = o.variants ? wpick(r, o.variants, x => x[2] || 1) : null;
        const noun = v ? v[0] : o.noun, key = v && v[1];
        const test = (key ? e => (e.note || '').toLowerCase().includes(key.toLowerCase()) : () => true);
        const reg = o.regions ? wpick(r, ['all', 'EU', 'AM', 'AS'], x => ({ all: 3, EU: 1.5, AM: 1, AS: 1 })[x]) : 'all';
        const base = e => test(e) && whereTest[reg](e);
        const inel0 = e => (test(e) ? geoInelig(reg, e) : `${e.name} isn't listed as ${an(noun)} ${noun}.`);
        const thing = (o.lead || `${an(noun)} ${noun}${Q(o)}`) + where[reg], word = o.nameWord || 'name';
        const u = r();
        if (flip) {
          const verbA = o.verb.replace(/before$/, 'AFTER');
          return { elig: base, vals: e => e.v.map(x => -x), inelig: inel0,
            prompt: () => pick(r, [`Name ${thing} ${verbA} {R}, but as soon after as possible.`, `${cap1(thing)} ${verbA} {R}, but only just: which one?`]) };
        }
        if (!o.verbFull && o.letters && u < 0.2) { // letter twist (only for big, well-known lists)
          const L = pick(r, LETTERS);
          return { elig: e => base(e) && startsWith(e, L), vals: geoV, minUnder: 40, qual: o.qual,
            inelig: e => (base(e) ? `${e.name} doesn't start with “${L}”.` : inel0(e)),
            prompt: () => `Name ${thing} ${o.verb} {R} whose ${word} starts with “${L}”.` };
        }
        if (NO_LIMITERS === false && !o.verbFull && o.windows !== false && u < 0.4) { // window twist: "from the 1980s" (or "the 1200s" for long timelines)
          const span = (o.scale || 25) >= 60 ? 100 : 10;
          const ok = o.redlines.filter(x => x % span === 0 && x - span >= (o.windowMin || -1e9));
          if (ok.length) {
            const R = pick(r, ok), lo = R - span, inVerb = o.verb === 'from before' ? 'from' : o.verb.replace(/before$/, 'in');
            const ord = c => c + (c % 100 >= 11 && c % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][c % 10] || 'th');
            const when = span === 10 ? `the ${lo}s` : `the ${ord(lo / 100 + 1)} century (${lo}–${lo + 99})`;
            return { R, elig: e => base(e) && e.v.some(x => x >= lo), vals: geoV, minUnder: 12, note: `Only ${lo} or later counts`,
              inelig: e => (base(e) ? `${e.name} is from before ${lo}, too early for this lap.` : inel0(e)),
              prompt: () => `Name ${thing} ${inVerb} ${when}.` };
          }
        }
        return { elig: base, vals: geoV, inelig: inel0, prompt: a => `Name ${thing} ${o.verbFull || o.verb} ${a ? a.text + ' ({R})' : '{R}'}.`, anchors: o.anchors };
      } };
  }
  function numQ(o) {
    const flip = !!o.flip;
    return { id: o.id, ds: o.ds, deps: o.deps, group: o.group, fam: o.fam, topic: o.topic, known: o.known, margin: o.margin, w: o.w || 1.2, title: flip ? o.title + ', flipped' : o.title, icon: o.icon, color: o.color, fmt: flip ? o.fmt + 'R' : o.fmt,
      ratio: !flip, scale: R => Math.abs(R) * 0.5, minUnder: flip ? Math.min(o.min || 40, 12) : o.min || 40, flip, _o: o,
      note: o.qualNote ? o.qualNote + ' · ' + o.note : o.note, better: flip ? (o.betterF || 'Smaller = closer') : (o.better || 'Bigger = closer'),
      redlines: flip ? (o.redlinesF || o.redlines).map(x => -x) : o.redlines,
      config(r) {
        const v = o.variants ? wpick(r, o.variants, x => x[2] || 1) : null;
        const noun = v ? v[0] : o.noun, key = v && v[1];
        const test = (key ? e => (e.note || '').toLowerCase().includes(key.toLowerCase()) : () => true);
        const reg = o.regions ? wpick(r, ['all', 'EU', 'AM', 'AS'], x => ({ all: 3, EU: 1.3, AM: 1.3, AS: 1 })[x]) : 'all';
        const base = e => test(e) && whereTest[reg](e), V = o.vals || geoV;
        const inel0 = e => (test(e) ? geoInelig(reg, e) : `${e.name} isn't listed as ${an(noun)} ${noun}.`);
        const thing = (o.lead || `${an(noun)} ${noun}${Q(o)}`) + where[reg], u = r();
        if (flip) return { elig: base, vals: e => V(e).map(x => -x), inelig: inel0, prompt: () => `Name ${thing} ${o.howMore}.` };
        if (o.letters && u < 0.18) {
          const L = pick(r, LETTERS);
          return { elig: e => base(e) && startsWith(e, L), vals: V, minUnder: Math.max(5, Math.round((o.min || 40) / 5)),
            inelig: e => (base(e) ? `${e.name} doesn't start with “${L}”.` : inel0(e)),
            prompt: () => `Name ${thing} starting with “${L}”, ${o.how}.` };
        }
        if (NO_LIMITERS === false && u < 0.36) { // floor twist: between two lines (switched off)
          const rl = o.redlines.filter((x, i) => i > 0), R = pick(r, rl), lo = o.redlines[o.redlines.indexOf(R) - 1];
          return { R, elig: e => base(e) && V(e).some(x => x >= lo), vals: V, minUnder: 12, note: `At least ${fmt(o.fmt, lo)} to count`,
            inelig: e => (base(e) ? `${e.name} is under ${fmt(o.fmt, lo)}, too small for this lap.` : inel0(e)),
            prompt: () => `Name ${thing} ${o.how}, but at least ${fmt(o.fmt, lo)}.` };
        }
        return { elig: base, vals: V, inelig: inel0,
          prompt: a => `Name ${thing} ` + (a ? o.howA.replace('{A}', a.text) : o.how) + '.', anchors: o.anchors };
      } };
  }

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
            .concat(anchorsFrom('countries', ['Luxembourg', 'Belgium', 'Netherlands', 'Switzerland', 'Denmark', 'Portugal', 'Austria', 'Ireland', 'Greece'], cArea, n => (n === 'Netherlands' ? 'the Netherlands' : n === 'Ireland' ? 'the country of Ireland' : n))) }; } },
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
        anchors: () => yearAnchors(1975).concat(anchorsFrom('games', GAME_ANCH, geoV)) }; } },
    /* ----- side branches: one small factory per kind of question ----- */
    yearQ({ id: 'athlete', ds: 'athletes', deps: ['films'], group: 'sports', nameWord: 'name', title: 'Athletes', icon: 'ball', color: '#5fd3c6', verb: 'born before', note: 'Year of birth', scale: 30, w: 1.6,
      redlines: [1900, 1920, 1930, 1940, 1950, 1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990, 1995],
      variants: [['athlete', null, 3], ['tennis player', 'tennis'], ['Formula One driver', 'Formula'], ['cyclist', 'cyclist'], ['basketball player', 'basketball'], ['track and field athlete', 'athletics'], ['swimmer', 'swimmer'], ['golfer', 'golfer'], ['boxer', 'boxer'], ['chess player', 'chess']],
      anchors: () => yearAnchors(1890).concat(anchorsFrom('films', ['Titanic', 'Jurassic Park', 'Star Wars', 'The Lion King', 'Jaws', 'Back to the Future'], e => e.y, n => `the movie ${n} came out`)) }),
    yearQ({ id: 'hostcity', ds: 'hosts', group: 'sports', title: 'Olympic Cities', icon: 'flag', color: '#ffd166', noun: 'city', verbFull: 'that hosted the Olympic Games before', note: 'Year it first hosted the Summer or Winter Olympics (any hosting year counts)', scale: 40, min: 5, w: 0.6,
      redlines: [1920, 1936, 1952, 1960, 1968, 1976, 1984, 1992, 2000, 2008, 2016], anchors: () => yearAnchors(1900) }),
    yearQ({ id: 'song', ds: 'songs', deps: ['films'], group: 'music', nameWord: 'title', letters: true, title: 'Songs', icon: 'music', color: '#ff7eb6', noun: 'song', verb: 'released before', note: 'Year of first release', scale: 20, w: 1.6,
      redlines: [1965, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors(1960).concat(anchorsFrom('films', ['Titanic', 'Top Gun', 'Grease', 'The Lion King', 'Frozen', 'Dirty Dancing'], e => e.y, n => `the movie ${n}`)) }),
    numQ({ id: 'moon', ds: 'moons', group: 'science', title: 'Moons', icon: 'rocket', color: '#b0c4ff', fmt: 'km', noun: 'moon', how: 'less than {R} across', howA: 'narrower than {A} ({R})', note: 'Diameter of the moon (twice its mean radius)', min: 15, w: 0.5,
      vals: e => e.v.map(x => x * 2), redlines: [10, 20, 50, 100, 200, 400, 800, 1500, 3000, 5000],
      anchors: () => [{ text: 'the distance from Brussels to Amsterdam', v: 173 }, { text: 'the length of Belgium\'s coast', v: 66 }, { text: 'a marathon', v: 42.2 }, { text: 'the distance from Paris to London', v: 344 }] }),
    yearQ({ id: 'element', ds: 'discovery', group: 'science', title: 'Discoveries', icon: 'flask', color: '#7be0a3', noun: 'chemical element', verb: 'discovered before', note: 'Year the element was discovered (or first isolated)', scale: 60, min: 6, w: 0.5,
      redlines: [1750, 1780, 1800, 1810, 1825, 1850, 1870, 1890, 1900, 1925, 1940, 1950, 1960], anchors: () => yearAnchors(1700) }),
    yearQ({ id: 'proglang', ds: 'proglangs', group: 'biz', title: 'Programming', icon: 'game', color: '#80deea', noun: 'programming language', verb: 'created before', note: 'Year it first appeared', scale: 15, min: 20, w: 0.5,
      redlines: [1960, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010], anchors: () => yearAnchors(1950).concat(anchorsFrom('games', ['Pong', 'Tetris', 'Super Mario Bros.', 'Minecraft', 'Doom'], geoV, n => n)) }),
    numQ({ id: 'console', lead: "a game console that sold over 1 million units", ds: 'consoles', group: 'games', known: 4, title: 'Game Consoles', icon: 'game', color: '#a7ffeb', fmt: 'msold', noun: 'game console', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      howMore: 'that sold MORE than {R} units, but as few as possible', note: 'Units sold worldwide (best-selling consoles list; consoles still on sale keep climbing)', min: 8, w: 0.9, letters: false,
      redlines: [3, 5, 10, 15, 20, 30, 50, 75, 100, 120, 150], redlinesF: [5, 10, 15, 20, 30, 50, 75, 100],
      anchors: () => [{ text: 'the Wii', v: 101.63 }, { text: 'the Nintendo 64', v: 32.93 }, { text: 'the Xbox 360', v: 84 }, { text: 'the Game Boy Advance', v: 81.51 }].map(a => Object.assign(a, { self: -1 })) }),
    numQ({ id: 'volcano', ds: 'volcanoes', group: 'nature', title: 'Volcanoes', icon: 'peak', color: '#ff8a65', fmt: 'm', noun: 'volcano', how: 'lower than {R}', howA: 'lower than {A} ({R})', howMore: 'HIGHER than {R}, but as low as possible', redlinesF: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000], betterF: 'Lower = closer', note: 'Height of the summit above sea level', regions: true, w: 0.8,
      redlines: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000],
      anchors: () => units([['Eiffel Towers stacked', 330, [3, 5, 8, 10]], ['Burj Khalifas stacked', 828, [2, 3, 4]]]).concat(anchorsFrom('mountains', ['Mont Blanc', 'Matterhorn', 'Ben Nevis', 'Zugspitze', 'Table Mountain'], e => e.h)) }),
    numQ({ id: 'waterfall', ds: 'waterfalls', group: 'nature', title: 'Waterfalls', icon: 'river', color: '#4fc3f7', fmt: 'm', noun: 'waterfall', how: 'lower than {R}', howA: 'lower than {A} ({R})', howMore: 'TALLER than {R}, but as low as possible', redlinesF: [30, 50, 75, 100, 150, 200, 300, 500], betterF: 'Lower = closer', note: 'Total height of the waterfall', min: 30, regions: true, w: 0.3,
      redlines: [20, 30, 50, 75, 100, 150, 200, 300, 500, 800],
      anchors: () => units([['Statues of Liberty', 93, [2, 3, 5]], ['Eiffel Towers', 330, [2]]]).concat(anchorsFrom('buildings', ['Big Ben', 'Atomium', 'Leaning Tower of Pisa', 'Statue of Liberty'], geoV, theName)) }),
    numQ({ id: 'desert', ds: 'deserts', group: 'nature', title: 'Deserts', icon: 'globe', color: '#ffcc80', fmt: 'area', noun: 'desert', how: 'smaller than {R}', howA: 'smaller than {A} ({R})', note: 'Area of the desert', min: 10, w: 0.25,
      redlines: [10000, 50000, 100000, 200000, 400000, 1000000],
      anchors: () => units([['Belgiums', 30689, [2, 5, 10, 20]]]).concat(anchorsFrom('countries', ['Netherlands', 'France', 'Spain', 'Germany', 'Egypt'], cArea, n => (n === 'Netherlands' ? 'the Netherlands' : n))) }),
    numQ({ id: 'bridge', ds: 'bridges', group: 'urban', title: 'Bridges', icon: 'river', color: '#90caf9', fmt: 'm', noun: 'bridge', how: 'shorter than {R}', howA: 'shorter than {A} ({R})', howMore: 'LONGER than {R}, but as short as possible', redlinesF: [300, 500, 750, 1000, 1500, 2000, 3000, 5000], betterF: 'Shorter = closer', note: 'Total length of the bridge', regions: true, w: 0.3,
      redlines: [200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000],
      anchors: () => anchorsFrom('bridges', ['Golden Gate Bridge', 'Brooklyn Bridge', 'Tower Bridge', 'Sydney Harbour Bridge', 'Øresund Bridge', 'Millau Viaduct'], geoV).concat(units([['football pitches end to end', 105, [5, 10, 20]]])).concat(anchorsFrom('buildings', ['Burj Khalifa', 'Eiffel Tower', 'Empire State Building'], geoV, n => `${theName(n)} is tall`)) }),
    yearQ({ id: 'novel', ds: 'novels', deps: ['films'], group: 'culture', nameWord: 'title', title: 'Books', icon: 'quill', color: '#ffab91', noun: 'novel or book', verb: 'published before', note: 'Year of first publication', scale: 60, w: 1.4,
      redlines: [1800, 1850, 1880, 1900, 1920, 1940, 1950, 1960, 1980, 1990, 2000, 2010],
      anchors: () => yearAnchors(1700).concat([{ text: 'the Eiffel Tower opened', v: 1889 }]) }),
    yearQ({ id: 'tvshow', ds: 'tvseries', deps: ['films'], group: 'culture', nameWord: 'title', letters: true, title: 'TV Series', icon: 'film', color: '#b39ddb', noun: 'TV series', verb: 'that first aired before', note: 'Year it first aired', scale: 15, w: 1.3,
      redlines: [1965, 1975, 1985, 1990, 1995, 2000, 2005, 2008, 2010, 2013, 2016, 2019],
      anchors: () => yearAnchors(1960).concat(anchorsFrom('films', ['Titanic', 'The Matrix', 'Jurassic Park', 'Toy Story', 'Avatar'], e => e.y, n => `the movie ${n}`)) }),
    yearQ({ id: 'castle', ds: 'castles', group: 'history', title: 'Castles', icon: 'tower', color: '#bcaaa4', noun: 'castle', verb: 'built before', note: 'Year construction started (or the castle was founded)', scale: 120, regions: true, w: 0.6,
      redlines: [900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1800], anchors: () => yearAnchors(1490) }),
    yearQ({ id: 'battle', ds: 'battles', group: 'history', title: 'Battles', icon: 'swords', color: '#ef9a9a', noun: 'battle', verb: 'fought before', note: 'Year of the battle', scale: 80, w: 0.6,
      redlines: [1000, 1200, 1400, 1500, 1600, 1700, 1750, 1800, 1850, 1900, 1940], anchors: () => yearAnchors(1490) }),
    yearQ({ id: 'character', ds: 'characters', group: 'fiction', title: 'Fictional Characters', icon: 'quill', color: '#ffcc80', noun: 'fictional character', verb: 'who first appeared before', note: 'Year of the first appearance (book, comic, film, cartoon or game)', scale: 25, min: 25, w: 1.4,
      redlines: [1900, 1930, 1940, 1950, 1960, 1965, 1970, 1975, 1980, 1985, 1990, 1995, 2000],
      anchors: () => yearAnchors(1880).concat(anchorsFrom('characters', ['Mickey Mouse', 'Superman', 'Spider-Man', 'Mario', 'Homer Simpson', 'Sherlock Holmes', 'James Bond'], geoV, n => `${n} first appeared`)) }),
    yearQ({ id: 'carbrand', ds: 'carbrands', group: 'cars', title: 'Car Brands', icon: 'flag', color: '#ef9a9a', noun: 'car brand', verb: 'founded before', note: 'Year the brand or its company was founded (any founding year in its history counts)', scale: 25, min: 12, w: 1.1,
      redlines: [1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010],
      anchors: () => yearAnchors(1890).concat(anchorsFrom('carbrands', ['Ford', 'Ferrari', 'Toyota', 'Tesla', 'Volkswagen', 'Porsche'], geoV)) }),
    yearQ({ id: 'foodchain', ds: 'food', group: 'food', title: 'Restaurant Chains', icon: 'star', color: '#ffb74d', noun: 'restaurant or fast-food chain', verb: 'founded before', note: 'Year the chain (or its first restaurant) was founded', scale: 25, min: 15, w: 1.2,
      redlines: [1920, 1940, 1950, 1955, 1960, 1965, 1970, 1975, 1980, 1990, 2000],
      anchors: () => yearAnchors(1900).concat(anchorsFrom('food', ["McDonald's", 'Starbucks', 'Subway', 'Pizza Hut', "Domino's Pizza", 'Taco Bell'], geoV)) }),
    yearQ({ id: 'boardgame', ds: 'boardgames', group: 'play', title: 'Board Games', icon: 'game', color: '#a5d6a7', noun: 'board or card game', verb: 'first published before', note: 'Year it was first published (published games only: ancient games like chess or go are not on the list)', scale: 20, min: 10, w: 1,
      redlines: [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2005, 2010, 2015],
      anchors: () => yearAnchors(1900).concat(anchorsFrom('boardgames', ['Monopoly', 'Scrabble', 'Risk', 'Trivial Pursuit', 'The Settlers of Catan'], geoV)) }),
    numQ({ id: 'artist', lead: "a music artist or band with over 75 million records sold", ds: 'artists', group: 'music', known: 4, title: 'Record Sales', icon: 'music', color: '#f48fb1', fmt: 'msold', noun: 'music artist or band', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      howMore: 'with claimed record sales of MORE than {R}, but as few as possible', redlinesF: [100, 150, 200, 250, 300], betterF: 'Fewer = closer',
      note: 'Claimed record sales (Wikipedia list of best-selling music artists, 75 million+; either end of a range counts)', better: 'More = closer', min: 10, w: 1.2, letters: false,
      redlines: [100, 120, 150, 180, 200, 250, 300, 400, 500, 600],
      anchors: () => anchorsFrom('artists', ['Madonna', 'Elvis Presley', 'Queen', 'ABBA', 'Rihanna'], geoV) }),
    numQ({ id: 'gamesale', lead: "one of the 50 best-selling video games", ds: 'gamesales', group: 'games', known: 4, title: 'Game Sales', icon: 'game', color: '#b39ddb', fmt: 'msold', noun: 'video game', how: "with fewer than {R} sold", howA: "that sold fewer copies than {A} ({R})", 
      howMore: 'that sold MORE than {R} copies, but as few as possible', redlinesF: [30, 40, 50, 75, 100], betterF: 'Fewer = closer',
      note: 'Copies sold (Wikipedia list of best-selling video games, about 25 million+)', better: 'More = closer', min: 8, w: 0.7, letters: false,
      redlines: [30, 35, 40, 50, 60, 80, 100, 150, 250, 450],
      anchors: () => anchorsFrom('gamesales', ['Minecraft', 'Tetris', 'Grand Theft Auto V', 'Wii Sports'], geoV) }),
    numQ({ id: 'booksale', ds: 'booksales', group: 'culture', title: 'Book Sales', icon: 'quill', color: '#ffab91', fmt: 'msold', noun: 'book', how: 'that sold fewer than {R} copies', howA: 'that sold fewer copies than {A} ({R})',
      howMore: 'that sold MORE than {R} copies, but as few as possible', redlinesF: [15, 20, 30, 50, 80], betterF: 'Fewer = closer',
      note: 'Copies sold of a single book (Wikipedia list of best-selling books, about 10 million+)', better: 'More = closer', min: 10, w: 1, letters: false,
      redlines: [15, 20, 25, 30, 40, 50, 65, 80, 100, 150],
      anchors: () => anchorsFrom('booksales', ['The Little Prince', "Harry Potter and the Philosopher's Stone", 'The Hobbit', 'The Da Vinci Code', 'The Alchemist'], geoV) }),
    numQ({ id: 'animal', ds: 'animals', group: 'animals', title: 'Animal Speed', icon: 'compass', color: '#c5e1a5', fmt: 'kmh', noun: 'animal', how: 'with a top speed under {R}', howA: 'slower than {A} ({R})',
      howMore: 'FASTER than {R}, but as slow as possible', redlinesF: [20, 30, 40, 50, 60, 70, 80, 100, 150], betterF: 'Slower = closer',
      note: 'Top recorded speed (Wikipedia list of fastest animals; ranges count either end)', better: 'Faster = closer', min: 10, w: 1.1, letters: false,
      variants: [['animal', null, 3], ['land animal', 'Land'], ['flying animal', 'Flying'], ['swimming animal', 'Swimming']],
      redlines: [25, 35, 45, 55, 65, 75, 90, 110, 150, 200],
      anchors: () => [{ text: 'Usain Bolt at full speed', v: 44.72 }, { text: 'a car in a 50 zone', v: 50 }, { text: 'a racing cyclist', v: 45 }, { text: 'a city bus', v: 50 }].map(a => Object.assign(a, { self: -1 })) }),
    numQ({ id: 'broadway', ds: 'broadway', group: 'music', title: 'Broadway', icon: 'music', color: '#ffb74d', fmt: 'perf', noun: 'long-running Broadway show', how: 'with fewer than {R}', howA: 'with fewer performances than {A} ({R})',
      howMore: 'with MORE than {R}, but as few as possible', redlinesF: [1200, 1500, 2000, 2500, 3000, 4000, 5000, 6000], betterF: 'Fewer = closer',
      note: 'Broadway performances of one production (shows with 1,000+ performances; revivals count separately)', better: 'More = closer', min: 10, w: 0.5, letters: false,
      variants: [['long-running Broadway show', null, 2], ['long-running Broadway musical', 'Musical', 2], ['long-running Broadway play', 'Play', 0.5]],
      redlines: [1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000, 12000],
      anchors: () => anchorsFrom('broadway', ['Cats', 'Hamilton', 'Mamma Mia!', 'Rent', 'Jersey Boys', 'Hairspray'], geoV) }),
    /* ----- calculated values and extra conditions ----- */
    { id: 'dens', ds: 'countries', group: 'world', w: 1.1, title: 'Crowdedness', icon: 'globe', color: '#4fc3f7', fmt: 'dens', ratio: true, minUnder: 8,
      note: 'Population density: people per km² of land', better: 'More crowded = closer',
      redlines: [10, 25, 50, 75, 100, 150, 200, 300, 500],
      config(r) { const k = regPick(r, { world: 3, EU: 2, AF: 1, AS: 1, AM: 1 }); const g = REG[k]; const dens = e => e.pop.map(p => p * 1e6 / e.area);
        return { elig: g.test, vals: dens, inelig: e => countryInelig(g, e),
          prompt: a => a ? `Name ${countryNoun(g.adj)} that is less crowded than ${a.text} ({R}).` : `Name ${countryNoun(g.adj)} with fewer than {R}.`,
          anchors: () => anchorsFrom('countries', ['Belgium', 'Netherlands', 'France', 'Germany', 'Italy', 'Spain', 'United Kingdom', 'Japan', 'India'], dens) }; } },
    { id: 'popLetter', ds: 'countries', group: 'world', w: 1, title: 'Letter Lap', icon: 'globe', color: '#ffd54f', fmt: 'pop', ratio: true, minUnder: 6,
      note: 'Whole-country population · the name must start with the given letter', better: 'More people = closer',
      redlines: [1, 2, 5, 10, 20, 30, 50, 100],
      config(r) { const L = pick(r, ['A', 'B', 'C', 'G', 'I', 'K', 'L', 'M', 'N', 'P', 'S', 'T']); const ok = e => e.name.toUpperCase().startsWith(L);
        return { elig: ok, vals: cPop, inelig: e => `${e.name} doesn't start with “${L}”.`, prompt: () => `Name a country starting with “${L}” with fewer than {R} people.` }; } },
    { id: 'cityLetter', ds: 'cities', group: 'urban', w: 1, title: 'Letter Lap', icon: 'city', color: '#ffd54f', fmt: 'cpop', ratio: true, minUnder: 25,
      note: 'City proper population · the name must start with the given letter', better: 'More people = closer',
      redlines: [100000, 200000, 300000, 500000, 1000000, 2000000],
      config(r) { const L = pick(r, ['A', 'B', 'C', 'D', 'G', 'H', 'K', 'L', 'M', 'N', 'P', 'R', 'S', 'T']); const ok = e => RL_norm(e.name).toUpperCase().startsWith(L);
        return { elig: ok, vals: geoV, inelig: e => `${e.name} doesn't start with “${L}”.`, prompt: () => `Name a city starting with “${L}” whose city proper has fewer than {R} people.` }; } },
    /* ===== closed-set questions (2026-12): every answer list is complete, checked against a second source ===== */
    numQ({ id: 'highpt', ds: 'highpoints', group: 'world', fam: 'c-high', title: 'High Points', icon: 'peak', color: '#9ad0ff', fmt: 'm', noun: 'country', how: 'whose highest point is lower than {R}', howA: 'whose highest point is lower than {A} ({R})',
      note: 'Height of the highest natural point in the country (overseas parts count; for the Netherlands, Spain and Portugal the mainland summit counts too)', better: 'Higher = closer', min: 12, known: 4, w: 1.6, regions: true, letters: false,
      redlines: [300, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7000],
      anchors: () => [{ text: 'the Eiffel Tower', v: 330 }, { text: 'the Burj Khalifa', v: 828 }, { text: 'Mont Blanc', v: 4806 }, { text: 'Kilimanjaro', v: 5895 }, { text: 'Mount Fuji', v: 3776 }].map(a => Object.assign(a, { self: -1 })) }),
    numQ({ id: 'cappop', lead: "a capital city", qualNote: "City proper, not the metro area", ds: 'capitals', group: 'world', fam: 'cap-pop', title: 'Capital Cities', icon: 'city', color: '#ffd54f', fmt: 'inh', noun: 'capital city', how: 'with fewer than {R}', howA: 'smaller than {A} ({R})', 
      note: 'Population of the capital itself, city proper (for Brussels the Brussels-Capital Region counts too)', better: 'Bigger = closer', min: 12, known: 4, w: 1.6, regions: true, letters: false,
      redlines: [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 8, 10, 15],
      anchors: () => anchorsFrom('capitals', ['Paris', 'London', 'Berlin', 'Rome', 'Madrid', 'Amsterdam', 'Vienna', 'Lisbon', 'Dublin'], geoV) }),
    { id: 'caplat', ds: 'capitals', group: 'world', fam: 'cap-lat', w: 1.3, title: 'Capitals & the Equator', icon: 'compass', color: '#ffd54f', fmt: 'deg', ratio: true, known: 4, minUnder: 12,
      note: 'Latitude of the capital: closer to the equator means a smaller number', better: 'Farther from the equator = closer to the limit', redlines: [10],
      margin: R => 0.15,
      config(r) { const E = ents('capitals'); const hn = pick(r, ['Oslo', 'Stockholm', 'Helsinki', 'London', 'Berlin', 'Amsterdam', 'Brussels', 'Paris', 'Vienna', 'Rome', 'Madrid', 'Athens', 'Ankara', 'Cairo', 'Tokyo', 'Beijing', 'Moscow', 'Ottawa', 'Washington, D.C.', 'Buenos Aires', 'Canberra']), hub = E.find(e => e.name === hn);
        const reg = wpick(r, ['all', 'EU', 'AM', 'AS'], x => ({ all: 3, EU: 1.2, AM: 0.8, AS: 0.8 })[x]);
        return { R: Math.round(Math.abs(hub.lat) * 100) / 100, elig: e => e !== hub && whereTest[reg](e), vals: e => [Math.abs(e.lat)],
          inelig: e => (e === hub ? `${hub.name} is the line itself. Pick another capital.` : geoInelig(reg, e)),
          prompt: () => `Name a capital city${where[reg]} closer to the equator than ${hub.name} ({R}).` }; } },
    { id: 'capdist', ds: 'capitals', group: 'world', fam: 'dist', w: 1.3, title: 'Capital to Capital', icon: 'compass', color: '#ffb84d', fmt: 'km', ratio: true, known: 4, minUnder: 10,
      note: 'Straight-line distance between the two capitals', better: 'Farther = closer to the limit',
      redlines: [300, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000],
      margin: R => Math.max(R * 0.025, 25),
      config(r) { const E = ents('capitals'); const hn = pick(r, ['Brussels', 'Paris', 'London', 'Berlin', 'Rome', 'Madrid', 'Vienna', 'Warsaw', 'Stockholm', 'Athens', 'Cairo', 'Nairobi', 'Tokyo', 'Bangkok', 'Mexico City', 'Buenos Aires', 'Washington, D.C.', 'Ottawa', 'Moscow', 'Ankara']), hub = E.find(e => e.name === hn);
        const d = e => hav(hub.lat, hub.lon, e.lat, e.lon);
        return { elig: e => e !== hub, vals: e => [d(e)], inelig: e => (e === hub ? `${hub.name} is the start line. Pick another capital.` : null),
          prompt: () => `Name a capital city less than {R} from ${hub.name}.` }; } },
    yearQ({ id: 'eujoin', ds: 'eu', group: 'world', fam: 'eu', title: 'EU Members', icon: 'globe', color: '#64b5f6', noun: 'European Union member', verb: 'that joined before', note: 'Year it joined the EU (the six founders count from 1957/58, as the EEC)', scale: 12, min: 6, known: 3, w: 1.1, windows: false,
      redlines: [1960, 1975, 1985, 1990, 2000, 2005, 2010, 2015],
      anchors: () => yearAnchors2(1957).concat(anchorsFrom('eu', ['Spain', 'Denmark', 'Austria', 'Poland', 'Greece'], geoV, n => `${theC(n)} joined`)) }),
    yearQ({ id: 'natojoin', ds: 'nato', group: 'world', fam: 'nato', title: 'NATO Members', icon: 'globe', color: '#64b5f6', noun: 'NATO member', verb: 'that joined before', note: 'Year it joined NATO (the 12 founders count from 1949)', scale: 12, min: 6, known: 3, w: 1, windows: false,
      redlines: [1950, 1955, 1960, 1985, 2000, 2005, 2010, 2020, 2024],
      anchors: () => yearAnchors2(1949).concat(anchorsFrom('nato', ['Germany', 'Spain', 'Poland', 'Finland', 'Turkey'], geoV, n => `${theC(n)} joined`)) }),
    yearQ({ id: 'wchost', ds: 'wchosts', group: 'world', fam: 'wch', title: 'World Cup Hosts', icon: 'flag', color: '#a5d6a7', noun: 'country', verb: 'that first hosted the men\'s FIFA World Cup before', verbFull: 'that first hosted the men\'s FIFA World Cup before', note: 'Year of its first men\'s World Cup as host (co-hosts count)', scale: 15, min: 5, known: 3, w: 0.9,
      redlines: [1955, 1965, 1975, 1985, 1995, 2005, 2015, 2025],
      anchors: () => yearAnchors2(1930).concat(anchorsFrom('wchosts', ['Brazil', 'Germany', 'United States', 'Spain', 'Mexico'], geoV, n => `${theC(n)} first hosted`)) }),
    numQ({ id: 'river2', lead: "a river over 1,000 km long", ds: 'rivers1000', group: 'nature', fam: 'rivers', title: 'Long Rivers', icon: 'wave', color: '#4fc3f7', fmt: 'len', noun: 'river', how: "that is shorter than {R}", howA: "that is shorter than the {A} ({R})", 
      note: 'Length of the whole river system; where sources differ, any listed length counts', better: 'Longer = closer', min: 15, known: 4, w: 1.4, letters: false,
      redlines: [1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 6500],
      anchors: () => anchorsFrom('rivers1000', ['Danube', 'Volga', 'Mississippi', 'Mekong', 'Ganges', 'Rhine', 'Congo'], geoV) }),
    numQ({ id: 'lake2', lead: "a lake over 3,000 km²", ds: 'biglakes', group: 'nature', fam: 'lakes', title: 'Big Lakes', icon: 'wave', color: '#4dd0e1', fmt: 'area', noun: 'lake', how: "that is smaller than {R}", howA: "that is smaller than {A} ({R})", 
      note: 'Surface area', better: 'Bigger = closer', min: 8, known: 3, w: 1, letters: false,
      redlines: [5000, 7500, 10000, 15000, 20000, 30000, 40000, 60000, 70000, 85000],
      anchors: () => anchorsFrom('countries', ['Belgium', 'Netherlands', 'Switzerland', 'Cyprus', 'Jamaica'], cArea) }),
    numQ({ id: 'island2', lead: "an island over 1,000 km²", ds: 'bigislands', group: 'nature', fam: 'islands', title: 'Big Islands', icon: 'map', color: '#81c784', fmt: 'area', noun: 'island', how: "that is smaller than {R}", howA: "that is smaller than {A} ({R})", 
      note: 'Area of the island itself', better: 'Bigger = closer', min: 15, known: 4, w: 1.3, letters: false,
      redlines: [3000, 5000, 7500, 10000, 15000, 25000, 50000, 100000, 150000, 250000, 500000, 800000],
      anchors: () => anchorsFrom('bigislands', ['Sicily', 'Iceland', 'Great Britain', 'Ireland', 'Cyprus', 'Crete', 'Corsica', 'Sardinia', 'Madagascar', 'Borneo'], geoV) }),
    numQ({ id: 'tall2', lead: "a skyscraper over 350 m tall", ds: 'tallbuildings', group: 'nature', fam: 'buildings', title: 'Skyscrapers', icon: 'tower', color: '#b0bec5', fmt: 'm', noun: 'skyscraper', how: "that is shorter than {R}", howA: "that is shorter than {A} ({R})", 
      note: 'Architectural height (Wikipedia list of the tallest buildings, 350 m+)', better: 'Taller = closer', min: 10, known: 3, w: 0.8, letters: false,
      redlines: [400, 450, 500, 550, 600, 650, 700, 830],
      anchors: () => anchorsFrom('tallbuildings', ['Taipei 101', 'Petronas Towers', 'One World Trade Center', 'Shanghai Tower', 'Willis Tower'], geoV) }),
    yearQ({ id: 'bestpic', lead: "a Best Picture winner", ds: 'bestpic', group: 'movies', title: 'Best Picture', icon: 'film', color: '#ffcc80', noun: 'movie', verb: 'released before', note: 'Release year of the Best Picture winner', scale: 20, min: 10, known: 4, w: 1.2,
      redlines: [1950, 1960, 1970, 1980, 1990, 1995, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors2(1930).concat(anchorsFrom('bestpic', ['Titanic', 'The Godfather', 'Gladiator', 'Forrest Gump', 'Rocky', 'Parasite', 'Casablanca', 'Ben-Hur'], geoV, n => `${n} won`)) }),
    numQ({ id: 'gross', lead: "one of the 50 highest-grossing movies ever", ds: 'topgross', group: 'movies', fam: 'topgross', title: 'Box Office', icon: 'film', color: '#ffd180', fmt: 'usdbn', noun: 'movie', how: 'that made less than {R} worldwide', howA: 'that made less than {A} ({R})', 
      note: 'Worldwide box office (Wikipedia list of highest-grossing films)', better: 'More = closer', min: 10, known: 4, w: 1.1, letters: false, margin: R => R * 0.008,
      redlines: [1.15, 1.25, 1.35, 1.5, 1.75, 2, 2.5, 2.93],
      anchors: () => anchorsFrom('topgross', ['Titanic', 'Frozen', 'Barbie', 'The Avengers', 'Jurassic World', 'The Lion King'], geoV) }),
    yearQ({ id: 'grossyear', lead: "one of the 50 highest-grossing movies ever", verbFull: "that came out before", ds: 'topgrossyear', group: 'movies', fam: 'topgross', title: 'Blockbusters', icon: 'film', color: '#ffd180', noun: 'movie', verb: 'released before', note: 'Release year', scale: 6, min: 8, known: 4, w: 1, windows: false,
      redlines: [2005, 2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024],
      anchors: () => yearAnchors2(2000).concat(anchorsFrom('topgrossyear', ['Avatar', 'Frozen', 'Titanic', 'The Avengers', 'Barbie'], geoV, n => `${n} came out`)) }),
    yearQ({ id: 'pixar', ds: 'pixar', group: 'movies', title: 'Pixar', icon: 'film', color: '#90caf9', noun: 'Pixar movie', verb: 'released before', note: 'Release year', scale: 8, min: 5, known: 3, w: 1, windows: false,
      redlines: [2000, 2003, 2006, 2009, 2012, 2015, 2018, 2021, 2024],
      anchors: () => yearAnchors2(1995).concat(anchorsFrom('pixar', ['Toy Story', 'Finding Nemo', 'Cars', 'Up', 'Coco', 'Inside Out'], geoV, n => `${n} came out`)) }),
    yearQ({ id: 'disney', lead: "a Walt Disney Animation Studios movie", ds: 'disney', group: 'movies', title: 'Disney Animation', icon: 'film', color: '#ce93d8', noun: 'Disney animated movie', verb: 'released before', note: 'Release year', scale: 15, min: 8, known: 4, w: 1.1,
      redlines: [1950, 1960, 1970, 1990, 1995, 2000, 2010, 2015, 2020],
      anchors: () => yearAnchors2(1935).concat(anchorsFrom('disney', ['Frozen', 'The Lion King', 'Aladdin', 'Cinderella', 'The Little Mermaid', 'Tangled', 'Moana'], geoV, n => `${n} came out`)) }),
    yearQ({ id: 'bond', ds: 'bond', group: 'movies', title: 'James Bond', icon: 'film', color: '#b0bec5', noun: 'James Bond movie', verb: 'released before', note: 'Release year (official Eon films)', scale: 10, min: 5, known: 3, w: 0.9, windows: false,
      redlines: [1970, 1975, 1980, 1985, 1990, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors2(1962).concat(anchorsFrom('bond', ['Goldfinger', 'GoldenEye', 'Casino Royale', 'Skyfall', 'Moonraker'], geoV, n => `${n} came out`)) }),
    yearQ({ id: 'mcu', ds: 'mcu', group: 'movies', title: 'Marvel Movies', icon: 'film', color: '#ef9a9a', noun: 'Marvel Cinematic Universe movie', verb: 'released before', note: 'US release year', scale: 5, min: 6, known: 4, w: 0.9, windows: false,
      redlines: [2012, 2014, 2016, 2018, 2019, 2021, 2023, 2025],
      anchors: () => yearAnchors2(2008).concat(anchorsFrom('mcu', ['Iron Man', 'The Avengers', 'Black Panther', 'Avengers: Endgame', 'Guardians of the Galaxy'], geoV, n => `${n} came out`)) }),
    numQ({ id: 'pixarbox', ds: 'pixarbox', group: 'movies', fam: 'pixar', title: 'Pixar Box Office', icon: 'film', color: '#90caf9', fmt: 'usdm', noun: 'Pixar movie', how: 'that made less than {R} worldwide', howA: 'that made less than {A} ({R})',
      note: 'Worldwide box office, not adjusted for inflation', better: 'More = closer', min: 6, known: 3, w: 1, letters: false, margin: R => R * 0.01,
      redlines: [300, 400, 500, 550, 600, 700, 800, 900, 1050, 1200, 1500],
      anchors: () => anchorsFrom('pixarbox', ['Toy Story', 'Finding Nemo', 'Up', 'Coco', 'Cars', 'Ratatouille'], geoV) }),
    numQ({ id: 'bondbox', ds: 'bondbox', group: 'movies', fam: 'bond', title: 'Bond Box Office', icon: 'film', color: '#b0bec5', fmt: 'usdm', noun: 'James Bond movie', how: 'that made less than {R} worldwide', howA: 'that made less than {A} ({R})',
      note: 'Worldwide box office at the time, not adjusted for inflation', better: 'More = closer', min: 6, known: 3, w: 0.8, letters: false, margin: R => R * 0.01,
      redlines: [100, 125, 150, 200, 300, 400, 500, 600, 800, 1000],
      anchors: () => anchorsFrom('bondbox', ['Goldfinger', 'GoldenEye', 'Casino Royale', 'Skyfall', 'Moonraker'], geoV) }),
    { id: 'page', ds: 'presidents', group: 'us', fam: 'presidents', w: 0.6, title: 'Presidents\' Age', icon: 'star', color: '#ff8a80', fmt: 'age', ratio: false, scale: () => 6, minUnder: 8, known: 3,
      note: 'Age when they first took office (from birth year and inauguration year, so either of the two possible ages counts)', better: 'Older = closer',
      redlines: [46, 48, 50, 52, 54, 56, 58, 60, 62, 65, 70], margin: R => 0,
      config(r) { return { elig: () => true, vals: e => [e.office - e.born - 1, e.office - e.born], prompt: () => 'Name a US president who was younger than {R} when they first took office.' }; } },
    yearQ({ id: 'esc', lead: "a Eurovision-winning song or artist", ds: 'eurovision', group: 'music', title: 'Eurovision', icon: 'music', color: '#f48fb1', noun: 'Eurovision winner', verb: 'from before', note: 'Year it won the Eurovision Song Contest', scale: 15, min: 8, known: 4, w: 1.2,
      redlines: [1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors2(1956).concat(anchorsFrom('eurovision', ['Waterloo', 'Ne partez pas sans moi', 'Hard Rock Hallelujah', 'Euphoria', 'Arcade'], geoV, n => `“${n}” won`)) }),
    yearQ({ id: 'escc', ds: 'esccountries', group: 'music', title: 'Eurovision Countries', icon: 'music', color: '#f48fb1', noun: 'country', verb: 'that first won Eurovision before', verbFull: 'that first won Eurovision before', note: 'Year of its first Eurovision win', scale: 15, min: 6, known: 3, w: 1,
      redlines: [1965, 1970, 1975, 1980, 1990, 2000, 2010, 2020],
      anchors: () => yearAnchors2(1956).concat(anchorsFrom('esccountries', ['Sweden', 'Ireland', 'United Kingdom', 'Netherlands', 'Israel'], geoV, n => `${theC(n)} first won`)) }),
    yearQ({ id: 'grammy', ds: 'grammy', group: 'music', title: 'Album of the Year', icon: 'disc', color: '#ffab91', noun: 'album', verb: 'that won the Grammy for Album of the Year before', verbFull: 'that won the Grammy for Album of the Year before', note: 'Year of the Grammy ceremony', scale: 12, min: 8, known: 4, w: 1,
      redlines: [1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors2(1959).concat(anchorsFrom('grammy', ['Thriller', 'Rumours', '21', 'Fearless', 'The Joshua Tree'], geoV, n => `${n} won`)) }),
    yearQ({ id: 'f1', ds: 'f1champs', group: 'sports', title: 'F1 Champions', icon: 'flag', color: '#ef5350', noun: 'Formula 1 world champion', verb: 'who won their first title before', verbFull: 'who won their first title before', note: 'Year of their first drivers\' title', scale: 12, min: 6, known: 3, w: 1,
      redlines: [1965, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2020],
      anchors: () => yearAnchors2(1950).concat(anchorsFrom('f1champs', ['Ayrton Senna', 'Michael Schumacher', 'Lewis Hamilton', 'Niki Lauda', 'Max Verstappen'], geoV, n => `${n.split(' ').pop()}'s first title`)) }),
    yearQ({ id: 'clwin', ds: 'clwinners', group: 'sports', title: 'Champions League', icon: 'trophy', color: '#7986cb', noun: 'football club', verb: 'that first won the European Cup / Champions League before', verbFull: 'that first won the European Cup / Champions League before', note: 'Year of its first European Cup / Champions League title', scale: 12, min: 6, known: 3, w: 1,
      redlines: [1965, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2015, 2025],
      anchors: () => yearAnchors2(1956).concat(anchorsFrom('clwinners', ['Liverpool', 'Bayern Munich', 'Ajax', 'Barcelona', 'Chelsea', 'Manchester United'], geoV, n => `${n} first won it`)) }),
    yearQ({ id: 'bdo', ds: 'ballondor', group: 'sports', title: 'Ballon d\'Or', icon: 'trophy', color: '#ffd54f', noun: 'Ballon d\'Or winner', verb: 'who first won it before', verbFull: 'who first won it before', note: 'Year of their first Ballon d\'Or', scale: 10, min: 8, known: 4, w: 1,
      redlines: [1965, 1975, 1985, 1990, 1995, 2000, 2005, 2010, 2020],
      anchors: () => yearAnchors2(1956).concat(anchorsFrom('ballondor', ['Johan Cruyff', 'Michel Platini', 'Zinedine Zidane', 'Lionel Messi', 'Cristiano Ronaldo'], geoV, n => `${n} first won it`)) }),
    /* ===== wave 3 (Dec 2026): many more themes, each from one complete Wikipedia list ===== */
    // geography: countries & capitals
    numQ({ id: 'lifeexp', ds: 'lifeexp', group: 'world', fam: 'c-life', title: 'Life Expectancy', icon: 'globe', color: '#80cbc4', fmt: 'yrs', noun: 'country', how: 'where life expectancy is under {R}', howA: 'where people live shorter lives than in {A} ({R})',
      note: 'Life expectancy at birth, 2023 (UN figures, via Wikipedia)', better: 'Longer lives = closer', min: 8, known: 4, w: 1.4, regions: true, margin: () => 0.15,
      redlines: [63, 68, 74, 75, 76, 77, 80, 81, 82, 83, 84],
      anchors: () => anchorsFrom('lifeexp', ['Japan', 'Belgium', 'United States', 'France', 'China', 'India', 'Brazil', 'Russia', 'Germany', 'Mexico'], geoV, theC) }),
    numQ({ id: 'gdppc', ds: 'gdppc', group: 'world', fam: 'c-gdp', title: 'Rich & Poor', icon: 'globe', color: '#c5e1a5', fmt: 'usd', noun: 'country', how: 'with a GDP per person below {R}', howA: 'that is poorer per person than {A} ({R})',
      note: 'GDP per person in US dollars (IMF 2026 or World Bank 2025: either figure counts)', better: 'Richer = closer', min: 8, known: 4, w: 1.3, regions: true, margin: R => R * 0.02,
      redlines: [1000, 2100, 3300, 4800, 6800, 10000, 15000, 18000, 25000, 30000, 38000, 50000, 54000, 88000, 110000],
      anchors: () => anchorsFrom('gdppc', ['Belgium', 'United States', 'Germany', 'Japan', 'China', 'India', 'Brazil', 'Spain', 'Poland', 'Turkey'], geoV, theC) }),
    numQ({ id: 'capelev', ds: 'capelev', group: 'world', fam: 'cap-elev', title: 'Capitals up High', icon: 'peak', color: '#b39ddb', fmt: 'm', noun: 'capital city', how: 'that lies lower than {R} above sea level', howA: 'that lies lower than {A} ({R})',
      note: 'Elevation of the capital above sea level (Bolivia: both La Paz and Sucre count)', better: 'Higher = closer', min: 8, known: 4, w: 1.2, regions: true, margin: R => Math.max(5, R * 0.02),
      redlines: [50, 100, 200, 300, 500, 750, 1000, 1250, 1500, 2000, 2300, 2500],
      anchors: () => anchorsFrom('capelev', ['Madrid', 'Mexico City', 'Nairobi', 'Bogotá', 'Quito', 'Addis Ababa', 'Andorra la Vella', 'Kabul'], geoV) }),
    // geography: places
    yearQ({ id: 'metro', ds: 'metro', group: 'urban', fam: 'metro', title: 'Metro Cities', icon: 'city', color: '#90caf9', noun: 'city', verb: 'whose metro opened before', verbFull: 'whose metro opened before',
      note: 'Year its first metro (subway / underground) line opened; for London 1863 and 1890 both count', scale: 25, min: 10, known: 4, w: 1.2,
      redlines: [1910, 1925, 1950, 1960, 1970, 1980, 1990, 2000, 2010],
      anchors: () => yearAnchors3(1863).concat(anchorsFrom('metro', ['Paris', 'Moscow', 'Madrid', 'Brussels', 'Rome', 'Amsterdam'], geoV, n => `${n} got its metro`)) }),
    numQ({ id: 'deserts2', lead: "a desert", qualNote: "Deserts over 50,000 km²", ds: 'deserts2', deps: ['countries'], group: 'nature', fam: 'deserts', title: 'Deserts', icon: 'map', color: '#ffcc80', fmt: 'area', noun: 'desert', how: 'smaller than {R}', howA: 'smaller than {A} ({R})', 
      note: 'Area (Wikipedia list of deserts by area; the polar deserts count)', better: 'Bigger = closer', min: 6, known: 3, w: 1, margin: R => R * 0.01,
      redlines: [84000, 100000, 120000, 160000, 190000, 250000, 290000, 400000, 480000, 750000, 1000000, 1500000, 2500000, 10000000],
      anchors: () => anchorsFrom('countries', ['France', 'Germany', 'Spain', 'Italy', 'United Kingdom', 'Egypt', 'Morocco'], cArea) }),
    yearQ({ id: 'ecoc', ds: 'ecoc', group: 'urban', fam: 'ecoc', title: 'Capitals of Culture', icon: 'city', color: '#f48fb1', noun: 'European Capital of Culture', verb: 'from before', note: 'The year it was European Capital of Culture (any of its years counts)', scale: 10, min: 8, known: 4, w: 1, windows: false,
      redlines: [1995, 2000, 2005, 2010, 2015, 2020, 2025],
      anchors: () => yearAnchors3(1985).concat(anchorsFrom('ecoc', ['Antwerp', 'Brussels', 'Bruges', 'Liverpool', 'Istanbul', 'Porto', 'Marseille'], geoV, n => `${n} had its turn`)) }),
    numQ({ id: 'stcap', ds: 'stcap', group: 'us', fam: 'stcap', title: 'State Capitals', icon: 'star', color: '#ff8a65', fmt: 'cpop', noun: 'US state capital', how: 'with fewer than {R} people', howA: 'smaller than {A} ({R})',
      note: 'City population at the 2020 US census', better: 'Bigger = closer', min: 8, known: 4, w: 0.9, margin: R => R * 0.01,
      redlines: [125000, 150000, 210000, 250000, 300000, 400000, 480000, 750000, 950000],
      anchors: () => anchorsFrom('stcap', ['Boston', 'Denver', 'Sacramento', 'Atlanta', 'Austin', 'Nashville'], geoV) }),
    yearQ({ id: 'natparks', ds: 'natparks', group: 'nature', fam: 'natparks', title: 'National Parks', icon: 'peak', color: '#a5d6a7', noun: 'US national park', verb: 'established before', note: 'Year it became a national park', scale: 20, min: 6, known: 4, w: 0.9, windows: false,
      redlines: [1910, 1920, 1930, 1940, 1960, 1980, 2000],
      anchors: () => yearAnchors3(1872).concat(anchorsFrom('natparks', ['Yellowstone', 'Yosemite', 'Grand Canyon', 'Zion'], geoV, n => `${n} became one`)) }),
    numQ({ id: 'airports', lead: "one of the 50 busiest airports", ds: 'airports', group: 'urban', fam: 'airports', title: 'Busy Airports', icon: 'compass', color: '#b0bec5', fmt: 'mpax', noun: 'airport', how: 'with fewer than {R} a year', howA: 'quieter than {A} ({R})', 
      note: 'Passengers in 2024 (Airports Council International, via Wikipedia)', better: 'Busier = closer', min: 8, known: 3, w: 1, margin: R => R * 0.003,
      redlines: [65, 71, 75, 80, 83, 86, 90, 92],
      anchors: () => anchorsFrom('airports', ['Heathrow Airport', 'Charles de Gaulle Airport', 'Amsterdam Airport Schiphol', 'Frankfurt Airport', 'Dubai International Airport'], geoV, n => n.replace(/ International Airport$/, ' Airport')) }),
    // movies, TV & stage
    yearQ({ id: 'actor', ds: 'actor', group: 'movies', fam: 'oscars', title: 'Best Actor', icon: 'film', color: '#ffd54f', noun: 'actor', verb: 'who first won the Best Actor Oscar before', verbFull: 'who first won the Best Actor Oscar before', note: 'Film year of their first Best Actor Oscar', scale: 15, min: 8, known: 4, w: 0.7,
      redlines: [1950, 1960, 1970, 1980, 1990, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors3(1930).concat(anchorsFrom('actor', ['Tom Hanks', 'Leonardo DiCaprio', 'Marlon Brando', 'Anthony Hopkins', 'Daniel Day-Lewis'], geoV, n => `${n}'s first win`)) }),
    yearQ({ id: 'actress', ds: 'actress', group: 'movies', fam: 'oscars', title: 'Best Actress', icon: 'film', color: '#ffd54f', noun: 'actress', verb: 'who first won the Best Actress Oscar before', verbFull: 'who first won the Best Actress Oscar before', note: 'Film year of their first Best Actress Oscar', scale: 15, min: 8, known: 4, w: 0.7,
      redlines: [1950, 1960, 1970, 1980, 1990, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors3(1930).concat(anchorsFrom('actress', ['Meryl Streep', 'Julia Roberts', 'Audrey Hepburn', 'Nicole Kidman', 'Emma Stone'], geoV, n => `${n}'s first win`)) }),
    numQ({ id: 'anim', lead: "one of the 50 highest-grossing animated movies", ds: 'anim', group: 'movies', fam: 'anim', title: 'Animated Hits', icon: 'film', color: '#81d4fa', fmt: 'usdm', noun: 'animated movie', how: 'that made less than {R} worldwide', howA: 'that made less than {A} ({R})', 
      note: 'Worldwide box office (Wikipedia list of highest-grossing animated films)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [640, 650, 700, 710, 800, 900, 1000, 1100, 1200, 1300, 1500, 1600],
      anchors: () => anchorsFrom('anim', ['Frozen', 'Toy Story 3', 'Shrek 2', 'Inside Out 2', 'Zootopia', 'Despicable Me 3'], geoV) }),
    yearQ({ id: 'emmy', ds: 'emmy', group: 'tv', fam: 'emmy', title: 'Emmy Dramas', icon: 'film', color: '#ce93d8', noun: 'TV drama', verb: 'that won the Emmy for Outstanding Drama Series before', verbFull: 'that won the Emmy for Outstanding Drama Series before', note: 'Year of a win (any of its wins counts)', scale: 10, min: 6, known: 4, w: 1,
      redlines: [1980, 1990, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors3(1960).concat(anchorsFrom('emmy', ['The Sopranos', 'Breaking Bad', 'Game of Thrones', 'Mad Men', 'The West Wing'], e => [Math.min(...e.v)], n => `${n} first won`)) }),
    numQ({ id: 'broadway2', lead: "a Broadway show that ran for over 1,000 performances", ds: 'broadway2', group: 'tv', fam: 'broadway', title: 'Broadway', icon: 'star', color: '#f8bbd0', fmt: 'perf', noun: 'Broadway show', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Performances of its longest Broadway run', better: 'More = closer', min: 8, known: 4, w: 0.8, letters: false, margin: R => R * 0.005,
      redlines: [1500, 2000, 2400, 3000, 4000, 5000, 6000, 7100, 8600, 11000],
      anchors: () => anchorsFrom('broadway2', ['Cats', 'Les Misérables', 'Wicked', 'The Lion King', 'Hamilton', 'Mamma Mia!'], geoV) }),
    // music
    yearQ({ id: 'billboard', ds: 'billboard', group: 'music', fam: 'billboard', title: 'Song of the Year', icon: 'music', color: '#ffab91', noun: 'song', verb: "that was Billboard's No. 1 song of the year before", verbFull: "that was Billboard's No. 1 song of the year before", note: 'Billboard Year-End Hot 100 No. 1 (US)', scale: 10, min: 8, known: 4, w: 0.8,
      redlines: [1970, 1980, 1990, 2000, 2005, 2010, 2015, 2020],
      anchors: () => yearAnchors3(1950).concat(anchorsFrom('billboard', ['Uptown Funk', 'Old Town Road', 'Blinding Lights', 'Hey Jude', 'Macarena'], geoV, n => `“${n}” topped it`)) }),
    numQ({ id: 'spotify', lead: "one of Spotify's 100 most-streamed songs", ds: 'spotify', group: 'music', fam: 'spotify', title: 'Spotify Hits', icon: 'music', color: '#69f0ae', fmt: 'bn', noun: 'song', how: 'with fewer than {R}', howA: 'streamed less than {A} ({R})', 
      note: 'Spotify streams (Wikipedia list of the most-streamed songs)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: () => 0.01,
      redlines: [3.57, 3.7, 4, 4.25, 4.5, 5],
      anchors: () => anchorsFrom('spotify', ['Blinding Lights', 'Shape of You', 'Someone You Loved', 'Sunflower', 'As It Was'], geoV, n => `“${n}”`) }),
    numQ({ id: 'albums2', lead: "an album that sold over 20 million copies", ds: 'albums2', group: 'music', fam: 'albums2', title: 'Best-Selling Albums', icon: 'disc', color: '#ffcc80', fmt: 'mcop', noun: 'album', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Claimed sales (Wikipedia list of best-selling albums; any listed figure counts)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: () => 0,
      redlines: [22, 25, 30, 35, 40, 45, 50],
      anchors: () => anchorsFrom('albums2', ['Thriller', 'Back in Black', 'Bad', 'Rumours', 'Abbey Road'], geoV) }),
    numQ({ id: 'tours', lead: "an artist with one of the 20 highest-grossing tours", ds: 'tours', group: 'music', fam: 'tours', title: 'Mega Tours', icon: 'music', color: '#ea80fc', fmt: 'usdm', noun: 'artist', how: "that made less than {R}", howA: "that made less than {A} ({R})", 
      note: 'Box office of their tours in the top 20 (any of them counts)', better: 'More = closer', min: 5, known: 3, w: 0.6, letters: false, margin: R => R * 0.005,
      redlines: [590, 600, 625, 650, 700, 750, 800, 900, 1000] }),
    // football
    numQ({ id: 'intgoals', lead: "a footballer with 50+ goals for his country", ds: 'intgoals', group: 'football', fam: 'intgoals', title: 'International Goals', icon: 'trophy', color: '#a5d6a7', fmt: 'goals', noun: 'footballer', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: "Men's international goals (Wikipedia list, players with 50 or more)", better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [55, 60, 65, 70, 75, 80, 90, 100, 110, 126],
      anchors: () => anchorsFrom('intgoals', ['Zlatan Ibrahimović', 'Romelu Lukaku', 'Robert Lewandowski', 'Miroslav Klose', 'Harry Kane'], geoV) }),
    numQ({ id: 'plgoals', lead: "a player with 100+ Premier League goals", ds: 'plgoals', group: 'football', fam: 'plgoals', title: 'Premier League Goals', icon: 'trophy', color: '#b39ddb', fmt: 'goals', noun: 'Premier League player', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Premier League goals (since 1992)', better: 'More = closer', min: 6, known: 4, w: 0.9, letters: false,
      redlines: [112, 120, 125, 130, 150, 160, 170, 180, 190, 200, 210],
      anchors: () => anchorsFrom('plgoals', ['Thierry Henry', 'Wayne Rooney', 'Frank Lampard', 'Sergio Agüero', 'Alan Shearer'], geoV) }),
    numQ({ id: 'wcgoals', lead: "a player with 5+ goals at men's World Cups", ds: 'wcgoals', group: 'football', fam: 'wcgoals', title: 'World Cup Scorers', icon: 'trophy', color: '#ffe082', fmt: 'goals', noun: 'footballer', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: "Goals at men's FIFA World Cup finals tournaments", better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [8, 9, 10, 11, 13, 16],
      anchors: () => anchorsFrom('wcgoals', ['Pelé', 'Diego Maradona', 'Ronaldo', 'Lionel Messi', 'Thomas Müller'], geoV) }),
    numQ({ id: 'transfers', lead: "a player from the 50 most expensive transfers ever", ds: 'transfers', group: 'football', fam: 'transfers', title: 'Record Transfers', icon: 'trophy', color: '#80deea', fmt: 'eurm', noun: 'footballer', how: "whose fee was under {R}", howA: "who cost less than {A} ({R})", 
      note: 'Transfer fee in euros (any of his transfers in the top 50 counts)', better: 'Pricier = closer', min: 6, known: 4, w: 1, letters: false, margin: () => 0.5,
      redlines: [83, 86, 89, 96, 101, 104, 110, 114, 119, 124, 130, 140, 143] }),
    numQ({ id: 'engch', lead: "an English league-winning club", ds: 'engch', group: 'football', fam: 'engch', title: 'English Champions', icon: 'trophy', color: '#ef9a9a', fmt: 'titles', noun: 'club', how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", 
      note: 'English top-flight titles since 1888 (old First Division and Premier League)', better: 'More = closer', min: 4, known: 3, w: 0.6, letters: false,
      redlines: [3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 20] }),
    numQ({ id: 'stadiums2', lead: "a European stadium with over 30,000 seats", ds: 'stadiums2', group: 'football', fam: 'stadiums', title: 'Big Stadiums', icon: 'tower', color: '#c5e1a5', fmt: 'seats', noun: 'stadium in Europe', how: "but fewer than {R}", howA: "but smaller than {A} ({R})", 
      note: 'Capacity (Wikipedia list of European stadiums by capacity)', better: 'Bigger = closer', min: 10, known: 4, w: 1, letters: false, margin: R => R * 0.003,
      redlines: [37000, 39000, 41000, 44000, 46000, 49000, 57000, 60000, 65000, 77000, 80000, 86000],
      anchors: () => anchorsFrom('stadiums2', ['Wembley Stadium', 'Santiago Bernabéu', 'San Siro', 'Allianz Arena', 'Anfield', 'Old Trafford'], geoV) }),
    numQ({ id: 'wcapps', lead: "a national team", qualNote: "Men's FIFA World Cup; never qualified counts as 0", ds: 'wcapps', group: 'football', fam: 'wcapps', title: 'World Cup Regulars', icon: 'flag', color: '#ffcc80', fmt: 'wcs', noun: 'national team', how: "that has played at fewer than {R}", howA: "that has played at fewer World Cups than {A} ({R})", 
      note: "Men's World Cups played, up to and including 2026", better: 'More = closer', min: 6, known: 4, w: 1, letters: false,
      redlines: [4, 5, 6, 8, 10, 12, 15, 18, 20],
      anchors: () => anchorsFrom('wcapps', ['Belgium', 'Netherlands', 'France', 'Spain', 'England'], geoV, theC) }),
    // other sports
    numQ({ id: 'tennis', lead: "a tennis player with 4+ Grand Slam singles titles", ds: 'tennis', group: 'sports', fam: 'tennis', title: 'Grand Slam Champions', icon: 'trophy', color: '#dce775', fmt: 'titles', noun: 'tennis player', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: "Men's and women's Grand Slam singles titles, all eras", better: 'More = closer', min: 6, known: 4, w: 1.1, letters: false,
      redlines: [6, 7, 8, 10, 12, 15, 19, 21, 23],
      anchors: () => anchorsFrom('tennis', ['Roger Federer', 'Serena Williams', 'Pete Sampras', 'Björn Borg', 'Steffi Graf'], geoV) }),
    numQ({ id: 'golf', lead: "a golfer with at least one men's major", ds: 'golf', group: 'sports', fam: 'golf', title: 'Major Winners', icon: 'flag', color: '#a5d6a7', fmt: 'titles', noun: 'golfer', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: "Men's major championships: Masters, US Open, The Open, PGA Championship", better: 'More = closer', min: 8, known: 4, w: 0.6, letters: false,
      redlines: [4, 5, 6, 7, 9, 11, 15, 18] }),
    yearQ({ id: 'masters', ds: 'masters', group: 'sports', fam: 'golf', title: 'The Masters', icon: 'flag', color: '#a5d6a7', noun: 'golfer', verb: 'who first won the Masters before', verbFull: 'who first won the Masters before', note: 'Year of their first Masters win', scale: 12, min: 6, known: 4, w: 0.5,
      redlines: [1960, 1970, 1980, 1990, 2000, 2010, 2015, 2020],
      anchors: () => yearAnchors3(1934).concat(anchorsFrom('masters', ['Tiger Woods', 'Jack Nicklaus', 'Seve Ballesteros', 'Arnold Palmer'], geoV, n => `${n}'s first win`)) }),
    yearQ({ id: 'tdf', ds: 'tour', group: 'sports', fam: 'tdf', title: 'Tour de France', icon: 'flag', color: '#fff176', noun: 'cyclist', verb: 'who first won the Tour de France before', verbFull: 'who first won the Tour de France before', note: 'Year of their first overall Tour de France win (stripped titles do not count)', scale: 12, min: 6, known: 4, w: 1,
      redlines: [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020],
      anchors: () => yearAnchors3(1903).concat(anchorsFrom('tour', ['Eddy Merckx', 'Bernard Hinault', 'Miguel Induráin', 'Tadej Pogačar', 'Chris Froome'], geoV, n => `${n}'s first win`)) }),
    numQ({ id: 'olympgold', ds: 'olympgold', group: 'sports', fam: 'olympgold', title: 'Olympic Gold', icon: 'trophy', color: '#ffd54f', fmt: 'golds', noun: 'country', how: 'that has won fewer than {R} at the Summer Olympics', howA: 'with fewer Summer golds than {A} ({R})',
      note: "All-time Summer Olympic golds (Wikipedia all-time medal table; old teams like the Soviet Union are listed on their own)", better: 'More = closer', min: 8, known: 4, w: 1.1, regions: true, letters: false,
      redlines: [5, 10, 20, 30, 50, 75, 100, 150, 200, 300],
      anchors: () => anchorsFrom('olympgold', ['Belgium', 'Netherlands', 'Spain', 'Jamaica', 'Kenya', 'Australia'], geoV, theC) }),
    // games
    numQ({ id: 'franch', lead: "a video game series with over 50 million copies sold", ds: 'franch', group: 'games', fam: 'franch', title: 'Game Series', icon: 'game', color: '#b39ddb', fmt: 'msold', noun: 'video game series', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Copies sold across the whole series (Wikipedia list of best-selling video game franchises)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [67, 71, 85, 95, 110, 125, 130, 160, 170, 190, 240, 300, 350, 450, 490],
      anchors: () => anchorsFrom('franch', ['Minecraft', 'The Sims', 'The Legend of Zelda', 'Tetris', 'Call of Duty'], geoV) }),
    numQ({ id: 'pokemon', lead: "one of the original 151 Pokémon", ds: 'pokemon', group: 'games', fam: 'pokemon', title: 'Pokédex', icon: 'game', color: '#ffee58', fmt: 'dex', noun: 'Pokémon', how: 'with a Pokédex number below {R}', howA: 'that comes before {A} in the Pokédex ({R})', 
      note: 'National Pokédex number', better: 'Higher = closer', min: 6, known: 4, w: 0.8, letters: false,
      redlines: [10, 20, 30, 40, 50, 60, 75, 100, 130, 150],
      anchors: () => anchorsFrom('pokemon', ['Pikachu', 'Charizard', 'Mewtwo', 'Snorlax', 'Eevee', 'Gengar'], geoV) }),
    // books
    numQ({ id: 'books', lead: "a single book that sold over 20 million copies", ds: 'books', group: 'books', fam: 'bestsellers', title: 'Best-Selling Books', icon: 'book', color: '#bcaaa4', fmt: 'mcop', noun: 'book', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Approximate sales (Wikipedia list of best-selling books)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [25, 30, 40, 50, 60, 80, 100, 120, 150, 200],
      anchors: () => anchorsFrom('books', ["Harry Potter and the Philosopher's Stone", 'The Hobbit', 'The Da Vinci Code', 'The Little Prince', 'The Alchemist'], geoV) }),
    numQ({ id: 'series', lead: "a book series that sold over 50 million copies", ds: 'series', group: 'books', fam: 'bestsellers', title: 'Book Series', icon: 'book', color: '#bcaaa4', fmt: 'mcop', noun: 'book series', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Approximate sales of the whole series (Wikipedia list of best-selling books)', better: 'More = closer', min: 8, known: 4, w: 0.9, letters: false,
      redlines: [75, 100, 125, 150, 200, 250, 300, 400],
      anchors: () => anchorsFrom('series', ['Harry Potter', 'Goosebumps', 'Diary of a Wimpy Kid', 'The Hunger Games', 'Twilight'], geoV) }),
    numQ({ id: 'authors', lead: "a fiction author with over 40 million copies sold", ds: 'authors', group: 'books', fam: 'authors', title: 'Best-Selling Authors', icon: 'book', color: '#d7ccc8', fmt: 'mcop', noun: 'fiction author', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Estimated sales (Wikipedia list of best-selling fiction authors; the low and the high estimate both count)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [101, 150, 200, 300, 400, 500, 750, 1000, 2000],
      anchors: () => anchorsFrom('authors', ['Stephen King', 'J. K. Rowling', 'Dan Brown', 'Roald Dahl', 'Agatha Christie'], e => [Math.min(...e.v)]) }),
    yearQ({ id: 'nobellit', ds: 'nobellit', group: 'books', fam: 'nobel', title: 'Nobel Literature', icon: 'book', color: '#ffe0b2', noun: 'writer', verb: 'who won the Nobel Prize in Literature before', verbFull: 'who won the Nobel Prize in Literature before', note: 'Year of their Nobel Prize in Literature', scale: 15, min: 8, known: 4, w: 0.8,
      redlines: [1930, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020],
      anchors: () => yearAnchors3(1901).concat(anchorsFrom('nobellit', ['Ernest Hemingway', 'Albert Camus', 'Bob Dylan', 'Gabriel García Márquez'], geoV, n => `${n} won`)) }),
    // history & science
    yearQ({ id: 'peace', lead: "a person or organisation", ds: 'peace', group: 'history', fam: 'nobel', title: 'Nobel Peace Prize', icon: 'seal', color: '#b2dfdb', noun: 'Nobel Peace Prize winner', verb: "that won the Nobel Peace Prize before", verbFull: "that won the Nobel Peace Prize before", note: 'Year of the Peace Prize (any of its wins counts)', scale: 15, min: 8, known: 4, w: 1,
      redlines: [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020],
      anchors: () => yearAnchors3(1901).concat(anchorsFrom('peace', ['Nelson Mandela', 'Barack Obama', 'Malala Yousafzai', 'Martin Luther King Jr.', 'Mother Teresa'], e => [Math.min(...e.v)], n => `${n} won it`)) }),
    numQ({ id: 'nobelc', lead: "a country", qualNote: "Countries without a laureate count as 0", ds: 'nobelc', group: 'history', fam: 'nobel', title: 'Nobel Countries', icon: 'seal', color: '#b2dfdb', fmt: 'laur', noun: 'country', how: 'with fewer than {R}', howA: 'with fewer Nobel laureates than {A} ({R})', 
      note: 'Nobel laureates per country (Wikipedia list; dual nationals count for both)', better: 'More = closer', min: 8, known: 4, w: 0.8, regions: true, letters: false,
      redlines: [3, 5, 10, 15, 20, 30, 50, 80, 120, 143],
      anchors: () => anchorsFrom('nobelc', ['Belgium', 'Netherlands', 'Italy', 'Japan', 'Sweden', 'Germany'], geoV, theC) }),
    yearQ({ id: 'ukpm', ds: 'ukpm', group: 'history', fam: 'ukpm', title: 'Prime Ministers', icon: 'seal', color: '#90caf9', noun: 'British prime minister', verb: 'who first took office before', verbFull: 'who first took office before', note: 'Year they first became prime minister', scale: 20, min: 6, known: 4, w: 0.9,
      redlines: [1900, 1940, 1950, 1970, 1980, 1990, 2000, 2010, 2020],
      anchors: () => yearAnchors3(1721).concat(anchorsFrom('ukpm', ['Winston Churchill', 'Margaret Thatcher', 'Tony Blair'], geoV, n => `${n} took office`)) }),
    numQ({ id: 'presh', ds: 'presh', group: 'history', fam: 'presidents', title: 'Presidents\' Height', icon: 'seal', color: '#6c9cff', fmt: 'cm', noun: 'US president', how: 'shorter than {R}', howA: 'shorter than {A} ({R})',
      note: 'Height in centimetres (Wikipedia list of US presidents by height)', better: 'Taller = closer', min: 6, known: 4, w: 0.7, letters: false, margin: () => 0.5,
      redlines: [181, 184, 186, 190],
      anchors: () => anchorsFrom('presh', ['Abraham Lincoln', 'Barack Obama', 'Donald Trump', 'John F. Kennedy'], geoV) }),
    numQ({ id: 'elemz', ds: 'elemz', group: 'science', fam: 'elements', title: 'Periodic Table', icon: 'flask', color: '#80deea', fmt: 'z', noun: 'chemical element', how: 'with an atomic number below {R}', howA: 'that comes before {A} in the periodic table ({R})',
      note: 'Atomic number (number of protons)', better: 'Higher = closer', min: 6, known: 4, w: 1, letters: false,
      redlines: [10, 15, 20, 26, 30, 40, 50, 60, 80, 92],
      anchors: () => anchorsFrom('elemz', ['Iron', 'Gold', 'Silver', 'Uranium', 'Oxygen', 'Lead', 'Copper'], geoV) }),
    numQ({ id: 'elemdens', ds: 'elemdens', group: 'science', fam: 'elements', title: 'Heavy Metal', icon: 'flask', color: '#80deea', fmt: 'gcm', noun: 'chemical element', how: 'with a density below {R}', howA: 'that is less dense than {A} ({R})',
      note: 'Density near room temperature (gases at 0 °C)', better: 'Denser = closer', min: 8, known: 4, w: 0.7, letters: false, margin: R => R * 0.01,
      redlines: [1, 2, 2.8, 5, 8, 9.5, 13, 14.5, 18],
      anchors: () => anchorsFrom('elemdens', ['Iron', 'Gold', 'Lead', 'Aluminium', 'Copper', 'Silver'], geoV) }),
    numQ({ id: 'planets', ds: 'planets', group: 'science', fam: 'planets', title: 'Planets', icon: 'globe', color: '#ffab91', fmt: 'km', noun: 'planet', how: 'with a diameter under {R}', howA: 'smaller than {A} ({R})',
      note: 'Mean diameter (NASA)', better: 'Bigger = closer', min: 2, known: 2, w: 0.5, letters: false, margin: R => R * 0.01,
      redlines: [13000, 50000, 55000, 100000] }),
    // internet, business & culture
    numQ({ id: 'insta', lead: "one of the 50 most-followed Instagram accounts", ds: 'insta', group: 'internet', fam: 'insta', title: 'Instagram', icon: 'star', color: '#f48fb1', fmt: 'mfol', noun: 'Instagram account', how: 'with fewer than {R}', howA: 'with fewer followers than {A} ({R})', 
      note: 'Followers (Wikipedia list of the most-followed Instagram accounts)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [125, 150, 175, 200, 250, 300, 350, 400, 500, 650] }),
    numQ({ id: 'ytch', lead: "one of the 100 most-subscribed YouTube channels", ds: 'ytch', group: 'internet', fam: 'ytch', title: 'YouTube Channels', icon: 'star', color: '#ef5350', fmt: 'msub', noun: 'YouTube channel', how: 'with fewer than {R}', howA: 'with fewer subscribers than {A} ({R})', 
      note: 'Subscribers (Wikipedia list of the most-subscribed YouTube channels)', better: 'More = closer', min: 8, known: 4, w: 0.9, letters: false, margin: R => R * 0.005,
      redlines: [58, 65, 70, 79, 90, 95, 110, 125, 150, 200, 300] }),
    numQ({ id: 'ytvid', lead: "one of the most-viewed YouTube videos", ds: 'ytvid', group: 'internet', fam: 'ytvid', title: 'YouTube Videos', icon: 'star', color: '#ef5350', fmt: 'bnv', noun: 'YouTube video', how: 'with fewer than {R}', howA: 'with fewer views than {A} ({R})', 
      note: 'Views (Wikipedia list of the most-viewed YouTube videos)', better: 'More = closer', min: 5, known: 3, w: 0.8, letters: false, margin: () => 0.02,
      redlines: [4.25, 4.5, 5, 5.2, 5.8, 6, 6.5, 7, 8.4, 9] }),
    numQ({ id: 'social', lead: "a social or messaging app with over 100 million users", ds: 'social', group: 'internet', fam: 'social', title: 'Social Apps', icon: 'star', color: '#4fc3f7', fmt: 'musr', noun: 'social or messaging app', how: "but fewer than {R} a month", howA: "but fewer than {A} ({R})", 
      note: 'Monthly active users (Wikipedia list of social platforms)', better: 'More = closer', min: 6, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [280, 380, 480, 600, 670, 800, 950, 1250, 1500, 1900, 2600, 2900] }),
    numQ({ id: 'companies2', lead: "one of the world's 50 biggest companies by revenue", ds: 'companies2', group: 'business', fam: 'companies2', title: 'Giant Companies', icon: 'tower', color: '#b0bec5', fmt: 'usdbn', noun: 'company', how: 'with less than {R} in yearly revenue', howA: 'with less revenue than {A} ({R})', 
      note: 'Yearly revenue in US dollars (Fortune Global 500, via Wikipedia)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [190, 200, 225, 250, 270, 300, 350, 400, 430, 500, 600, 700],
      anchors: () => anchorsFrom('companies2', ['Apple', 'Volkswagen Group', 'Toyota', 'Microsoft', 'Shell'], geoV) }),
    numQ({ id: 'fastfood', lead: "a fast-food or coffee chain with over 500 locations", ds: 'fastfood', group: 'business', fam: 'fastfood', title: 'Fast Food', icon: 'star', color: '#ffb74d', fmt: 'locs', noun: 'fast-food or coffee chain', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Number of locations worldwide (Wikipedia list of the largest fast food chains)', better: 'More = closer', min: 10, known: 4, w: 1.1, letters: false, margin: R => R * 0.005,
      redlines: [750, 950, 1430, 1900, 3000, 4200, 5000, 7100, 9500, 15000, 19000, 25000, 30000, 40000, 45000],
      anchors: () => anchorsFrom('fastfood', ["McDonald's", 'Starbucks', 'Burger King', 'KFC', 'Subway'], geoV) }),
    numQ({ id: 'museums', lead: "one of the 100 most-visited museums", ds: 'museums', group: 'culture', fam: 'museums', title: 'Museums', icon: 'star', color: '#ce93d8', fmt: 'mvis', noun: 'museum', how: 'with fewer than {R} a year', howA: 'with fewer visitors than {A} ({R})', 
      note: 'Visitors per year (Wikipedia list of the most-visited museums)', better: 'More = closer', min: 10, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [1.25, 1.5, 1.75, 1.9, 2.8, 3, 3.3, 4, 5, 5.7, 6.6],
      anchors: () => anchorsFrom('museums', ['Louvre', 'British Museum', 'Rijksmuseum', 'Van Gogh Museum', 'Vatican Museums'], geoV, theName) }),
    numQ({ id: 'themeparks', lead: "one of the 25 most-visited theme parks", ds: 'themeparks', group: 'culture', fam: 'themeparks', title: 'Theme Parks', icon: 'star', color: '#ffab91', fmt: 'mvis', noun: 'theme park', how: 'with fewer than {R} a year', howA: 'with fewer visitors than {A} ({R})', 
      note: 'Visitors in 2024 (TEA / AECOM report, via Wikipedia)', better: 'More = closer', min: 5, known: 3, w: 0.8, letters: false, margin: R => R * 0.005,
      redlines: [6.5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17] }),
    numQ({ id: 'langs', lead: "a language with over 50 million speakers", ds: 'langs', group: 'culture', fam: 'langs', title: 'Languages', icon: 'globe', color: '#9fa8da', fmt: 'mspk', noun: 'language', how: "but fewer than {R}", howA: "but fewer than {A} ({R})", 
      note: 'Total speakers, native plus second language (Ethnologue, via Wikipedia)', better: 'More = closer', min: 6, known: 4, w: 1, letters: false, margin: R => R * 0.01,
      redlines: [63, 75, 85, 100, 130, 150, 175, 200, 250, 300, 400, 600, 1000, 1150] }),
    /* ===== wave 4 (Dec 2026): more side branches per theme ===== */
    yearQ({ id: 'disc_queen', ds: 'discog', group: 'music', topic: 'bands', title: "Queen", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Queen studio album", "Queen"]], lead: "a studio album by Queen", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1975,1976,1977,1978,1979,1981,1983,1985,1987,1990] }),
    yearQ({ id: 'disc_abba', ds: 'discog', group: 'music', topic: 'bands', title: "ABBA", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["ABBA studio album", "ABBA"]], lead: "a studio album by ABBA", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1976,1977,1978,1980,1981] }),
    yearQ({ id: 'disc_taylorswift', ds: 'discog', group: 'music', topic: 'popstars', title: "Taylor Swift", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Taylor Swift studio album", "Taylor Swift"]], lead: "a studio album by Taylor Swift", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2011,2013,2015,2018,2020,2021,2023] }),
    yearQ({ id: 'disc_michaeljackson', ds: 'discog', group: 'music', topic: 'popstars', title: "Michael Jackson", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Michael Jackson studio album", "Michael Jackson"]], lead: "a studio album by Michael Jackson", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1974,1976,1980,1983,1988,1992] }),
    yearQ({ id: 'disc_coldplay', ds: 'discog', group: 'music', topic: 'bands', title: "Coldplay", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Coldplay studio album", "Coldplay"]], lead: "a studio album by Coldplay", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2006,2009,2012,2015,2016,2020] }),
    yearQ({ id: 'disc_edsheeran', ds: 'discog', group: 'music', topic: 'popstars', title: "Ed Sheeran", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Ed Sheeran studio album", "Ed Sheeran"]], lead: "a studio album by Ed Sheeran", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2018,2020,2022] }),
    yearQ({ id: 'disc_madonna', ds: 'discog', group: 'music', topic: 'popstars', title: "Madonna", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Madonna studio album", "Madonna"]], lead: "a studio album by Madonna", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1987,1990,1993,1995,1999,2001,2004,2006,2009,2013,2016] }),
    yearQ({ id: 'disc_u2', ds: 'discog', group: 'music', topic: 'bands', title: "U2", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["U2 studio album", "U2"]], lead: "a studio album by U2", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1984,1985,1988,1989,1992,1994,1998,2001,2005,2010,2015,2018] }),
    yearQ({ id: 'disc_eminem', ds: 'discog', group: 'music', topic: 'popstars', title: "Eminem", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Eminem studio album", "Eminem"]], lead: "a studio album by Eminem", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2001,2003,2005,2010,2011,2014,2018,2019] }),
    yearQ({ id: 'disc_metallica', ds: 'discog', group: 'music', topic: 'bands', title: "Metallica", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Metallica studio album", "Metallica"]], lead: "a studio album by Metallica", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1987,1989,1992,1997,1998,2004,2009] }),
    yearQ({ id: 'disc_pinkfloyd', ds: 'discog', group: 'music', topic: 'bands', title: "Pink Floyd", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Pink Floyd studio album", "Pink Floyd"]], lead: "a studio album by Pink Floyd", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1970,1971,1972,1973,1974,1976,1978,1980,1984,1988] }),
    yearQ({ id: 'disc_eltonjohn', ds: 'discog', group: 'music', topic: 'popstars', title: "Elton John", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Elton John studio album", "Elton John"]], lead: "a studio album by Elton John", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1971,1972,1973,1974,1975,1976,1977,1979,1980,1981,1982,1983,1984,1985,1986,1987,1989,1990,1993,1996,1998,2002,2005,2007,2014] }),
    yearQ({ id: 'disc_rihanna', ds: 'discog', group: 'music', topic: 'popstars', title: "Rihanna", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Rihanna studio album", "Rihanna"]], lead: "a studio album by Rihanna", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2008,2010,2011,2012] }),
    yearQ({ id: 'disc_thebeatles', ds: 'discog', group: 'music', topic: 'bands', title: "The Beatles", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["The Beatles studio album", "The Beatles"]], lead: "a studio album by The Beatles", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [1965,1966,1967,1968,1969] }),
    yearQ({ id: 'disc_beyonce', ds: 'discog', group: 'music', topic: 'popstars', title: "Beyoncé", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Beyoncé studio album", "Beyoncé"]], lead: "a studio album by Beyoncé", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2009,2012,2014,2017] }),
    yearQ({ id: 'disc_ladygaga', ds: 'discog', group: 'music', topic: 'popstars', title: "Lady Gaga", icon: 'music', color: '#f48fb1', noun: 'album', variants: [["Lady Gaga studio album", "Lady Gaga"]], lead: "a studio album by Lady Gaga", verb: 'released before', verbFull: 'released before', note: 'Original release year (studio albums)', scale: 6, min: 3, known: 0, w: 0.5, redlines: [2014,2015,2017,2021] }),
    yearQ({ id: 'film_harrypotter', ds: 'serfilms', group: 'movies', topic: 'sagas', title: "Harry Potter", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Harry Potter movie", "Harry Potter"]], lead: "a Harry Potter movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [2003,2005,2006,2008,2010] }),
    yearQ({ id: 'film_starwars', ds: 'serfilms', group: 'movies', topic: 'sagas', title: "Star Wars", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Star Wars movie", "Star Wars"]], lead: "a Star Wars movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [1981,1984,2000,2003,2006,2016,2017,2018] }),
    yearQ({ id: 'film_shrek', ds: 'serfilms', group: 'movies', topic: 'animation-sequels', title: "Shrek", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Shrek movie", "Shrek"]], lead: "a Shrek movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [2005,2008,2011] }),
    yearQ({ id: 'film_jurassicpark', ds: 'serfilms', group: 'movies', topic: 'sagas', title: "Jurassic Park", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Jurassic Park movie", "Jurassic Park"]], lead: "a Jurassic Park movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [1998,2002,2016,2019] }),
    yearQ({ id: 'film_fastfurious', ds: 'serfilms', group: 'movies', topic: 'action-sequels', title: "Fast & Furious", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Fast & Furious movie", "Fast & Furious"]], lead: "a Fast & Furious movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [2004,2007,2010,2012,2014,2016,2018,2020] }),
    yearQ({ id: 'film_piratesofthecaribbean', ds: 'serfilms', group: 'movies', topic: 'sagas', title: "Pirates of the Caribbean", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Pirates of the Caribbean movie", "Pirates of the Caribbean"]], lead: "a Pirates of the Caribbean movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [2007,2008] }),
    yearQ({ id: 'film_missionimpossible', ds: 'serfilms', group: 'movies', topic: 'action-sequels', title: "Mission: Impossible", icon: 'film', color: '#ffd180', noun: 'movie', variants: [["Mission: Impossible movie", "Mission: Impossible"]], lead: "a Mission: Impossible movie", verb: 'released before', verbFull: 'released before', note: 'Cinema release year', scale: 6, min: 2, known: 2, w: 0.5, redlines: [2001,2007,2012,2016,2019] }),
    numQ({ id: 'f1wins', ds: 'f1wins', group: 'sports', topic: 'f1', title: 'Grand Prix Winners', icon: 'flag', color: '#ef5350', fmt: 'wins', noun: 'driver', lead: 'a Formula 1 driver who has won a Grand Prix', how: 'but fewer than {R}', howA: 'but fewer than {A} ({R})',
      note: 'Formula 1 Grand Prix wins, all seasons', better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 52, 80, 100],
      anchors: () => anchorsFrom('f1wins', ['Ayrton Senna', 'Alain Prost', 'Fernando Alonso', 'Nigel Mansell', 'Niki Lauda'], geoV) }),
    numQ({ id: 'clgoals', ds: 'clgoals', group: 'football', topic: 'champions-league', title: 'Champions League Goals', icon: 'trophy', color: '#90caf9', fmt: 'goals', noun: 'player', lead: 'a player with 25+ Champions League goals', how: 'but fewer than {R}', howA: 'but fewer than {A} ({R})',
      note: 'Goals in the European Cup and Champions League (including qualifying)', better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [30, 35, 40, 45, 55, 65, 75, 100, 130],
      anchors: () => anchorsFrom('clgoals', ['Thierry Henry', 'Zlatan Ibrahimović', 'Karim Benzema', 'Raúl'], geoV) }),
    yearQ({ id: 'animos', ds: 'animos', group: 'movies', topic: 'oscars', title: 'Best Animated Feature', icon: 'film', color: '#81d4fa', noun: 'movie', lead: 'a movie that won the Oscar for Best Animated Feature', verb: 'released before', verbFull: 'released before', note: 'Release year (the award goes to films of that year)', scale: 6, min: 5, known: 4, w: 0.9,
      redlines: [2005, 2008, 2010, 2013, 2015, 2018, 2020, 2023] }),
    numQ({ id: 'tennisno1', ds: 'tennisno1', group: 'sports', topic: 'tennis', title: 'World No. 1', icon: 'trophy', color: '#dce775', fmt: 'weeks', noun: 'tennis player', lead: 'a tennis player who has been world No. 1', how: 'for fewer than {R}', howA: 'for fewer weeks than {A} ({R})',
      note: "Total weeks at No. 1 in the ATP or WTA singles rankings (men's and women's)", better: 'More = closer', min: 8, known: 4, w: 1, letters: false,
      redlines: [10, 20, 30, 50, 75, 100, 120, 150, 200, 265, 300, 330],
      anchors: () => anchorsFrom('tennisno1', ['Rafael Nadal', 'Andre Agassi', 'Justine Henin', 'Kim Clijsters', 'Andy Murray'], geoV) }),
    yearQ({ id: 'bekings', ds: 'bekings', group: 'history', topic: 'royals', title: 'Belgian Kings', icon: 'seal', color: '#ffd54f', noun: 'king', lead: 'a Belgian king', verb: 'who took the throne before', verbFull: 'who took the throne before', note: 'Year he became King of the Belgians', scale: 20, min: 2, known: 2, w: 0.5,
      redlines: [1900, 1920, 1940, 1960, 2000] }),
    yearQ({ id: 'unjoin', ds: 'unjoin', group: 'world', topic: 'c-un', title: 'United Nations', icon: 'globe', color: '#64b5f6', noun: 'country', lead: 'a country', verb: 'that joined the United Nations before', verbFull: 'that joined the United Nations before', qualNote: 'UN member states only', note: 'Year it became a UN member', scale: 8, min: 8, known: 4, w: 1,
      redlines: [1946, 1950, 1956, 1961, 1966, 1971, 1976, 1981, 1992, 1994, 2000] }),
    numQ({ id: 'medage', ds: 'medage', group: 'world', topic: 'c-age', title: 'Young & Old Countries', icon: 'globe', color: '#ce93d8', fmt: 'yrs', noun: 'country', lead: 'a country', how: 'where the median age is under {R}', howA: 'with a younger population than {A} ({R})', note: 'Median age of the population (CIA World Factbook, via Wikipedia)', better: 'Older = closer', min: 8, known: 4, w: 1, regions: true, letters: false, margin: () => 0.05,
      redlines: [18, 20, 22, 25, 28, 30, 33, 35, 38, 40, 42, 44, 46, 48],
      anchors: () => anchorsFrom('medage', ['Belgium', 'Japan', 'Germany', 'Italy', 'India', 'Brazil', 'United States'], geoV, theC) }),
    numQ({ id: 'starea', ds: 'starea', group: 'us', topic: 'us-area', title: 'Big & Small States', icon: 'star', color: '#ffab91', fmt: 'area', noun: 'US state', lead: 'a US state', how: 'smaller than {R}', howA: 'smaller than {A} ({R})', note: 'Total area, land plus water', better: 'Bigger = closer', min: 8, known: 4, w: 1, letters: false, margin: R => R * 0.005,
      redlines: [10000, 25000, 50000, 100000, 125000, 150000, 200000, 250000, 300000, 400000],
      anchors: () => anchorsFrom('starea', ['Texas', 'California', 'Florida', 'New York', 'Belgium'], geoV) }),
    yearQ({ id: 'elemdisc', ds: 'elemdisc', group: 'science', topic: 'elements', title: 'Element Discovery', icon: 'flask', color: '#80deea', noun: 'chemical element', lead: 'a chemical element', verb: 'that was discovered before', verbFull: 'that was discovered before', note: 'Year it was first identified; elements known since ancient times count too', scale: 30, min: 8, known: 4, w: 1,
      redlines: [1750, 1780, 1800, 1850, 1875, 1900, 1940, 1950] }),
    // ---- wave 5 (Dec 2026): more specific questions under each sub-theme ----
    yearQ({ id: "disc_oasis", ds: "discog2", group: "music", topic: "bands", title: "Oasis", icon: "music", color: "#f48fb1", noun: "album", variants: [["Oasis studio album","Oasis"]], lead: "a studio album by Oasis", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1998,2001,2003] }),
    yearQ({ id: "disc_redhotchilipeppers", ds: "discog2", group: "music", topic: "bands", title: "Red Hot Chili Peppers", icon: "music", color: "#f48fb1", noun: "album", variants: [["Red Hot Chili Peppers studio album","Red Hot Chili Peppers"]], lead: "a studio album by Red Hot Chili Peppers", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1988,1990,1992,1996,2000,2003,2007,2012,2017] }),
    yearQ({ id: "disc_acdc", ds: "discog2", group: "music", topic: "bands", title: "AC/DC", icon: "music", color: "#f48fb1", noun: "album", variants: [["AC/DC studio album","AC/DC"]], lead: "a studio album by AC/DC", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1977,1978,1979,1980,1981,1982,1984,1986,1989,1991,1996,2001,2009] }),
    yearQ({ id: "disc_bonjovi", ds: "discog2", group: "music", topic: "bands", title: "Bon Jovi", icon: "music", color: "#f48fb1", noun: "album", variants: [["Bon Jovi studio album","Bon Jovi"]], lead: "a studio album by Bon Jovi", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1987,1989,1993,1996,2001,2003,2006,2008,2010,2014,2016,2017] }),
    yearQ({ id: "disc_greenday", ds: "discog2", group: "music", topic: "bands", title: "Green Day", icon: "music", color: "#f48fb1", noun: "album", variants: [["Green Day studio album","Green Day"]], lead: "a studio album by Green Day", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1995,1996,1998,2001,2005,2010,2013,2017] }),
    yearQ({ id: "disc_foofighters", ds: "discog2", group: "music", topic: "bands", title: "Foo Fighters", icon: "music", color: "#f48fb1", noun: "album", variants: [["Foo Fighters studio album","Foo Fighters"]], lead: "a studio album by Foo Fighters", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2000,2003,2006,2008,2012,2015,2018,2022] }),
    yearQ({ id: "disc_arcticmonkeys", ds: "discog2", group: "music", topic: "bands", title: "Arctic Monkeys", icon: "music", color: "#f48fb1", noun: "album", variants: [["Arctic Monkeys studio album","Arctic Monkeys"]], lead: "a studio album by Arctic Monkeys", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2010,2012,2014] }),
    yearQ({ id: "disc_imaginedragons", ds: "discog2", group: "music", topic: "bands", title: "Imagine Dragons", icon: "music", color: "#f48fb1", noun: "album", variants: [["Imagine Dragons studio album","Imagine Dragons"]], lead: "a studio album by Imagine Dragons", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2018,2019] }),
    yearQ({ id: "disc_maroon5", ds: "discog2", group: "music", topic: "bands", title: "Maroon 5", icon: "music", color: "#f48fb1", noun: "album", variants: [["Maroon 5 studio album","Maroon 5"]], lead: "a studio album by Maroon 5", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2011,2013,2015,2018] }),
    yearQ({ id: "disc_justinbieber", ds: "discog2", group: "music", topic: "popstars", title: "Justin Bieber", icon: "music", color: "#f48fb1", noun: "album", variants: [["Justin Bieber studio album","Justin Bieber"]], lead: "a studio album by Justin Bieber", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2013,2016,2021,2022] }),
    yearQ({ id: "disc_arianagrande", ds: "discog2", group: "music", topic: "popstars", title: "Ariana Grande", icon: "music", color: "#f48fb1", noun: "album", variants: [["Ariana Grande studio album","Ariana Grande"]], lead: "a studio album by Ariana Grande", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2017,2019,2020,2021] }),
    yearQ({ id: "disc_whitneyhouston", ds: "discog2", group: "music", topic: "popstars", title: "Whitney Houston", icon: "music", color: "#f48fb1", noun: "album", variants: [["Whitney Houston studio album","Whitney Houston"]], lead: "a studio album by Whitney Houston", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1991,1999,2003] }),
    yearQ({ id: "disc_prince", ds: "discog2", group: "music", topic: "popstars", title: "Prince", icon: "music", color: "#f48fb1", noun: "album", variants: [["Prince studio album","Prince"]], lead: "a studio album by Prince", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1981,1982,1983,1985,1986,1987,1988,1989,1990,1991,1992,1993,1995,1996,1997,1999,2000,2002,2003,2004,2005,2007,2008,2010,2011,2015] }),
    yearQ({ id: "disc_bobdylan", ds: "discog2", group: "music", topic: "popstars", title: "Bob Dylan", icon: "music", color: "#f48fb1", noun: "album", variants: [["Bob Dylan studio album","Bob Dylan"]], lead: "a studio album by Bob Dylan", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1965,1966,1967,1968,1970,1971,1974,1975,1976,1977,1979,1980,1981,1982,1984,1986,1987,1989,1990,1991,1993,1994,1998,2002,2007,2010,2013,2016,2017] }),
    yearQ({ id: "disc_britneyspears", ds: "discog2", group: "music", topic: "popstars", title: "Britney Spears", icon: "music", color: "#f48fb1", noun: "album", variants: [["Britney Spears studio album","Britney Spears"]], lead: "a studio album by Britney Spears", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2002,2004,2008,2009,2012] }),
    yearQ({ id: "disc_katyperry", ds: "discog2", group: "music", topic: "popstars", title: "Katy Perry", icon: "music", color: "#f48fb1", noun: "album", variants: [["Katy Perry studio album","Katy Perry"]], lead: "a studio album by Katy Perry", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2011,2014,2018] }),
    yearQ({ id: "disc_theweeknd", ds: "discog2", group: "music", topic: "popstars", title: "The Weeknd", icon: "music", color: "#f48fb1", noun: "album", variants: [["The Weeknd studio album","The Weeknd"]], lead: "a studio album by The Weeknd", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2017,2021] }),
    yearQ({ id: "disc_muse", ds: "discog2", group: "music", topic: "bands", title: "Muse", icon: "music", color: "#f48fb1", noun: "album", variants: [["Muse studio album","Muse"]], lead: "a studio album by Muse", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [2004,2007,2010,2013,2016,2019] }),
    yearQ({ id: "disc_radiohead", ds: "discog2", group: "music", topic: "bands", title: "Radiohead", icon: "music", color: "#f48fb1", noun: "album", variants: [["Radiohead studio album","Radiohead"]], lead: "a studio album by Radiohead", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1998,2001,2002,2004,2008] }),
    yearQ({ id: "disc_brucespringsteen", ds: "discog2", group: "music", topic: "popstars", title: "Bruce Springsteen", icon: "music", color: "#f48fb1", noun: "album", variants: [["Bruce Springsteen studio album","Bruce Springsteen"]], lead: "a studio album by Bruce Springsteen", verb: "released before", verbFull: "released before", note: "Original release year (studio albums)", scale: 6, min: 3, known: 0, w: 0.5, redlines: [1976,1979,1981,1983,1985,1988,1993,1996,2003,2006,2007,2008,2010,2013,2015,2020] }),
    yearQ({ id: "film_rockyandcreed", ds: "serfilms2", group: "movies", topic: "action-sequels", title: "Rocky and Creed", icon: "film", color: "#ffd180", noun: "movie", variants: [["Rocky and Creed movie","Rocky and Creed"]], lead: "a Rocky or Creed movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [1980,1983,1986,1991,2007,2016] }),
    yearQ({ id: "film_indianajones", ds: "serfilms2", group: "movies", topic: "action-sequels", title: "Indiana Jones", icon: "film", color: "#ffd180", noun: "movie", variants: [["Indiana Jones movie","Indiana Jones"]], lead: "an Indiana Jones movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [1985,1990] }),
    yearQ({ id: "film_middleearth", ds: "serfilms2", group: "movies", topic: "sagas", title: "Middle-earth", icon: "film", color: "#ffd180", noun: "movie", variants: [["Middle-earth movie","Middle-earth"]], lead: "a Lord of the Rings or Hobbit movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2003,2004,2013,2014] }),
    yearQ({ id: "film_thehungergames", ds: "serfilms2", group: "movies", topic: "sagas", title: "The Hunger Games", icon: "film", color: "#ffd180", noun: "movie", variants: [["The Hunger Games movie","The Hunger Games"]], lead: "a Hunger Games movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2014,2015,2016] }),
    yearQ({ id: "film_twilight", ds: "serfilms2", group: "movies", topic: "sagas", title: "Twilight", icon: "film", color: "#ffd180", noun: "movie", variants: [["Twilight movie","Twilight"]], lead: "a Twilight movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2010,2011] }),
    yearQ({ id: "film_despicablemeandminions", ds: "serfilms2", group: "movies", topic: "animation-sequels", title: "Despicable Me and Minions", icon: "film", color: "#ffd180", noun: "movie", variants: [["Despicable Me and Minions movie","Despicable Me and Minions"]], lead: "a Despicable Me or Minions movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2014,2016,2018] }),
    yearQ({ id: "film_toystory", ds: "serfilms2", group: "movies", topic: "pixar", title: "Toy Story", icon: "film", color: "#ffd180", noun: "movie", variants: [["Toy Story movie","Toy Story"]], lead: "a Toy Story movie (Lightyear counts)", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2000,2011,2020] }),
    yearQ({ id: "film_iceage", ds: "serfilms2", group: "movies", topic: "animation-sequels", title: "Ice Age", icon: "film", color: "#ffd180", noun: "movie", variants: [["Ice Age movie","Ice Age"]], lead: "an Ice Age movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2007,2010] }),
    yearQ({ id: "film_terminator", ds: "serfilms2", group: "movies", topic: "action-sequels", title: "Terminator", icon: "film", color: "#ffd180", noun: "movie", variants: [["Terminator movie","Terminator"]], lead: "a Terminator movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [1992,2004,2010] }),
    yearQ({ id: "film_transformers", ds: "serfilms2", group: "movies", topic: "action-sequels", title: "Transformers", icon: "film", color: "#ffd180", noun: "movie", variants: [["Transformers movie","Transformers"]], lead: "a Transformers movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2010,2012,2015,2018,2019] }),
    yearQ({ id: "film_johnwick", ds: "serfilms2", group: "movies", topic: "action-sequels", title: "John Wick", icon: "film", color: "#ffd180", noun: "movie", variants: [["John Wick movie","John Wick"]], lead: "a John Wick movie", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2018,2020] }),
    yearQ({ id: "film_spiderman", ds: "serfilms2", group: "movies", topic: "mcu", title: "Spider-Man", icon: "film", color: "#ffd180", noun: "movie", variants: [["Spider-Man movie","Spider-Man"]], lead: "a Spider-Man movie (live-action or Spider-Verse)", verb: "released before", verbFull: "released before", note: "Cinema release year", scale: 6, min: 2, known: 0, w: 0.5, redlines: [2005,2008,2013,2015,2018,2019,2020,2022] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "nbat", ds: "nbat", group: "sports", topic: "us-sports", title: "NBA Champions", icon: "trophy", color: "#ff8a65", fmt: "titles", noun: "team", lead: "an NBA team", how: "with fewer than {R}", howA: "with fewer titles than the {A} ({R})", note: "NBA championships, whole franchise history; never won counts as 0", min: 6, anchors: () => anchorsFrom('nbat', ['Chicago Bulls', 'Golden State Warriors', 'San Antonio Spurs'], geoV), redlines: [1,2,3,5,6,7,17] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "nflsb", ds: "nflsb", group: "sports", topic: "us-sports", title: "Super Bowl Winners", icon: "trophy", color: "#a1887f", fmt: "sbw", noun: "team", lead: "an NFL team", how: "with fewer than {R}", howA: "with fewer Super Bowl wins than the {A} ({R})", note: "Super Bowls won; never won counts as 0", min: 8, redlines: [1,2,3,4,5,6] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "f1dc", ds: "f1dc", group: "sports", topic: "f1", title: "F1 World Champions", icon: "flag", color: "#ef5350", fmt: "wtitles", noun: "driver", lead: "a Formula 1 world champion", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "Drivers' world championships", min: 8, anchors: () => anchorsFrom('f1dc', ['Ayrton Senna', 'Alain Prost', 'Juan Manuel Fangio'], geoV), redlines: [2,3,4,5,7] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "f1cc", ds: "f1cc", group: "sports", topic: "f1", title: "F1 Constructors", icon: "flag", color: "#e57373", fmt: "titles", noun: "team", lead: "a Formula 1 team that has won the constructors' title", how: "but fewer than {R}", howA: "but fewer times than {A} ({R})", note: "Constructors' championships (since 1958)", min: 5, anchors: () => anchorsFrom('f1cc', ['Red Bull', 'Lotus', 'Williams'], geoV), redlines: [2,6,7,9,10] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "oly5", ds: "oly5", group: "sports", topic: "olympics", title: "Olympic Legends", icon: "trophy", color: "#ffd54f", fmt: "golds", noun: "athlete", lead: "an Olympian with 5 or more gold medals", how: "but fewer than {R}", howA: "but fewer than {A} ({R})", note: "Olympic gold medals, Summer and Winter Games", min: 8, anchors: () => anchorsFrom('oly5', ['Usain Bolt', 'Carl Lewis', 'Mark Spitz', 'Simone Biles'], geoV), redlines: [6,7,8,9,11] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "davis", ds: "davis", group: "sports", topic: "tennis", title: "Davis Cup", icon: "trophy", color: "#dce775", fmt: "titles", noun: "country", lead: "a Davis Cup-winning country", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "Davis Cup titles (men's team tennis); earlier names such as Australasia and Czechoslovakia count", min: 5, redlines: [2,3,5,6,7,10,28] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "darts", ds: "darts", group: "sports", topic: "darts-snooker", title: "Darts World Champions", icon: "trophy", color: "#4db6ac", fmt: "titles", noun: "player", lead: "a PDC world darts champion", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "PDC World Darts Championship titles (since 1994)", min: 5, redlines: [2,3] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "snooker", ds: "snooker", group: "sports", topic: "darts-snooker", title: "Snooker World Champions", icon: "trophy", color: "#66bb6a", fmt: "titles", noun: "player", lead: "a world snooker champion", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "World Snooker Championship titles, 1927 to today", min: 8, anchors: () => anchorsFrom('snooker', ['Steve Davis', 'John Higgins', 'Mark Selby'], geoV), redlines: [2,3,4,6,7,8] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "laliga", ds: "laliga", group: "football", topic: "league-titles", title: "La Liga", icon: "trophy", color: "#90caf9", fmt: "titles", noun: "club", lead: "a La Liga champion club", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "Spanish league titles", min: 5, redlines: [8,11,29] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "seriea", ds: "seriea", group: "football", topic: "league-titles", title: "Serie A", icon: "trophy", color: "#90caf9", fmt: "titles", noun: "club", lead: "an Italian champion club", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "Italian league titles (Serie A and earlier)", min: 5, redlines: [2,3,4,7,9,19,21] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "bund", ds: "bund", group: "football", topic: "league-titles", title: "German Champions", icon: "trophy", color: "#90caf9", fmt: "titles", noun: "club", lead: "a German champion club", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "German championships, including those before the Bundesliga", min: 5, redlines: [2,3,4,5,6,7,8,9] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "belch", ds: "belch", group: "football", topic: "league-titles", title: "Belgian Champions", icon: "trophy", color: "#90caf9", fmt: "titles", noun: "club", lead: "a Belgian champion club", how: "with fewer than {R}", howA: "with fewer titles than {A} ({R})", note: "Belgian league titles", min: 5, redlines: [5,6,7,10,12,20] }),
    yearQ({ known: 4, w: 0.8, scale: 8, min: 8, id: "escdeb", ds: "escdeb", group: "music", topic: "eurovision", title: "Eurovision Debuts", icon: "music", color: "#ce93d8", noun: "country", lead: "a Eurovision country", verb: "that first took part before", verbFull: "that first took part before", note: "Year of its first Eurovision Song Contest entry; past countries like Yugoslavia count", redlines: [1958,1959,1960,1961,1962,1965,1966,1972,1974,1975,1976,1981,1982,1987,1994,1995,1999,2001,2004,2005,2006,2007,2008] }),
    yearQ({ known: 0, w: 0.8, scale: 12, min: 8, id: "bna", ds: "bna", group: "music", topic: "grammy", title: "Best New Artist", icon: "music", color: "#ffab91", noun: "artist", lead: "a Grammy winner for Best New Artist", verb: "who won before", verbFull: "who won before", note: "Year of the Grammy ceremony", redlines: [1980,1985,1990,1995,2000,2003,2006,2009,2012,2015,2018,2020,2022,2024] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 5, id: "asterix", ds: "asterix", group: "books", topic: "comics", title: "Asterix", icon: "book", color: "#bcaaa4", noun: "book", lead: "an Asterix album", verb: "published before", verbFull: "published before", note: "Year of the original French album", redlines: [1966,1967,1968,1969,1970,1971,1972,1973,1974,1975,1976,1977,1980,1981,1982,1984,1988,1992,1997,2002,2004,2006,2010,2014,2016,2018,2020,2022] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 5, id: "tintin", ds: "tintin", group: "books", topic: "comics", title: "Tintin", icon: "book", color: "#bcaaa4", noun: "book", lead: "a Tintin album", verb: "published before", verbFull: "published before", note: "Year of the first album edition", redlines: [1937,1938,1939,1940,1942,1943,1944,1945,1949,1950,1951,1954,1955,1957,1959,1961,1964,1969] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 5, id: "dahl", ds: "dahl", group: "books", topic: "novels", title: "Roald Dahl", icon: "book", color: "#bcaaa4", noun: "book", lead: "a Roald Dahl children's book", verb: "published before", verbFull: "published before", note: "Year first published", redlines: [1971,1973,1976,1979,1981,1982,1983,1984,1986,1989,1991] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 2, id: "hpbooks", ds: "hpbooks", group: "books", topic: "novels", title: "Harry Potter Books", icon: "book", color: "#bcaaa4", noun: "book", lead: "a Harry Potter book", verb: "published before", verbFull: "published before", note: "Year first published", redlines: [1999,2000,2001,2004] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 4, id: "mkart", ds: "mkart", group: "games", topic: "game-series", title: "Mario Kart", icon: "game", color: "#ffee58", noun: "game", lead: "a Mario Kart game", verb: "released before", verbFull: "released before", note: "Year of first release", redlines: [2004,2006,2009,2012,2015,2018,2020] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 4, id: "gta", ds: "gta", group: "games", topic: "game-series", title: "Grand Theft Auto", icon: "game", color: "#ffee58", noun: "game", lead: "a Grand Theft Auto game", verb: "released before", verbFull: "released before", note: "Main series and spin-offs, year of first release", redlines: [2003,2005,2006,2007,2009,2010] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 4, id: "zelda", ds: "zelda", group: "games", topic: "game-series", title: "The Legend of Zelda", icon: "game", color: "#ffee58", noun: "game", lead: "a Legend of Zelda game", verb: "released before", verbFull: "released before", note: "Main series, year of first release (Japan)", redlines: [1994,1999,2001,2002,2003,2005,2007,2008,2010,2012,2014,2016,2018] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 4, id: "pkmngames", ds: "pkmngames", group: "games", topic: "pokemon", title: "Pokémon Games", icon: "game", color: "#ffee58", noun: "game", lead: "a main-series Pokémon game", verb: "released before", verbFull: "released before", note: "Year of first release (Japan); paired versions count as one game", redlines: [2001,2003,2005,2007,2009,2010,2011,2013,2014,2015,2017,2018,2019,2020,2022] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 6, id: "iphone", ds: "iphone", group: "internet", topic: "gadgets", title: "iPhone Models", icon: "star", color: "#b0bec5", noun: "iPhone", lead: "an iPhone model", verb: "released before", verbFull: "released before", note: "Year it went on sale; Plus, Max and mini sizes count with their main model", redlines: [2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 4, id: "windows", ds: "windows", group: "internet", topic: "gadgets", title: "Windows Versions", icon: "star", color: "#81d4fa", noun: "version", lead: "a version of Microsoft Windows", verb: "released before", verbFull: "released before", note: "Desktop versions, year of release", redlines: [1993,1994,1996,1999,2001,2002,2008,2010,2013,2014] }),
    yearQ({ known: 0, w: 0.8, scale: 15, min: 2, id: "popes", ds: "popes", group: "history", topic: "leaders", title: "Popes", icon: "seal", color: "#ffd54f", noun: "leader", lead: "a pope since 1900", verb: "who was elected before", verbFull: "who was elected before", note: "Year he was elected pope", redlines: [1915,1923,1940,1959,1964,1979,2006] }),
    yearQ({ known: 0, w: 0.8, scale: 15, min: 2, id: "frpres", ds: "frpres", group: "history", topic: "leaders", title: "French Presidents", icon: "seal", color: "#ffd54f", noun: "leader", lead: "a president of France's Fifth Republic", verb: "who took office before", verbFull: "who took office before", note: "Year first in office (acting presidents not included)", redlines: [1970,1975,1982,1996,2008] }),
    yearQ({ known: 0, w: 0.8, scale: 15, min: 2, id: "dechanc", ds: "dechanc", group: "history", topic: "leaders", title: "German Chancellors", icon: "seal", color: "#ffd54f", noun: "leader", lead: "a German chancellor since 1949", verb: "who took office before", verbFull: "who took office before", note: "Year first in office", redlines: [1964,1967,1970,1975,1983,1999,2006] }),
    yearQ({ known: 0, w: 0.8, scale: 15, min: 2, id: "unsg", ds: "unsg", group: "history", topic: "leaders", title: "UN Secretaries-General", icon: "seal", color: "#ffd54f", noun: "leader", lead: "a UN Secretary-General", verb: "who took office before", verbFull: "who took office before", note: "Year first in office", redlines: [1954,1962,1973,1983,1993,1998] }),
    yearQ({ known: 0, w: 0.8, scale: 40, min: 6, id: "ukmon", ds: "ukmon", group: "history", topic: "royals", title: "English & British Monarchs", icon: "seal", color: "#ffd54f", noun: "monarch", lead: "an English or British monarch since 1066", verb: "who came to the throne before", verbFull: "who came to the throne before", note: "Year of becoming monarch (Charles II from the Restoration, 1660)", redlines: [1200,1300,1400,1450,1500,1550,1600,1650,1700,1750,1800,1850,1900] }),
    yearQ({ known: 4, w: 0.8, scale: 10, min: 6, id: "spacec", ds: "spacec", group: "science", topic: "space", title: "Astronaut Nations", icon: "flask", color: "#9fa8da", noun: "country", lead: "a country", verb: "whose first astronaut flew before", verbFull: "whose first astronaut flew before", note: "Year the first citizen of that country went to space (Soviet Union and Germany count as one country each)", redlines: [1980,1981,1982,1983,1985,1986,1988,1989,1991,1992,1993,1998,1999,2000,2003,2004,2007,2008,2009,2016,2020,2022,2023,2024,2025] }),
    yearQ({ known: 0, w: 0.8, scale: 10, min: 3, id: "disneyp", ds: "disneyp", group: "culture", topic: "themeparks", title: "Disney Parks", icon: "star", color: "#f48fb1", noun: "park", lead: "a Disney theme park", verb: "that opened before", verbFull: "that opened before", note: "The 12 Disney theme parks (not water parks), opening year", redlines: [1983,1984,1990,1993,1999,2002,2003] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "fert", ds: "fert", group: "world", topic: "c-births", title: "Birth Rates", icon: "globe", color: "#f8bbd0", fmt: "kids", noun: "country", lead: "a country", how: "where women have fewer than {R} on average", howA: "with a lower birth rate than {A} ({R})", note: "Children per woman (UN estimate)", min: 8, regions: true, margin: () => 0.005, anchors: () => anchorsFrom('fert', ['Belgium', 'France', 'India', 'Nigeria', 'Japan', 'United States'], geoV, theC), redlines: [1.2,1.25,1.8,2,2.25,2.75,3,4,4.5,5] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "coast", ds: "coast", group: "world", topic: "c-coast", title: "Coastlines", icon: "globe", color: "#4fc3f7", fmt: "len", noun: "country", lead: "a country by the sea", how: "with a coastline shorter than {R}", howA: "with a shorter coastline than {A} ({R})", note: "Length of coastline (CIA World Factbook); landlocked countries are not on the list", min: 8, regions: true, margin: (R) => R * 0.01, anchors: () => anchorsFrom('coast', ['Belgium', 'Netherlands', 'France', 'Italy', 'Greece', 'Norway'], geoV, theC), redlines: [60,100,200,300,800,1500,4000,8000,12000,40000,60000,80000] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "ctemp", ds: "temp", group: "world", topic: "c-climate", title: "Hot & Cold Countries", icon: "globe", color: "#ffb74d", fmt: "c", noun: "country", lead: "a country", how: "with an average yearly temperature below {R}", howA: "that is colder on average than {A} ({R})", note: "Average yearly temperature across the whole country (1991–2020)", min: 8, regions: true, margin: () => 0.05, anchors: () => anchorsFrom('temp', ['Belgium', 'Spain', 'Sweden', 'Egypt', 'Brazil'], geoV, theC), redlines: [5,7,8,10,11,12,15,23,25,27] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "rain", ds: "rain", group: "world", topic: "c-climate", title: "Wet & Dry Countries", icon: "globe", color: "#64b5f6", fmt: "mm", noun: "country", lead: "a country", how: "that gets less than {R} of rain a year", howA: "that gets less rain than {A} ({R})", note: "Average yearly precipitation (World Bank)", min: 8, regions: true, margin: (R) => R * 0.005, anchors: () => anchorsFrom('rain', ['Belgium', 'United Kingdom', 'Spain', 'Australia', 'Brazil'], geoV, theC), redlines: [120,150,200,300,400,800,1000,1200,3000] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "gdp", ds: "gdp", group: "world", topic: "c-gdp", title: "Economies", icon: "globe", color: "#a5d6a7", fmt: "usdt", noun: "country", lead: "a country", how: "with a GDP below {R}", howA: "with a smaller economy than {A} ({R})", note: "Nominal GDP in US dollars (IMF estimate for 2026)", min: 8, regions: true, margin: (R) => R * 0.01, anchors: () => anchorsFrom('gdp', ['Belgium', 'Netherlands', 'Switzerland', 'Spain', 'Canada', 'Germany'], geoV, theC), redlines: [10000,25000,50000,100000,200000,300000,500000,750000,1000000,1500000,2000000,3000000,4000000] }),
    yearQ({ known: 4, w: 1, scale: 8, min: 5, id: "euroz", ds: "euroz", group: "world", topic: "eu", title: "Eurozone", icon: "globe", color: "#64b5f6", noun: "country", lead: "a country", verb: "that adopted the euro before", verbFull: "that adopted the euro before", qualNote: "Eurozone members only", note: "Year it joined the eurozone (1999 for the founders, cash came in 2002)", redlines: [2000,2002,2008,2009,2010,2012,2015,2016] }),
    yearQ({ known: 4, w: 1, scale: 8, min: 5, id: "schengen", ds: "schengen", group: "world", topic: "eu", title: "Schengen Area", icon: "globe", color: "#4dd0e1", noun: "country", lead: "a country", verb: "that joined the Schengen Area before", verbFull: "that joined the Schengen Area before", qualNote: "Schengen members only", note: "Year passport-free travel first applied there", redlines: [1996,1998,2001,2002,2008,2009,2012,2024] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "destates", ds: "regpop", group: "world", topic: "regions", title: "German States", icon: "globe", color: "#c5e1a5", fmt: "cpop", noun: "German state", variants: [["German state","German state"]], lead: "a German state", how: "with fewer than {R} people", howA: "with fewer people than {A} ({R})", note: "Population (latest official count)", min: 3, margin: (R) => R * 0.01, redlines: [2000000,2500000,3000000,4000000,6000000,7500000,10000000,12000000] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "caprov", ds: "regpop", group: "world", topic: "regions", title: "Canadian Provinces", icon: "globe", color: "#c5e1a5", fmt: "cpop", noun: "Canadian province or territory", variants: [["Canadian province or territory","Canadian province or territory"]], lead: "a Canadian province or territory", how: "with fewer than {R} people", howA: "with fewer people than {A} ({R})", note: "Population (latest official count)", min: 3, margin: (R) => R * 0.01, redlines: [50000,80000,200000,400000,800000,1500000,4000000,8000000] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "austates", ds: "regpop", group: "world", topic: "regions", title: "Australian States", icon: "globe", color: "#c5e1a5", fmt: "cpop", noun: "Australian state or territory", variants: [["Australian state or territory","Australian state or territory"]], lead: "an Australian state or territory", how: "with fewer than {R} people", howA: "with fewer people than {A} ({R})", note: "Population (latest official count)", min: 3, margin: (R) => R * 0.01, redlines: [600000,800000,1000000,1500000,2000000,3000000,4000000,6000000] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "beprov", ds: "regpop", group: "world", topic: "regions", title: "Belgian Provinces", icon: "globe", color: "#c5e1a5", fmt: "cpop", noun: "Belgian province", variants: [["Belgian province","Belgian province"]], lead: "a Belgian province", how: "with fewer than {R} people", howA: "with fewer people than {A} ({R})", note: "Population (latest official count)", min: 3, margin: (R) => R * 0.01, redlines: [600000,750000,800000,1000000,1500000] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "usev", ds: "usev", group: "us", topic: "us-politics", title: "Electoral Votes", icon: "star", color: "#ffab91", fmt: "ev", noun: "US state", lead: "a US state", how: "with fewer than {R}", howA: "with fewer electoral votes than {A} ({R})", note: "Electoral College votes for the 2024 and 2028 elections (Washington, D.C. not included)", min: 8, redlines: [5,6,7,8,9,10,11,12,13,14,15,16,17,19,28,30,40] }),
    yearQ({ known: 0, w: 0.8, scale: 3, min: 3, id: "e8", ds: "e8", group: "nature", topic: "mountains", title: "Eight-Thousanders", icon: "globe", color: "#b0bec5", noun: "mountain", lead: "one of the 14 mountains over 8,000 m", verb: "that was first climbed before", verbFull: "that was first climbed before", note: "Year of the first ascent to the summit", redlines: [1954,1955,1956,1957,1958,1959] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "mlbws", ds: "mlbws", group: "sports", topic: "us-sports", title: "World Series Champions", icon: "trophy", color: "#90a4ae", fmt: "titles", noun: "team", lead: "a Major League Baseball team", how: "with fewer than {R} World Series titles", howA: "with fewer World Series titles than the {A} ({R})", note: "World Series won, whole franchise history; never won counts as 0", min: 8, redlines: [2,3,4,5,8,9,11] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "nhlsc", ds: "nhlsc", group: "sports", topic: "us-sports", title: "Stanley Cup Champions", icon: "trophy", color: "#80cbc4", fmt: "cups", noun: "team", lead: "an NHL team", how: "with fewer than {R}", howA: "with fewer Stanley Cups than the {A} ({R})", note: "Stanley Cups won (current NHL teams); never won counts as 0", min: 8, redlines: [1,2,3,4,5,6,11,13] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "tdfr", ds: "tdfr", group: "sports", topic: "cycling", title: "Tour de France Legends", icon: "trophy", color: "#fff176", fmt: "wins2", noun: "cyclist", lead: "a cyclist with two or more Tour de France wins", how: "but fewer than {R} in total", howA: "but fewer than {A} ({R})", note: "Overall Tour de France wins (yellow jersey at the finish)", min: 6, redlines: [3,4,5] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "tdfc", ds: "tdfc", group: "sports", topic: "cycling", title: "Tour de France Nations", icon: "trophy", color: "#ffee58", fmt: "wins2", noun: "country", lead: "a country with Tour de France winners", how: "but fewer than {R} in total", howA: "but fewer wins than {A} ({R})", note: "Overall Tour de France wins by riders from that country", min: 5, redlines: [3,5,6,10,12,18] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 6, id: "emmyc", ds: "emmyc", group: "tv", topic: "emmy", title: "Emmy Comedies", icon: "star", color: "#ce93d8", noun: "show", lead: "a TV show that has won the Emmy for Outstanding Comedy Series", verb: "for the first time before", verbFull: "for the first time before", note: "Year of its first win (winners since 1971)", redlines: [1984,1986,1987,1989,1991,1994,1995,2000,2001,2002,2003,2004,2005,2007,2008,2011,2016,2019,2020,2021,2022,2024,2025] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 3, id: "trek", ds: "trek", group: "tv", topic: "scifi-tv", title: "Star Trek", icon: "rocket", color: "#90caf9", noun: "series", lead: "a Star Trek TV series", verb: "that premiered before", verbFull: "that premiered before", note: "Year of the first episode (TV series only, not the movies)", redlines: [1988,1994,1996,2002,2018,2021,2022] }),
    yearQ({ known: 0, w: 0.8, scale: 8, min: 2, id: "brown", ds: "brown", group: "books", topic: "novels", title: "Dan Brown", icon: "book", color: "#bcaaa4", noun: "novel", lead: "a Dan Brown novel", verb: "published before", verbFull: "published before", note: "Year first published", redlines: [2001,2002,2004,2010,2014] }),
    yearQ({ known: 0, w: 0.8, scale: 20, min: 2, id: "nlmon", ds: "nlmon", group: "history", topic: "royals", title: "Dutch Monarchs", icon: "seal", color: "#ffb74d", noun: "monarch", lead: "a king or queen of the Netherlands", verb: "who came to the throne before", verbFull: "who came to the throne before", note: "Year of becoming monarch (since the kingdom began in 1815)", redlines: [1841,1850,1891,1949] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "moons", ds: "moons2", group: "science", topic: "space", title: "Big Moons", icon: "rocket", color: "#b39ddb", fmt: "len", noun: "moon", lead: "a moon in the Solar System at least 1,000 km across", how: "but smaller than {R}", howA: "but smaller than {A} ({R})", note: "Mean diameter (NASA)", min: 4, margin: (R) => R * 0.01, redlines: [1200,1500,2000,2500,3000,4000,5000] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "celev", ds: "elev", group: "world", topic: "c-elev", title: "Flat & Mountainous Countries", icon: "peak", color: "#a1887f", fmt: "m", noun: "country", lead: "a country", how: "with an average elevation below {R}", howA: "that lies lower on average than {A} ({R})", note: "Average height of the land above sea level", min: 8, regions: true, margin: (R) => R * 0.01, anchors: () => anchorsFrom('elev', ['Belgium', 'Switzerland', 'Spain', 'Netherlands', 'Nepal'], geoV, theC), redlines: [100,200,350,550] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "forest", ds: "forest", group: "world", topic: "c-forest", title: "Forest Countries", icon: "globe", color: "#81c784", fmt: "pct", noun: "country", lead: "a country", how: "with less than {R} of its land covered by forest", howA: "with less forest than {A} ({R})", note: "Share of land area that is forest (FAO, 2020)", min: 8, regions: true, margin: () => 0.05, anchors: () => anchorsFrom('forest', ['Belgium', 'Finland', 'Brazil', 'Germany', 'Japan'], geoV, theC), redlines: [2,5,10,20,25,30,40,50,60,70,80,90] }),
    numQ({ known: 4, w: 0.9, letters: false, better: "More = closer", id: "hdi", ds: "hdi", group: "world", topic: "c-hdi", title: "Human Development", icon: "globe", color: "#9575cd", fmt: "hdi", noun: "country", lead: "a country", how: "with a Human Development Index below {R}", howA: "with a lower Human Development Index than {A} ({R})", note: "UN Human Development Index (health, schooling and income, 0 to 1)", min: 8, regions: true, margin: () => 0.0005, anchors: () => anchorsFrom('hdi', ['Belgium', 'France', 'Brazil', 'India', 'China', 'Japan'], geoV, theC), redlines: [0.6,0.65,0.7,0.75,0.8,0.85,0.95] }),
    numQ({ known: 0, w: 0.9, letters: false, better: "More = closer", id: "ushigh", ds: "ushigh", group: "us", topic: "us-heights", title: "State High Points", icon: "peak", color: "#bcaaa4", fmt: "m", noun: "US state", lead: "a US state", how: "whose highest point is lower than {R}", howA: "whose highest point is lower than in {A} ({R})", note: "Height of the highest natural point in the state", min: 8, margin: (R) => R * 0.01, redlines: [500,750,800,1000,1200,1500,2000,2500,3000] }),
  ];
  // (flipped laps, where going UNDER the line blew the engine, were taken out: every lap now works the same way)
  // minimum number of valid answers per question type (big lists need plenty; country-sized lists are small by nature)
  const MIN_ANSWERS = { club: 75, company: 75, album: 75, band: 75, game: 75, launch: 60, stadium: 75, lake: 75, river: 75, island: 75, tower: 60,
    citypop: 75, citylat: 75, citydist: 60, peak: 75, born: 75, film: 75, pop: 8, area: 8, dist: 8, melt: 10, poff: 10, syear: 10, spop: 10 };
  Object.assign(MIN_ANSWERS, { athlete: 60, song: 50, tvshow: 50, novel: 50, volcano: 50, bridge: 40, castle: 40, battle: 40 });
  T.forEach(t => { if (MIN_ANSWERS[t.id]) t.minUnder = MIN_ANSWERS[t.id]; });
  // Only questions with a complete answer list are drawn (from Daily #4 on). The older open-ended ones stay defined so
  // Daily #1-#3, which were already played, keep exactly their laps.
  const LIVE = new Set(['pop', 'area', 'dens', 'dist', 'popLetter', 'spop', 'syear', 'poff', 'melt', 'hostcity', 'console', 'artist', 'gamesale',
    'highpt', 'cappop', 'caplat', 'capdist', 'eujoin', 'natojoin', 'wchost', 'river2', 'lake2', 'island2', 'tall2',
    'bestpic', 'gross', 'grossyear', 'pixar', 'disney', 'bond', 'mcu', 'esc', 'escc', 'grammy', 'f1', 'clwin', 'bdo', 'pixarbox', 'bondbox', 'page',
    'lifeexp', 'gdppc', 'capelev', 'metro', 'deserts2', 'ecoc', 'stcap', 'natparks', 'airports', 'actor', 'actress', 'anim', 'emmy', 'broadway2', 'billboard', 'spotify', 'albums2', 'tours',
    'intgoals', 'plgoals', 'wcgoals', 'transfers', 'engch', 'stadiums2', 'wcapps', 'tennis', 'golf', 'masters', 'tdf', 'olympgold', 'franch', 'pokemon', 'books', 'series', 'authors', 'nobellit',
    'peace', 'nobelc', 'ukpm', 'presh', 'elemz', 'elemdens', 'planets', 'insta', 'ytch', 'ytvid', 'social', 'companies2', 'fastfood', 'museums', 'themeparks', 'langs',
    'f1wins', 'clgoals', 'animos', 'tennisno1', 'bekings', 'unjoin', 'medage', 'starea', 'elemdisc',
    'nbat', 'nflsb', 'f1dc', 'f1cc', 'oly5', 'davis', 'darts', 'snooker', 'laliga', 'seriea', 'bund', 'belch', 'escdeb', 'bna', 'asterix', 'tintin', 'dahl', 'hpbooks', 'mkart', 'gta', 'zelda', 'pkmngames', 'iphone', 'windows', 'popes', 'frpres', 'dechanc', 'unsg', 'ukmon', 'spacec', 'disneyp', 'fert', 'coast', 'ctemp', 'rain', 'gdp', 'euroz', 'schengen', 'destates', 'caprov', 'austates', 'beprov', 'usev', 'e8', 'mlbws', 'nhlsc', 'tdfr', 'tdfc', 'emmyc', 'trek', 'brown', 'nlmon', 'moons', 'celev', 'forest', 'hdi', 'ushigh']);
  T.forEach(t => { if (!LIVE.has(t.id) && !/^(disc|film)_/.test(t.id)) t.retired = true; });
  Object.assign(T.find(t => t.id === 'pop'), { fam: 'c-pop' }); Object.assign(T.find(t => t.id === 'area'), { fam: 'c-area' });
  Object.assign(T.find(t => t.id === 'dens'), { fam: 'c-dens' }); Object.assign(T.find(t => t.id === 'dist'), { fam: 'dist' }); Object.assign(T.find(t => t.id === 'poff'), { fam: 'presidents' }); Object.assign(T.find(t => t.id === 'popLetter'), { fam: 'c-letter' });
  // the Oscars share one rest period; a few themes that came up a lot are made rarer
  Object.assign(T.find(t => t.id === 'bestpic'), { fam: 'oscars' });
  [['pop', 1.6], ['area', 1.3], ['lifeexp', 1.1], ['bondbox', 0.4], ['pixarbox', 0.5], ['bond', 0.6], ['console', 0.6], ['f1', 0.7], ['gamesale', 0.8], ['grossyear', 0.7]].forEach(([id, w]) => { T.find(t => t.id === id).w = w; });
  const TPL = Object.fromEntries(T.map(t => [t.id, t]));

  /* ---------- rounds ---------- */
  const scaleOf = (tpl, R) => (tpl.ratio ? R : tpl.scale(R));
  // best value strictly under the limit (benefit of the doubt when sources disagree), or null
  function bestUnder(vs, R) { let b = null; for (const x of vs) if (x < R && (b === null || x > b)) b = x; return b; }

  // slot: the n-th time this question type runs in the daily race; it walks through the limits in a fixed shuffled order,
  // so the same question type never comes back with the same limit it had last time
  // 'well known' = in the top 40% of its list by how many Wikipedia languages cover it
  const FAME = {};
  function fameCut(ds) { if (FAME[ds] == null) { const s = ents(ds).map(e => e.sl || 0).sort((a, b) => b - a); FAME[ds] = s.length ? s[Math.floor(s.length * 0.4)] : 0; } return FAME[ds]; }
  function genRound(tid, r, slot, avoid, anchorOk, force) {
    const tpl = TPL[tid], E = ents(tpl.ds);
    for (let t = 0; t < (force ? 3000 : 150); t++) {
      const cfg = tpl.config(r);
      let R, anchor = null;
      const as = (cfg.anchors ? cfg.anchors() : []).filter(a => !anchorOk || anchorOk(a));
      if (force) { // a frozen race: find the same wording, then use the fixed limit
        anchor = force.a ? as.find(a => a.text === force.a) || null : null;
        if ((force.a && !anchor) || cfg.prompt(anchor) !== force.p) continue;
        R = cfg.R != null ? cfg.R : force.R; if (R !== force.R) continue;
      } else if (cfg.R != null) R = cfg.R; // the twist fixed its own line
      else if (slot != null && t < 4) {
        const cands = tpl.redlines.map(v => ({ v, plain: true })).concat(as), pr = rng('perm-' + tid), ord = cands.map((_, i) => i);
        for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(pr() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
        const c = cands[ord[(slot + t) % ord.length]]; R = c.v; if (!c.plain) anchor = c;
      } else if (as.length && r() < 0.5) { anchor = pick(r, as); R = anchor.v; } else R = pick(r, tpl.redlines);
      if (!(R > 0) && tpl.ratio) continue;
      if (avoid && t < 120 && avoid(R)) continue;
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
      if (!fair || under.length < (cfg.minUnder || tpl.minUnder || 5) || over.length < 2) continue;
      if (tpl.known && under.filter(e => e.sl >= fameCut(tpl.ds)).length < tpl.known) continue; // enough answers that people actually know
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
  const lapTier = lap => (lap.status === 'skipped' ? { k: 'tx', label: 'Skipped', emoji: '⬛' } : lap.status === 'blown' ? tier(null) : tier(bestAnswer(lap)));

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
  const COUNTRYQ = new Set(['celev', 'forest', 'hdi', 'euroz', 'schengen', 'fert', 'coast', 'ctemp', 'rain', 'gdp', 'unjoin', 'medage', 'pop', 'area', 'dens', 'dist', 'popLetter', 'highpt', 'cappop', 'caplat', 'capdist', 'eujoin', 'natojoin', 'wchost', 'lifeexp', 'gdppc', 'capelev']);
  const GEO = new Set(['celev', 'forest', 'hdi', 'ushigh', 'euroz', 'schengen', 'fert', 'coast', 'ctemp', 'rain', 'gdp', 'destates', 'caprov', 'austates', 'beprov', 'usev', 'e8', 'unjoin', 'medage', 'starea', 'lifeexp', 'gdppc', 'capelev', 'metro', 'deserts2', 'ecoc', 'stcap', 'natparks', 'airports', 'highpt', 'cappop', 'caplat', 'capdist', 'eujoin', 'natojoin', 'wchost', 'river2', 'lake2', 'island2', 'tall2', 'syear', 'pop', 'area', 'dist', 'peak', 'lake', 'river', 'island', 'tower', 'citypop', 'citylat', 'citydist', 'spop', 'volcano', 'waterfall', 'desert', 'bridge', 'popMore', 'cityMore', 'peakMore', 'riverMore', 'dens', 'popLetter', 'cityLetter', 'volcanoFlip', 'bridgeFlip', 'waterfallFlip']);
  // Days are chosen in order from Daily #1, so each day can avoid what the previous days just had:
  // a question type from the last 3 days is much less likely, and so is a theme (group) from yesterday.
  const dayMemo = [];
  function dailyTemplates(n) {
    if (n < 1) return { chosen: [] };
    for (let d = dayMemo.length + 1; d <= n; d++) dayMemo[d - 1] = pickDay(d);
    return { chosen: dayMemo[n - 1] };
  }
  // days that were already published under the previous rules keep exactly the same laps
  const PINNED = { 1: ['launch', 'citypop', 'film', 'peak', 'album'], 2: ['band', 'stadium', 'dist', 'born', 'river'] }; // Daily #3 was replaced by the new question set
  // close cousins share a rest period: a volcano day counts as a mountain day, an athlete day as a birth-year day
  const FAMILY = { volcanoes: 'mountains', athletes: 'people', discovery: 'elements', hosts: 'cities', bridges: 'buildings', carbrands: 'companies', gamesales: 'games', booksales: 'novels', artists: 'bands', food: 'companies' };
  // topic = the side branch of a theme (tennis, golf, the Oscars, a band...). A topic rests ~3 months, a geography topic ~1 month.
  const TOPIC = { golf: 'golf', masters: 'golf', f1: 'f1', olympgold: 'olympics', hostcity: 'olympics', intgoals: 'football-intl', wcgoals: 'football-intl', wcapps: 'football-intl',
    clwin: 'champions-league', bdo: 'football-stars', transfers: 'football-stars', plgoals: 'football-stars', stadiums2: 'stadiums', bestpic: 'oscars', actor: 'oscars', actress: 'oscars',
    gross: 'boxoffice', grossyear: 'boxoffice', anim: 'boxoffice', pixar: 'pixar', pixarbox: 'pixar', bond: 'bond', bondbox: 'bond', esc: 'eurovision', escc: 'eurovision', billboard: 'charts', spotify: 'charts',
    albums2: 'record-sales', artist: 'record-sales', gamesale: 'game-sales', franch: 'game-sales', books: 'bestsellers', series: 'bestsellers', nobellit: 'nobel', peace: 'nobel', nobelc: 'nobel',
    poff: 'presidents', page: 'presidents', presh: 'presidents', melt: 'elements', elemz: 'elements', elemdens: 'elements', ytch: 'youtube', ytvid: 'youtube', tennis: 'tennis',
    engch: 'league-titles', planets: 'space', grammy: 'grammy', mcu: 'mcu', esc: 'eurovision', escc: 'eurovision', tdf: 'cycling', tennisno1: 'tennis' };
  const famOf = t => t.topic || TOPIC[t.id] || t.fam || FAMILY[t.ds] || t.ds;
  const shapeOf = t => (t.flip || /(More|After|Flip)$/.test(t.id) ? 'flip' : /Letter$|^(dist|citydist|citylat|dens|melt)$/.test(t.id) ? 'other' : t.fmt === 'year' ? 'year' : 'less');
  // Three levels: a THEME (group: sports, music, world...) appears at most once a day; a SUB-THEME (topic: tennis, F1,
  // albums by bands, the eurozone...) rests about 2-3 weeks; a SPECIFIC QUESTION rests about 2 months (geography: 1 month).
  // When nothing has fully rested, the day takes what has rested longest compared with its target.
  const REST_Q = t => (GEO.has(t.id) ? 30 : 60), REST_T = t => (GEO.has(t.id) ? 7 : 18);
  function pickDay(n) {
    if (PINNED[n]) return PINNED[n].map(id => TPL[id]);
    if (FREEZE[n]) return FREEZE[n].map(f => TPL[f.t]);
    const r = rng('redline5-daily-' + n);
    const recent = new Map(), yGroups = new Set(), y2Groups = new Set(), tAge = new Map(), yShapes = {};
    for (let k = 1; k <= 150; k++) { const p = dayMemo[n - 1 - k]; if (!p) continue;
      p.forEach(t => { const f = famOf(t); if (!tAge.has(f)) tAge.set(f, k); if (!recent.has(t.id)) recent.set(t.id, k); });
      if (k === 1) p.forEach(t => { yGroups.add(t.group); yShapes[shapeOf(t)] = (yShapes[shapeOf(t)] || 0) + 1; });
      if (k === 2) p.forEach(t => y2Groups.add(t.group)); }
    const rest = t => Math.min(recent.has(t.id) ? recent.get(t.id) / REST_Q(t) : 9, tAge.has(famOf(t)) ? tAge.get(famOf(t)) / REST_T(t) : 9);
    const chosen = [], groups = {};
    // and the same SHAPE of question ("before 1990", "fewer than X") shouldn't fill the day
    const shapeW = t => { const sh = shapeOf(t), c = chosen.filter(x => shapeOf(x) === sh).length; return (sh === 'flip' ? [1, 0.4, 0.1] : sh === 'less' ? [1, 0.9, 0.75, 0.5, 0.05] : [1, 0.45, 0.12, 0.03])[Math.min(c, sh === 'less' ? 4 : 3)] * (yShapes[sh] >= 3 ? 0.7 : 1); };
    const weight = t => (COUNTRYQ.has(t.id) && chosen.some(c => COUNTRYQ.has(c.id)) ? 0.03 : 1) * t.w * (yGroups.has(t.group) ? 0.25 : y2Groups.has(t.group) ? 0.6 : 1) * shapeW(t) * Math.min(2, rest(t));
    const take = (geo, k, only) => { for (let j = 0; j < k; j++) {
      const base = T.filter(t => !t.retired && GEO.has(t.id) === geo && (!only || only.has(t.id)) && !chosen.includes(t) && (geo || !groups[t.group]) && !chosen.some(c => famOf(c) === famOf(t)));
      const shapeOk = t => chosen.filter(x => shapeOf(x) === shapeOf(t)).length < (shapeOf(t) === 'less' ? 4 : 2); // at most 2 'before year' laps
      const b2 = base.filter(shapeOk).length ? base.filter(shapeOk) : base;
      if (!b2.length) break;
      const best = Math.max(...b2.map(rest));
      const pool = b2.filter(t => rest(t) >= Math.min(1, best * 0.9)); // fully rested first; otherwise the ones closest to it
      const t = wpick(r, pool, weight); chosen.push(t); groups[t.group] = 1; } };
    take(true, 1, COUNTRYQ); take(true, 1); take(false, 3); // every day: at least one country or capital question, two geography laps in total
    for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }
    return chosen;
  }
  // how many times this question type already ran in the daily race (from day 4, when the rotating limits started)
  function slotOf(n, t) { let k = 0; for (let d = 3; d < n; d++) if (dailyTemplates(d).chosen.includes(t)) k++; return k; }
  const roundMemo = new Map();
  // checked races are frozen so later engine changes can't alter them (or the videos made for them): t = template, R = limit, a = reference text, p = wording
  const FREEZE = /*FREEZE*/{"3":[{"t":"caplat","R":30.04,"a":null,"p":"Name a capital city closer to the equator than Cairo ({R})."},{"t":"fastfood","R":45000,"a":null,"p":"Name a fast-food or coffee chain with over 500 locations but fewer than {R}."},{"t":"transfers","R":130,"a":null,"p":"Name a player from the 50 most expensive transfers ever whose fee was under {R}."},{"t":"authors","R":500,"a":null,"p":"Name a fiction author with over 40 million copies sold but fewer than {R}."},{"t":"metro","R":1976,"a":"Brussels got its metro","p":"Name a city whose metro opened before Brussels got its metro ({R})."}],"4":[{"t":"spotify","R":3.57,"a":null,"p":"Name one of Spotify's 100 most-streamed songs with fewer than {R}."},{"t":"planets","R":50000,"a":null,"p":"Name a planet with a diameter under {R}."},{"t":"grossyear","R":2014,"a":null,"p":"Name one of the 50 highest-grossing movies ever that came out before {R}."},{"t":"stcap","R":150000,"a":null,"p":"Name a US state capital with fewer than {R} people."},{"t":"pop","R":200,"a":null,"p":"Name a country with fewer than {R} people."}],"5":[{"t":"bestpic","R":1991,"a":"the World Wide Web went public","p":"Name a Best Picture winner released before the World Wide Web went public ({R})."},{"t":"cappop","R":3,"a":null,"p":"Name a capital city in Asia with fewer than {R}."},{"t":"lake2","R":40000,"a":null,"p":"Name a lake over 3,000 km² that is smaller than {R}."},{"t":"nobellit","R":2000,"a":null,"p":"Name a writer who won the Nobel Prize in Literature before {R}."},{"t":"tennis","R":20,"a":"Roger Federer","p":"Name a tennis player with 4+ Grand Slam singles titles but fewer than Roger Federer ({R})."}],"6":[{"t":"insta","R":500,"a":null,"p":"Name one of the 50 most-followed Instagram accounts with fewer than {R}."},{"t":"airports","R":86,"a":null,"p":"Name one of the 50 busiest airports with fewer than {R} a year."},{"t":"tours","R":700,"a":null,"p":"Name an artist with one of the 20 highest-grossing tours that made less than {R}."},{"t":"wcapps","R":5,"a":null,"p":"Name a national team that has played at fewer than {R}."},{"t":"natojoin","R":1985,"a":null,"p":"Name a NATO member that joined before {R}."}],"7":[{"t":"escc","R":1970,"a":null,"p":"Name a country that first won Eurovision before {R}."},{"t":"emmy","R":2020,"a":null,"p":"Name a TV drama that won the Emmy for Outstanding Drama Series before {R}."},{"t":"popLetter","R":50,"a":null,"p":"Name a country starting with “C” with fewer than {R} people."},{"t":"tall2","R":550,"a":null,"p":"Name a skyscraper over 350 m tall that is shorter than {R}."},{"t":"series","R":100,"a":"The Hunger Games","p":"Name a book series that sold over 50 million copies but fewer than The Hunger Games ({R})."}],"8":[{"t":"area","R":400000,"a":null,"p":"Name a North American country smaller than {R}."},{"t":"pokemon","R":40,"a":null,"p":"Name one of the original 151 Pokémon with a Pokédex number below {R}."},{"t":"museums","R":5,"a":null,"p":"Name one of the 100 most-visited museums with fewer than {R} a year."},{"t":"tdf","R":2010,"a":null,"p":"Name a cyclist who first won the Tour de France before {R}."},{"t":"ecoc","R":2013,"a":"Marseille had its turn","p":"Name a European Capital of Culture from before Marseille had its turn ({R})."}],"9":[{"t":"console","R":30,"a":null,"p":"Name a game console that sold over 1 million units but fewer than {R}."},{"t":"deserts2","R":250000,"a":null,"p":"Name a desert smaller than {R}."},{"t":"dens","R":75,"a":null,"p":"Name a European country with fewer than {R}."},{"t":"engch","R":5,"a":null,"p":"Name an English league-winning club with fewer than {R}."},{"t":"presh","R":186,"a":null,"p":"Name a US president shorter than {R}."}],"10":[{"t":"wchost","R":1965,"a":null,"p":"Name a country that first hosted the men's FIFA World Cup before {R}."},{"t":"albums2","R":40,"a":"Rumours","p":"Name an album that sold over 20 million copies but fewer than Rumours ({R})."},{"t":"companies2","R":282,"a":"Microsoft","p":"Name one of the world's 50 biggest companies by revenue with less revenue than Microsoft ({R})."},{"t":"spop","R":9,"a":null,"p":"Name a US state with fewer than {R} people."},{"t":"ytch","R":125,"a":null,"p":"Name one of the 100 most-subscribed YouTube channels with fewer than {R}."}],"11":[{"t":"f1cc","R":6,"a":null,"p":"Name a Formula 1 team that has won the constructors' title but fewer than {R}."},{"t":"windows","R":1999,"a":null,"p":"Name a version of Microsoft Windows released before {R}."},{"t":"bondbox","R":600,"a":null,"p":"Name a James Bond movie that made less than {R} worldwide."},{"t":"beprov","R":750000,"a":null,"p":"Name a Belgian province with fewer than {R} people."},{"t":"eujoin","R":2000,"a":null,"p":"Name a European Union member that joined before {R}."}],"12":[{"t":"island2","R":25000,"a":null,"p":"Name an island over 1,000 km² that is smaller than {R}."},{"t":"elemz","R":80,"a":null,"p":"Name a chemical element with an atomic number below {R}."},{"t":"frpres","R":1970,"a":null,"p":"Name a president of France's Fifth Republic who took office before {R}."},{"t":"fert","R":1.63,"a":"the United States","p":"Name a country with a lower birth rate than the United States ({R})."},{"t":"darts","R":3,"a":null,"p":"Name a PDC world darts champion with fewer than {R}."}],"13":[{"t":"clgoals","R":100,"a":null,"p":"Name a player with 25+ Champions League goals but fewer than {R}."},{"t":"film_starwars","R":2017,"a":null,"p":"Name a Star Wars movie released before {R}."},{"t":"caprov","R":600000,"a":null,"p":"Name a Canadian province or territory with fewer than {R} people."},{"t":"capdist","R":2500,"a":null,"p":"Name a capital city less than {R} from Stockholm."},{"t":"disc_theweeknd","R":2021,"a":null,"p":"Name a studio album by The Weeknd released before {R}."}],"14":[{"t":"unjoin","R":1966,"a":null,"p":"Name a country that joined the United Nations before {R}."},{"t":"broadway2","R":7485,"a":"Cats","p":"Name a Broadway show that ran for over 1,000 performances but fewer than Cats ({R})."},{"t":"themeparks","R":11,"a":null,"p":"Name one of the 25 most-visited theme parks with fewer than {R} a year."},{"t":"destates","R":2000000,"a":null,"p":"Name a German state with fewer than {R} people."},{"t":"film_fastfurious","R":2020,"a":null,"p":"Name a Fast & Furious movie released before {R}."}],"15":[{"t":"hpbooks","R":2004,"a":null,"p":"Name a Harry Potter book published before {R}."},{"t":"usev","R":5,"a":null,"p":"Name a US state with fewer than {R}."},{"t":"medage","R":35.1,"a":"Brazil","p":"Name a country with a younger population than Brazil ({R})."},{"t":"olympgold","R":100,"a":null,"p":"Name a country in Europe that has won fewer than {R} at the Summer Olympics."},{"t":"bekings","R":1900,"a":null,"p":"Name a Belgian king who took the throne before {R}."}],"16":[{"t":"natparks","R":1960,"a":null,"p":"Name a US national park established before {R}."},{"t":"social","R":670,"a":null,"p":"Name a social or messaging app with over 100 million users but fewer than {R} a month."},{"t":"forest","R":80,"a":null,"p":"Name a country in the Americas with less than {R} of its land covered by forest."},{"t":"disney","R":2015,"a":null,"p":"Name a Walt Disney Animation Studios movie released before {R}."},{"t":"nhlsc","R":3,"a":null,"p":"Name an NHL team with fewer than {R}."}],"17":[{"t":"river2","R":4500,"a":null,"p":"Name a river over 1,000 km long that is shorter than {R}."},{"t":"gdppc","R":88000,"a":null,"p":"Name a country with a GDP per person below {R}."},{"t":"bna","R":2015,"a":null,"p":"Name a Grammy winner for Best New Artist who won before {R}."},{"t":"gamesale","R":150,"a":null,"p":"Name one of the 50 best-selling video games with fewer than {R} sold."},{"t":"asterix","R":2010,"a":null,"p":"Name an Asterix album published before {R}."}]}/*END*/;
  let CNAMES = null;
  const hstr = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const EARLY_EV = new Set(['the Berlin Wall fell', 'the first Moon landing', 'World War I began']); // reference events already used in Daily #1-#3
  function dayRound(n, i, depth = 7) {
    const key = n + ':' + i + ':' + depth; if (roundMemo.has(key)) return roundMemo.get(key);
    const t = dailyTemplates(n).chosen[i];
    if (FREEZE[n] && FREEZE[n][i]) { const f = FREEZE[n][i]; const fr = genRound(t.id, rng(`frz-${n}:${i}`), undefined, undefined, undefined, f); if (fr) { roundMemo.set(key, fr); return fr; } }
    let slot, avoid;
    if (n > 2) {
      slot = slotOf(n, t);
      if (depth > 0) { // also skip the limits of the last two times, in case the rotation had to skip ahead (a short fixed look-back keeps it fast)
        const used = new Set();
        for (let d = n - 1, c = 0; d > 2 && c < 2; d--) { const j = dailyTemplates(d).chosen.indexOf(t); if (j >= 0) { const p = dayRound(d, j, c === 0 ? depth - 1 : Math.max(0, depth - 2)); c++; if (p && p.tid === t.id) used.add(p.R); } }
        if (used.size) avoid = R => used.has(R);
      }
    }
    let aok;
    if (n > 2) { // reference events ("before the Berlin Wall fell") are rationed: each one only on its own day of the week, never twice in a day, and not again soon after Daily #1-#3
      // (only for the real round of the day: the shorter look-backs must not depend on which other answer lists happen to be loaded)
      const used = new Set(); if (depth === 7) for (let j = 0; j < i; j++) { const p = dayRound(n, j, depth); if (p && p.anchor) used.add(p.anchor); }
      if (!CNAMES) CNAMES = new Set(ents('countries').flatMap(e => [e.name, 'the ' + e.name]));
      // countries are used as a yardstick by many question types, so they are rationed the same way
      aok = a => !used.has(a.text) && (!(a.ev || CNAMES.has(a.text)) || (hstr(a.text.replace(/^the /, '')) % 7 === n % 7 && !(n <= 12 && EARLY_EV.has(a.text))));
    }
    const round = genRound(t.id, rng(`d3-${n}:${i}`), slot, avoid, aok) || (avoid && genRound(t.id, rng(`d3-${n}:${i}a`), undefined, avoid, aok)) || genRound(t.id, rng(`d3-${n}:${i}b`), undefined, undefined, aok) || genRound('pop', rng(`d3-${n}:${i}c`));
    roundMemo.set(key, round);
    return round;
  }
  async function dailyPlan(n) {
    const { chosen } = dailyTemplates(n);
    await Promise.all([...new Set(chosen.flatMap(needs))].map(ensure));
    return chosen.map((t, i) => {
      const round = dayRound(n, i);
      const dbl = n <= 2 && i === 4; // the old 'final lap ×2' rule only for races that were already being played
      round.mult = dbl ? 2 : 1;
      round.tag = dbl ? 'Final lap ×2' : '';
      return round;
    });
  }
  const pace = i => 1 + 0.25 * Math.min(8, Math.floor(i / 4));
  async function enduranceLap(seed, i, prevTid) {
    const r = rng(`e3-${seed}:${i}`);
    const t = wpick(r, T.filter(x => !x.retired && x.id !== prevTid), x => x.w);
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
    fmt, fmtTick, fmtVs, fmtGap, dayNumber, msToReset, dayDate, dailyTemplates, dailyPlan, enduranceLap, encode, decode, an, keysFor,
    setLoader: f => { loader = f; } };
})(typeof window !== 'undefined' ? window : globalThis);
