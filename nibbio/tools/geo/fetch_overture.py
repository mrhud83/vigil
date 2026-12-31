"""Download Overture Maps themes for a city box to /home/user/data/geo/overture/<city>_<type>.parquet.
usage: python3 fetch_overture.py florence"""
import sys, time, os
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq
sys.path.insert(0, os.path.dirname(__file__))
from proj import CITIES
OUT = '/home/user/data/geo/overture'; REL = '2026-12-16.0'
city = sys.argv[1]; w, s, e, n = CITIES[city]['core']
near = (w - .06, s - .035, e + .08, n + .05); far = (w - .22, s - .15, e + .22, n + .17)
JOBS = [('buildings', 'building', near), ('buildings', 'building_part', near), ('transportation', 'segment', near), ('base', 'water', far),
        ('base', 'land_use', near), ('base', 'land', near), ('base', 'land_cover', far), ('base', 'infrastructure', near), ('places', 'place', (w, s, e, n))]
f3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
for th, ty, (a, b, c, d) in JOBS:
    if len(sys.argv) > 2 and ty not in sys.argv[2:]: continue
    p = f'{OUT}/{city}_{ty}.parquet'
    if os.path.exists(p): continue
    t = time.time()
    D = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={th}/type={ty}/', filesystem=f3, format='parquet')
    F = (pc.field('bbox', 'xmax') > a) & (pc.field('bbox', 'xmin') < c) & (pc.field('bbox', 'ymax') > b) & (pc.field('bbox', 'ymin') < d)
    T = D.to_table(filter=F); pq.write_table(T, p)
    print(ty, T.num_rows, 'rows', round(time.time() - t), 's', os.path.getsize(p) // 1024, 'KB', flush=True)
