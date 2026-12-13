"""Odometer word list, v2: every part of speech, every form of the word counts.

Estimate = geometric mean of per-million frequencies (SUBTLEX-US, wordfreq), summed over the word's forms
(dog/dogs, eat/eats/ate/eaten/eating, big/bigger/biggest), x ~438M lifetime words (16,000/day x 365.25 x 75).
A form that is also a word of its own (left, found, glasses...) is not counted; if such forms carry more than
30% of the total, the word is dropped. Words where the two sources differ by more than 3x are dropped.
"""
import json, math, re, sys, os
from collections import Counter
from wordfreq import word_frequency, zipf_frequency
from nltk.corpus import wordnet as wn
from lemminflect import getAllInflections

LIFE = 16000 * 365.25 * 75 / 1e6
MAXR, SUB_TOTAL = 3.5, 51.0
sub = Counter()
for e in json.load(open('node_modules/subtlex-word-frequencies/index.json')):
    sub[e['word'].lower()] += e['count']
rd = lambda f: set(open(f).read().split()) if os.path.exists(f) else set()
bad = set(l.strip().lower() for l in open('badwords_en.txt') if l.strip())
names = set(n.lower() for n in json.load(open('names.json')))
block = rd('block.txt') | rd('block2.txt')
NAME_OK = rd('name_ok.txt')
ING_OK = set('''ceiling building wedding pudding morning evening clothing lightning stuffing frosting dressing stocking shopping
camping bowling boxing skiing fishing hiking swimming surfing skating skateboarding snowboarding sailing jogging dancing gardening
cooking baking babysitting dating sightseeing gambling hunting wrestling knitting painting drawing meeting parking recording icing
earring sibling darling king wing ring spring string thing sting swing offspring pudding'''.split())
UP = {'n': 'NOUN', 'v': 'VERB', 'a': 'ADJ', 's': 'ADJ'}
pmS = lambda w: sub.get(w, 0) / SUB_TOTAL
pmW = lambda w: word_frequency(w, 'en') * 1e6

def lemma_pos(w):
    c = Counter()
    for s in wn.synsets(w):
        for l in s.lemmas():
            if l.name() == w:
                c[s.pos().replace('s', 'a')] += l.count() + 0.01
    return c

def own_lemma(f):
    return any(l.name() == f for s in wn.synsets(f) for l in s.lemmas())

out, why, DIS = [], Counter(), {}
for w, n in sub.items():
    if not re.fullmatch(r'[a-z]{3,}', w) or n < 10: continue
    if w in bad or w in block: why['blocked'] += 1; continue
    if w in names and w not in NAME_OK: why['name'] += 1; continue
    pc = lemma_pos(w)
    if not pc: why['not in dictionary'] += 1; continue
    infl = False
    for p in 'nva':
        m = wn.morphy(w, p)
        if m and m != w and not (w in ING_OK): infl = True
    if infl: why['inflected form'] += 1; continue
    tot = sum(pc.values())
    poss = [p for p in pc if pc[p] / tot >= 0.2] or [max(pc, key=pc.get)]
    forms = {w}
    for p in poss:
        if p in UP:
            for tag, fs in getAllInflections(w, upos=UP[p]).items():
                if p == 'n' and tag != 'NNS': continue
                forms.update(f for f in fs if re.fullmatch(r'[a-z]+', f))
    keep, drop = [w], 0.0
    for f in sorted(forms - {w}):
        if not f.startswith(w[:max(2, len(w) - 2)]) and own_lemma(f): drop += pmW(f) + pmS(f)
        else: keep.append(f)
    s = sum(pmS(f) for f in keep); fw = sum(pmW(f) for f in keep)
    if s <= 0 or fw <= 0: why['missing'] += 1; continue
    if drop > 0.3 * (s + fw + drop): why['ambiguous forms'] += 1; continue
    r = max(s / fw, fw / s)
    if r > MAXR: why['sources disagree'] += 1; DIS[w] = round(r, 1); continue
    life = math.sqrt(s * fw) * LIFE
    if life < 40: why['too rare'] += 1; continue
    if life > 1e6: why['too common'] += 1; continue
    dom = max(pc, key=pc.get)
    syn = [x for x in wn.synsets(w, dom if dom != 'a' else None) if any(l.name() == w for l in x.lemmas())]
    out.append(dict(w=w, forms=keep, life=life, r=round(r, 2), pos=dom, lex=syn[0].lexname() if syn else '',
                    zipf=zipf_frequency(w, 'en')))
print(why, len(out), file=sys.stderr)
json.dump(out, open('cands2.json', 'w')); json.dump(DIS, open('disagree.json', 'w'))
