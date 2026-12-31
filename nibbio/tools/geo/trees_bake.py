"""Trees of the Arno basin from CC0 plant scans (Poly Haven): photographed twigs -> twig cards -> species shapes (near meshes) -> far views of the same meshes.
Outputs data/common/trees/{twigs_c.webp, twigs_n.webp, far_c.webp, far_n.webp, trees_mesh.bin, trees_mesh.json}.   usage: python3 -I trees_bake.py [cards|all]"""
import json, os, sys, math, gzip
import numpy as np, numba as nb
from PIL import Image
PH = '/home/user/data/geo/ph'; OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../data/common/trees')); os.makedirs(OUT, exist_ok=True)


def load(n):
    d = f'{PH}/{n}'; J = json.load(open(f'{d}/{n}.gltf')); B = open(f'{d}/' + J['buffers'][0]['uri'], 'rb').read(); T = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = C[a['type']]; return np.frombuffer(B, T[a['componentType']], a['count'] * k, o).reshape(-1, k)
    def tex(m, k):
        m = J['materials'][m]; p = m['pbrMetallicRoughness'].get('baseColorTexture') if k == 'c' else m.get('normalTexture'); im = Image.open(f"{d}/" + J['images'][J['textures'][p['index']]['source']]['uri']).convert('RGB'); a = np.asarray(im, np.float32) / 255; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype(np.float32) if k == 'c' else a
    out = []
    for m in J['meshes']:
        for p in m['primitives']: out.append(dict(p=acc(p['attributes']['POSITION']).astype(np.float32), n=acc(p['attributes']['NORMAL']).astype(np.float32), t=acc(p['attributes']['TEXCOORD_0']).astype(np.float32), i=acc(p['indices']).reshape(-1, 3).astype(np.int64), name=J['materials'][p['material']]['name'], c=tex(p['material'], 'c'), mesh=m['name']))
    return out


@nb.njit(fastmath=True)
def raster(P, N, U, I, tex, alpha, tint, zb, col, nor, cov, cut):
    """orthographic; P.xy in pixels, bigger z = nearer. samples nearest photo texel; alpha: atlas cut-out or 1x1"""
    H, W = zb.shape; th, tw = tex.shape[:2]; ah, aw = alpha.shape
    for f in range(I.shape[0]):
        a, b, c = I[f, 0], I[f, 1], I[f, 2]; x0, y0, x1, y1, x2, y2 = P[a, 0], P[a, 1], P[b, 0], P[b, 1], P[c, 0], P[c, 1]; d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(d) < 1e-9: continue
        xa, xb = max(0, int(math.floor(min(x0, x1, x2)))), min(W - 1, int(math.ceil(max(x0, x1, x2)))); ya, yb = max(0, int(math.floor(min(y0, y1, y2)))), min(H - 1, int(math.ceil(max(y0, y1, y2))))
        for y in range(ya, yb + 1):
            for x in range(xa, xb + 1):
                px, py = x + .5, y + .5; w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / d; w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / d; w0 = 1 - w1 - w2
                if w0 < -1e-4 or w1 < -1e-4 or w2 < -1e-4: continue
                z = w0 * P[a, 2] + w1 * P[b, 2] + w2 * P[c, 2]
                if z <= zb[y, x]: continue
                u = w0 * U[a, 0] + w1 * U[b, 0] + w2 * U[c, 0]; v = w0 * U[a, 1] + w1 * U[b, 1] + w2 * U[c, 1]; u -= math.floor(u); v -= math.floor(v)
                if ah > 1 and alpha[min(ah - 1, int(v * ah)), min(aw - 1, int(u * aw))] < cut: continue
                zb[y, x] = z; cov[y, x] = 1.; i, j = min(th - 1, int(v * th)), min(tw - 1, int(u * tw)); s = 1. if d > 0 else -1.
                for k in range(3): col[y, x, k] = tex[i, j, k] * (w0 * tint[a, k] + w1 * tint[b, k] + w2 * tint[c, k]); nor[y, x, k] = (w0 * N[a, k] + w1 * N[b, k] + w2 * N[c, k])


def frame(n, ss): m = n * ss; return np.full((m, m), -1e9), np.zeros((m, m, 3), np.float32), np.zeros((m, m, 3), np.float32), np.zeros((m, m), np.float32)


def down(col, nor, cov, ss, view=True):
    h, w = cov.shape; f = lambda a: a.reshape(h // ss, ss, w // ss, ss, -1).mean((1, 3)); c = f(cov); s = np.maximum(c, 1e-4); C = f(col * cov[..., None]) / s; N = f(nor * cov[..., None]) / s; N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-4); a = c[..., 0]
    m = a > .02                                                                                  # bleed colour outward so that mip levels stay leaf coloured
    for _ in range(12):
        if m.all(): break
        k = np.zeros_like(a); S = np.zeros_like(C); Sn = np.zeros_like(N)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.roll(m, (dy, dx), (0, 1)); k += q; S += np.roll(C, (dy, dx), (0, 1)) * q[..., None]; Sn += np.roll(N, (dy, dx), (0, 1)) * q[..., None]
        g = (~m) & (k > 0); C[g] = S[g] / k[g][:, None]; N[g] = Sn[g] / k[g][:, None]; m = m | g
    if not m.all(): C[~m] = C[m].mean(0); N[~m] = (0, 0, 1)
    return C, N, a


# ---- twig cards: cut the outer end of a branch from a scan, seen from the side it faces
CARDS = [('island_tree_02', .62), ('island_tree_02', .62), ('tree_small_02', .60), ('tree_small_02', .60), ('searsia_lucida', .30), ('searsia_lucida', .30), ('searsia_burchellii', .34), ('searsia_burchellii', .34),
         ('fir_sapling', .34), ('fir_sapling', .34), ('shrub_04', .30), ('shrub_02', .22), ('jacaranda_tree', .75), ('jacaranda_tree', .75), ('searsia_lucida', .24), ('searsia_burchellii', .26)]
CN = 256
def cards():
    rng = np.random.default_rng(3); A = np.zeros((4 * CN, 4 * CN, 3)); NN = np.zeros_like(A); AL = np.zeros((4 * CN, 4 * CN)); cache = {}; one = np.ones((1, 1), np.float32)
    for k, (n, R) in enumerate(CARDS):
        if n not in cache: cache = {n: load(n)}
        S = cache[n]; big = max(S, key=lambda s: len(s['i']) * (1 if 'trunk' not in s['name'] else 0)); L = [s for s in S if s['mesh'] == big['mesh']]; allp = np.vstack([s['p'] for s in L]); c = np.median(allp, 0); lv = max(L, key=lambda s: len(s['i']) * (2 if 'leaves' in s['name'] else 1)); q = lv['p']; best = None
        for _ in range(60):
            t = q[rng.integers(len(q))]; o = t - c; r = np.linalg.norm(o)
            if r < 1e-3: continue
            o = o / r; m = ((q - t) ** 2).sum(1) < R * R; tot = m.sum(); score = tot * (1 if r > np.percentile(np.linalg.norm(q[::97] - c, axis=1), 70) else .2); sp = q[m].std(0) @ np.abs(o) if tot > 9 else 9; score /= (sp + .05 * R)
            if best is None or score > best[0]: best = (score, t, o)
        _, t, o = best; up = np.array([0, 1., 0]); ax = o; side = np.cross(up, ax); side /= np.linalg.norm(side) + 1e-6; vz = np.cross(ax, side); vz /= np.linalg.norm(vz)          # look down on the twig, tip to the top of the card
        base = t - ax * R * .55; ss = 4; zb, col, nor, cov = frame(CN, ss); m_ = CN * ss
        q = lv['p'] - base; q = np.column_stack([q @ side, q @ ax, q @ vz]); q = q[((q[:, 0] / (R * .8)) ** 2 + ((q[:, 1] - R * .8) / (R * .88)) ** 2 < 1) & (np.abs(q[:, 2]) < .5 * R)]; lo, hi = np.percentile(q, 1.5, 0), np.percentile(q, 98.5, 0); fit = max(hi[0] - lo[0], hi[1] - max(0, min(lo[1], .3 * R))) / 1.9; mx, y0 = (lo[0] + hi[0]) / 2, hi[1] - 1.93 * fit
        for s in L:
            d = s['p'] - base; loc = np.column_stack([d @ side, d @ ax, d @ vz]); wob = 1 + .16 * np.sin(np.arctan2(loc[:, 1] - R * .8, loc[:, 0]) * 5 + k) ; keep = ((loc[:, 0] / (R * .8)) ** 2 + ((loc[:, 1] - R * .8) / (R * .88)) ** 2 < wob) & (np.abs(loc[:, 2]) < .5 * R); I = s['i'][keep[s['i']].all(1)]
            if not len(I): continue
            P = np.column_stack([((loc[:, 0] - mx) / (2 * fit) + .5) * m_, (1 - (loc[:, 1] - y0) / (2 * fit)) * m_, loc[:, 2]]); lum = s['c'].max(2).astype(np.float32); lum = one if (lum < .004).mean() < .03 else lum; Nn = np.column_stack([s['n'] @ side, s['n'] @ ax, s['n'] @ vz]).astype(np.float32); Nn[Nn[:, 2] < 0] *= -1; raster(P, Nn, s['t'], I, s['c'], lum, np.ones((len(P), 3), np.float32), zb, col, nor, cov, .010)
        C, N, a = down(col, nor, cov, ss); y, x = (k // 4) * CN, (k % 4) * CN; A[y:y + CN, x:x + CN] = C; NN[y:y + CN, x:x + CN] = N; AL[y:y + CN, x:x + CN] = a; print(k, n, 'cover %.2f' % a.mean(), 'mean', C[a > .5].mean(0).round(3), flush=True)
    np.savez('/home/user/data/geo/work/cards.npz', A=A, N=NN, a=AL); save('twigs', A, NN, AL)


def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def save(n, A, N, a):
    im = np.dstack([srgb(A), np.clip(a, 0, 1)]); Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{n}_c.webp', quality=88, method=6, exact=True); Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8), 'RGB').save(f'{OUT}/{n}_n.webp', quality=86, method=6)


# ---- species. lobes: (x, y, z, rx, ry, rz) for a tree of natural size; cards chosen from the sheet; colour pulls the photo towards the living tree in April (linear mean albedo)
SP = {
 'olive': dict(h=4.9, trunk=(.24, 1.1), fork=4, cards=(4, 5, 14, 6), size=1.0, n=400, col=(.135, .150, .092), var=.16, lobes=[(-.9, 2.6, .3, 1.4, 1.25, 1.3), (.9, 2.8, -.3, 1.4, 1.3, 1.35), (.1, 3.4, .7, 1.3, 1.2, 1.2), (-.1, 2.9, -1.0, 1.3, 1.15, 1.1)]),
 'cypress': dict(h=15, trunk=(.2, 1.2), fork=0, cards=(8, 9), size=1.15, n=900, col=(.036, .052, .024), var=.12, spire=(1.15, .8)),
 'fruit_blossom': dict(h=5, trunk=(.13, 1.3), fork=4, cards=(2, 3, 10), size=.85, n=300, col=(.42, .36, .33), var=.2, lobes=[(0, 3.3, 0, 1.6, 1.4, 1.6), (.8, 3.0, .7, 1.1, .9, 1.1), (-.9, 3.0, -.4, 1.2, 1.0, 1.1)]),
 'fruit': dict(h=5, trunk=(.13, 1.3), fork=4, cards=(2, 3, 0), size=.85, n=300, col=(.085, .130, .032), var=.18, lobes=[(0, 3.3, 0, 1.6, 1.4, 1.6), (.8, 3.0, .7, 1.1, .9, 1.1), (-.9, 3.0, -.4, 1.2, 1.0, 1.1)]),
 'oak': dict(h=11, trunk=(.34, 3.0), fork=6, cards=(0, 1, 2), size=1.7, n=560, col=(.080, .112, .030), var=.2, lobes=[(0, 7.6, 0, 3.1, 2.8, 3.0), (2.4, 6.4, 1.1, 2.3, 1.9, 2.2), (-2.3, 6.6, -.6, 2.4, 2.0, 2.3), (.3, 6.2, -2.4, 2.2, 1.8, 2.0), (-.6, 6.0, 2.4, 2.1, 1.7, 2.0), (.4, 9.2, .3, 2.0, 1.6, 2.0)]),
 'poplar': dict(h=19, trunk=(.3, 2.5), fork=0, cards=(2, 3, 12), size=1.5, n=620, col=(.095, .145, .040), var=.16, spire=(2.1, .72)),
 'willow': dict(h=8, trunk=(.35, 2.2), fork=5, cards=(4, 5, 14), size=1.45, n=480, col=(.115, .150, .055), var=.16, droop=.7, lobes=[(0, 5.4, 0, 2.6, 2.0, 2.5), (1.7, 4.4, .9, 1.7, 1.6, 1.7), (-1.6, 4.5, -.8, 1.8, 1.6, 1.8), (.2, 4.3, -1.8, 1.6, 1.5, 1.5)]),
 'vine_maple': dict(h=3.8, trunk=(.10, 1.7), fork=4, cards=(0, 1, 10), size=.8, n=130, col=(.100, .145, .038), var=.2, vine=5.6, lobes=[(0, 2.7, 0, .95, .85, .95), (.4, 2.4, .4, .7, .6, .7)]),
 'pine': dict(h=16, trunk=(.36, 9.5), fork=7, cards=(8, 9), size=1.7, n=620, col=(.058, .082, .030), var=.12, lobes=[(0, 13.8, 0, 4.2, 1.5, 4.2), (2.6, 12.9, 1.2, 2.6, 1.1, 2.6), (-2.6, 13.0, -1.0, 2.7, 1.1, 2.6), (.4, 12.8, -2.9, 2.4, 1.0, 2.3), (-.5, 12.8, 2.8, 2.4, 1.0, 2.3)]),
 'shrub': dict(h=2.2, trunk=(.05, .3), fork=5, cards=(4, 6, 7, 10, 11), size=.8, n=170, col=(.075, .098, .036), var=.25, lobes=[(0, 1.0, 0, 1.1, .95, 1.1), (.7, .75, .3, .8, .7, .8), (-.7, .8, -.3, .8, .7, .8)]),
 'clump': dict(h=13, trunk=(.0, 1), fork=0, cards=(0, 1, 2, 4), size=4.6, n=1500, col=(.060, .084, .026), var=.28, lobes=[(x * 8.2 + ((x * 7 + z * 3) % 3 - 1) * 1.7, 6.2 + ((x * 5 + z * 11) % 4) * .75, z * 8.2 + ((x + z * 5) % 3 - 1) * 1.7, 5.3, 4.9, 5.3) for x in (-2, -1, 0, 1, 2) for z in (-2, -1, 0, 1, 2) if abs(x) + abs(z) < 4]),
 'holm_oak': dict(h=10, trunk=(.32, 2.2), fork=5, cards=(4, 5, 6), size=1.6, n=600, col=(.046, .062, .026), var=.14, lobes=[(0, 6.6, 0, 3.0, 2.9, 3.0), (1.9, 5.4, 1.2, 2.2, 1.9, 2.2), (-2.0, 5.6, -.8, 2.3, 2.0, 2.2), (.2, 5.4, -2.2, 2.1, 1.8, 2.0)]),
}
ORDER = ['olive', 'cypress', 'fruit_blossom', 'fruit', 'oak', 'poplar', 'willow', 'vine_maple', 'pine', 'shrub', 'clump', 'holm_oak']


def tube(pts, r, seg=6):
    P, N, U, I = [], [], [], []
    for k, (p, q) in enumerate(zip(pts, r)):
        d = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]; d = d / np.linalg.norm(d); a = np.cross(d, (0.31, .2, .93)); a /= np.linalg.norm(a); b = np.cross(d, a)
        for s in range(seg + 1): t = s / seg * 2 * np.pi; n = a * math.cos(t) + b * math.sin(t); P.append(p + n * q); N.append(n); U.append((s / seg * 2, k * .7))
        if k:
            for s in range(seg): o = (k - 1) * (seg + 1) + s; I += [(o, o + 1, o + seg + 1), (o + 1, o + seg + 2, o + seg + 1)]
    return np.array(P), np.array(N), np.array(U), np.array(I)


def grow(n, seed):
    """near mesh: leaf cards (position, normal pointing out of the crown, uv on the twig sheet, tint) and bark tubes"""
    s = SP[n]; rng = np.random.default_rng([seed, ORDER.index(n)]); P, N, U, I, T = [], [], [], [], []; bP = []; b0 = 0; lob = s.get('lobes'); H = s['h']
    r0, th = s['trunk']; top = np.array([rng.normal(0, .1), th, rng.normal(0, .1)])
    def limb(a, b, ra, rb):
        m = (a + b) / 2 + rng.normal(0, .06, 3) * np.linalg.norm(b - a); bP.append(tube([a, m, b], [ra, (ra + rb) / 2, rb]))
    if r0 > 0:
        if 'spire' in s: limb(np.array([0, -.4, 0]), np.array([0, H * .8, 0]), r0, .03)
        else:
            limb(np.array([0, -.4, 0]), top, r0, r0 * .7)
            for k in range(s['fork']): L = lob[k % len(lob)]; e = np.array(L[:3]) + rng.normal(0, .35, 3) * L[3]; limb(top, e, r0 * .5, .02)
    CO = np.array([0, H * .55, 0]); pw = np.array([l[3] * l[5] for l in lob]) if lob else None
    for k in range(s['n']):
        if 'spire' in s:
            R, e = s['spire']; y = rng.random() ** .85; base = .05 * H + y * H * .93; r = R * (np.sin(np.pi * min(1, (y * .86 + .14)) ** e)) * (.72 + .3 * rng.random()); t = rng.random() * 2 * np.pi; o = np.array([math.cos(t), 0, math.sin(t)]); c = o * r + (0, base, 0); ax = o * .35 + (0, 1.0, 0) if n == 'cypress' else o * .8 + (0, .8, 0); out = o + (0, .25, 0)
        else:
            L = np.array(lob[rng.choice(len(lob), p=pw / pw.sum())]); v = rng.normal(0, 1, 3); v /= np.linalg.norm(v); v[1] = v[1] if v[1] > -.35 else -v[1] * .6; c = L[:3] + v * L[3:] * (.62 + .42 * rng.random() ** .6); out = v / L[3:]; out /= np.linalg.norm(out); ax = out * .8 + rng.normal(0, .5, 3) + (0, .25 - s.get('droop', 0) * 2, 0)
        ax = ax / np.linalg.norm(ax); out = out / np.linalg.norm(out); z = out + rng.normal(0, .55, 3); z -= ax * (z @ ax); z /= np.linalg.norm(z) + 1e-6; x = np.cross(ax, z); q = s['size'] * rng.uniform(.72, 1.25); card = s['cards'][rng.integers(len(s['cards']))]; u0, v0 = (card % 4) / 4, (card // 4) / 4; w = 1 / 4; e = .004
        depth = np.linalg.norm((c - CO) / (H * .4)); inner = np.clip(.62 + .45 * depth, .55, 1.); tone = (1 + rng.normal(0, s['var'])) * inner; hue = rng.normal(0, .06, 3); m = np.array(SHEET_MEAN[card]); tint = np.array(s['col']) / m * tone * (1 + hue)
        for a, b, uu, vv in ((-.5, -.12, 0, 1), (.5, -.12, 1, 1), (.5, .88, 1, 0), (-.5, .88, 0, 0)):
            p = c + x * a * q + ax * b * q - z * (.10 * q * (abs(a) * 2) ** 2) ; P.append(p); nn = out * .75 + z * .35 + x * a * .7 + (p - c) * 0; N.append(nn / np.linalg.norm(nn)); U.append((u0 + e + uu * (w - 2 * e), v0 + e + vv * (w - 2 * e))); T.append(tint)
        I += [(b0, b0 + 1, b0 + 2), (b0, b0 + 2, b0 + 3)]; b0 += 4
    if 'vine' in s:                                                                              # two sagging festoons to the next tree
        for sd in (-.16, .16):
            for k in range(9):
                f = (k + .5) / 9; x_ = f * s['vine']; y_ = 2.0 - .75 * math.sin(math.pi * f) + rng.normal(0, .06); c = np.array([x_, y_, sd]); ax = np.array([rng.normal(0, .5), -.7 if k % 2 else .8, rng.normal(0, .4)]); ax /= np.linalg.norm(ax); z = np.array([rng.normal(0, .3), .2, 1.0 if sd > 0 else -1.0]); z -= ax * (z @ ax); z /= np.linalg.norm(z); x = np.cross(ax, z); q = .62; card = 10 if k % 3 else 0; u0, v0 = (card % 4) / 4, (card // 4) / 4; tint = np.array((.12, .165, .04)) / SHEET_MEAN[card] * (1 + rng.normal(0, .15))
                for a, b, uu, vv in ((-.5, -.12, 0, 1), (.5, -.12, 1, 1), (.5, .88, 1, 0), (-.5, .88, 0, 0)): P.append(c + x * a * q + ax * b * q); N.append(z * .6 + np.array([0, .8, 0])); U.append((u0 + .004 + uu * .242, v0 + .004 + vv * .242)); T.append(tint)
                I += [(b0, b0 + 1, b0 + 2), (b0, b0 + 2, b0 + 3)]; b0 += 4
        bP.append(tube([np.array([0, 1.9, 0]), np.array([s['vine'] / 2, 1.25, 0]), np.array([s['vine'], 1.9, 0])], [.02, .015, .02], 4))
    leaf = (np.array(P, np.float32), np.array(N, np.float32), np.array(U, np.float32), np.array(I), np.array(T, np.float32))
    if bP:
        o = 0; q = [[], [], [], []]
        for p, nn, u, i in bP: q[0].append(p); q[1].append(nn); q[2].append(u); q[3].append(i + o); o += len(p)
        bark = [np.concatenate(v) for v in q]
    else: bark = None
    return leaf, bark


# far views: 8 turns x 2 heights (14 and 52 degrees) per species, 128 px, albedo + cover and normal (view space x right, y up, z to the eye)
FN = 128; VIEWS = [(a, e) for e in (12, 50) for a in range(8)]
def extent(n, leaf): p = leaf[0]; r = np.hypot(p[:, 0], p[:, 2]).max() if 'vine' not in SP[n] else 5.9; return r * 1.02, p[:, 1].max() * 1.02
def far(meshes):
    W = 16; A = np.zeros((len(ORDER) * FN, W * FN, 3)); NN = np.zeros_like(A); AL = np.zeros(A.shape[:2]); z = np.load('/home/user/data/geo/work/cards.npz'); sheet, sa = z['A'].astype(np.float32), z['a'].astype(np.float32); bark_t = np.full((1, 1, 3), 1., np.float32); one = np.ones((1, 1), np.float32); info = {}
    for k, n in enumerate(ORDER):
        leaf, bark = meshes[n]; r, h = extent(n, leaf); half = max(r, h * .5) ; info[n] = dict(half=float(half), h=float(h)); cy = h * .5
        for j, (a, e) in enumerate(VIEWS):
            t = a / 8 * 2 * np.pi; el = math.radians(e); f = np.array([math.sin(t) * math.cos(el), math.sin(el), math.cos(t) * math.cos(el)]); x = np.array([math.cos(t), 0, -math.sin(t)]); y = np.cross(f, x); ss = 5; zb, col, nor, cov = frame(FN, ss); m = FN * ss
            for (P, N, U, I, T), tx, al, cut in ((leaf, sheet, sa, .42),) + ((((*bark, np.tile(np.array([[.115, .095, .075]], np.float32), (len(bark[0]), 1))), bark_t, one, 0.),) if bark is not None else ()):
                d = P - (0, cy, 0); Q = np.column_stack([(d @ x / (2 * half) + .5) * m, (.5 - d @ y / (2 * half)) * m, d @ f]); Nn = np.column_stack([N @ x, N @ y, N @ f]).astype(np.float32); raster(Q, Nn, U.astype(np.float32), I, tx, al, T, zb, col, nor, cov, cut)
            Nl = np.maximum(np.linalg.norm(nor, axis=2, keepdims=True), 1e-4); C, N_, c = down(col, nor / Nl, cov, ss); Y, X = k * FN, j * FN; A[Y:Y + FN, X:X + FN] = C; NN[Y:Y + FN, X:X + FN] = N_; AL[Y:Y + FN, X:X + FN] = c
        print(n, 'half %.1f' % half, 'cover %.2f' % AL[k * FN:(k + 1) * FN].mean(), flush=True)
    save('far', A, NN, np.clip(AL * 1.25, 0, 1)); return info


if __name__ == '__main__':
    if 'far' not in sys.argv: cards()
    z = np.load('/home/user/data/geo/work/cards.npz'); SHEET_MEAN = []
    for k in range(16): y, x = (k // 4) * CN, (k % 4) * CN; m = z['a'][y:y + CN, x:x + CN] > .5; SHEET_MEAN.append(np.maximum(z['A'][y:y + CN, x:x + CN][m].mean(0), .012) if m.any() else np.array([.1, .1, .05]))
    if 'cards' in sys.argv: sys.exit()
    M = {n: grow(n, 1505) for n in ORDER}; info = far(M); blob = b''; J = dict(order=ORDER, views=8, heights=[12, 50], cell=FN, species={}); r = lambda a, t: a.astype(t).tobytes()
    for n in ORDER:
        leaf, bark = M[n]; e = dict(**info[n]); 
        for nm, g in (('leaf', leaf), ('bark', bark)):
            if g is None: continue
            P, N, U, I = g[:4]; at = len(blob); blob += r(np.round(P * 500), '<i2'); blob += r(np.clip(N / np.linalg.norm(N, axis=1, keepdims=True) * 127, -127, 127), 'i1'); blob += b'\0' * (-len(blob) % 2) + r(np.round(U * 4096), '<i2') + r(I, '<u2'); 
            if nm == 'leaf': blob += r(np.clip(g[4] * 42, 0, 255), 'u1')
            blob += b'\0' * (-len(blob) % 2); e[nm] = [at, len(P), len(I)]
        J['species'][n] = e
    z = gzip.compress(blob, 9, mtime=0); open(f'{OUT}/trees_mesh.bin', 'wb').write(z); json.dump(J, open(f'{OUT}/trees_mesh.json', 'w'), separators=(',', ':')); print('mesh bytes', len(z)); os.system(f'ls -la {OUT}')
