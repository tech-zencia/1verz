import json,math
LAT0,LON0=26.83,80.93
KX=111320*math.cos(math.radians(LAT0));KY=110850
def xy(p): return ((p['lon']-LON0)*KX,-(p['lat']-LAT0)*KY)   # x east, z south
E=json.load(open('osm/metro.json',encoding='utf8'))['elements']
W={e['id']:[xy(p) for p in e['geometry']] for e in E if e['type']=='way'}
T={e['id']:e['tags'] for e in E if e['type']=='way'}
if __name__=='__main__':
    for i,g in W.items():
        t=T[i]
        if t['railway']=='subway' and 'service' not in t:
            L=sum(math.dist(a,b) for a,b in zip(g,g[1:]))
            print(i,round(L),[round(v) for v in g[0]],[round(v) for v in g[-1]],t.get('layer'),t.get('tunnel'),'maxseg',round(max(math.dist(a,b) for a,b in zip(g,g[1:]))))
