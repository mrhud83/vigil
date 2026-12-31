#!/usr/bin/env python3
"""Cuts single coppi (and flat embrice faces) out of roof scans and lays them in one atlas, 8 columns x 6 rows: rows 0-4 forty coppi, row 5 eight flat pans.
Each cell is one tile, butt end (lower, exposed end) at the BOTTOM. usage: nice python3 -I build_tiles.py SRC OUT [preview.jpg]"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
Image.MAX_IMAGE_PIXELS = None
SRC, OUT = sys.argv[1] + '/src', sys.argv[2]
# corners read off the scans: top-left x, top-right x, bottom-left x, bottom-right x, top y, bottom y (in 1600 px views of the crops named)
A = [(146,262,136,262,24,297),(428,528,398,526,186,482),(140,245,122,264,312,578),(290,398,280,403,72,270),(290,385,270,386,286,480),(410,518,406,546,494,768),(560,672,546,684,668,992),
 (694,798,690,806,396,652),(692,795,682,800,204,378),(832,925,816,922,214,508),(950,1055,934,1064,254,524),(952,1058,942,1070,540,785),(1085,1205,1074,1213,104,382),(1085,1195,1074,1200,396,556),
 (1230,1335,1220,1338,122,314),(1365,1470,1352,1480,342,656),(1215,1330,1206,1346,772,994),(1225,1345,1212,1358,1010,1264),(1365,1480,1360,1503,836,1120),(1375,1490,1370,1500,1136,1374),
 (960,1062,956,1076,802,1036),(1095,1185,1086,1198,776,1012),(965,1064,955,1073,1052,1262),(836,935,828,944,972,1218),(700,815,674,818,900,1264),(690,820,682,828,1279,1504),(415,530,410,540,782,998),(285,385,282,398,1008,1212),
 (20,118,10,128,880,1172),(15,112,6,128,1190,1430)]
B = [(425,500,412,534,290,556),(425,522,398,533,572,918),(240,350,224,360,526,796),(235,345,222,345,812,1078),(232,330,220,343,1096,1388),(592,700,580,710,745,1064),(740,850,724,852,820,1088),(745,862,742,882,1106,1396),
 (920,1035,916,1046,358,650),(1105,1215,1100,1216,511,834)]
W = [(0.0,0)] # pans: boxes on roof_09 (4 m, 8k), as fractions x0,x1,y0,y1 between the rolls
F = [(.263,.332,.40,.53),(.355,.425,.40,.53),(.545,.605,.40,.53),(.255,.325,.565,.70),(.35,.42,.565,.70),(.46,.52,.08,.20),(.165,.235,.245,.36),(.62,.69,.565,.70)]
CW, CH = 512, 1024
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - .055)
load = lambda f, m: np.asarray(Image.open(f).convert(m), 'f4') / 255
def warp(img, q, scale, n):   # q in view px, scale: view px -> image fraction
    v, u = np.mgrid[0:CH, 0:CW].astype('f4'); u = (u + .5) / CW; v = (v + .5) / CH
    tl, tr, bl, br, y0, y1 = q; pad = .035
    x0, x1 = tl + (bl - tl) * v, tr + (br - tr) * v; x = x0 + (x1 - x0) * (pad + (1 - 2 * pad) * u); y = y0 + (y1 - y0) * (.012 + .976 * v)
    N = img.shape[0]; co = [y * scale * N, x * scale * N]
    if img.ndim == 2: return map_coordinates(img, co, order=1, mode='wrap')
    return np.stack([map_coordinates(img[..., k], co, order=1, mode='wrap') for k in range(img.shape[2])], -1)
def grab(src, quads, view):
    out = []; d = load(f'{SRC}/{src}_diff_8k.jpg', 'RGB'); n = load(f'{SRC}/{src}_nor_gl_4k.jpg', 'RGB')[..., :2]; r = load(f'{SRC}/{src}_rough_4k.jpg', 'L')
    for q in quads: out.append((lin(warp(d, q, view, 0)), warp(n, q, view, 0), warp(r, q, view, 0)))
    return out
tiles = grab('clay_roof_tiles_02', A, .5 / 1600) + grab('clay_roof_tiles', B, 1 / 3 / 1600)
pans = grab('roof_09', [(a, b, a, b, c, d) for a, b, c, d in F], 1.0)
# light on the barrel sides and below the tile above is in the photographs: divide by the average column and row profile
prof = np.mean([t[0].mean(-1) for t in tiles], 0); col = gaussian_filter(prof.mean(0), 12, mode='nearest'); row = gaussian_filter(prof.mean(1), 20, mode='nearest')
col /= col[CW // 3:2 * CW // 3].mean(); row /= row.mean()
def finish(c, n, r, sat, con, tgt=None, delight=True):
    if delight: c = c / np.maximum(col, .3)[None, :, None] ** .85 / row[:, None, None] ** .7
    g = c @ np.array([.3, .5, .2], 'f4'); c = g[..., None] + (c - g[..., None]) * sat
    if tgt is not None: c = np.maximum(c / c.reshape(-1, 3).mean(0), .02) ** con * np.array(tgt, 'f4')
    n = n - np.stack([gaussian_filter(n[..., k], 40, mode='nearest') for k in (0, 1)], -1)      # only the skin; the barrel form comes from geometry or the shader
    return np.clip(c, 0, 1), np.clip(n * 1.0 + .5, 0, 1), r
allm = np.mean([t[0].reshape(-1, 3).mean(0) for t in tiles], 0); print('mean of the cut tiles (linear)', allm.round(3))
TGT = np.array([.245, .142, .092]); k = TGT / allm      # measured mean of old Florentine coppi, see docs/SURFACES.md
cells = []
for i, (c, n, r) in enumerate(tiles):
    c, n, r = finish(c, n, r, .72, 1); m = c.reshape(-1, 3).mean(0); c = c * k * (np.mean(m) / np.mean(allm)) ** -.25; cells.append((c, n, r))
for c, n, r in pans: cells.append(finish(c, n, r, .8, .9, (.20, .135, .095), False))
fin = np.mean([c[0].reshape(-1, 3).mean(0) for c in cells[:40]], 0)
for c in cells[:40]: c[0][:] = np.clip(c[0] * TGT / fin, 0, 1)
cells[:40] = sorted(cells[:40], key=lambda c: float(c[0].mean() + .35 * (c[0][..., 0] - c[0][..., 1]).mean()))      # 0 = black with lichen ... 39 = clean new clay
C = np.zeros((6 * CH, 8 * CW, 3), 'f4'); D = [np.zeros((6 * CH, 8 * CW), 'f4') for _ in range(3)]; means = []
for i, (c, n, r) in enumerate(cells):
    y, x = i // 8 * CH, i % 8 * CW; C[y:y + CH, x:x + CW] = c; D[0][y:y + CH, x:x + CW] = n[..., 0]; D[1][y:y + CH, x:x + CW] = n[..., 1]; D[2][y:y + CH, x:x + CW] = r
    means.append([round(float(v), 3) for v in c.reshape(-1, 3).mean(0)])
ci = Image.fromarray((srgb(C) * 255 + .5).astype('u1')); dd = [Image.fromarray((x * 255 + .5).astype('u1')) for x in D]
for folder, w, q in (('cine', 4096, 82), ('t2048', 2048, 78), ('t1024', 1024, 80), ('t512', 512, 82)):
    os.makedirs(f'{OUT}/{folder}', exist_ok=True); h = w * 3 // 2
    ci.resize((w, h), Image.LANCZOS).save(f'{OUT}/{folder}/coppi.webp', quality=q, method=5)
    m = (w // 2, h // 2); S = Image.new('L', (w, h), 128)
    for i, x in enumerate(dd): S.paste(x.resize(m, Image.BOX), (i % 2 * m[0], i // 2 * m[1]))
    S.save(f'{OUT}/{folder}/coppi_d.webp', quality=70, method=5); print(folder, os.path.getsize(f'{OUT}/{folder}/coppi.webp') // 1024, os.path.getsize(f'{OUT}/{folder}/coppi_d.webp') // 1024)
json.dump({'cols': 8, 'rows': 6, 'coppi': 40, 'mean': means}, open(OUT + '/coppi.json', 'w'))
if len(sys.argv) > 3: ci.resize((1200, 1800), Image.LANCZOS).save(sys.argv[3], quality=90)
