/* Red Flag content builder (Dec 2026). Keeps the 27 hand-written days and appends generated days up to DAYS.
   Every statement is built from the site's checked data (the same pools as dev/build/modes.js):
   - comparisons ("A is taller than B") only when the gap is big (30%+), fake = the same comparison reversed;
   - exact years from release / founding / birth data, fake = shifted by 4 to 15 years;
   - rounded figures (heights, areas, lengths) from stable data, fake = off by 35% or more.
   Facts already used by Pit Board, Time Trial or Staircase are skipped. Run: node dev/build/redflag_gen.js [days] */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const DAYS = +process.argv[2] || 100;
const M = require('./modes.js');
const RF = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/redflag.json')));
const KEEP = RF.puzzles.slice(0, 27);
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(909);
const pick = a => a[Math.floor(r() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nf = (v, d = 0) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const norm = M.norm;
const sig = (v, n = 2) => { if (v === 0) return 0; const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - n + 1); return Math.round(v / p) * p; };

// facts other modes already use
const usedElsewhere = new Set();
for (const f of ['pitboard', 'timetrial']) JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json'))).days.flat().forEach(x => (x.e || [x]).forEach(e => usedElsewhere.add(norm(e.l || e.s))));
JSON.parse(fs.readFileSync(path.join(ROOT, 'data/staircase.json'))).puzzles.flat().forEach(s => { const m = s.q.match(/did the \w+(?: \w+)? (.+?)(?: by .+)? (?:come out|first come out|first air)\?/); if (m) usedElsewhere.add(norm(m[1])); });

// ---------- comparisons ----------
const THE = n => (/^(United Kingdom|United States|Netherlands|Philippines|United Arab Emirates|Czech Republic|Dominican Republic|Central African Republic|Bahamas|Gambia|Maldives)$/.test(n) ? 'the ' + n : n);
const art = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
const CMP = { // spec id: [template, theme, min ratio, min abs gap]
  cpop: ['{A} has more people than {B}.', 'Geography'], carea: ['{A} is bigger than {B}.', 'Geography'], highpt: ["{A}'s highest mountain is higher than {B}'s.", 'Nature', 1.25],
  tall: ['{A} is taller than {B}.', 'Culture', 1.2], volc: ['{A} is higher than {B}.', 'Nature', 1.25], falls: ['{A} has a taller drop than {B}.', 'Nature', 1.5],
  river: ['The {A} river system is longer than the {B}.', 'Nature'], lake: ['{A} is bigger than {B}.', 'Nature'], island: ['{A} is bigger than {B}.', 'Nature'],
  usarea: ['{A} is bigger than {B}.', 'Geography'], coast: ['{A} has a longer coastline than {B}.', 'Geography', 1.5], planets: ['{A} is wider than {B}.', 'Space', 1.2],
  consoles: ['The {A} sold more units than the {B}.', 'Games'], gamesales: ['{A} has sold more copies than {B}.', 'Games', 1.5],
  books: ['{A} has sold more copies than {B}.', 'Books', 1.5], gross: ['{A} made more money at the box office than {B}.', 'Film'], anim: ['{A} made more money at the box office than {B}.', 'Film'],
  pixar: ['{A} made more money at the box office than {B}.', 'Film'], bond: ['{A} made more money at the box office than {B}.', 'Film'],
  fastfood: ['{A} has more restaurants than {B}.', 'Business', 1.5], museums: ['{A} gets more visitors than {B}.', 'Culture', 1.7], parks: ['{A} gets more visitors than {B}.', 'Culture', 1.7],
  langs: ['More people speak {A} than {B}.', 'Culture', 1.5], stadiums: ['{A} has more seats than {B}.', 'Sport', 1.25], f1wins: ['{A} won more Formula 1 Grands Prix than {B}.', 'Sport', 1.5],
  golds: ['{A} has won more Summer Olympic gold medals than {B}.', 'Sport', 1.5], nobel: ['{A} has more Nobel Prize winners than {B}.', 'Science', 1.5],
dens: ['{A} is denser than {B}.', 'Science', 1.5], gdp: ['{A} has a bigger economy than {B}.', 'Business', 1.5],
  lifeexp: ['People in {A} live longer on average than people in {B}.', 'Geography', 1, 5], temp: ['{A} is warmer on average than {B}.', 'Geography', 1, 6],
  rain: ['{A} gets more rain than {B}.', 'Geography', 1.8], forest: ['A bigger share of {A} is covered by forest than of {B}.', 'Nature', 1, 20],
  capelev: ['{A} lies higher above sea level than {B}.', 'Geography', 1.8, 300], ushigh: ["{A}'s highest point is higher than {B}'s.", 'Geography', 1.4],
  mount: ['{A} is higher than {B}.', 'Nature', 1.2], stcap: ['{A} has more people than {B}.', 'Geography', 1.6], wcapps: ["{A} has played at more men's World Cups than {B}.", 'Sport', 1.6],
  intgoals: ['{A} has scored more international goals than {B}.', 'Sport', 1.4], medage: ['People in {A} are older on average than people in {B}.', 'Geography', 1, 8],
  fert: ['Women in {A} have more children on average than women in {B}.', 'Geography', 1, 1.2], engch: ['{A} has won more English league titles than {B}.', 'Sport', 1.6]
};
const FIXV = { animals: (a, b, sa, sb) => `The other way round: ${art(b)} reaches about ${sb}, ${art(a)} about ${sa}.` };
function cmpCands() {
  const out = [];
  for (const sp of M.P) {
    const c = CMP[sp.id]; if (!c) continue;
    const [tpl, th, minR = 1.3, minAbs = 0] = c;
    const bySl = sp.rows.slice().sort((a, b) => (b.sl || 0) - (a.sl || 0)), varied = (bySl[0] && bySl[0].sl || 0) >= 80;
    const famous = bySl.slice(0, Math.max(10, Math.ceil(sp.rows.length * 0.3))).filter(x => !varied || (x.sl || 0) >= 50);
    for (let i = 0; i < famous.length; i++) for (let j = 0; j < famous.length; j++) {
      const A = famous[i], B = famous[j]; if (A.n === B.n || !(A.v > B.v)) continue;
      const ratio = A.v / B.v, gap = A.v - B.v; if (ratio < minR || gap < minAbs || /[()[\]]/.test(A.n + B.n)) continue;
      const nm = x => (sp.id === 'dens' ? x.n.toLowerCase() : THE(x.n));
      const fill = (a, b) => tpl.replace('{A}', nm(a)).replace('{B}', nm(b)).replace('{a}', art(nm(a))).replace('{b}', art(nm(b))).replace(/^./, ch => ch.toUpperCase());
      const t = fill(A, B).replace(/\.\.$/, '.'), f = fill(B, A).replace(/\.\.$/, '.'); if (t.length > 112 || f.length > 112) continue;
      const fix = FIXV[sp.id] ? FIXV[sp.id](nm(A), nm(B), sp.f(A.v), sp.f(B.v)) : `The other way round: ${nm(A)} ${sp.f(A.v)}, ${nm(B)} ${sp.f(B.v)}.`;
      const easy = minAbs ? gap >= minAbs * 2 : ratio >= 2.2;
      out.push({ kind: 'cmp', spec: sp.id, grp: tpl, th, d: easy ? 1 : 2, ents: [sp.id + ':' + A.n, sp.id + ':' + B.n], t, f, fix: fix.length > 160 ? `The other way round: ${nm(A)} is ${sp.f(A.v)}, ${nm(B)} ${sp.f(B.v)}.` : fix, src: sp.src });
    }
  }
  return out;
}

// ---------- exact years ----------
const YV = { films: (n, by) => [`The film ${n} came out in {Y}.`, 'came out'], albums: (n, by) => [`${by}'s album ${n} came out in {Y}.`, 'came out'], songs: (n, by) => [`${by}'s song ${n} came out in {Y}.`, 'came out'],
  novels: (n, by) => [`${by}'s ${n} was first published in {Y}.`, 'was first published'], games: n => [`The video game ${n} came out in {Y}.`, 'came out'], tvseries: n => [`${n} first aired in {Y}.`, 'first aired'],
  people: n => [`${n} was born in {Y}.`, 'was born'], popes: n => [`${n} was elected pope in {Y}.`, 'was elected'], ukpm: n => [`${n} first became UK prime minister in {Y}.`, 'first took office'],
  f1champs: n => [`${n} won his first Formula 1 world title in {Y}.`, 'won his first title'], e8: n => [`${n} was first climbed in {Y}.`, 'was first climbed'], disneyp: n => [`${n} opened in {Y}.`, 'opened'],
  iphone: n => [`The ${n} went on sale in {Y}.`, 'went on sale'], nato: n => [`${n} joined NATO in {Y}.`, 'joined'], euroz: n => [`${n} adopted the euro in {Y}.`, 'adopted the euro'],
  pixar: n => [`The Pixar film ${n} came out in {Y}.`, 'came out'], disney: n => [`The Disney film ${n} came out in {Y}.`, 'came out'], bond: n => [`The Bond film ${n} came out in {Y}.`, 'came out'],
  hpbooks: n => [`${n} was first published in {Y}.`, 'was first published'], boardgames: n => [`The game ${n} was first published in {Y}.`, 'was first published'], clwinners: n => [`${n} won its first European Cup in {Y}.`, 'won its first European Cup'] };
const THM = { film: 'Film', music: 'Music', books: 'Books', games: 'Games', tv: 'TV', history: 'History', sport: 'Sport', nature: 'Nature', culture: 'Culture', tech: 'Tech', geo: 'Geography', space: 'Space', business: 'Business', science: 'Science' };
function yearCands() {
  const out = [];
  for (const x of M.YEAR) {
    if (x.curated || !YV[x.ds] || usedElsewhere.has(norm(x.l)) || (x.sl || 0) < 40 && !['iphone', 'nato', 'euroz', 'f1champs', 'popes', 'ukpm', 'e8', 'disneyp', 'pixar', 'bond', 'hpbooks', 'clwinners'].includes(x.ds)) continue;
    const by = (x.sub.match(/by (.+)$/) || [])[1]; if ((x.ds === 'albums' || x.ds === 'songs' || x.ds === 'novels') && !by) continue;
    const [tpl, verb] = YV[x.ds](x.l, by ? by.split(' / ')[0] : '');
    const shift = (4 + Math.floor(r() * 12)) * (r() < 0.5 ? -1 : 1); let fy = x.y + shift; if (fy > 2026) fy = x.y - Math.abs(shift);
    const t = tpl.replace('{Y}', x.y), f = tpl.replace('{Y}', fy); if (t.length > 112 || /[()[\]]/.test(t)) continue;
    out.push({ kind: 'year', spec: 'y:' + x.ds, grp: /^(films|pixar|disney|bond)$/.test(x.ds) ? 'filmyear' : /^(albums|songs)$/.test(x.ds) ? 'musicyear' : 'y:' + x.ds, th: THM[x.th] || 'Culture', d: Math.abs(shift) >= 10 ? 2 : 3, ents: ['y:' + x.key], t, f, fix: `It ${verb === 'was born' ? 'was' : 'happened'} in ${x.y}, not ${fy}.`, src: x.src });
  }
  return out;
}
// ---------- rounded figures ----------
const NV = { carea: s => `${s} covers about {V} km².`, hp: s => `The highest point in ${s} is about {V} m above sea level.`,
  tall: s => `${s} is about {V} m tall.`, riv: s => `The ${s} river system is about {V} km long.`, br: s => `${s} is about {V} m long.`, lake: s => `${s} covers about {V} km².`,
  sta: s => `The US state of ${s} covers about {V} km².`, pl: s => `${s} is about {V} km wide.`, co: s => `${s} has about {V} km of coastline.`, ush: s => `The highest point in ${s} is about {V} m above sea level.`, fall: s => `${s} has a total drop of about {V} m.` };
function numCands() {
  const out = [];
  for (const x of M.NUM) {
    const k = x.key.split(':')[0]; if (!NV[k] || usedElsewhere.has(norm(x.s))) continue;
    const real = sig(x.a, 2), up = r() < 0.5, fake = sig(x.a * (up ? 1.45 + r() * 0.5 : 0.5 + r() * 0.15), 2);
    if (Math.abs(fake - x.a) / x.a < 0.33) continue;
    const tpl = NV[k](x.s), t = tpl.replace('{V}', nf(real)), f = tpl.replace('{V}', nf(fake)); if (t.length > 112 || /[()[\]]/.test(t)) continue;
    out.push({ kind: 'num', spec: 'n:' + k, grp: 'n:' + k, th: THM[x.th] || 'Geography', d: 3, ents: ['n:' + x.key], t, f, fix: `The real figure is about ${nf(real)} ${x.u}, not ${nf(fake)}.`, src: x.src });
  }
  return out;
}

// ---------- schedule ----------
const ALL = [...cmpCands(), ...yearCands(), ...numCands()];
if (process.env.SPECS) { const o = {}; ALL.forEach(c => { o[c.th] = o[c.th] || {}; o[c.th][c.spec] = (o[c.th][c.spec] || 0) + 1; }); console.log(JSON.stringify(o, null, 0)); process.exit(0); }
if (process.env.POOLS) { const o = {}; ALL.forEach(c => { const k = c.th + ' ' + c.kind + c.d; o[k] = (o[k] || 0) + 1; }); console.log(JSON.stringify(o)); }
const seenText = new Set(KEEP.flat().flatMap(x => [...x.t, x.f]).map(s => s.toLowerCase().replace(/[^a-z0-9]/g, '')));
const entDay = {}, out = KEEP.slice();
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const want = [[1], [1, 2], [2], [2, 3], [3, 2]]; // difficulty per round, easy to hard
// Dec 2026 (owner): the same kind of statement (stadium seats, Bond box office, planets…) must not show up (almost) every day.
// So the builder picks kinds (specs) first: a round has 3 different kinds from one chip group, no kind twice in a day,
// and every kind rests RF_REST days. The small categories are pooled into five chip groups so each group has enough kinds.
const GROUP = { Geography: 'World', Nature: 'Nature & science', Science: 'Nature & science', Space: 'Nature & science', Film: 'Pop culture', Games: 'Pop culture', Books: 'Pop culture', Music: 'Pop culture', TV: 'Pop culture',
  Sport: 'Sport', Culture: 'History & culture', History: 'History & culture', Business: 'History & culture', Tech: 'History & culture' };
const RF_REST = 3, GRP_REST = 1, lastSpec = {}, lastGrp = {}, specLog = []; let relaxedR = 0, relaxedHard = 0;
const specs = {}; ALL.forEach(c => { (specs[c.spec] = specs[c.spec] || { g: GROUP[c.th], th: c.th, items: [] }).items.push(c); });
const free = (c, d) => !seenText.has(key(c.t)) && !seenText.has(key(c.f)) && c.ents.every(e => !(entDay[e] != null && d - entDay[e] < (c.kind === 'cmp' ? 14 : 400)));
for (let d = KEEP.length; d < DAYS; d++) {
  const day = [], gUsed = {}, daySpec = new Set(), dayGrp = new Set(), daySpecs = [];
  for (let ri = 0; ri < 5; ri++) {
    let round = null;
    for (let tries = 0; tries < 800 && !round; tries++) {
      const tier = Math.floor(tries / 150); // 0 strict … 5 anything goes
      const rest = [RF_REST, 2, 2, 1, 1, 0][Math.min(tier, 5)], grest = [GRP_REST, GRP_REST, 0, 0, -1, -1][Math.min(tier, 5)];
      const restOk = id => !daySpec.has(id) && !(lastSpec[id] != null && d - lastSpec[id] <= rest);
      const grpOk = c => grest < 0 || (!dayGrp.has(c.grp) && !(lastGrp[c.grp] != null && d - lastGrp[c.grp] <= grest));
      const avail = id => specs[id].items.some(c => free(c, d) && grpOk(c));
      // eligible kinds per chip group; a "Mixed bag" round may take kinds from any group (used when a group is resting)
      const elig = { 'Mixed bag': [] }; Object.keys(specs).forEach(id => { if (restOk(id) && avail(id)) { (elig[specs[id].g] = elig[specs[id].g] || []).push(id); elig['Mixed bag'].push(id); } });
      const nGrp = g => new Set(elig[g].map(id => specs[id].items[0].grp)).size;
      const groups = Object.keys(elig).filter(g => nGrp(g) >= 3 && (gUsed[g] || 0) < 1);
      if (!groups.length) continue;
      const wt = g => g === 'Mixed bag' ? 0.5 : nGrp(g);
      const wsum = groups.reduce((t, g) => t + wt(g), 0); let u = r() * wsum, g = groups[groups.length - 1];
      for (const x of groups) { u -= wt(x); if (u <= 0) { g = x; break; } }
      const ids = shuffle(elig[g]);
      // stalest kinds first, a little randomness so the order isn't fixed
      ids.sort((a, b) => ((lastSpec[a] == null ? -99 : lastSpec[a]) + r() * 2) - ((lastSpec[b] == null ? -99 : lastSpec[b]) + r() * 2));
      const chosen = [];
      for (const id of ids) {
        if (chosen.length === 3) break;
        const cs = shuffle(specs[id].items.filter(c => free(c, d) && grpOk(c) && !chosen.some(o => o.grp === c.grp) && !chosen.some(o => o.ents.some(e => c.ents.includes(e)))));
        const c = cs.find(c => want[ri].includes(c.d)) || cs[0]; // difficulty matters for the fake; true statements can be any level
        if (c) chosen.push(c);
      }
      if (chosen.length < 3) continue;
      const fits = chosen.filter(c => want[ri].includes(c.d)); if (!fits.length && tries < 100) continue;
      const fk = fits.length ? fits[Math.floor(r() * fits.length)] : chosen[Math.floor(r() * 3)];
      const chip = chosen.every(c => c.th === fk.th) ? fk.th : g; // the chip names what all three statements are about
      if (day.some(x => x.c === chip)) continue;
      round = { c: chip, t: chosen.filter(c => c !== fk).map(c => c.t), f: fk.f, fix: fk.fix, src: fk.src, used: chosen, g };
      if (tries >= 150) relaxedR++; if (tries >= 300) relaxedHard++;
      if (process.env.DBG) console.log(d + 1, ri + 1, tries, g, chosen.map(c => c.spec).join(','));
    }
    if (!round) throw new Error('Red Flag: no round for day ' + (d + 1) + ' round ' + (ri + 1));
    round.used.forEach(c => { c.ents.forEach(e => { entDay[e] = d; }); seenText.add(key(c.t)); seenText.add(key(c.f)); daySpec.add(c.spec); lastSpec[c.spec] = d; dayGrp.add(c.grp); lastGrp[c.grp] = d; daySpecs.push(c.spec); });
    gUsed[round.g] = (gUsed[round.g] || 0) + 1;
    delete round.used; delete round.g; day.push(round);
  }
  out.push(day); specLog.push(daySpecs);
}
if (process.env.RF_SPECS) fs.writeFileSync(process.env.RF_SPECS, JSON.stringify(specLog));
if (relaxedR) console.log('red flag: rest rule eased for', relaxedR, 'rounds,', relaxedHard, 'of them more than one step');
RF.puzzles = out;
RF.about = RF.about.replace(/ Days 1–27 are hand-written.*$/, '') + ' Days 1–27 are hand-written; days 28 onwards come from dev/build/redflag_gen.js (comparisons with big gaps, exact years and rounded figures from the checked data).';
fs.writeFileSync(path.join(ROOT, 'data/redflag.json'), JSON.stringify(RF));
console.log('red flag:', out.length, 'days · candidates', ALL.length, JSON.stringify(ALL.reduce((o, c) => { o[c.kind + c.d] = (o[c.kind + c.d] || 0) + 1; return o; }, {})));
