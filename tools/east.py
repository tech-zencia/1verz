"""Writes the EAST.map block of east.js (between /*MAP*/ and /*END MAP*/) from tools/osm/east.json, an Overpass extract
(OpenStreetMap, ODbL) of lat 26.822..26.852, lon 80.944..80.969.  Run:  python -I tools/east.py"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
X = lambda lon: round((lon - 80.93) * 99337, 1)
Z = lambda lat: round(-(lat - 26.83) * 110850, 1)
d = json.load(open(os.path.join(HERE, 'osm', 'east.json'), encoding='utf8'))
W = {e['id']: e for e in d['elements'] if e['type'] == 'way'}
N = {e['id']: e for e in d['elements'] if e['type'] == 'node'}
def g(i, closed=False):
    p = [[X(q['lon']), Z(q['lat'])] for q in W[i]['geometry']]
    if closed and p[0] == p[-1]: p = p[:-1]
    return p
def n(i): return [X(N[i]['lon']), Z(N[i]['lat'])]
def join(*parts):
    o = []
    for p in parts:
        if o and o[-1] == p[0]: p = p[1:]
        o += p
    return o
m = {
    'zoo': {
        'out': g(212876909, True), 'road': g(212876851),
        'foot': [g(i) for i in (212876850, 212876831, 971772570, 971772571, 971772572, 971772573, 971772578)],
        'museum': g(212876827, True), 'bl': [g(i, True) for i in (682313342, 682313345, 971801501, 971801504, 971801505, 971801506)],
        'ponds': [g(682313343, True), g(971772569, True)], 'lawns': [g(971772567, True), g(971772579, True), join(g(971772568), g(1072953953))[:-1]],
        'tanks': [n0 for n0 in ([round(sum(q[0] for q in g(i, True)) / len(g(i, True)), 1), round(sum(q[1] for q in g(i, True)) / len(g(i, True)), 1)] for i in (682313341, 682313346))],
        'old': g(682313344, True), 'gates': [n(11084995008), n(11084995007)],
    },
    'lam': {
        'con': g(842625692, True), 'wings': [g(842625689, True), g(842625690, True)],
        'bl': [g(i, True) for i in (842625691, 842625693, 842625694, 842625695, 842625696, 842625697, 842625698, 842625700, 767370443, 767370516, 767370517)],
        'tomb': g(842625699, True), 'campus': g(154080416, True), 'lat': n(7556115075), 'guns': [n(13042831835), n(13042831836), n(13042831837)],
        'marg': g(212876901)[::-1], 'south': g(209628289)[::-1],
        'drive': join(g(744523755), g(744523756)[1:5], g(756403602)[:7], g(1188894249)),
        'front': join(g(756423029), g(981118045)), 'loop': g(1101352748),
    },
    'dil': {'road': g(1278066034)},
}
s = json.dumps(m, separators=(',', ':'))
f = os.path.join(HERE, '..', 'js', 'east.js')
t = open(f, encoding='utf8').read()
t2 = re.sub(r'/\*MAP\*/.*?/\*END MAP\*/', lambda _: '/*MAP*/EAST.map = ' + s + ';/*END MAP*/', t, flags=re.S)
assert t2 != t or 'EAST.map = ' + s in t, 'no MAP block found'
open(f, 'w', encoding='utf8', newline='\n').write(t2)
print('east.js map block:', len(s), 'bytes')
