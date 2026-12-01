import json
def load(ds): return json.load(open(f'data/{ds}.json'))
def save(ds,d): json.dump(d,open(f'data/{ds}.json','w'),ensure_ascii=False,separators=(',',':'))
def note(d,n):
    if not n: return -1
    if n not in d['c']: d['c'].append(n)
    return d['c'].index(n)
def add(ds, rows):
    d=load(ds); names={r[0] for r in d['r']}
    for row in rows:
        name,al,vals,sl,nt,reg=row[:6]; lat=row[6] if len(row)>6 else None; lon=row[7] if len(row)>7 else None
        v=vals if len(vals)>1 else vals[0]
        d['r']=[r for r in d['r'] if not (r[0]==name and r[3]<sl/3)]  # drop much less notable namesakes only if they'd shadow? keep others
        d['r'].append([name,al,v,sl,note(d,nt),reg,lat,lon])
    d['r'].sort(key=lambda r:-r[3]); save(ds,d); print(ds,'+',len(rows))
def edit(ds, fn):
    d=load(ds); fn(d); save(ds,d)

# rivers
def fix_rivers(d):
    for r in d['r']:
        if r[0]=='Lyre River': r[1]='|'.join(a for a in r[1].split('|') if a!='Nile River')
    d['r']=[r for r in d['r'] if not (r[0]=='Elbe' and (r[2]==33.7 or r[2]==[33.7]))]
edit('rivers',fix_rivers)
add('rivers',[
 ['Amazon River','Amazon|Amazonas|Rio Amazonas|River Amazon',[6400,6992],218,'Brazil / Peru / Colombia','SA'],
 ['Nile','Nile River|River Nile|Nil',[6650,7088],249,'Egypt / Sudan / Uganda','AF'],
 ['Congo River','Congo|Zaire River|River Congo',[4700],169,'DR Congo / Republic of the Congo','AF'],
 ['Elbe','Labe|Elbe River|River Elbe',[1094],122,'Germany / Czech Republic','EU'],
 ['Saint Lawrence River','St. Lawrence River|St Lawrence|Saint Lawrence|Fleuve Saint-Laurent',[1197],120,'Canada / United States','NA'],
 ['Paraná River','Paraná|Parana River|Río Paraná|Rio Paraná',[4880],90,'Argentina / Brazil / Paraguay','SA'],
 ['Mackenzie River','Mackenzie|Deh Cho',[1738,4241],81,'Canada','NA'],
])
def fix_madeira(d):
    for r in d['r']:
        if r[0]=='Madeira River': r[2]=[1450,3250]
edit('rivers',fix_madeira)
# lakes
add('lakes',[
 ['Lake Ontario','Ontario',[18529,18960],108,'Canada / United States','NA'],
 ['Dead Sea','Salt Sea|Yam HaMelah',[605],163,'Israel / Jordan','AS'],
])
# islands
edit('islands',lambda d: d.__setitem__('r',[r for r in d['r'] if not (r[0]=='Ireland' and r[2]==69797)]))
add('islands',[
 ['Tasmania','Tasmania Island|Lutruwita|Van Diemen\'s Land',[64519,65022],120,'Australia','OC'],
 ['Bali','Bali Island|Pulau Bali',[5577,5780],103,'Indonesia','AS'],
 ['Corsica','Corse|Corsica Island',[8680,8722],150,'France','EU'],
 ['Manhattan','Manhattan Island',[58.8,59.1],140,'United States','NA'],
])
# buildings
def fix_bld(d):
    for r in d['r']:
        if r[0]=='Fernsehturm Berlin': r[1]=(r[1]+'|' if r[1] else '')+'Berlin TV Tower|Berlin Television Tower'
edit('buildings',fix_bld)
add('buildings',[
 ['Taipei 101','Taipei World Financial Center',[508],85,'Taiwan','AS'],
 ['Empire State Building','Empire State',[381,443],125,'United States','NA'],
 ['Gateway Arch','St. Louis Arch|Gateway to the West',[192],70,'United States','NA'],
 ['Leaning Tower of Pisa','Tower of Pisa|Torre di Pisa|Pisa Tower',[56.67,58.36],119,'Italy','EU'],
 ['Atomium','',[102],80,'Belgium','EU'],
 ['Washington Monument','',[169],90,'United States','NA'],
])
# cities
def fix_cities(d):
    d['r']=[r for r in d['r'] if r[0] not in ('Delhi','Dhaka','Johannesburg','Cape Town')]
edit('cities',fix_cities)
add('cities',[
 ['Delhi','NCT of Delhi|Dilli',[11034555,16787941],205,'India','AS',28.61,77.209],
 ['Dhaka','Dacca',[10278882],223,'Bangladesh','AS',23.764,90.389],
 ['Johannesburg','Joburg|Jozi|eGoli',[4803262],188,'South Africa','AF',-26.204,28.047],
 ['Cape Town','Kaapstad|iKapa',[4772846],219,'South Africa','AF',-33.925,18.424],
])
# stadiums
add('stadiums',[['Camp Nou','Spotify Camp Nou|Nou Camp|Estadi Camp Nou',[62652,99354],89,'Spain','EU']])
# clubs
add('clubs',[
 ['FC Barcelona','Barcelona|Barça|Barca|Futbol Club Barcelona',[1899],180,'Spain','EU'],
 ['Chelsea F.C.','Chelsea|Chelsea FC|Chelsea Football Club',[1905],140,'United Kingdom','EU'],
 ['Boca Juniors','Club Atlético Boca Juniors|Boca',[1905],110,'Argentina','SA'],
 ['K.R.C. Genk','KRC Genk|Racing Genk|Genk',[1988],58,'Belgium','EU'],
])
# companies
def fix_comp(d):
    for r in d['r']:
        if r[0]=='Heineken International': r[1]=(r[1]+'|' if r[1] else '')+'Heineken'
edit('companies',fix_comp)
add('companies',[
 ['Samsung','Samsung Group|Samsung Electronics',[1938,1969],100,'South Korea','AS'],
 ['The Coca-Cola Company','Coca-Cola|Coca Cola|Coke',[1886,1892],73,'United States','NA'],
 ['PepsiCo','PepsiCo Inc.',[1965],66,'United States','NA'],
 ['IKEA','Ikea',[1943],90,'Sweden','EU'],
 ["McDonald's",'McDonalds|McDonald’s',[1940,1955],138,'United States','NA'],
 ['Netflix','Netflix Inc.',[1997],90,'United States','NA'],
 ['AB InBev','Anheuser-Busch InBev',[2008],40,'Belgium','EU'],
 ['Ferrari','Ferrari S.p.A.',[1939,1947],98,'Italy','EU'],
 ['Spotify','Spotify Technology',[2006],80,'Sweden','EU'],
])
# games
add('games',[
 ['Minecraft','',[2009,2011],156,'Mojang',''],
 ['Fortnite','',[2017],72,'Epic Games',''],
 ['Pokémon Red and Blue','Pokemon Red|Pokemon Blue|Pokémon Red|Pokémon Blue|Pokemon Red and Blue',[1996],80,'Game Freak',''],
 ['Counter-Strike','Counter Strike|CS 1.6',[1999,2000],65,'Valve',''],
 ['Portal','',[2007],60,'Valve',''],
 ['Half-Life','Half Life',[1998],72,'Valve',''],
])
# bands
def fix_bands(d):
    for r in d['r']:
        if r[0]=='Hollywood Undead': r[1]='|'.join(a for a in r[1].split('|') if a.lower()!='kiss')
edit('bands',fix_bands)
add('bands',[
 ['ABBA','',[1972],162,'Sweden',''],
 ['Oasis','',[1991],79,'United Kingdom',''],
 ['Linkin Park','',[1996],117,'United States',''],
 ['Green Day','',[1987],92,'United States',''],
 ['The Who','Who',[1964],92,'United Kingdom',''],
 ['Kiss','KISS',[1973],86,'United States',''],
])
# spacecraft
def fix_sc(d):
    for r in d['r']:
        if r[0]=='Kepler Space Telescope': r[1]=(r[1]+'|' if r[1] else '')+'Kepler'
edit('spacecraft',fix_sc)
add('spacecraft',[
 ['International Space Station','ISS|Space Station',[1998],137,'NASA / Roscosmos / ESA / JAXA / CSA',''],
 ['Mir','Mir space station',[1986],87,'Soviet Union / Russia',''],
 ['Curiosity','Curiosity rover|Mars Science Laboratory',[2011],59,'NASA',''],
 ['Perseverance','Perseverance rover|Mars 2020',[2020],64,'NASA',''],
 ['Skylab','',[1973],70,'NASA',''],
])
# mountains: row shape [name, aliases, h, sl, noteIdx, regions]
d=load('mountains'); n=note(d,'Antarctica'); d['r'].append(['Vinson Massif','Mount Vinson|Vinson',[4892],60,n,'AN']); d['r'].sort(key=lambda r:-r[3]); save('mountains',d); print('mountains + 1')
