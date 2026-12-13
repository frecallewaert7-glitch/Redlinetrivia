import json, re, sys
import inflect
from nltk.corpus import wordnet as wn
P = inflect.engine()
N = int(sys.argv[1]) if len(sys.argv) > 1 else 5600

c = json.load(open('cands.json'))
c.sort(key=lambda x: -x['score'])
rm = set(open('remove.txt').read().split())
ING_OK = set('''ceiling building wedding pudding morning evening clothing lightning stuffing frosting dressing
stocking shopping camping bowling boxing skiing fishing hiking swimming surfing skating skateboarding
snowboarding sailing jogging dancing gardening cooking baking babysitting dating sightseeing gambling hunting
wrestling knitting painting drawing meeting parking recording icing earring sibling darling king wing ring
spring string thing sting swing offspring viking pudding'''.split())
BRIT = {'parlour', 'neighbourhood', 'humour', 'saviour', 'jewellery', 'jeweller', 'tyre', 'carburettor',
        'colour', 'favourite', 'licence', 'offence', 'theatre', 'centre', 'odour', 'pyjama', 'grey'}
words = {x['w'] for x in c}

def is_gerund(w):
    if not w.endswith('ing') or w in ING_OK: return False
    st = w[:-3]
    for s in (st, st + 'e', st[:-1] if len(st) > 2 and st[-1] == st[-2] else None):
        if s and wn.synsets(s, 'v'): return True
    return False

out, seen = [], set()
for x in c:
    w = x['w']
    if w in rm or w in BRIT or is_gerund(w): continue
    sg = P.singular_noun(w)
    if sg and sg != w and sg in words: continue      # plural of a word already counted with its plural
    out.append(x)
    if len(out) >= N: break
print(len(out), out[-1]['score'], file=sys.stderr)
json.dump(out, open('sel.json', 'w'))
