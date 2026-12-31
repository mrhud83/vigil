"""Spot height table (independent sources) and bare terrain views. usage: python3 check_terrain.py florence"""
import sys, os
import numpy as np, numba as nb
from scipy.ndimage import map_coordinates
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proj import Proj
from dem import sample
city = sys.argv[1]; OUT = '/tmp/claude-0/s/681497673704/scratchpad/g'
Z = np.load(f'/home/user/data/geo/work/{city}_terrain.npz'); names = sorted({k.rsplit('_', 1)[0] for k in Z.files}, key=lambda n: float(Z[n + '_s']) + (n != 'core') * .1)
def height(x, z):
    x = np.asarray(x, float); z = np.asarray(z, float); r = np.full(x.shape, np.nan)
    for n in names:
        gx, gz, h, s = (Z[f'{n}_{k}'] for k in 'xzhs'); s = float(s); ok = np.isnan(r) & (x >= gx[0]) & (x <= gx[-1]) & (z >= gz[0]) & (z <= gz[-1])
        if ok.any(): r[ok] = map_coordinates(h, [(z[ok] - gz[0]) / s, (x[ok] - gx[0]) / s], order=1)
    return r
# name, x, z, published metres, source, used as a control when building?
T = [('Monte Morello, Poggio all\'Aia', -1960, -12120, 934, 'Comune di Firenze, Monte Morello panels', 0), ('Monte Morello, Poggio Casaccia', -1480, -11180, 921, 'Comune di Firenze, Monte Morello panels', 0),
 ('Monte Ceceri summit', 3930, -3210, 414, 'OpenStreetMap peak', 0), ('Fiesole, Piazza Mino', 2970, -3770, 295, 'Wikipedia, Fiesole', 0), ('Arcetri, Via di San Leonardo', -134, 2519, 179, 'tree register', 0),
 ('Belvedere slope, Costa San Giorgio', 230, 1698, 121, 'tree register', 0), ('Boboli north slope', -400, 939, 70, 'tree register', 0), ('Piazzale Michelangelo (modern terrace)', 828, 1195, 103, 'tree register', 0),
 ('Ricorboli foot of the hill', 1876, 1484, 77, 'tree register', 0), ('Piazza della Signoria, Municipio', 0, 440, 50, 'published town level', 1), ('Santa Croce', 500, 390, 48, 'tree register', 1), ('San Marco gardens', 441, -595, 49, 'tree register', 1),
 ('San Gallo, north east plain', 1210, -1051, 60, 'tree register', 1), ('Cascine meadow', -2261, -466, 44, 'tree register', 0), ('San Frediano, Pignone', -1888, 97, 48, 'tree register', 0), ('Rovezzano road', 3184, -699, 59, 'tree register', 0), ('Porta San Miniato', 526, 1156, 50, 'tree register', 0)]
x = np.array([t[1] for t in T]); z = np.array([t[2] for t in T]); h = height(x, z); raw = sample(city, x, z); e = []
print('| place | published | model | error | source | control |\n|---|---|---|---|---|---|')
for t, v, r in zip(T, h, raw): print(f'| {t[0]} | {t[3]} | {v:.1f} | {v-t[3]:+.1f} | {t[4]} | {"yes" if t[5] else "no"} |'); e.append(v - t[3])
e = np.array(e); ind = np.array([t[5] == 0 for t in T]); print('independent points: n', ind.sum(), 'median abs %.1f' % np.median(np.abs(e[ind])), 'rms %.1f' % np.sqrt((e[ind] ** 2).mean()))
@nb.njit(fastmath=True)
def hh(H, gx, gz, s, x, z):
    for i in range(len(H)):
        u = (x - gx[i]) / s[i]; v = (z - gz[i]) / s[i]; h = H[i]
        if u >= 0 and v >= 0 and u < h.shape[1] - 1 and v < h.shape[0] - 1:
            a = int(u); b = int(v); fu = u - a; fv = v - b
            return (h[b, a] * (1 - fu) + h[b, a + 1] * fu) * (1 - fv) + (h[b + 1, a] * (1 - fu) + h[b + 1, a + 1] * fu) * fv
    return -100.
@nb.njit(fastmath=True)
def render(H, gx, gz, s, ox, oy, oz, yaw, pitch, fov, w, hgt, sun, img):
    f = .5 * hgt / np.tan(fov / 2)
    for j in range(hgt):
        for i in range(w):
            dx = (i - w / 2) / f; dy = -(j - hgt / 2) / f; dz = -1.
            y1 = dy * np.cos(pitch) - dz * -np.sin(pitch); z1 = dz * np.cos(pitch) + dy * np.sin(pitch); y1 = dy * np.cos(pitch) + np.sin(pitch); z1 = -np.cos(pitch) + dy * np.sin(pitch)
            X = dx * np.cos(yaw) - z1 * np.sin(yaw); Zz = dx * np.sin(yaw) + z1 * np.cos(yaw); n = np.sqrt(X * X + y1 * y1 + Zz * Zz); X /= n; Y = y1 / n; Zz /= n
            t = 5.; hit = False
            while t < 32000:
                g = hh(H, gx, gz, s, ox + X * t, oz + Zz * t); d = oy + Y * t - g
                if d < .02 * t * .05 + .05: hit = True; break
                if Y > 0 and oy + Y * t > 1700: break
                t += max(d * .45, .4 + t * .0008)
            if hit:
                px = ox + X * t; pz = oz + Zz * t; q = max(4., t * .003); a = hh(H, gx, gz, s, px + q, pz) - hh(H, gx, gz, s, px - q, pz); b = hh(H, gx, gz, s, px, pz + q) - hh(H, gx, gz, s, px, pz - q)
                nx = -a; ny = 2 * q; nz = -b; m = np.sqrt(nx * nx + ny * ny + nz * nz); l = max(0., (nx * sun[0] + ny * sun[1] + nz * sun[2]) / m) * .95 + .22; k = 1 - np.exp(-t / 14000)
                c0, c1, c2 = .42 * l, .44 * l, .27 * l
                img[j, i, 0] = c0 * (1 - k) + .70 * k; img[j, i, 1] = c1 * (1 - k) + .78 * k; img[j, i, 2] = c2 * (1 - k) + .88 * k
            else: img[j, i] = (.66 + .1 * (1 - Y), .76 + .08 * (1 - Y), .9)
if len(sys.argv) < 3:
    H = nb.typed.List([Z[n + '_h'].astype(np.float32) for n in names]); gx = np.array([Z[n + '_x'][0] for n in names]); gz = np.array([Z[n + '_z'][0] for n in names]); s = np.array([float(Z[n + '_s']) for n in names])
    sun = np.array([-.62, .55, .35]); sun /= np.linalg.norm(sun)
    for nm, yaw, ox, oy, oz, pit in (('south', np.pi, 0, 350, 0, -.13), ('north', 0, 0, 350, 0, -.05), ('ceceri', -.25, 3750, 330, -2350, .0), ('arno', np.pi * .62, 1700, 230, 700, -.2)):
        im = np.zeros((480, 960, 3)); render(H, gx, gz, s, float(ox), float(oy), float(oz), yaw, pit, np.radians(46), 960, 480, sun, im); Image.fromarray((im.clip(0, 1) ** (1 / 1.5) * 255).astype(np.uint8)).save(f'{OUT}/t_{nm}.png')
