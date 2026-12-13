import json, math
from collections import Counter
from wordfreq import word_frequency
sub = Counter()
for e in json.load(open('node_modules/subtlex-word-frequencies/index.json')): sub[e['word'].lower()] += e['count']
LIFE = 16000 * 365.25 * 75 / 1e6
cats = ['Noun', 'Verb', 'Adjective', 'Adverb', 'Spoken']
PI = {'n': 0, 'v': 1, 'a': 2, 'r': 3}
drop = set(open('drop_final.txt').read().split()) | set('damn drunk naked okey crappy'.split())
def r2(x):
    d = int(math.floor(math.log10(x))) - 1
    return int(round(x / 10 ** d) * 10 ** d)
rows, seen = [], set()
for x in json.load(open('final2.json')):
    if x['w'] in drop: continue
    seen.add(x['w']); rows.append([x['w'], r2(x['life']), PI[x['pos']]])
extra = list(dict.fromkeys(open('spoken.txt').read().split() + open('nodict_ok.txt').read().split()))
for w in extra:
    if w in seen or w in drop: continue
    forms = [w]
    s = sum(sub.get(f, 0) for f in forms) / 51; f = sum(word_frequency(t, 'en') * 1e6 for t in forms)
    if not s or not f or max(s / f, f / s) > 3.5: continue
    life = math.sqrt(s * f) * LIFE
    if not 70 <= life <= 1e6: continue
    seen.add(w); rows.append([w, r2(life), 4])
rows.sort(key=lambda r: r[0])
json.dump({'v': 2, 'cats': cats, 'w': rows}, open('odometer.json', 'w'), separators=(',', ':'))
print(len(rows), Counter(cats[r[2]] for r in rows))
