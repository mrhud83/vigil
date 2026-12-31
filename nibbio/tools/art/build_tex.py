#!/usr/bin/env python3
"""Builds the city surface photographs: re-toned colour (WebP) and one grey sheet per layer that holds normal x, normal y, roughness, height as 2 x 2 quarters.
Grey sheets keep the data out of WebP's colour subsampling. usage: nice python3 -I build_tex.py SRC OUT [name ...]
Re-tone: linear light, each channel pulled to a target mean albedo, low-frequency light and stains flattened so that the repeat does not show."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS = None
SRC, OUT, only = sys.argv[1], sys.argv[2], set(sys.argv[3:])
P, A = SRC + '/src', SRC + '/acg2'
# name: (class, source, real width m, target linear mean, keep saturation 0..1, contrast, flatten 0..1, roughness (offset, gain))
L = [
 ('plaster_a',    'H', 'plastered_wall_03',      4.0, (.50, .455, .385), .75, .85, .35, (0, 1)),
 ('plaster_b',    'H', 'rough_plaster_broken',   2.2, (.40, .335, .25),  .55, .95, .5,  (0, 1)),
 ('rubble',       'H', 'castle_wall_slates',     2.6, (.285, .235, .17), .55, .9,  .5,  (0, 1)),
 ('filaretto',    'H', 'rustic_stone_wall',      2.3, (.30, .235, .155), .7,  .9,  .5,  (0, 1)),
 ('brick',        'H', 'medieval_red_brick',     2.2, (.27, .15, .095),  .8,  1.0, .5,  (0, 1)),
 ('paving_flag',  'H', 'red_sandstone_pavement', 3.0, (.235, .205, .165),.55, 1.1, .5,  (0, 1)),
 ('stone_fine',   'H', 'rock_surface',           2.0, (.30, .27, .225),  .5,  1.2, .6,  (0, 1)),
 ('plaster_c',    'S', 'plaster_grey_04',        2.2, (.33, .305, .26),  .7,  1.0, .35, (0, 1)),
 ('plaster_streak','S','worn_mossy_plasterwall', 2.4, (.34, .32, .275),  .5,  .85, .4,  (0, 1)),
 ('brick_worn',   'S', 'castle_brick_02_red',    1.8, (.25, .14, .092),  .75, .95, .5,  (0, 1)),
 ('bossage',      'S', 'rough_block_wall',       3.6, (.28, .22, .148),  .6,  .8,  .5,  (0, 1)),
 ('stone_hewn',   'S', 'quarry_wall_02',         2.4, (.29, .23, .155),  .7,  1.1, .6,  (0, 1)),
 ('marble_white', 'S', 'acg:Marble012',          1.6, (.55, .53, .48),   .3,  .7,  .3,  (.12, .8)),
 ('marble_cream', 'S', 'acg:Marble014',          1.6, (.50, .465, .39),  .6,  .8,  .3,  (.12, .8)),
 ('marble_green', 'S', 'acg:Marble016',          1.2, (.060, .078, .064),.5,  .8,  .3,  (.15, .8)),
 ('marble_pink',  'S', 'acg:Marble020',          1.6, (.33, .19, .15),   .7,  1.0, .3,  (.15, .8)),
 ('paving_brick', 'S', 'herringbone_brick',      1.8, (.22, .135, .09),  .8,  .9,  .5,  (0, 1)),
 ('road',         'S', 'gravel_ground_01',       3.0, (.29, .235, .165), .5,  .85, .6,  (0, 1)),
 ('cobble',       'S', 'cobblestone_floor_08',   2.0, (.22, .195, .155), .5,  .8,  .4,  (0, 1)),
 ('river_bank',   'S', 'river_small_rocks',      2.9, (.24, .20, .145),  .5,  1.0, .5,  (0, 1)),
 ('earth_far',    'S', 'dirt_aerial_03',         25., (.25, .19, .125),  .8,  1.1, .5,  (0, 1)),
 ('soil',         'S', 'farm_soil',              2.0, (.15, .105, .068), .8,  .9,  .5,  (0, 1)),
 ('grass_near',   'S', 'leafy_grass',            2.0, (.085, .115, .038),.6,  1.0, .6,  (0, 1)),
 ('grass_far',    'S', 'aerial_grass_rock',      15., (.10, .125, .042), .7,  .8,  .6,  (0, 1)),
 ('grass_dry',    'S', 'withered_grass',         2.0, (.235, .19, .105), .8,  .9,  .6,  (0, 1)),
 ('litter',       'S', 'forest_leaves_04',       1.5, (.14, .10, .055),  .7,  .9,  .6,  (0, 1)),
 ('wood_grey',    'S', 'wood_planks_grey',       1.5, (.15, .13, .105),  .6,  .9,  .4,  (0, 1)),
 ('wood_brown',   'S', 'wood_shutter',           1.0, (.13, .078, .045), .7,  1.0, .4,  (.1, .9)),
 ('lichen',       'S', 'mossy_rock',             3.0, (.21, .195, .12),  .9,  1.0, .5,  (0, 1)),
 ('metal',        'S', 'acg:Metal032',           1.0, (.20, .20, .20),   .3,  1.0, .3,  (.15, .8)),
 ('bark_pine',    'S', 'pine_bark',              1.6, (.17, .115, .078), .8,  .9,  .4,  (0, 1)),
 ('bark_grey',    'S', 'bark_brown_02',          1.0, (.17, .145, .11),  .4,  .9,  .5,  (0, 1)),
]
NRM = {'plaster_a': .045, 'plaster_b': .15, 'plaster_c': .07, 'plaster_streak': .07, 'paving_flag': .13, 'road': .12, 'earth_far': .09, 'wood_brown': .1, 'marble_white': .02, 'marble_cream': .025, 'marble_pink': .015, 'marble_green': .015, 'metal': .02}
SIZES = {'H': {'cine': 4096, 't2048': 2048, 't1024': 1024, 't512': 512}, 'S': {'cine': 2048, 't1024': 1024, 't512': 512}}
Q = {4096: (80, 72), 2048: (76, 66), 1024: (76, 66), 512: (78, 70)}
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - .055)
def load(f, n, mode):
    im = Image.open(f)
    if im.mode.startswith('I'): im = Image.fromarray((np.asarray(im).astype('f4') / 65535 * 255).astype('u1'))
    im = im.convert(mode)
    if im.size != (n, n): im = im.resize((n, n), Image.LANCZOS)
    return np.asarray(im, 'f4') / 255
def path(src, m):
    if src.startswith('acg:'):
        n = src[4:]; k = {'diff': 'Color', 'nor_gl': 'NormalGL', 'rough': 'Roughness', 'disp': 'Displacement'}[m]; return f'{A}/{n}/{n}_2K-JPG_{k}.jpg'
    for r in ('4k', '2k', '1k'):
        f = f'{P}/{src}_{m}_{r}.jpg'
        if os.path.exists(f): return f
    raise FileNotFoundError(src + m)
man_f = OUT + '/surfaces.json'; man = json.load(open(man_f)) if os.path.exists(man_f) else {}
order = []
for name, cls, src, width, tgt, sat, con, flat, rgh in L:
    order.append(name)
    if only and name not in only: continue
    full = 4096 if cls == 'H' else 2048
    c = lin(load(path(src, 'diff'), full, 'RGB')); src_mean = c.reshape(-1, 3).mean(0)
    lum = c @ np.array([.2126, .7152, .0722], 'f4')
    low = gaussian_filter(lum, full * .09, mode='wrap'); c = c / (1 + flat * (low / lum.mean() - 1))[..., None]
    c = c / c.reshape(-1, 3).mean(0); g = c.mean(-1, keepdims=True); c = g + (c - g) * sat; c = np.maximum(c, .02) ** con
    c = c / c.reshape(-1, 3).mean(0) * np.array(tgt, 'f4'); over = float((c > 1).mean()); c = np.clip(c, 0, 1)
    nrm = load(path(src, 'nor_gl'), full, 'RGB')[..., :2]; r = np.clip(load(path(src, 'rough'), full, 'L') * rgh[1] + rgh[0], .05, 1); h = load(path(src, 'disp'), full, 'L')
    lo, hi = np.percentile(h[::8, ::8], [.5, 99.5]); h = np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)
    nrm = nrm * 2 - 1; nrm = nrm - nrm.reshape(-1, 2).mean(0)                       # some scans lie at a slant: take the tilt out, or turned copies light up differently
    want = NRM.get(name, 0); have = float(nrm.std())
    if have < want:                                                                # too flat a map: add slopes from the height and the tone of the photograph
        hh = gaussian_filter(h + .25 * (c.mean(-1) / c.mean() - 1), 1.2 * full / 2048, mode='wrap'); gx = -(np.roll(hh, -1, 1) - np.roll(hh, 1, 1)); gy = np.roll(hh, -1, 0) - np.roll(hh, 1, 0)
        e = np.stack([gx, gy], -1); e = np.clip(e / max(e.std(), 1e-6), -4, 4); nrm = nrm + e * np.sqrt(max(want ** 2 - have ** 2, 0))
    nrm = np.clip(nrm, -.95, .95) * .5 + .5
    ci = Image.fromarray((srgb(c) * 255 + .5).astype('u1')); chan = [Image.fromarray((x * 255 + .5).astype('u1')) for x in (nrm[..., 0], nrm[..., 1], r, h)]
    tot = {}
    for folder, n in SIZES[cls].items():
        d = f'{OUT}/{folder}'; os.makedirs(d, exist_ok=True); q = Q[n]
        (ci if n == full else ci.resize((n, n), Image.LANCZOS)).save(f'{d}/{name}.webp', quality=q[0], method=5)
        m = n // 2; S = Image.new('L', (n, n))
        for i, x in enumerate(chan): S.paste(x.resize((m, m), Image.BOX if full // m <= 2 else Image.LANCZOS), (i % 2 * m, i // 2 * m))
        S.save(f'{d}/{name}_d.webp', quality=q[1], method=5)
        tot[folder] = os.path.getsize(f'{d}/{name}.webp') + os.path.getsize(f'{d}/{name}_d.webp')
    man[name] = {'cls': cls, 'size': width, 'mean': [round(float(x), 4) for x in tgt], 'rough': round(float(r.mean()), 3), 'height': round(float(h.mean()), 3), 'source': src}
    print(name, 'source mean', src_mean.round(3), 'clipped', round(over, 4), {k: v // 1024 for k, v in tot.items()}, flush=True)
man = {k: man[k] for k in order if k in man}; json.dump(man, open(man_f, 'w'), indent=1)
js = OUT + '/../../src/world/materials/table.js'
h = [n for n, c, *_ in L if c == 'H']; s = [n for n, c, *_ in L if c == 'S']
rows = [dict(man.get(n) or {'size': w, 'mean': list(t), 'rough': .8, 'height': .5, 'cls': c, 'source': src}) for n, c, src, w, t, *_ in L]
with open(js, 'w') as f:
    f.write('// written by tools/art/build_tex.py: size = width in metres, mean = albedo (linear), id = layer (hero 0.., small 16..)\n')
    f.write('export const H_LAYERS = %s;\nexport const S_LAYERS = %s;\nexport const TABLE = {\n' % (json.dumps(h), json.dumps(s)))
    for (n, c, *_), r in zip(L, rows): f.write('  %s: %s,\n' % (n, json.dumps({'id': h.index(n) if c == 'H' else 16 + s.index(n), **{k: r[k] for k in ('size', 'mean', 'rough', 'height', 'source')}})))
    f.write('};\n')
