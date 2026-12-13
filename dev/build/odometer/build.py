"""Build the candidate word list for the Odometer mode.

Estimate = geometric mean of two per-million frequencies, word + plural:
  - SUBTLEX-US (film/TV subtitles, 51M words; best known proxy for spoken English)
  - wordfreq (blend of subtitles, Reddit, Twitter, books, news, Wikipedia)
Lifetime words spoken ~ 16,000/day (Mehl et al. 2007, Science) x 365.25 x 75 years ~ 438M.
Words where the two sources disagree by more than MAXR are dropped (unreliable estimate).
"""
import json, math, re, sys
from collections import Counter
from wordfreq import word_frequency, zipf_frequency
from nltk.corpus import wordnet as wn
import inflect

P = inflect.engine()
LIFE = 16000 * 365.25 * 75 / 1e6        # lifetime words, in millions (~438)
MAXR = 3.0
SUB_TOTAL = 51.0                         # SUBTLEX-US corpus size, millions of words

sub = Counter()
for e in json.load(open('node_modules/subtlex-word-frequencies/index.json')):
    sub[e['word'].lower()] += e['count']

bad = set(l.strip().lower() for l in open('badwords_en.txt') if l.strip())
names = set(n.lower() for n in json.load(open('names.json')))
extra_block = set(open('block.txt').read().split())
NAME_OK = set(open('name_ok.txt').read().split()) if __import__('os').path.exists('name_ok.txt') else set()
FORCE = set(open('force.txt').read().split())
DUMP_NAMES = []

GOOD = {'noun.animal': 3, 'noun.food': 3, 'noun.artifact': 2, 'noun.body': 2, 'noun.plant': 2,
        'noun.person': 1.5, 'noun.object': 2, 'noun.substance': 1, 'noun.phenomenon': 1.5,
        'noun.time': 1, 'noun.event': 1, 'noun.act': 0.5, 'noun.feeling': 1, 'noun.location': 0.5,
        'noun.group': 0, 'noun.state': 0, 'noun.communication': 0, 'noun.possession': 0.5,
        'noun.shape': 0.5, 'noun.quantity': 0, 'noun.cognition': -1, 'noun.attribute': -1,
        'noun.relation': -2, 'noun.process': -0.5, 'noun.motive': -1, 'noun.Tops': -2}

def pm_sub(w): return sub.get(w, 0) / SUB_TOTAL
def pm_wf(w): return word_frequency(w, 'en') * 1e6

def pos_counts(w):
    c = Counter()
    for s in wn.synsets(w):
        for l in s.lemmas():
            if l.name() == w:
                c[s.pos().replace('s', 'a')] += l.count() + 0.01   # tiny weight per sense
    return c

out, why = [], Counter()
for w, n in sub.items():
    if not re.fullmatch(r'[a-z]{3,}', w): why['shape'] += 1; continue
    if n < 15: continue
    if w in bad or w in extra_block: why['blocked'] += 1; continue
    if w in names and w not in NAME_OK: why['name'] += 1; continue
    syn = [s for s in wn.synsets(w, 'n') if any(l.name() == w for l in s.lemmas())]
    if not syn: why['not noun'] += 1; continue
    if wn.morphy(w, 'n') != w: why['inflected'] += 1; continue
    pc = pos_counts(w); tot = sum(pc.values())
    if pc['n'] / tot < 0.6 and w not in FORCE: why['mostly verb/adj'] += 1; continue
    pl = P.plural_noun(w)
    forms = [w] + ([pl] if pl and pl != w and re.fullmatch(r'[a-z]+', pl) else [])
    s = sum(pm_sub(f) for f in forms); f_ = sum(pm_wf(f) for f in forms)
    if s <= 0 or f_ <= 0: why['missing'] += 1; continue
    r = max(s / f_, f_ / s)
    if r > MAXR: why['sources disagree'] += 1; continue
    pm = math.sqrt(s * f_)
    life = pm * LIFE
    if life < 100: why['too rare'] += 1; continue
    lex = syn[0].lexname()
    out.append(dict(w=w, forms=forms, pm=round(pm, 3), life=life, r=round(r, 2), lex=lex,
                    zipf=zipf_frequency(w, 'en'), score=zipf_frequency(w, 'en') + GOOD.get(lex, 0)))

print(why, len(out), file=sys.stderr)
json.dump(out, open('cands.json', 'w'))
