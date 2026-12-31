"""Town plan of Florence about April 1505, derived from today's footprints (Overture / OpenStreetMap) by documented removals and labelled fill.
Output: /home/user/data/geo/work/florence_plan.pkl   list of plots + ground areas. Evidence and status of each rule: docs/GEO.md.
Coordinates are city metres, x east, z SOUTH."""
import sys, os, re, pickle, zlib, math
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, split
from shapely import affinity
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo_io import load, polys
WORK = '/home/user/data/geo/work'

# Third circuit (1284-1333). Gates and the surviving south side come from the mapped remains, the north side follows the boulevards that replaced it.
RING = [(1005, 755), (1040, 640), (1105, 480), (1180, 296), (1197, 264), (1205, 130), (1140, -110), (1062, -320), (975, -470), (895, -540), (760, -745), (610, -985), (459, -1177),
        (300, -1150), (60, -1105), (-200, -1035), (-360, -960), (-504, -877), (-690, -795), (-890, -700), (-1110, -610), (-1292, -535), (-1400, -415), (-1470, -290), (-1500, -165),
        (-1360, -60), (-1235, 90), (-1223, 146), (-1243, 211), (-1274, 288), (-1313, 437), (-1350, 565), (-1289, 632), (-1221, 712), (-1161, 1353), (-1135, 1373), (-1030, 1390), (-658, 1349),
        (-473, 1313), (-355, 1263), (-250, 1200), (-84, 1131), (62, 1091), (106, 1123), (182, 1120), (354, 1083), (452, 1038), (526, 1008), (543, 1023), (659, 997), (712, 957), (735, 900)]
GATES = {'Prato': (-1292, -535), 'Faenza': (-504, -877), 'San Gallo': (459, -1177), 'Pinti': (935, -505), 'Croce': (1197, 264), 'San Niccolo': (713, 957), 'San Miniato': (452, 1038), 'San Giorgio': (-84, 1131), 'Romana': (-1135, 1373), 'San Frediano': (-1274, 288)}
# continuously built town (roughly the second circuit of 1172-75 plus the borghi that had filled up by the 15th century; compare Rosselli's view and Bonsignori 1584)
CORE_N = [(-1010, 30), (-985, -60), (-800, -150), (-640, -215), (-560, -110), (-470, -200), (-520, -330), (-430, -470), (-330, -540), (-120, -590), (60, -560), (140, -700), (235, -690), (250, -560), (300, -470), (420, -420), (520, -330), (600, -190), (700, -60), (800, 60), (850, 200), (870, 380), (840, 470), (700, 480), (690, 640), (560, 640), (420, 690), (250, 760), (0, 640), (-230, 510), (-480, 420), (-720, 290), (-1010, 130)]
CORE_S = [(-1238, 215), (-1000, 215), (-740, 380), (-480, 510), (-230, 640), (30, 770), (260, 840), (480, 870), (690, 900), (700, 950), (560, 975), (400, 965), (260, 905), (60, 850), (-120, 800), (-270, 790), (-330, 770), (-420, 730), (-600, 760), (-680, 900), (-820, 860), (-900, 760), (-1050, 700), (-1180, 560), (-1265, 440)]
LINED = ["Via San Gallo", "Via Guelfa", "Via Faenza", "Via della Scala", "Via Palazzuolo", "Borgo Ognissanti", "Via il Prato", "Via Ricasoli", "Via degli Alfani", "Borgo Pinti", "Via della Pergola", "Via Santa Reparata", "Via San Zanobi",
         "Via Taddea", "Via Chiara", "Via dei Pilastri", "Via di Mezzo", "Borgo la Croce", "Via Pietrapiana", "Via Ghibellina", "Via dell'Agnolo", "Via di San Giuseppe", "Via dei Malcontenti", "Via dei Macci", "Via Romana", "Via dei Serragli", "Via Santa Maria",
         "Via della Chiesa", "Via dell'Orto", "Borgo San Frediano", "Via San Giovanni", "Via di San Niccolò", "Costa di San Giorgio", "Costa San Giorgio", "Via di Camaldoli", "Via dei Bardi", "Via Panicale", "Via delle Casine", "Via Fiesolana", "Via dell'Ardiglione"]
HALF = {"Via San Zanobi": .45, "Via Santa Reparata": .5, "Via delle Casine": .5, "Via Panicale": .6, "Via della Scala": .75, "Via il Prato": .7, "Via della Chiesa": .7, "Via degli Alfani": .9}    # share of the frontage built
MODERN = re.compile(r"stazione|sinagoga|tempio maggiore|biblioteca nazionale|poste|banca d'italia|cassa di risparmio|forte di belvedere|galleria degli uffizi|loggia reale|kaffeehaus|limonaia|teatro|cinema|garage|parcheggio|mercato centrale|mercato del porcellino|loggia del pesce|cappella dei principi|sagrestia|palazzo degli affari|dei congressi|evangelica|valdese|russa|hotel|supermercato|scuola|liceo|universit|istituto|borsa|rinascente|palazzo delle due fontane", re.I)
OLD = re.compile(r"chiesa|basilica|cattedrale|campanile|santa maria del fiore|convento|monastero|ospedale|spedale|ospizio|oratorio|battistero|torre |badia|abbazia|villa |certosa|pieve|eremo|castello|cenacolo|palazzo", re.I)
SURV = re.compile(r"vecchietti|arte della lana|torre |davanzati|orsanmichele|catellini|parte guelfa|santa maria maggiore|sassetti|giudici e notai|strozzi", re.I)
CHURCH = re.compile(r"chiesa|basilica|cattedrale|campanile|battistero|santa maria del fiore|oratorio|badia|pieve|abbazia|cappella", re.I)
CONVENT = re.compile(r"convento|monastero|ospedale|spedale|ospizio|certosa|eremo|cenacolo", re.I)
NEW_CHURCH = re.compile(r"gaetano|frediano in cestello|filippo neri|giovannino degli scolopi|san carlo|vendramini|sacro cuore|giuseppino|san paolino|battilani", re.I)

rnd = np.random.default_rng(1505)


def obb(p):
    m = shapely.oriented_envelope(p); c = shapely.get_coordinates(m)
    if len(c) < 5: return None
    a, b = c[1] - c[0], c[2] - c[1]; la, lb = np.hypot(*a), np.hypot(*b)
    return (c[:4].mean(0), a / max(la, 1e-9), la, lb) if la >= lb else (c[:4].mean(0), b / max(lb, 1e-9), lb, la)


def cut(p, o, d):
    """split polygon p by the infinite line through o along d"""
    try: return [q for q in polys(split(p, LineString([o - d * 900, o + d * 900]))) if q.area > .5]
    except Exception: return [p]


def lots(block, width=7.0, depth=15.0, court=.6, rng=rnd):
    """Fill a block with narrow plots back to back; plots without street front become courts with probability `court`."""
    out, st = [], [block]
    while st:
        p = st.pop(); o = obb(p)
        if o is None or p.area < 14: continue
        c, u, L, W = o; n = np.array([-u[1], u[0]])
        if W > depth * 1.75: st += cut(p, c + n * rng.uniform(-.09, .09) * W, u); continue
        if L > width * 1.9 or p.area > 230:
            k = max(2, round(L / (width * rng.uniform(.7, 1.65)))); a = -L / 2 + L * (k // 2 + rng.uniform(-.22, .22)) / k; r = rng.normal(0, .035); d = n * math.cos(r) + u * math.sin(r); q = cut(p, c + u * a, d)
            if len(q) > 1: st += q; continue
        out.append(p)
    edge = block.exterior; res = []; courts = []
    for p in out:
        f = p.exterior.intersection(edge.buffer(.25)).length
        if f < 2.0 and rng.random() < court: courts.append(p)
        else: res.append(p)
    return res, courts


def clean(p, t=.35):
    p = shapely.make_valid(p); q = max(polys(p), key=lambda q: q.area, default=None)
    if q is None: return None
    q = Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 5]).simplify(t)
    return q if q.is_valid and q.area > 9 else None


def main():
    B = load('florence', 'building'); S = load('florence', 'segment'); LU = load('florence', 'land_use'); riv = pickle.load(open(f'{WORK}/florence_river.pkl', 'rb')); river = riv['river']
    T = np.load(f'{WORK}/florence_terrain.npz'); T = {k: T[k] for k in T.files}; shapely.prepare(river)
    from scipy.ndimage import map_coordinates
    def ground(x, z):
        for n in ('core', 'ceceri', 'mid'):
            gx, gz, h, s = (T[f'{n}_{k}'] for k in 'xzhs')
            if gx[0] <= x <= gx[-1] and gz[0] <= z <= gz[-1]: return float(map_coordinates(h, [[(z - gz[0]) / s], [(x - gx[0]) / s]], order=1)[0])
        return 0.
    ring = Polygon(RING); core = unary_union([Polygon(CORE_N).buffer(0), Polygon(CORE_S).buffer(0)]); wallclear = ring.exterior.buffer(13)
    plots, areas, courts, log = [], {}, [], {}
    def add(p, kind, src, id='', name=None, **k):
        q = clean(p)
        if q is None: return
        plots.append(dict(g=q, kind=kind, src=src, id=id, name=name, **k)); log[(src, kind)] = log.get((src, kind), 0) + 1
    by = {}
    for r in S:
        if r['subtype'] == 'road' and r['name'] and r['g'].geom_type == 'LineString': by.setdefault(r['name'], []).append(r['g'])
    lined = {n: unary_union(by[n]).intersection(ring) for n in LINED if n in by}
    # ---- Mercato Vecchio quarter: today's grid (1885-95) out, lanes back
    X = lambda x, z: (x, z)
    MV = Polygon([(-312, 40), (-128, 44), (-58, 60), (-57, 172), (-57, 218), (-122, 220), (-122, 322), (-196, 322), (-252, 318), (-304, 312), (-308, 228), (-310, 178)])
    market = Polygon([(-187, 116), (-133, 119), (-131, 172), (-186, 173)])
    lanes = [([(-127, 40), (-127, 118), (-126, 176), (-125, 250), (-124, 325)], 4.6, 'Via dell\'Arcivescovado / Calimala'), ([(-315, 180), (-250, 178), (-187, 177), (-120, 176), (-50, 178)], 5.2, 'Corso degli Strozzi / Ferravecchi / Speziali'),
             ([(-196, 176), (-197, 240), (-201, 325)], 3.8, 'Via Pellicceria'), ([(-250, 38), (-247, 110), (-251, 178), (-255, 250), (-257, 320)], 3.6, 'Via dei Vecchietti (inner lane)'), ([(-190, 118), (-222, 113), (-250, 112), (-315, 118)], 3.2, 'lane north of the market'),
             ([(-160, 118), (-163, 84), (-168, 38)], 3.0, 'Via della Nave / dei Succhiellinai'), ([(-200, 38), (-203, 78), (-222, 113)], 2.8, 'Chiasso'), ([(-187, 146), (-215, 147), (-249, 145)], 2.8, 'lane west of the market'), ([(-126, 146), (-90, 143), (-56, 140)], 3.2, 'Via dei Tosinghi (old line)'),
             ([(-126, 98), (-92, 100), (-57, 97)], 3.0, 'Via dei Medici (old line)'), ([(-97, 60), (-94, 100), (-92, 143), (-91, 177)], 2.8, 'Chiasso'), ([(-125, 215), (-160, 217), (-198, 214)], 2.8, 'Via dei Cardinali'), ([(-124, 268), (-160, 270), (-200, 267)], 3.0, 'Via delle Sette Botteghe / Lamberti'),
             ([(-160, 177), (-161, 217)], 2.6, 'Chiasso'), ([(-198, 235), (-228, 233), (-255, 236)], 2.8, 'Chiasso'), ([(-228, 177), (-228, 233)], 2.6, 'Chiasso'), ([(-198, 285), (-256, 283), (-306, 280)], 3.0, 'Via degli Anselmi (old line)'), ([(-282, 178), (-283, 283)], 2.6, 'Chiasso'), ([(-280, 38), (-281, 116)], 2.6, 'Chiasso'), ([(-222, 113), (-220, 146)], 2.4, 'Chiasso')]
    lane_g = unary_union([LineString(l).buffer(w / 2, cap_style=2, join_style=2) for l, w, _ in lanes])
    # ---- before the Uffizi (begun 1560)
    UF = unary_union([p for r in B if (r['name'] or '') == 'Galleria degli Uffizi' for p in polys(r['g'])]); UF = unary_union([UF.convex_hull, Polygon([(-86, 452), (-48, 452), (-52, 590), (-92, 590)])]).difference(box(-300, 598, 300, 900))
    uf_l = [([(-70, 430), (-74, 610)], 4.2), ([(-40, 440), (-52, 520), (-58, 610)], 3.4), ([(-110, 500), (-10, 492)], 3.2), ([(-108, 548), (0, 545)], 3.0), ([(-15, 440), (-22, 606)], 2.8)]; uf_lane = unary_union([LineString(l).buffer(w / 2, cap_style=2) for l, w in uf_l])
    scheraggio = affinity.rotate(box(-66, 456, -44, 494), 4)
    # ---- sort today's footprints
    gone, keep = [], []; near_old = unary_union([g.buffer(24) for g in lined.values()]); shapely.prepare(near_old); shapely.prepare(core); shapely.prepare(ring); shapely.prepare(MV)
    pitti = unary_union([p for r in B if (r['name'] or '') == 'Palazzo Pitti' for p in polys(r['g'])]); boboli = unary_union([r['g'] for r in LU if (r['name'] or '') == 'Giardino di Boboli'])
    outside = []; OPEN = re.compile(r'porcellino|corridoio|loggia del pesce', re.I)
    for r in B:
        n = r['name'] or ''; ps = polys(r['g'])
        if not ps: continue
        for p in ps:
            c = p.centroid
            if not ring.contains(c): outside.append((r, p)); continue
            if p.area < 14 or river.contains(c) and not n: continue
            old = bool(OLD.search(n)) and not MODERN.search(n)
            if 'Forte di Belvedere' in n or wallclear.contains(c): continue
            if MV.contains(c):
                (keep if SURV.search(n) and p.area < 1400 else gone).append((r, p, 'mv')); continue
            if OPEN.search(n) or (p.area < 1600 and (lambda o: o and o[2] > 60 and p.area / o[2] < 8 and p.distance(river) < 14)(obb(p))): gone.append((r, p, 'open')); continue
            if UF.contains(c): gone.append((r, p, 'uf')); continue
            if boboli.contains(c) and not pitti.intersects(p): gone.append((r, p, 'garden')); continue
            if MODERN.search(n) or NEW_CHURCH.search(n): gone.append((r, p, 'infill' if core.contains(c) else 'garden')); continue
            if core.contains(c) or old: keep.append((r, p, 'core')); continue
            if near_old.contains(c) and p.area < 1100: keep.append((r, p, 'lined')); continue
            gone.append((r, p, 'garden'))
    used = []
    for r, p, why in keep:
        n = r['name'] or ''; kind = 'church' if CHURCH.search(n) and p.area > 90 else 'tower' if re.search(r'\btorre\b', n, re.I) and p.area < 190 else 'convent' if CONVENT.search(n) else 'palazzo' if (re.search('palazzo', n, re.I) and p.area > 260 or p.area > 750 and len(p.interiors)) else 'house'
        if kind == 'house' and p.area > 520 and not p.interiors:                                   # large modern single blocks (post 1944, 19th century): split back into plots
            ls, cs = lots(clean(p) or p, 7.5, 15, .85); [add(q, 'house', 'split', r['id']) for q in ls]; courts += cs; used.append(p); continue
        add(p, kind, 'osm', r['id'], n or None, floors=r['num_floors'], height=r['height']); used.append(p)
    taken = unary_union(used).buffer(.05)
    # infill inside the continuous town
    streets_now = unary_union([g for n, gs in by.items() for g in gs if core.intersects(g)]).buffer(1.6)
    inf = unary_union([p.buffer(.6) for _, p, w in gone if w == 'infill']).difference(taken).difference(streets_now)
    for b in polys(inf.buffer(-.6)):
        if b.area > 60: ls, cs = lots(b, 6.8, 15, .7); [add(q, 'house', 'infill') for q in ls]; courts += cs
    # the market quarter
    surv = unary_union([p for r, p, w in keep if w == 'mv']); blocks = MV.difference(lane_g).difference(market).difference(surv.buffer(.2)).difference(taken)
    for b in polys(blocks.buffer(-.05)):
        if b.area < 30: continue
        ls, cs = lots(b, 6.9, 13, .42); courts += cs
        for q in ls: add(q, 'tower' if q.area < 62 and rnd.random() < .06 else 'house', 'mercato')
    add(affinity.rotate(box(-170, 137, -150, 152), 2), 'loggia', 'mercato', name='Beccherie (butchers\' hall)'); areas['mercato'] = market; areas['mv_lanes'] = lane_g
    for nm, bx in (('San Tommaso', (-184, 101, -170, 116)), ("Sant'Andrea", (-186, 178.5, -172, 196)), ('San Pier Buonconsiglio', (-201, 119, -189, 139)), ('Santa Maria in Campidoglio', (-218, 149, -206, 168))):
        g = box(*bx); plots[:] = [p for p in plots if not (p['src'] == 'mercato' and p['g'].intersection(g).area > .35 * p['g'].area)]
        for p in plots:
            if p['src'] == 'mercato' and p['g'].intersects(g): p['g'] = clean(p['g'].difference(g)) or p['g']
        add(g, 'church', 'mercato', name=nm)
    # the Uffizi site
    for b in polys(UF.difference(uf_lane).difference(scheraggio).difference(taken).difference(river.buffer(2))):
        if b.area > 40: ls, cs = lots(b, 6.6, 14, .6); [add(q, 'house', 'uffizi') for q in ls]; courts += cs
    add(scheraggio, 'church', 'uffizi', name='San Pier Scheraggio'); areas['uf_lanes'] = uf_lane
    # gaps along the old streets outside the continuous town
    now = unary_union([p['g'] for p in plots]).buffer(.4); allst = unary_union([g.buffer(3.6) for g in lined.values()]); squares = unary_union([r['g'] for r in LU if r['class'] in ('plaza', 'pedestrian') and r['g'].intersects(ring)])
    for n, g in lined.items():
        strip = g.buffer(3.6 + 12.5, cap_style=2).difference(g.buffer(3.6)).difference(allst).difference(core).difference(now).difference(wallclear).difference(river.buffer(10)).difference(squares.buffer(0)).intersection(ring)
        for b in polys(strip.buffer(-.8).buffer(.8)):
            if b.area < 70: continue
            for q in lots(b, 7.2, 14, .0)[0]:
                if q.area > 35 and hz(q) < HALF.get(n, .82): add(q, 'house', 'street fill')
        now = unary_union([now] + [p['g'] for p in plots if p['src'] == 'street fill'])
    # ---- outside the walls
    hills = lambda x, z: ground(x, z) > 72 and Point(x, z).distance(river) > 260
    pts = np.array([(p.centroid.x, p.centroid.y) for _, p in outside]); from scipy.spatial import cKDTree
    tree = cKDTree(pts); dens = np.array([len(v) for v in tree.query_ball_point(pts, 70)]); fies = Point(2990, -3800); sett = Point(4960, -1080); n_out = 0; occ = []
    for (r, p), d in zip(outside, dens):
        n = r['name'] or ''; c = p.centroid; a = p.area; named = OLD.search(n) and not MODERN.search(n) and not re.search('hotel|residence|sacro cuore', n, re.I)
        if p.distance(ring) < 22 or river.buffer(25).contains(c): continue
        town = fies.distance(c) < 330 or sett.distance(c) < 230
        ok = named and a > 40 or town and a > 35 and a < 900 or (hills(c.x, c.y) and 75 < a < 900 and d <= 7 and hz(p) < (.62 if a > 180 else .34))
        if not ok: continue
        kind = 'church' if CHURCH.search(n) and a > 60 else 'convent' if CONVENT.search(n) else 'villa' if ('villa' in n.lower() or a > 330) and not town else 'house' if town else 'farm'
        add(p, kind, 'hill', r['id'], n or None); occ.append(p)
    # farms of the plain and gaps on the hills: poderi, one house about every 250 m
    O = cKDTree([(p.centroid.x, p.centroid.y) for p in occ]); far = 7400; st = 255; put = []
    for i in range(-int(far / st), int(far / st) + 1):
        for j in range(-int(far / st), int(far / st) + 1):
            h = np.random.default_rng([1505, i + 500, j + 500]); x = (i + h.uniform(-.38, .38)) * st; z = (j + h.uniform(-.38, .38)) * st; q = Point(x, z)
            if q.distance(ring) < 45 or q.distance(river) < 95 or O.query((x, z))[0] < 120 or h.random() < .16: continue
            y = ground(x, z); sl = max(abs(ground(x + 12, z) - ground(x - 12, z)), abs(ground(x, z + 12) - ground(x, z - 12))) / 24
            if sl > .32 or y > 470: continue
            ang = h.choice([-22, 68]) + h.normal(0, 9) if y < 72 else h.uniform(0, 180); w, l = h.uniform(8.5, 11.5), h.uniform(12, 19); g = [box(-l / 2, -w / 2, l / 2, w / 2)]; ks = ['farm']
            if h.random() < .55: a = h.uniform(5, 7.5); g.append(box(l / 2, -w / 2, l / 2 + a, -w / 2 + h.uniform(6, 9))); ks.append('shed')
            if h.random() < .38: t = h.uniform(4.6, 6.2); g.append(box(-l / 2 - t, w / 2 - t, -l / 2, w / 2)); ks.append('dovecote')
            if h.random() < .5: a = h.uniform(6, 9); g.append(affinity.translate(box(0, 0, a * 1.5, a), h.uniform(-8, 6), w / 2 + h.uniform(7, 13))); ks.append('barn')
            if h.random() < .10: ks[0] = 'villa'; g[0] = box(-l * .75, -w * .8, l * .75, w * .8)
            for gg, k in zip(g, ks): add(affinity.translate(affinity.rotate(gg, ang, origin=(0, 0)), x, z), k, 'podere')
            put.append((x, z))
    # hamlets along the roads just outside the gates (razed in 1529)
    for nm, (gx, gz), (dx, dz), ln in (('Borgo di San Gallo', (470, -1215), (.12, -1), 260), ('Borgo della Croce', (1235, 275), (1, .12), 230), ('Borgo di San Frediano', (-1315, 300), (-1, .18), 260), ('Borgo di Porta Romana', (-1165, 1410), (-.62, .8), 240), ('Borgo del Prato', (-1330, -560), (-.9, -.42), 180), ('Borgo di Ricorboli', (770, 965), (1, .16), 220)):
        u = np.array((dx, dz)) / np.hypot(dx, dz); n = np.array((-u[1], u[0])); d = 14.
        while d < ln:
            w = rnd.uniform(6, 10)
            for sd in (-1, 1):
                if rnd.random() < .8 - d / ln * .45:
                    a = np.array((gx, gz)) + u * d + n * sd * 4.2; q = Polygon([a, a + u * w, a + u * w + n * sd * rnd.uniform(8, 13), a + n * sd * rnd.uniform(8, 13)])
                    if not river.buffer(12).intersects(q) and not wallclear.intersects(q): add(q, 'house', 'borgo')
            d += w + (rnd.uniform(2, 8) if rnd.random() < .25 else 0)
    # no overlaps: later sources give way
    g = np.array([p['g'] for p in plots]); tr = shapely.STRtree(g); drop = set(); rank = {'osm': 0, 'split': 0, 'mercato': 1, 'uffizi': 1, 'infill': 2, 'street fill': 3, 'hill': 0, 'podere': 4, 'borgo': 4}
    for i, j in tr.query(g, predicate='intersects').T:
        if i >= j or i in drop or j in drop: continue
        a = shapely.intersection(g[i], g[j]).area
        if a > .3 * min(g[i].area, g[j].area): drop.add(j if (rank[plots[i]['src']], -g[i].area) <= (rank[plots[j]['src']], -g[j].area) else i)
    plots = [p for i, p in enumerate(plots) if i not in drop]
    pickle.dump(dict(plots=plots, ring=ring, gates=GATES, core=core, areas=areas, courts=courts, lined=lined, river=river, MV=MV, lanes=lanes, UF=UF), open(f'{WORK}/florence_plan.pkl', 'wb'))
    for k, v in sorted(log.items()): print(k, v)
    print('plots', len(plots), 'removed inside the ring', len(gone), 'dropped overlaps', len(drop))


def hz(p):
    c = p.centroid; return (zlib.crc32(b'%d,%d' % (round(c.x * 2), round(c.y * 2))) & 0xffff) / 65536


if __name__ == '__main__': main()
