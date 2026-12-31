"""Sample source elevation rasters at local x,z. tin(): TINITALY 1.1 (10 m ground), glo(): Copernicus GLO-30 (30 m surface, geoid EGM2008)."""
import glob, os, sys
import numpy as np, rasterio
from pyproj import Transformer
from rasterio.merge import merge
from scipy.ndimage import map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proj import Proj
D = '/home/user/data/geo'; _c = {}


def _load(kind):
    if kind not in _c:
        fs = sorted(glob.glob(D + ('/tiles_tin/*.tif' if kind == 'tin' else '/glo30/*.tif')))
        ds = [rasterio.open(f) for f in fs]
        if kind == 'tin': a, t = merge(ds, bounds=(645000, 4815000, 720000, 4885000)); crs = 32632
        else: a, t = merge(ds, bounds=(10.8, 43.45, 11.72, 44.1)); crs = 4326
        a = a[0].astype(np.float32); a[a < -500] = np.nan
        _c[kind] = (a, t, Transformer.from_crs(4326, crs, always_xy=True))
    return _c[kind]


def sample(city, x, z, kind='tin', order=1):
    a, t, T = _load(kind); lon, lat = Proj(city).inv(np.asarray(x, float), np.asarray(z, float))
    e, n = T.transform(lon, lat); c = (e - t.c) / t.a - .5; r = (n - t.f) / t.e - .5
    sh = np.shape(r); v = map_coordinates(np.nan_to_num(a, nan=0), [np.atleast_1d(r), np.atleast_1d(c)], order=order, mode='nearest')
    return v.reshape(sh)
