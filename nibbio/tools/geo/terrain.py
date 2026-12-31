"""Terrain of about 1505 from TINITALY 1.1, with town levels rebuilt, modern cuts removed, the Arno carved, quarries cut.
Writes data/<city>/terrain/{terrain.json, l*.bin} and the working copy /home/user/data/geo/work/<city>_terrain.npz.  docs/GEO.md explains each step.
usage: python3 terrain.py florence"""
import sys, os, json, gzip
import numpy as np, shapely
from scipy.ndimage import gaussian_filter, median_filter, distance_transform_edt, map_coordinates
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, linemerge
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proj import Proj
from dem import sample
from geo_io import load, polys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); WORK = '/home/user/data/geo/work'

# name, x0, z0, nx, nz, cell (m). Finer first. Samples sit on the corners: x = x0 + i*cell.
LEVELS = {'florence': [('core', -2560, -1760, 1025, 1025, 5.0), ('ceceri', 2600, -4400, 513, 513, 5.0), ('mid', -10240, -10240, 1025, 1025, 20.0), ('far', -30720, -30720, 1025, 1025, 60.0)]}

# Water level at low spring flow along the Arno: (x of the centreline, level m). Pools between weirs are nearly flat. Sources: docs/GEO.md.
WEIR_SN = [(985, 790), (972, 808), (828, 879), (805, 905)]              # San Niccolo, standing today on the medieval line
WEIR_SR = [(-958, 92), (-912, 229), (-880, 300), (-874, 318)]            # Santa Rosa / Ognissanti
POOL_UP, POOL_MID, POOL_LOW = 45.0, 41.8, 38.0


def noise(x, z, scale, seed):
    """smooth value noise, -1..1"""
    r = np.random.default_rng(seed); g = r.uniform(-1, 1, (256, 256)); u, v = np.asarray(x) / scale + 128, np.asarray(z) / scale + 128
    return map_coordinates(g, [np.atleast_1d(v) % 256, np.atleast_1d(u) % 256], order=3, mode='grid-wrap').reshape(np.shape(u))


def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def inpaint(H, mask, sm):
    """thin plate surface through the hole: second-order smooth continuation of the slopes around it"""
    from scipy.ndimage import label, binary_dilation
    from scipy.sparse import csr_matrix
    from scipy.sparse.linalg import splu
    H = H.copy(); lab, n = label(binary_dilation(mask, iterations=1))
    K = {(0, 0): 20, (1, 0): -8, (-1, 0): -8, (0, 1): -8, (0, -1): -8, (1, 1): 2, (1, -1): 2, (-1, 1): 2, (-1, -1): 2, (2, 0): 1, (-2, 0): 1, (0, 2): 1, (0, -2): 1}
    for k in range(1, n + 1):
        q = np.argwhere(lab == k); q = q[(q[:, 0] > 1) & (q[:, 0] < H.shape[0] - 2) & (q[:, 1] > 1) & (q[:, 1] < H.shape[1] - 2)]
        if len(q) < 3: continue
        idx = -np.ones(H.shape, int); idx[q[:, 0], q[:, 1]] = np.arange(len(q)); r, c, v = [], [], []; rhs = np.zeros(len(q)); me = np.arange(len(q))
        for (di, dj), w in K.items():
            i, j = q[:, 0] + di, q[:, 1] + dj; t = idx[i, j]; u = t >= 0; r.append(me[u]); c.append(t[u]); v.append(np.full(u.sum(), float(w))); rhs[~u] -= w * H[i[~u], j[~u]]
        H[q[:, 0], q[:, 1]] = splu(csr_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), shape=(len(q),) * 2).tocsc()).solve(rhs)
    return H


class River:
    def __init__(s, city):
        W = load(city, 'water')
        L = linemerge([r['g'] for r in W if r['class'] == 'river' and r['g'].geom_type == 'LineString' and r['name'] == 'Arno'])
        L = L if L.geom_type == 'LineString' else max(L.geoms, key=lambda l: l.length)
        near = L.intersection(box(-12000, -5000, 12000, 5000)); near = near if near.geom_type == 'LineString' else max(near.geoms, key=lambda l: l.length)
        c = shapely.get_coordinates(near); near = LineString(c if c[0, 0] > c[-1, 0] else c[::-1])       # runs downstream, east to west
        s.line, s.full = near, L
        mod = unary_union([q for r in W if r['class'] == 'river' for q in polys(r['g']) if q.area > 20000 and q.intersects(near)])
        town = mod.intersection(box(-1330, -400, 1010, 1200))                # between the walls: today's banks, which follow the medieval ones
        # outside the walls: unembanked, wider, with gravel bars. half width varies along the stream
        pts = [near.interpolate(d) for d in np.arange(0, near.length, 25)]; out = []
        for i, p in enumerate(pts):
            d = i * 25; k = 62 + 20 * np.sin(d / 610.0) + 12 * np.sin(d / 233.0 + 1); out.append(p.buffer(k, 12))
        wide = unary_union(out).difference(box(-1290, -400, 990, 1200))
        s.poly = unary_union([town, wide, mod.intersection(box(-1500, -400, 1150, 1200))]).buffer(12).buffer(-12).buffer(-6).buffer(6)
        s.poly = max(polys(s.poly), key=lambda p: p.area); s.poly = Polygon(s.poly.exterior).simplify(.8)
        up = Polygon(WEIR_SN + [(805, 1500), (12000, 5000), (12000, -5000), (985, -200)]); lo = Polygon(WEIR_SR + [(-874, 900), (-12000, 5000), (-12000, -5000), (-958, -400)])
        s.up, s.lo = up, lo

    def level(s, x, z):
        """water surface"""
        P = shapely.points(x, z); ch = s.line.line_locate_point(P)
        a = s.line.line_locate_point(Point(900, 843)); b = s.line.line_locate_point(Point(-916, 209))
        u = POOL_UP + np.maximum(a - ch, 0) * .00105; m = POOL_MID + (b - ch) * 1e-4; l = POOL_LOW - np.maximum(ch - b, 0) * .00098
        shapely.prepare(s.up); shapely.prepare(s.lo)
        return np.where(shapely.contains(s.up, P), u, np.where(shapely.contains(s.lo, P), l, m)), ch


def controls(city):
    """Independent street levels: elevations tagged on city trees (municipal register, through OpenStreetMap) plus published figures."""
    c = []
    for r in load(city, 'land'):
        if r.get('elevation') is not None and r['class'] == 'tree': c.append((r['g'].x, r['g'].y, float(r['elevation']), 'tree register'))
    c.append((0, 440, 50.0, 'Municipio, Piazza della Signoria'))
    return c


def build(city):
    P = Proj(city); os.makedirs(WORK, exist_ok=True); out = {}; R = River(city)
    roads = load(city, 'segment'); cuts = []
    for r in roads:
        n = (r['name'] or '').lower()
        if r['g'].geom_type != 'LineString': continue
        if any(k in n for k in ('viale michelangelo', 'viale michelangiolo', 'viale galileo', 'viale niccolò machiavelli', 'viale machiavelli', 'viale giuseppe poggi', 'viale torricelli', 'via delle porte sante')): cuts.append(r['g'].buffer(17))
        elif r['subtype'] == 'rail' or r['class'] in ('motorway', 'trunk'): cuts.append(r['g'].buffer(24))
    piazzale = unary_union([r['g'] for r in load(city, 'land_use') if (r['name'] or '') == 'Piazzale Michelangiolo'] or [Point(720, 1140)]).buffer(26); fort = Point(-185, 1112).buffer(112)
    cuts = unary_union(cuts + [piazzale, fort]); shapely.prepare(cuts)
    ctl = controls(city); report = {}
    base = {}
    for name, x0, z0, nx, nz, s in LEVELS[city]:
        X, Z = np.meshgrid(x0 + np.arange(nx) * s, z0 + np.arange(nz) * s)
        if s >= 50: H = np.mean([sample(city, X + a, Z + b) for a in (-8, 8) for b in (-8, 8)], 0); H = np.maximum(H, .15 * H + .85 * np.max([sample(city, X + a, Z + b) for a in (-20, 0, 20) for b in (-20, 0, 20)], 0) - 1.5) * (H > 250) + H * (H <= 250)
        else: H = gaussian_filter(sample(city, X, Z, order=1), 13 / s)                                     # 13 m: rounds the triangle facets, keeps spurs
        H = H.astype(np.float64)
        if s < 50:
            # 1. modern cuts and terraces: refill from their surroundings
            mask = shapely.contains_xy(cuts, X, Z)
            if mask.any():
                H = inpaint(H, mask, 9 / s)
            # 2. the plain: rail and road banks, building bumps out. weight 1 where the land is flat at the 300 m scale
            low = gaussian_filter(median_filter(H, size=int(90 / s) | 1), 55 / s); gz, gx = np.gradient(gaussian_filter(H, 80 / s), s); slope = np.hypot(gx, gz)
            flat = (1 - sstep(.022, .05, slope)) * (1 - sstep(62, 95, low)); H = H * (1 - flat) + low * flat
            # 3. town: pull the smooth surface to known street levels (radius 420 m), outliers over 6 m off are listed, not used
            num = np.zeros_like(H); den = np.full_like(H, .6)
            for cx, cz, ele, src in ctl:
                if x0 <= cx <= X.max() and z0 <= cz <= Z.max():
                    v = map_coordinates(H, [[(cz - z0) / s], [(cx - x0) / s]], order=1)[0]; d = ele - v
                    fl = map_coordinates(flat, [[(cz - z0) / s], [(cx - x0) / s]], order=1)[0]
                    if abs(d) < 6 and fl > .6: k = np.exp(-((X - cx) ** 2 + (Z - cz) ** 2) / (2 * 420 ** 2)); num += k * d; den += k
            H += flat * num / den
        # 4. the Arno
        if s < 50:
            near = (X > -11500) & (X < 11500) & (Z > -4800) & (Z < 4800); ix = np.argwhere(near & (np.abs(X) < 1e9)); xs, zs = X[near], Z[near]
            pp = shapely.points(xs, zs); shapely.prepare(R.poly); ins = shapely.contains(R.poly, pp); d = np.full(len(xs), 1e3)
            cand = shapely.dwithin(R.poly.exterior, pp, 140); d[cand] = shapely.distance(R.poly.exterior, pp[cand]); sd = np.where(ins, -d, d)
            use = sd < 139; lev, ch = R.level(xs[use], zs[use]); sd = sd[use]; h = H[near][use]
            inside_walls = sstep(-1500, -1250, xs[use]) * (1 - sstep(850, 1010, xs[use]))
            bed = lev - 1.7 + .9 * noise(ch, sd * 3 + xs[use] * .0, 170, 11)
            bars = noise(ch * .55, sd * 2.2, 95, 5) * .5 + noise(ch, sd * 3, 60, 6) * .3
            bed += (1 - inside_walls) * sstep(.05, .45, bars) * 2.5 * sstep(0, 10, -sd)                      # gravel bars and islands outside the walls
            bank_top = np.maximum(h, lev + 2.4); w = 11 + 26 * (1 - inside_walls) * (.55 + .45 * noise(ch, sd * 0, 240, 9))
            t = np.clip((sd + 6) / w, 0, 1); shore = bed + (lev + .25 - bed) * sstep(0, 1, np.clip((sd + 14) / 14, 0, 1))
            v = np.where(sd <= 0, np.minimum(shore, lev + .9), lev + .25 + (bank_top - lev - .25) * sstep(0, 1, np.clip(sd / w, 0, 1)))
            v = np.where(sd <= -14, bed, v); tmp = H[near]; tmp[use] = v; H[near] = tmp
        else:
            near = (np.abs(X) < 11500) & (np.abs(Z) < 4800); pp = shapely.points(X[near], Z[near]); d = shapely.distance(R.line, pp); lev, _ = R.level(X[near], Z[near]); tmp = H[near]; k = d < 90; tmp[k] = np.minimum(tmp[k], lev[k] - 1); H[near] = tmp
        # 5. Monte Ceceri: open grey sandstone quarries, benches cut into the south and west brow
        if s < 50 and city == 'florence':
            for qx, qz, qr, top, dep, ang in QUARRIES:
                ca, sa = np.cos(ang), np.sin(ang); u = (X - qx) * ca + (Z - qz) * sa; v = -(X - qx) * sa + (Z - qz) * ca       # u points downhill, out of the quarry
                m = (np.abs(u) < qr * 2) & (np.abs(v) < qr * 2)
                if not m.any(): continue
                rr = np.hypot(u / 1.0, v / 1.25) + 7 * noise(X, Z, 38, int(qr)); inside = rr < qr
                floor = float(sample(city, qx + ca * qr * .8, qz + sa * qr * .8)); bench = np.floor(np.clip((qr - rr) / (qr * .3), 0, 3)); target = floor + 1 + dep * np.clip(1 - bench / 3, 0, 1) * (u < qr * .35)
                cut = np.where(inside & (H > target), target, H); H = np.where(m, gaussian_filter(cut, .55) * .6 + cut * .4, H)
        out[name] = (X[0], Z[:, 0], H.astype(np.float32), s); print(name, H.shape, 'min %.1f max %.1f' % (H.min(), H.max()), flush=True)
    # borders: ease each finer patch into the next coarser one so that no step shows
    order = [l[0] for l in LEVELS[city]]
    def look(xs, zs, skip):
        res = np.full(np.shape(xs), np.nan)
        for n in order:
            if n in skip: continue
            gx, gz, h, s = out[n]; ok = np.isnan(res) & (xs >= gx[0]) & (xs <= gx[-1]) & (zs >= gz[0]) & (zs <= gz[-1])
            if ok.any(): res[ok] = map_coordinates(h, [(zs[ok] - gz[0]) / s, (xs[ok] - gx[0]) / s], order=1)
        return res
    for n in order[:-1]:
        gx, gz, h, s = out[n]; X, Z = np.meshgrid(gx, gz); e = np.minimum(np.minimum(X - gx[0], gx[-1] - X), np.minimum(Z - gz[0], gz[-1] - Z)); band = 160 if s < 10 else 800
        m = e < band; t = sstep(0, 1, e[m] / band); h[m] = h[m] * t + look(X[m], Z[m], order[:order.index(n) + 1]) * (1 - t)
    np.savez_compressed(f'{WORK}/{city}_terrain.npz', **{f'{n}_{k}': v for n in out for k, v in zip(('x', 'z', 'h', 's'), out[n])}); return out, R, ctl


# x, z of the centre, radius, unused, height of the back wall, downhill direction (radians, x towards z). Positions: docs/GEO.md (plausible, on the documented south and west brow)
QUARRIES = [(3790, -3090, 62, 0, 22, 2.35), (3905, -3010, 74, 0, 26, 1.75), (4030, -3050, 55, 0, 18, 1.35), (3725, -3230, 48, 0, 16, 2.9), (3990, -2890, 50, 0, 15, 1.6), (4170, -3000, 58, 0, 17, 1.0)]


def write(city, out):
    """int16 centimetre-ish steps, second-order delta along rows, gzip. header in terrain.json"""
    d = f'{ROOT}/data/{city}/terrain'; os.makedirs(d, exist_ok=True); meta = []
    for n, (gx, gz, h, s) in out.items():
        q = {5.0: .05, 20.0: .1, 60.0: .25}[s]; a = np.round(h / q).astype(np.int32); p = a.copy(); p[:, 1:] -= a[:, :-1]; p[1:, 1:] -= a[:-1, 1:] - a[:-1, :-1]; p[1:, 0] -= a[:-1, 0]      # plane predictor
        b = p.astype('<i2'); by = b.view(np.uint8).reshape(-1, 2); raw = by[:, 0].tobytes() + by[:, 1].tobytes(); z = gzip.compress(raw, 9, mtime=0); open(f'{d}/{n}.bin', 'wb').write(z)
        assert np.abs(p).max() < 32767; meta.append(dict(name=n, x0=float(gx[0]), z0=float(gz[0]), nx=len(gx), nz=len(gz), cell=s, step=q, bytes=len(z))); print(n, len(z) // 1024, 'KB')
    json.dump(dict(levels=meta), open(f'{d}/terrain.json', 'w'))


if __name__ == '__main__':
    city = sys.argv[1]; out, R, ctl = build(city); write(city, out)
    import pickle; pickle.dump(dict(river=R.poly, line=R.line, up=R.up, lo=R.lo), open(f'{WORK}/{city}_river.pkl', 'wb'))
