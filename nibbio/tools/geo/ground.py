"""Ground of the city about 1505: class maps (what lies or grows where), river surface with weirs and quays, the Mugnone, sky visibility for deep streets, and every tree.
Run after terrain.py and buildings.py.   usage: python3 ground.py florence
Outputs  data/<city>/streets/{class_core,class_mid,class_far,skyvis}.bin + streets.json, data/<city>/terrain/{water,quay}.bin, data/<city>/trees/trees.bin + trees.json. Formats: docs/GEO.md"""
import sys, os, pickle, json, gzip, re, math
import numpy as np, shapely, numba as nb
from PIL import Image, ImageDraw
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, linemerge
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter, distance_transform_edt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo_io import load, polys
from buildings import Terrain, WORK, ROOT
GRASS, EARTH, FLAG, SAMP, BRICK, GRAVEL, PLOUGH, GREEN, VINE, OLIVE, SAND, ROCK, BANK, LITTER, STUBBLE, GARDEN = range(16)
ROADS = re.compile(r"^(via|viale|vicolo|piazza|stradone|costa|erta|salita|borgo)\b.*(bolognese$|faentina|senese|pisana|aretina$|pistoiese|careggi|chiantigiana|pratese|arcetri|san domenico|settignan|rovezzano|giramonti|bellosguardo|marignolle|erta canina|san miniato al monte|san leonardo|benedetto fortini|benedetto castelli|viottolone|poggio imperiale|san gaggio|montughi|trespiano|san gervasio|ripoli|villamagna|piagentina|vecchia fiesolana|vincigliata|benedetto da maiano|corbignano|terzollina|pian dei giullari|monteripaldi|quintole|monte oliveto|soffiano|scandicci)", re.I)


def hsh(*a):
    h = np.zeros(np.broadcast(*a).shape, np.uint32) + np.uint32(2166136261)
    for v in a: h = (h ^ (np.asarray(v).astype(np.int64) & 0xffffffff).astype(np.uint32)) * np.uint32(16777619); h ^= h >> np.uint32(13); h = h * np.uint32(0x5bd1e995); h ^= h >> np.uint32(15)
    return h.astype(np.float64) / 4294967296.0


class Canvas:
    def __init__(s, x0, z0, size, cell): s.x0, s.z0, s.n, s.c = x0, z0, int(size / cell), cell; s.im = Image.new('L', (s.n, s.n), 0); s.d = ImageDraw.Draw(s.im)
    def poly(s, g, v, hole=None):
        for p in polys(g):
            f = lambda r: [((x - s.x0) / s.c, (z - s.z0) / s.c) for x, z in shapely.get_coordinates(r)]
            if not p.interiors: s.d.polygon(f(p.exterior), fill=v); continue
            m = Image.new('1', (s.n, s.n)); d = ImageDraw.Draw(m); d.polygon(f(p.exterior), fill=1); [d.polygon(f(r), fill=0) for r in p.interiors]; s.im.paste(v, mask=m)
    def arr(s): return np.array(s.im)
    def grid(s): a = s.x0 + (np.arange(s.n) + .5) * s.c; b = s.z0 + (np.arange(s.n) + .5) * s.c; return np.meshgrid(a, b)


def ANG(bi, bj, plain): return math.radians(-22) + (hsh(bi, bj, 3) - .5) * .30 if plain else (hsh(bi, bj, 4) - .5) * 2.6


def district(x, z, D=420.):
    """irregular districts of like-lying fields: nearest of jittered points, borders bent a little"""
    x, z = x + 26 * np.sin(z / 148.) + 11 * np.sin(x / 61. + z / 83.), z + 24 * np.sin(x / 163. + 2) + 10 * np.sin(z / 57. - x / 71.); ci, cj = np.floor(x / D), np.floor(z / D); best = np.full(np.shape(x), 1e18); bi, bj = ci * 0, cj * 0
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            a, b = ci + i, cj + j; d = (x - (a + .1 + .8 * hsh(a, b, 21)) * D) ** 2 + (z - (b + .1 + .8 * hsh(a, b, 22)) * D) ** 2; m = d < best; best = np.where(m, d, best); bi = np.where(m, a, bi); bj = np.where(m, b, bj)
    return bi, bj


def fields(x, z, h, sl, north, forest):
    """crops of the sharecropped farms: long narrow plots, wheat with vines in the plain, olives and vines on the slopes, wood and pasture above. Labelled fill."""
    plain = (h < 72) & (sl < .06); bi, bj = district(x, z); a = np.where(plain, ANG(bi, bj, 1), ANG(bi, bj, 0))
    u, v = x * np.cos(a) + z * np.sin(a), -x * np.sin(a) + z * np.cos(a); w = np.where(plain, 38 + 26 * hsh(bi, bj, 5), 30 + 34 * hsh(bi, bj, 6)); l = np.where(plain, 130 + 90 * hsh(bi, bj, 7), 70 + 70 * hsh(bi, bj, 8))
    j = np.floor(v / w); uu = u + l * hsh(j, bi, bj, 9); i = np.floor(uu / l); r = hsh(i, j, bi, bj, 10); ev = np.minimum(v - j * w, (j + 1) * w - v); eu = np.minimum(uu - i * l, (i + 1) * l - uu); edge = np.minimum(ev, eu)
    pick = lambda t: np.select([r < c for c, _ in t], [k for _, k in t], GRASS)
    lo = pick([(.40, GREEN), (.52, PLOUGH), (.80, VINE), (.86, GARDEN), (.93, STUBBLE), (1.1, GRASS)]); hi = pick([(.42, OLIVE), (.62, VINE), (.74, GREEN), (.80, PLOUGH), (.88, LITTER), (1.1, GRASS)])
    st = np.where(north > .12, .30, .44); big = hsh(bi, bj, 12); top = np.where(north > .05, 300, 400) + 90 * (big - .5); up = np.where(big * .6 + r * .4 < .56 + .2 * (north > 0), LITTER, np.where(r < .7, STUBBLE, GRASS))
    c = np.where(plain, lo, np.where((sl > st) | (h > top), up, hi)); c = np.where(forest & (h > 170) & (big < np.where(north > 0, .75, .32)), LITTER, c); c = np.where((h > 640) & ~forest, np.where(r < .5, STUBBLE, GRASS), c)
    return c.astype(np.uint8), edge, a


@nb.njit(parallel=False, fastmath=True)
def skyvis(H, cell, naz, steps):
    n, m = H.shape; V = np.zeros((n, m), np.float32)
    ca = np.cos(np.arange(naz) * 2 * np.pi / naz); sa = np.sin(np.arange(naz) * 2 * np.pi / naz)
    for i in range(n):
        for j in range(m):
            h0 = H[i, j]; s = 0.
            for a in range(naz):
                t = 0.
                for k in range(len(steps)):
                    r = steps[k]; y = int(i + sa[a] * r + .5); x = int(j + ca[a] * r + .5)
                    if y < 0 or x < 0 or y >= n or x >= m: break
                    q = (H[y, x] - h0) / (r * cell)
                    if q > t: t = q
                s += 1. / (1. + t * t)
            V[i, j] = s / naz
    return V


def main(city):
    from terrain import River, WEIR_SN, WEIR_SR, POOL_UP, POOL_MID, POOL_LOW
    T = Terrain(city); D = pickle.load(open(f'{WORK}/{city}_plan.pkl', 'rb')); R = River(city); river, ring, core = D['river'], D['ring'], D['core']; P = D['plots']
    st, tr, tt = (f'{ROOT}/data/{city}/{k}' for k in ('streets', 'terrain', 'trees')); [os.makedirs(k, exist_ok=True) for k in (st, tt)]
    LC = load(city, 'land_cover'); LU = load(city, 'land_use'); SG = load(city, 'segment'); forest_g = [r['g'] for r in LC if r.get('subtype') == 'forest']; meta = {}
    roads = [r['g'] for r in SG if r['name'] and ROADS.search(r['name']) and r['g'].length > 5]; hillroads = [r['g'] for r in SG if r.get('class') in ('residential', 'unclassified', 'tertiary', 'track', 'secondary') and r['g'].length > 20]
    hr = []; rb = ring.buffer(30)
    for g in hillroads:
        c = shapely.get_coordinates(g); y = T(c[:, 0], c[:, 1])
        if np.nanmin(y) > 88 and not g.intersects(rb) and h01c(c[0]) < .8: hr.append(g)
    lanes = [r['g'] for r in SG if r.get('class') in ('residential', 'pedestrian', 'unclassified', 'tertiary', 'secondary', 'living_street', 'primary') and r['g'].intersects(ring) and not re.search('viale', r['name'] or '', re.I)]
    bset = shapely.STRtree([p['g'] for p in P])

    def build(x0, z0, size, cell, town):
        cv = Canvas(x0, z0, size, cell); X, Z = cv.grid(); h = T(X.ravel(), Z.ravel()).reshape(X.shape); h = np.where(np.isnan(h), 60, h); hs = gaussian_filter(h, max(1., 14 / cell)); gz, gx = np.gradient(hs, cell); sl = np.hypot(gx, gz)
        fc = Canvas(x0, z0, size, cell); [fc.poly(g, 1) for g in forest_g]; c, edge, ang = fields(X, Z, hs, sl, gz, fc.arr() > 0)       # gz > 0: falls to the north
        c = np.where((edge < max(1.1, cell * .5)) & (cell < 10), GRASS, c).astype(np.uint8); cv.im = Image.fromarray(c); cv.d = ImageDraw.Draw(cv.im)
        q = lambda g, w: g.buffer(max(w, cell * .52), cap_style='flat')
        for g in hr + roads: cv.poly(q(g, 2.3), EARTH)
        cv.poly(shapely.buffer(Point(3890, -3230), 1), ROCK)
        if town:
            # inside the walls: kitchen gardens, orchards and vines of the convents behind the houses
            a = np.array(cv.im); m = Canvas(x0, z0, size, cell); m.poly(ring, 1); inside = m.arr() > 0; g1, e1, _ = fields(X * 1.35 + 7000, Z * 1.35 - 9000, np.full_like(h, 50), np.zeros_like(h), gz * 0, np.zeros(h.shape, bool)); r = hsh(np.floor(X / 64), np.floor(Z / 57), 77)
            garden = np.select([g1 == GREEN, g1 == PLOUGH, g1 == VINE, g1 == GARDEN], [GARDEN, GARDEN, VINE, GRASS], GRASS); garden = np.where(e1 < 1.9, EARTH, garden); garden = np.where((sl > .10) & (garden == GARDEN), OLIVE, garden); a = np.where(inside, garden, a).astype(np.uint8); cv.im = Image.fromarray(a); cv.d = ImageDraw.Draw(cv.im)
        cv.poly(ring.exterior.buffer(9), EARTH); cv.poly(ring.buffer(26).difference(ring.buffer(9)), GRASS)                                                # wall lane, ditch
        if town:
            cv.poly(core, EARTH)
            cb = core.buffer(14); shapely.prepare(cb)
            for g in lanes:
                g = g.intersection(cb)
                if g.length > 4: cv.poly(q(g, 3.4), EARTH)
            for nm, g in D['lined'].items(): cv.poly(q(g, 3.0), FLAG)
            main_ = re.compile(r"calzaiuoli|via roma|calimala|por santa maria|via del corso|borgo degli albizi|proconsolo|via degli speziali|strozzi|tornabuoni|via maggio|guicciardini|borgo san jacopo|cavour|via de' ?martelli|dei martelli|cerretani|panzani|dei servi|via larga|della ninna|dei gondi|dei leoni|vacchereccia|porta rossa|delle terme|santi apostoli|della vigna nuova|via del parione|santo spirito|via dell'oriuolo|via dei neri|dei benci|borgo dei greci|dell'anguillara|condotta|via dei cerchi|dei pucci|dei cavour|dei ginori|borgo san lorenzo|via dei calzaiuoli", re.I)
            for r_ in SG:
                if r_['name'] and main_.search(r_['name']) and r_['g'].intersects(core): cv.poly(q(r_['g'], 5.2), FLAG)
            cv.poly(D['areas']['mv_lanes'], EARTH); cv.poly(D['areas']['mercato'], FLAG); cv.poly(D['areas']['uf_lanes'], EARTH)
            for (x, z, rr), k in PIAZZE.items(): cv.poly(Point(x, z).buffer(rr), k)
            for p in PIAZZA_POLYS: cv.poly(Polygon(p[1]), p[0])
            for q_ in D['courts']: cv.poly(q_, EARTH if q_.area < 180 else GARDEN)
            for p in P:                                                                                    # paving or earth under and close round every house, cloister garths
                if p['kind'] in ('farm', 'villa', 'barn', 'shed', 'dovecote'): cv.poly(p['g'].buffer(5.5), EARTH)
                for r_ in p['g'].interiors: cv.poly(Polygon(r_), GRASS if p['kind'] == 'convent' else FLAG)
        elif cell < 10:
            for p in P:
                if p['kind'] in ('farm', 'villa', 'barn'): cv.poly(p['g'].buffer(7), EARTH)
        if cell < 10:
            cv.poly(river.buffer(16), BANK)
            for m_ in mugnone(city): cv.poly(m_.buffer(8), BANK)
            for x, z, rr in QUARRY: cv.poly(Point(x, z).buffer(rr), ROCK)
        a = np.array(cv.im); return a, h, sl, ang, (X, Z)

    def save(n, a, box_): z = gzip.compress(np.diff(a.astype(np.uint8), axis=1, prepend=0).astype(np.uint8).tobytes(), 9, mtime=0); open(f'{st}/{n}.bin', 'wb').write(z); meta[n] = dict(w=a.shape[1], h=a.shape[0], box=box_, bytes=len(z)); print(n, a.shape, len(z), np.bincount(a.ravel(), minlength=16) if n[:5] == 'class' else '', flush=True)
    A = {}
    for n, x0, z0, s, c in (('class_core', -2048, -2048, 4096, 1.), ('class_mid', -8192, -8192, 16384, 4.), ('class_far', -30720, -30720, 61440, 30.)): A[n] = build(x0, z0, s, c, n == 'class_core'); save(n, A[n][0], [x0, z0, s, s])

    # ---- sky visibility on the surface seen from above, 2 m, and the height of the roofs round about
    x0, z0, n, c = -1600, -1280, 1536, 2.; cv = Canvas(x0, z0, n * c, c); X, Z = cv.grid(); g = T(X.ravel(), Z.ravel()).reshape(X.shape); hi = Image.new('F', (n, n), 0.); d = ImageDraw.Draw(hi); recs = pickle.load(open(f'{WORK}/{city}_heights.pkl', 'rb'))
    for G, top in sorted(recs, key=lambda t: t[1]):
        f = lambda r: [((x - x0) / c, (z - z0) / c) for x, z in shapely.get_coordinates(r)]; d.polygon(f(G.exterior), fill=float(top)); 
        for r in G.interiors: q_ = Polygon(r).centroid; d.polygon(f(r), fill=float(T(q_.x, q_.y)[0]))
    B = np.array(hi); S = np.where(B > 0, B, g); V = skyvis(S.astype(np.float64), c, 24, np.array([1, 2, 3, 4.5, 6, 8, 11, 15, 20, 28, 40.])); sur = maximum_filter(np.where(B > 0, B, 0), 9); rel = np.clip(np.where(sur > 0, sur - g, 0) * 4, 0, 255).astype(np.uint8); save('skyvis', (np.clip(V, 0, 1) * 255).astype(np.uint8), [x0, z0, n * c, n * c]); save('roofh', rel, [x0, z0, n * c, n * c])

    water(city, R, river, T, tr, D); trees(city, T, A, P, D, river, tt); json.dump(meta, open(f'{st}/streets.json', 'w'), separators=(',', ':'))


def h01c(c): return float(hsh(np.array([c[0] * 2]), np.array([c[1] * 2]))[0])


# squares, from today's plan (all of these existed) and what the views of 1470-1584 show on the ground
PIAZZE = {}
PIAZZA_POLYS = [(FLAG, [(-150, -75), (95, -75), (130, -20), (110, 60), (-10, 62), (-150, 40)]), (BRICK, [(-75, 372), (45, 365), (62, 452), (-20, 470), (-70, 440)]), (EARTH, [(190, 460), (345, 505), (330, 585), (180, 545)]), (EARTH, [(-505, -145), (-425, -120), (-430, 20), (-500, 30)])]
from terrain import QUARRIES
QUARRY = [(q[0], q[1], q[2] * 1.25) for q in QUARRIES]


def mugnone(city):
    """bed along the north and west walls, from the San Gallo gate to the Arno (documented course after the third circuit; exact line estimated 45 m outside the wall)"""
    pts = [(560, -1700), (500, -1420), (430, -1245), (300, -1205), (60, -1160), (-210, -1090), (-385, -1012), (-525, -925), (-710, -845), (-915, -750), (-1140, -660), (-1330, -585), (-1455, -440), (-1530, -300), (-1580, -190)]
    L = LineString(pts); return [LineString([L.interpolate(t) for t in np.arange(0, L.length, 40)])]


def water(city, R, river, T, out, D):
    from terrain import WEIR_SN, WEIR_SR, POOL_UP, POOL_MID, POOL_LOW
    wide = river.buffer(9); pools = [('up', R.up), ('lo', R.lo), ('mid', box(-12000, -5000, 12000, 5000).difference(unary_union([R.up, R.lo])))]; V = []; I = []; base = 0
    line = R.line
    def flow(ch): a = shapely.get_coordinates(line.interpolate(np.maximum(ch - 40, 0))); b = shapely.get_coordinates(line.interpolate(np.minimum(ch + 40, line.length))); d = b - a; return d / np.maximum(np.hypot(*d.T)[:, None], 1e-6)
    for nm, pool in pools:
        g = wide.intersection(pool); town = box(-1500, -400, 1200, 1200)
        for part, c in ((g.intersection(town), 10.), (g.difference(town), 40.)):
            if part.is_empty: continue
            x0, z0, x1, z1 = part.bounds; xs, zs = np.arange(math.floor(x0 / c) * c, x1, c), np.arange(math.floor(z0 / c) * c, z1, c); X, Z = np.meshgrid(xs, zs); cells = shapely.box(X.ravel(), Z.ravel(), X.ravel() + c, Z.ravel() + c); shapely.prepare(part); cells = cells[shapely.intersects(part, cells)]; full = shapely.contains(part, cells); tri = []
            for q, f in zip(cells, full):
                if f: a = shapely.get_coordinates(q)[:4]; tri += [a[[0, 1, 2]], a[[0, 2, 3]]]; continue
                for w in polys(shapely.intersection(q, part)):
                    if w.area > .02: tri += [shapely.get_coordinates(t)[:3] for t in shapely.constrained_delaunay_triangles(w).geoms]
            t = np.round(np.array(tri).reshape(-1, 2), 2); u, inv = np.unique(t, axis=0, return_inverse=True); a = t.reshape(-1, 3, 2); cr = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0]); F = inv.reshape(-1, 3).copy(); F[cr > 0] = F[cr > 0][:, ::-1]
            ch = line.line_locate_point(shapely.points(u)); a_, b_ = line.line_locate_point(Point(900, 843)), line.line_locate_point(Point(-916, 209)); y = POOL_UP + np.maximum(a_ - ch, 0) * .00105 if nm == 'up' else POOL_LOW - np.maximum(ch - b_, 0) * .00098 if nm == 'lo' else POOL_MID + (b_ - ch) * 1e-4
            P = shapely.points(u); sd = np.where(shapely.contains(river, P), shapely.distance(river.exterior, P), -shapely.distance(river, P)); fd = flow(ch); foam = np.zeros(len(u))
            for w in (WEIR_SN, WEIR_SR): dd = shapely.distance(LineString(w), P); foam = np.maximum(foam, np.clip(1 - dd / 34, 0, 1) * ((nm != 'up') if w is WEIR_SN else (nm == 'lo')))
            V.append(np.column_stack([u[:, 0], y, u[:, 1], fd, sd, foam])); I.append(F + base); base += len(u)
    # the weirs themselves are landmark models (tools/florence/bridges.py) on the same lines and levels
    # Mugnone: a small stream in its gravel bed
    for m in mugnone(city):
        c = shapely.get_coordinates(m); c = c + np.column_stack([np.sin(np.arange(len(c)) * 1.3) * 3, np.cos(np.arange(len(c)) * .9) * 3]); c = shapely.get_coordinates(LineString(c).segmentize(6)); d = np.gradient(c, axis=0); d /= np.hypot(*d.T)[:, None]; nn = np.column_stack([-d[:, 1], d[:, 0]]); y = T(c[:, 0], c[:, 1]); y = np.minimum.accumulate(y) + .10; b0 = base
        n = len(c)
        for s in (-1, 1): q = c + nn * s * 1.9; V.append(np.column_stack([q[:, 0], y, q[:, 1], d, np.full(n, 1.), np.zeros(n) + .15])); base += n
        F = np.array([t for i in range(n - 1) for t in ((b0 + i, b0 + i + 1, b0 + n + i), (b0 + i + 1, b0 + n + i + 1, b0 + n + i))]); vv = np.vstack(V); cr = np.cross(vv[F[0, 1], :3] - vv[F[0, 0], :3], vv[F[0, 2], :3] - vv[F[0, 0], :3]); I.append(F if cr[1] > 0 else F[:, ::-1])
    v = np.vstack(V).astype('<f4'); f = np.vstack(I).astype('<u4'); z = gzip.compress(np.array([len(v), len(f)], '<u4').tobytes() + v.T.tobytes() + f.tobytes(), 9, mtime=0); open(f'{out}/water.bin', 'wb').write(z); print('water', len(v), 'triangles', len(f), len(z))
    # quays and river walls between the walls of the city: stone face from the water to the street, street strip behind it
    town = box(-1215, -400, 985, 1200); Q = []; F = []; ext = river.exterior
    ln = ext.intersection(town); ln = linemerge(ln) if ln.geom_type != 'LineString' else ln; b0 = 0
    for l in (ln.geoms if hasattr(ln, 'geoms') else [ln]):
        if l.length < 120: continue
        c = shapely.get_coordinates(l.simplify(.8).segmentize(9)); d = np.gradient(c, axis=0); d /= np.hypot(*d.T)[:, None]; nn = np.column_stack([-d[:, 1], d[:, 0]]); inside = shapely.contains(river, shapely.points(c + nn * 3)); nn *= np.where(inside, -1, 1)[:, None]                    # nn points inland
        lv, _ = R.level(c[:, 0], c[:, 1]); far_ = T(*(c + nn * 13).T); top = np.maximum(far_, lv + 1.6); top = gaussian_filter(top, 2.); bx = shapely.distance(core_union(D), shapely.points(c + nn * 12)) < 6; s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))]); n = len(c)
        rows = [(c - nn * .5, lv - 1.8, 0), (c, top, 0), (c, top, 1), (c + nn * 4.5, top + .02, 1), (c + nn * 13.5, far_ + .05, 1)]
        for q, y, k in rows: Q.append(np.column_stack([q[:, 0], y, q[:, 1], s, (y - lv) if k == 0 else np.hypot(*(q - c).T), np.full(n, k)]))
        for a, b in ((0, 1), (2, 3), (3, 4)):
            for i in range(n - 1):
                if not (bx[i] and bx[i + 1]): continue
                p = [b0 + a * n + i, b0 + a * n + i + 1, b0 + b * n + i + 1, b0 + b * n + i]; F += [(p[0], p[1], p[2], a), (p[0], p[2], p[3], a)]
        b0 += n * 5
    v = np.vstack(Q).astype('<f4'); F = np.array(F); f = []
    for a, b, c, k in F:
        e = np.cross(v[b, :3] - v[a, :3], v[c, :3] - v[a, :3]); 
        if k == 0: m = v[[a, b, c]][:, [0, 2]].mean(0); w = np.array([e[0], e[2]]); ok = shapely.contains(river, Point(m + w / max(np.hypot(*w), 1e-9) * 2)) or not shapely.contains(river, Point(m - w / max(np.hypot(*w), 1e-9) * 2))
        else: ok = e[1] > 0
        f.append((a, b, c) if ok else (a, c, b))
    f = np.array(f, '<u4'); z = gzip.compress(np.array([len(v), len(f)], '<u4').tobytes() + v.T.tobytes() + f.tobytes(), 9, mtime=0); open(f'{out}/quay.bin', 'wb').write(z); print('quay', len(v), 'triangles', len(f), len(z))


def core_union(D):
    if 'cu' not in D: D['cu'] = D['core'].buffer(20); shapely.prepare(D['cu'])
    return D['cu']


OL, CY, FB, FG, OK, PO, WI, VM, PI, SH, CL, HO = range(12)      # olive, cypress, fruit in late blossom, fruit in leaf, oak, poplar, willow, maple with vines, stone pine, shrub, clump of far wood, holm oak
SPECIES = ['olive', 'cypress', 'fruit_blossom', 'fruit', 'oak', 'poplar', 'willow', 'vine_maple', 'pine', 'shrub', 'clump', 'holm_oak']


def trees(city, T, A, P, D, river, out):
    rng = np.random.default_rng(1505); X, Z, K, S, Rr = [], [], [], [], []
    def put(x, z, k, s, r=None): x = np.atleast_1d(x); X.append(x); Z.append(np.atleast_1d(z)); K.append(np.broadcast_to(k, x.shape)); S.append(np.broadcast_to(s, x.shape)); Rr.append(rng.random(len(x)) if r is None else np.broadcast_to(r, x.shape))
    core, cx = A['class_core'][0], A['class_core']; mid = A['class_mid'][0]
    def cls(x, z):
        r = np.full(len(x), 255, np.uint8); i, j = ((z + 8192) / 4).astype(int), ((x + 8192) / 4).astype(int); ok = (i >= 0) & (j >= 0) & (i < 4096) & (j < 4096); r[ok] = mid[i[ok], j[ok]]; i, j = ((z + 2048)).astype(int), ((x + 2048)).astype(int); ok = (i >= 0) & (j >= 0) & (i < 4096) & (j < 4096); r[ok] = core[i[ok], j[ok]]; return r
    def ang(x, z): i, j = np.clip(((z + 8192) / 4).astype(int), 0, 4095), np.clip(((x + 8192) / 4).astype(int), 0, 4095); return A['class_mid'][3][i, j]
    def lattice(st, reach, jit, turned=False, row=None):
        n = int(reach / st); i, j = np.meshgrid(np.arange(-n, n + 1), np.arange(-n, n + 1)); return i.ravel() * st + rng.normal(0, jit, i.size), j.ravel() * st + rng.normal(0, jit, i.size)
    def rows(st, row, reach):
        """points in rows along the ploughing direction of each 420 m district"""
        px = []; D_ = 420.; n = int(reach / D_) + 2; m = int(430 / st); k = int(430 / row); u, v = np.meshgrid(np.arange(-m, m + 1) * st, np.arange(-k, k + 1) * row); u = u.ravel(); v = v.ravel()
        for bi in range(-n, n):
            for bj in range(-n, n):
                cxx, cz = (bi + .5) * D_, (bj + .5) * D_
                if np.hypot(cxx, cz) > reach + 300: continue
                for a in {float(ANG(bi, bj, pl)) for pl in (0, 1)}:
                    x = cxx + u * math.cos(a) - v * math.sin(a); z = cz + u * math.sin(a) + v * math.cos(a); di, dj = district(x, z); ok = (di == bi) & (dj == bj); x, z = x[ok], z[ok]; ok = np.abs(ang(x, z) - a) < 1e-4; px.append(np.column_stack([x[ok], z[ok], np.full(ok.sum(), a)]))
        return np.vstack(px)
    B = shapely.STRtree([p['g'] for p in P]); ringw = D['ring'].exterior.buffer(9); shapely.prepare(ringw)
    # olives, 6.8 m apart
    p = rows(6.8, 7.2, 4600); p[:, :2] += rng.normal(0, .7, (len(p), 2)); k = cls(p[:, 0], p[:, 1]); d = np.hypot(p[:, 0], p[:, 1]); ok = (k == OLIVE) & (rng.random(len(p)) < np.where(d < 3000, .86, .55)); put(p[ok, 0], p[ok, 1], OL, rng.uniform(.75, 1.25, ok.sum()))
    # maples with vines between them, rows 11 m apart with wheat or grass between
    p = rows(5.6, 11., 3000); k = cls(p[:, 0], p[:, 1]); ok = (k == VINE) & (rng.random(len(p)) < .93); put(p[ok, 0], p[ok, 1], VM, rng.uniform(.8, 1.15, ok.sum()), (p[ok, 2] / (2 * np.pi)) % 1)
    # orchards and kitchen gardens inside and near the walls
    x, z = lattice(7.5, 2700, 1.3); k = cls(x, z); r = rng.random(len(x)); ok = ((k == GARDEN) & (r < .20)) | ((k == GRASS) & (r < .16)); put(x[ok], z[ok], np.where(rng.random(ok.sum()) < .3, FB, FG), rng.uniform(.7, 1.2, ok.sum()))
    # field trees and hedges on the baulks, woods on the hills
    x, z = lattice(13, 7000, 5.5); k = cls(x, z); r = rng.random(len(x)); d = np.hypot(x, z); y = T(x, z); ok = (k == GRASS) & (r < .16) & (d > 1500); put(x[ok], z[ok], rng.choice([OK, FG, PO, SH, SH], ok.sum()), rng.uniform(.55, 1.05, ok.sum()))
    x, z = lattice(8.5, 6200, 2.6); k = cls(x, z); d = np.hypot(x, z); dc = np.hypot(x - 3890, z + 3230); ok = (k == LITTER) & (d < 6000) & (rng.random(len(x)) < np.where(dc < 900, .18, .86)); put(x[ok], z[ok], rng.choice([OK, OK, HO, HO, SH, CY], ok.sum(), p=[.3, .2, .25, .1, .1, .05]), rng.uniform(.6, 1.15, ok.sum()))
    # far woods as clumps
    a, h = A['class_far'][0], A['class_far'][1]; i, j = np.nonzero(a == LITTER); x = -30720 + (j + .5) * 30 + rng.uniform(-14, 14, len(i)); z = -30720 + (i + .5) * 30 + rng.uniform(-14, 14, len(i)); d = np.hypot(x, z); ok = (d > 5900) & (d < 17500) & (rng.random(len(x)) < np.clip(1.3 - d / 22000, .3, 1)); put(x[ok], z[ok], CL, rng.uniform(.8, 1.35, ok.sum()))
    # poplars and willows along the river and the Mugnone
    for g, st, o, lo in ((river.buffer(11).exterior, 9, 9, 0), (mugnone(city)[0].buffer(7).exterior, 11, 9, 0)):
        n = int(g.length / st); q = shapely.get_coordinates(g.interpolate(np.arange(n) * st)); q += rng.normal(0, 5, q.shape); w = shapely.points(q); ok = ~shapely.contains(river.buffer(3), w) & (rng.random(n) < .42) & (shapely.distance(D['core'], w) > 12); put(q[ok, 0], q[ok, 1], rng.choice([PO, WI, WI, SH], ok.sum()), rng.uniform(.6, 1.15, ok.sum()))
    # cypresses at villas, farms and churches, a fig or fruit tree by most farmhouses
    for p in P:
        if p['kind'] in ('villa', 'farm') and p['src'] in ('hill', 'podere') and rng.random() < (.75 if p['kind'] == 'villa' else .4):
            c = p['g'].centroid; r = math.sqrt(p['g'].area) * .75 + 5
            if rng.random() < .5 and p['kind'] == 'villa': a_ = rng.uniform(0, 2 * np.pi); t = r + np.arange(rng.integers(5, 14)) * 5.5; [put(c.x + math.cos(a_) * t - s_ * 2.6 * math.sin(a_), c.y + math.sin(a_) * t + s_ * 2.6 * math.cos(a_), CY, rng.uniform(.7, 1.1, len(t))) for s_ in (-1, 1)]
            else: n = rng.integers(1, 5); a_ = rng.uniform(0, 2 * np.pi, n); put(c.x + np.cos(a_) * r, c.y + np.sin(a_) * r, rng.choice([CY, CY, FG, PI, OK], n), rng.uniform(.6, 1.1, n))
    X, Z, K, S, Rr = (np.concatenate(v) for v in (X, Z, K, S, Rr)); W = shapely.points(X, Z); near = np.hypot(X, Z) < 8200; bad = np.zeros(len(X), bool); ii, _ = B.query(shapely.buffer(W[near], 2.2, quad_segs=2), predicate='intersects'); bad[np.nonzero(near)[0][ii]] = True; bad |= shapely.intersects(ringw, W) | shapely.contains(river.buffer(1.5), W)
    cc = cls(X, Z); bad |= np.isin(cc, [EARTH, FLAG, BRICK, ROCK]) & (K != CY); X, Z, K, S, Rr = (v[~bad] for v in (X, Z, K, S, Rr)); y = T(X, Z); ok = ~np.isnan(y); X, Z, K, S, Rr, y = (v[ok] for v in (X, Z, K, S, Rr, y))
    pack(out, 'trees', K != CL, X, Z, K, S, Rr, y); pack(out, 'clumps', K == CL, X, Z, K, S, Rr, y)


def pack(out, name, m, X, Z, K, S, Rr, y):
    """tiles of 512 m (clumps 2048 m): x, z in 1/64 m (1/16), height in 1/16 m from the tile's lowest, species, scale, turn"""
    X, Z, K, S, Rr, y = (v[m] for v in (X, Z, K, S, Rr, y)); TI, q_ = (512., 64) if name == 'trees' else (2048., 16)
    ti, tj = np.floor(X / TI).astype(int), np.floor(Z / TI).astype(int); o = np.lexsort((Rr, ti, tj)); idx = []; blob = b''; key = np.column_stack([tj, ti])[o]; brk = np.r_[0, np.nonzero(np.any(np.diff(key, axis=0), axis=1))[0] + 1, len(o)]
    for a_, b_ in zip(brk[:-1], brk[1:]):
        q = o[a_:b_]; i, j = ti[q[0]], tj[q[0]]; q = q[np.lexsort((X[q], np.floor(Z[q] / 32), K[q]))]; y0 = float(np.floor(y[q].min())); u8 = lambda v: v.astype('<u2').view(np.uint8).reshape(-1, 2).T.tobytes()
        body = u8(np.round((X[q] - i * TI) * q_)) + u8(np.round((Z[q] - j * TI) * q_)) + u8(np.round((y[q] - y0) * 16)) + K[q].astype(np.uint8).tobytes() + np.clip(S[q] * 128, 0, 255).astype(np.uint8).tobytes() + (Rr[q] * 255.99).astype(np.uint8).tobytes(); z = gzip.compress(body, 9, mtime=0); idx.append([int(i), int(j), len(q), len(blob), len(z), y0, float(np.ceil(y[q].max()))]); blob += z
    open(f'{out}/{name}.bin', 'wb').write(blob); json.dump(dict(tile=TI, quant=q_, species=SPECIES, tiles=idx), open(f'{out}/{name}.json', 'w'), separators=(',', ':')); print(name, len(X), np.bincount(K, minlength=12), 'bytes', len(blob), 'tiles', len(idx))


if __name__ == '__main__': main(sys.argv[1])
