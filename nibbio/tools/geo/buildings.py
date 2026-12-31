"""Plots -> compact building records (footprint rings, party walls, convex roof cells with real eave planes). The browser worker builds every level of
detail from these records (src/world/worker.js), so the files stay small and all levels agree.   usage: python3 buildings.py florence
Record layout: docs/GEO.md, "Tile format"."""
import sys, os, pickle, json, gzip, struct, math, zlib
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, split
from shapely import affinity
from scipy.ndimage import map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo_io import polys
WORK = '/home/user/data/geo/work'; ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
TILE = 256.0
KIND = {k: i for i, k in enumerate(['house', 'palazzo', 'church', 'convent', 'tower', 'farm', 'villa', 'barn', 'shed', 'dovecote', 'loggia'])}
SRC = {k: i for i, k in enumerate(['osm', 'split', 'mercato', 'uffizi', 'infill', 'street fill', 'hill', 'podere', 'borgo'])}
EAVE, GABLE, PARTY, GUTTER = 0, 1, 2, 3        # roof cell edge: overhanging eave | gable with verge | wall against a neighbour or a cut (no plane) | eave plane without overhang


def h01(*a): return (zlib.crc32(struct.pack('<%dq' % len(a), *[int(v) for v in a])) & 0xffffff) / 0x1000000


def ring_ccw(c, ccw=True):
    a = .5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); return c if (a > 0) == ccw else c[::-1]


def corners(c):
    """signed turn at each vertex (radians), + = convex for a counter clockwise ring"""
    a = c - np.roll(c, 1, 0); b = np.roll(c, -1, 0) - c; return np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1))


def obb(p):
    c = shapely.get_coordinates(shapely.oriented_envelope(p)); a, b = c[1] - c[0], c[2] - c[1]; la, lb = np.hypot(*a), np.hypot(*b); m = c[:4].mean(0)
    return (m, a / la, la, lb) if la >= lb else (m, b / lb, lb, la)


def decompose(p, depth=0):
    """recursive cuts from inward corners along one of the two walls that meet there; returns [(polygon, [chords])]"""
    if depth > 26: return [p.convex_hull.intersection(p) if p.interiors else p.convex_hull]
    best = None
    for k, ring in enumerate([p.exterior] + list(p.interiors)):
        c = ring_ccw(shapely.get_coordinates(ring)[:-1], k == 0); t = corners(c)
        for i in np.nonzero(t < -.21)[0]:
            v = c[i]
            for w in (c[i - 1], c[(i + 1) % len(c)]):
                d = v - w; L = np.hypot(*d)
                if L < .3: continue
                d /= L; ray = LineString([v + d * .02, v + d * 400]).intersection(p); seg = ray if ray.geom_type == 'LineString' else min((g for g in getattr(ray, 'geoms', []) if g.geom_type == 'LineString'), key=lambda g: g.distance(Point(v)), default=None)
                if seg is None or seg.is_empty or seg.distance(Point(v)) > .1: continue
                ln = seg.length; score = ln - .35 * min(L, 12) + (4 if ln < 1 else 0)
                if best is None or score < best[0]: best = (score, v, d, ln, w)
    if best is None:
        q = p.convex_hull if not p.interiors else p; return [q]
    _, v, d, ln, w = best
    parts = [q for q in polys(split(p, LineString([v - d * .05, v + d * (ln + .05)]))) if q.area > .05]
    if len(parts) < 2: parts = [q for q in polys(split(p, LineString([v - d * 500, v + d * 500]))) if q.area > .05]
    if len(parts) < 2: return [p.convex_hull]
    return [r for q in parts for r in decompose(q, depth + 1)]


def simplify_cover(gs, tol):
    g = np.array(gs)
    try: s = shapely.coverage_simplify(g, tol)
    except Exception as e: print('coverage simplify:', e); s = np.array([q.simplify(tol * .5) for q in g])
    return [max(polys(b if b.is_valid else b.buffer(0)), key=lambda q: q.area, default=a) for a, b in zip(g, s)]


# finishes: rows of FLORENCE in src/world/materials/wall.js. (row, weight)
PAL = {'house': ((0, 15), (1, 14), (2, 13), (3, 10), (4, 13), (5, 8), (6, 4), (7, 5), (8, 9), (9, 5), (12, 1.5), (13, 2), (15, 6)), 'palazzo': ((10, 24), (11, 14), (8, 22), (14, 7), (0, 8), (1, 6), (4, 8), (7, 9)), 'tower': ((7, 60), (9, 25), (11, 15)),
       'church': ((9, 45), (7, 25), (11, 12), (4, 10), (0, 8)), 'convent': ((0, 35), (4, 25), (3, 20), (9, 20)), 'farm': ((9, 34), (3, 14), (2, 14), (5, 16), (1, 10), (0, 12)), 'villa': ((0, 30), (1, 25), (4, 20), (13, 10), (15, 15))}
def palette(k, r):
    L = PAL.get(k) or PAL['farm']; t = r * sum(w for _, w in L)
    for i, w in L:
        t -= w
        if t <= 0: return i
    return L[-1][0]


class Terrain:
    def __init__(s, city): s.T = np.load(f'{WORK}/{city}_terrain.npz'); s.n = [k[:-2] for k in s.T.files if k.endswith('_h')]; s.L = [tuple(s.T[f'{n}_{k}'] for k in 'xzhs') for n in s.n]
    def __call__(s, x, z):
        x, z = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float)); r = np.full(x.shape, np.nan)
        for gx, gz, h, c in s.L:
            ok = np.isnan(r) & (x >= gx[0]) & (x <= gx[-1]) & (z >= gz[0]) & (z <= gz[-1])
            if ok.any(): r[ok] = map_coordinates(h, [(z[ok] - gz[0]) / c, (x[ok] - gx[0]) / c], order=1)
        return r


# storeys by kind and place. centre distance is measured from the Mercato Vecchio, where the houses stood tallest. Method and sources: docs/GEO.md
def height(p, core, ring, mid):
    g = p['g']; c = g.centroid; k = p['kind']; a = g.area; sd = (round(c.x * 4), round(c.y * 4)); u, v, w = h01(*sd, 1), h01(*sd, 2), h01(*sd, 3); d = c.distance(mid)
    inc = core.contains(c); fh = 3.25 + .55 * u
    if k == 'house':
        if p['src'] in ('borgo',) : F = 2 if v < .85 else 3
        elif inc: F = 2 + int(v * 1.6 + max(0, 1 - d / 900) * 1.5 + .25); F = min(F, 5)
        elif ring.contains(c): F = 2 if v < .62 else 3
        else: F = 2 if v < .75 else 3
        if a < 32: F = max(1, F - 1)
        if p.get('floors'): F = int(np.clip(round(.55 * F + .45 * (p['floors'] - (1 if p['floors'] > 3 else 0))), 1, 5))           # today's count, less the storey usually added since
        H = F * fh + .5 + .9 * w
    elif k == 'palazzo': F = 3; H = 13.5 + 6.5 * v + min(3, a / 700); H = H if inc else H * .82
    elif k == 'church': F = 1; H = 7.5 + min(12, math.sqrt(a) * .28) + 2.5 * v
    elif k == 'convent': F = 2; H = 8 + 3 * v
    elif k == 'tower': F = 6 + int(v * 3); H = 19 + 17 * v * v + 3 * w
    elif k == 'farm': F = 2; H = 5.6 + 1.6 * v
    elif k == 'villa': F = 2 + (v > .6); H = 8 + 4 * v
    elif k == 'barn': F = 1; H = 4.4 + v
    elif k == 'shed': F = 1; H = 2.6 + 1.2 * v
    elif k == 'dovecote': F = 3; H = 9 + 2.6 * v
    else: F = 1; H = 5.2
    return F, H


def main(city):
    D = pickle.load(open(f'{WORK}/{city}_plan.pkl', 'rb')); P = D['plots']; ground = Terrain(city); core, ring = D['core'], D['ring']; mid = D['MV'].centroid if 'MV' in D else Point(0, 0)
    inside = [i for i, p in enumerate(P) if ring.buffer(5).contains(p['g'].centroid)]; g0 = [P[i]['g'] for i in inside]
    for i, q in zip(inside, simplify_cover(g0, .75)): P[i]['g'] = q
    for p in P:
        if p['g'].area > 9: p['g'] = p['g'].simplify(.12)
    P = [p for p in P if p['g'].geom_type == 'Polygon' and p['g'].area > 9]
    G = np.array([p['g'] for p in P]); tree = shapely.STRtree(G); out = []; cen = shapely.get_coordinates(shapely.centroid(G)); shapely.prepare(core)
    for i, p in enumerate(P): p['F'], p['H'] = height(p, core, ring, mid); p['base'] = float(np.median(ground(*shapely.get_coordinates(p['g'].exterior).T)))
    nparty = nfree = 0; cells_n = 0
    for i, p in enumerate(P):
        g = shapely.geometry.polygon.orient(p['g']); nb = [j for j in tree.query(g.buffer(1.2)) if j != i]; rings = []; free_edges = []
        eave = p['base'] + p['H']
        for k, r in enumerate([g.exterior] + list(g.interiors)):
            c = ring_ccw(shapely.get_coordinates(r)[:-1], k == 0); keep = np.hypot(*(np.roll(c, -1, 0) - c).T) > .05; c = c[keep]; pts = []
            if len(c) < 3: continue
            for a, b in zip(c, np.roll(c, -1, 0)):                                      # split each wall where neighbours start and stop
                d = b - a; L = np.hypot(*d); d = d / L; n = np.array([d[1], -d[0]]); off = LineString([a + n * .5 + d * min(.3, L * .2), b + n * .5 - d * min(.3, L * .2)]); iv = []
                for j in nb:
                    if G[j].distance(off) > 0: continue
                    s = off.intersection(G[j]); 
                    for q in ([s] if s.geom_type == 'LineString' else getattr(s, 'geoms', [])):
                        if q.geom_type == 'LineString' and q.length > .25 * min(L, 3): t = sorted(((np.asarray(e) - a) @ d for e in (q.coords[0], q.coords[-1]))); iv.append((t[0], t[1], P[j]['base'] + P[j]['H']))
                iv.sort(); t = 0.; seg = []
                for t0, t1, h in iv:
                    if t0 - t > 1.1: seg.append((t, t0, 0.))
                    else: t0 = t
                    if t1 > t0 + .3: seg.append((t0, t1, h)); t = t1
                if L - t > 1.1 or not seg: seg.append((t, L, 0.))
                elif seg: seg[-1] = (seg[-1][0], L, seg[-1][2])
                for t0, t1, h in seg:
                    pts.append((*(a + d * t0), h)); (free_edges if h == 0 else []).append(LineString([a + d * t0, a + d * t1]))
                    if h: nparty += t1 - t0
                    else: nfree += t1 - t0
            rings.append(np.array(pts))
        if not rings: continue
        # roof cells
        sd = (round(cen[i, 0] * 4), round(cen[i, 1] * 4)); pit = math.tan(math.radians(15.5 + 5 * h01(*sd, 9))); k = p['kind']; flat = k == 'tower' and h01(*sd, 4) < .5; cells = []
        parts = decompose(Polygon(shapely.get_coordinates(g.exterior), [shapely.get_coordinates(h) for h in g.interiors])); parts = [shapely.geometry.polygon.orient(q.simplify(.05)) for q in parts if q.area > .8]
        F = shapely.STRtree(free_edges) if free_edges else None; EXT = g.boundary
        info = []
        for q in parts:
            c = ring_ccw(shapely.get_coordinates(q.exterior)[:-1]); L = np.hypot(*(np.roll(c, -1, 0) - c).T); c = c[L > .04]; m, u, la, lb = obb(q); e = []
            for a, b in zip(c, np.roll(c, -1, 0)):
                M = Point((a + b) / 2); t = 'cut'
                if EXT.distance(M) < .15: t = 'party'
                if F is not None and free_edges[F.nearest(M)].distance(M) < .15: t = 'free'
                e.append(t)
            info.append([q, c, e, m, u, la, lb])
        for q, c, e, m, u, la, lb in info:
            n = len(c); dv = np.roll(c, -1, 0) - c; L = np.hypot(*dv.T); al = np.abs(dv @ u) / np.maximum(L, 1e-6); side = al > .7; ty = [PARTY] * n; fr = [t == 'free' for t in e]
            fl = [j for j in range(n) if fr[j] and side[j] and L[j] > 1]; fs = [j for j in range(n) if fr[j] and not side[j] and L[j] > 1]; hip = h01(*sd, 5) < (.3 if k == 'house' else .5 if k in ('palazzo', 'villa', 'convent') else .12); ext = None
            if k in ('tower', 'dovecote') or (la < lb * 1.18 and len(fl) and len(fs) and hip):
                for j in range(n): ty[j] = EAVE if fr[j] else GUTTER if e[j] == 'party' and k != 'house' else PARTY
            elif fl:
                for j in range(n):
                    if fr[j]: ty[j] = EAVE if side[j] or hip else GABLE
                    elif side[j] and lb > 5.5: ty[j] = GUTTER                                   # the far long side: ridge in the middle, water to both sides
            elif fs:
                for j in range(n):
                    if fr[j]: ty[j] = EAVE
                    elif not side[j] and la > 7.5: ty[j] = GUTTER
                    elif side[j] and la > 24: ty[j] = GUTTER
            else:
                for j in range(n):
                    if side[j]: ty[j] = GUTTER
            if k in ('barn', 'shed') and len(fl) > 1 and k == 'shed': ty[fl[1]] = GABLE
            if not any(t in (EAVE, GUTTER) for t in ty): ty[int(np.argmax(L))] = GUTTER
            # an arm that ends on a cut runs on into the main roof, so that the two meet in a true valley
            cuts = [j for j in range(n) if e[j] == 'cut' and not side[j] and ty[j] == PARTY]
            for j in cuts:
                others = [w for w in info if w[0] is not q and w[0].distance(Point((c[j] + c[(j + 1) % n]) / 2)) < .1]
                if others:
                    w = max(others, key=lambda w: w[0].area); cross = abs(w[4] @ u) < .5
                    if cross and w[0].area > .6 * q.area:
                        ov = min(lb * .5, w[6] * .5); a, b = c[j], c[(j + 1) % n]; c = c.copy(); c[j] = a + (a - c[j - 1]) / max(np.hypot(*(a - c[j - 1])), 1e-6) * ov; bb = c[(j + 2) % n]; c[(j + 1) % n] = b + (b - bb) / max(np.hypot(*(b - bb)), 1e-6) * ov
                        if Polygon(c).is_valid and Polygon(c).equals(Polygon(c).convex_hull) is False: c = ring_ccw(c)
            cells.append((c, ty)); cells_n += 1
        st = {'house': 1, 'palazzo': 2, 'church': 7, 'convent': 1, 'tower': 7, 'farm': 6, 'villa': 6, 'barn': 6, 'shed': 6, 'dovecote': 6, 'loggia': 0}[k]
        out.append(dict(p=p, rings=rings, cells=cells, pitch=0. if flat else pit, style=st, seed=int(h01(*sd, 7) * 65535), pal=palette(k, h01(*sd, 8)), flat=flat, c=cen[i], y=p['base']))
        if i % 4000 == 0: print(i, len(P), flush=True)
    pickle.dump([(Polygon(shapely.get_coordinates(o['p']['g'].exterior), [shapely.get_coordinates(h) for h in o['p']['g'].interiors]), o['y'] + o['p']['H'] + 1.) for o in out], open(f'{WORK}/{city}_heights.pkl', 'wb'))
    write(city, out, ground); L = np.array([o['p']['H'] for o in out])
    print('buildings', len(out), 'cells', cells_n, 'party wall share %.2f' % (nparty / (nparty + nfree)), 'eaves height pct', np.percentile(L, [5, 25, 50, 75, 95]).round(1))


def write(city, out, ground):
    d = f'{ROOT}/data/{city}/tiles'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d) if f.endswith('.bin')]
    tiles = {}
    for o in out: tiles.setdefault((int(o['c'][0] // TILE), int(o['c'][1] // TILE)), []).append(o)
    idx = []; blob = b''
    for (i, j), L in sorted(tiles.items()):
        ox, oz = (i + .5) * TILE, (j + .5) * TILE; L.sort(key=lambda o: (round(o['c'][1] / 32), o['c'][0])); head = bytearray(); X = []; Z = []; A = []; cells = bytearray(); px = pz = 0
        def pt(x, z):
            nonlocal px, pz
            u, v = int(round((x - ox) * 50)), int(round((z - oz) * 50)); X.append(u - px); Z.append(v - pz); px, pz = u, v
        ymax = 0; ymin = 1e9
        for o in L:
            p = o['p']; idh = int(p['id'][:8], 16) if p['id'] else 0; ymax = max(ymax, o['y'] + p['H'] + 5); ymin = min(ymin, o['y'] - 2)
            head += struct.pack('<IHHHBBBBBBBB', idh, o['seed'], int(round(o['y'] * 50)), int(round(p['H'] * 100)), int(round(o['pitch'] * 400)), p['F'], o['style'], o['pal'], KIND[p['kind']], SRC[p['src']] | (16 if o['flat'] else 0), len(o['rings']), len(o['cells']))
            for r in o['rings']:
                head += struct.pack('<B', len(r)); gy = ground(r[:, 0], r[:, 1])
                for (x, z, h), y in zip(r, gy): pt(x, z); A.append(int(np.clip(round((y - o['y']) * 8) + 128, 0, 255))); A.append(0 if h == 0 else int(np.clip(round((h - o['y']) * 4) + 1, 1, 255)))
            for c, ty in o['cells']:
                head += struct.pack('<B', len(c))
                for (x, z), t in zip(c, ty): pt(x, z); cells.append(t)
        X = np.array(X, '<i2'); Z = np.array(Z, '<i2'); b = lambda a: a.view(np.uint8).reshape(-1, 2).T.tobytes()
        body = struct.pack('<5I', len(L), len(head), len(X), len(A), len(cells)) + bytes(head) + b(X) + b(Z) + bytes(A) + bytes(cells); z = gzip.compress(body, 9, mtime=0)
        idx.append(dict(i=i, j=j, n=len(L), at=len(blob), size=len(z), y0=round(ymin, 1), y1=round(ymax, 1))); blob += z
    open(f'{d}/buildings.bin', 'wb').write(blob); json.dump(dict(tile=TILE, quant=50, tiles=idx), open(f'{d}/index.json', 'w'), separators=(',', ':')); print('tiles', len(idx), 'bytes', len(blob))


if __name__ == '__main__': main(sys.argv[1])
