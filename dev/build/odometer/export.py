import json, math, collections
from wordfreq import word_frequency
sub={}
for e in json.load(open('node_modules/subtlex-word-frequencies/index.json')): sub[e['word'].lower()]=sub.get(e['word'].lower(),0)+e['count']
LIFE=16000*365.25*75/1e6
nouns=json.load(open('final_nouns.json'))
drop=set(open('drop_final.txt').read().split()) if __import__('os').path.exists('drop_final.txt') else set()
CAT={'noun.animal':'Animal','noun.food':'Food','noun.plant':'Nature','noun.object':'Nature','noun.phenomenon':'Nature',
 'noun.artifact':'Thing','noun.body':'Body','noun.person':'People','noun.feeling':'Feeling','noun.state':'Feeling',
 'noun.time':'Time','noun.act':'Activity','noun.event':'Event','noun.communication':'Words','noun.substance':'Stuff',
 'noun.location':'Place','noun.group':'People','noun.possession':'Money','noun.cognition':'Mind','noun.attribute':'Mind',
 'noun.quantity':'Number','noun.shape':'Thing'}
cats=['Animal','Food','Nature','Thing','Body','People','Feeling','Time','Activity','Event','Words','Stuff','Place','Money','Mind','Number','Spoken']
def r2(x):
    d=int(math.floor(math.log10(x)))-1
    return int(round(x/10**d)*10**d)
rows=[]; seen=set()
for x in nouns:
    if x['w'] in drop: continue
    seen.add(x['w']); rows.append([x['w'], r2(x['life']), cats.index(CAT.get(x['lex'],'Mind'))])
for w in dict.fromkeys(open('spoken.txt').read().split()):
    if w in seen or w in drop or w in ('damn','drunk','naked','okey'): continue
    s=sub.get(w,0)/51; f=word_frequency(w,'en')*1e6
    if not s or not f or max(s/f,f/s)>3: continue
    seen.add(w); rows.append([w, r2(math.sqrt(s*f)*LIFE), cats.index('Spoken')])
rows.sort(key=lambda r:r[0])
json.dump({'v':1,'cats':cats,'w':rows},open('odometer.json','w'),separators=(',',':'))
print(len(rows), collections.Counter(cats[r[2]] for r in rows).most_common())
