"""Shared loaders: Overture parquet -> shapely in city metres (x east, z south)."""
import os, sys
import numpy as np, shapely, pyarrow.parquet as pq
from shapely import transform, from_wkb
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proj import Proj
OV = '/home/user/data/geo/overture'


def load(city, kind):
    P = Proj(city); T = pq.read_table(f'{OV}/{city}_{kind}.parquet')
    g = from_wkb(np.array(T['geometry'].to_pylist(), dtype=object))
    g = transform(g, lambda a: np.column_stack(P.fwd(a[:, 0], a[:, 1])))
    rows = T.drop(['geometry']).to_pylist()
    for r, q in zip(rows, g):
        r['g'] = q; n = r.get('names'); r['name'] = (n or {}).get('primary') if n else None
    return rows


def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [p for q in g.geoms for p in polys(q)]
    return []
