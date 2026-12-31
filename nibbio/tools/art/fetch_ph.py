#!/usr/bin/env python3
"""Fetch Poly Haven (CC0) maps. usage: python3 -I fetch_ph.py OUTDIR RES map1,map2 asset [asset...]   maps: diff nor_gl rough disp ao"""
import sys, json, os, time, urllib.request
out, res, maps = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
KEY = {'diff': ['Diffuse', 'diff'], 'nor_gl': ['nor_gl'], 'rough': ['Rough'], 'disp': ['Displacement'], 'ao': ['AO'], 'arm': ['arm'], 'spec': ['Specular']}
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'FlightSimResearch/1.0'}), timeout=90).read()
        except Exception as e: err = e; time.sleep(2 ** i)
    raise err
for a in sys.argv[4:]:
    todo = [m for m in maps if not os.path.exists(f'{out}/{a}_{m}_{res}.jpg')]
    if not todo: continue
    try: f = json.loads(get('https://api.polyhaven.com/files/' + a))
    except Exception as e: print('FAIL', a, e); continue
    for m in todo:
        k = next((k for k in KEY[m] if k in f), None)
        if not k: print('missing', a, m); continue
        r = f[k].get(res) or f[k][sorted(f[k], key=lambda x: abs(int(x[:-1]) - int(res[:-1])))[0]]
        open(f'{out}/{a}_{m}_{res}.jpg', 'wb').write(get(r['jpg']['url']))
print('done')
