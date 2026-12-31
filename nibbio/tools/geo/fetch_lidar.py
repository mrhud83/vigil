"""Request tiles from the public PST LiDAR download service (MASE, CC BY 4.0), the same anonymous call the web cart makes.
usage: python3 fetch_lidar.py <layer> <gridfile.geojson> <tavola,...>   layer: dtm_1x1 dsm_first_1x1 dsm_last_1x1 (or _2x2)"""
import sys, json, subprocess
API = 'https://sim.mase.gov.it/core/api/esri/api/v1/downloads'
layer, grid, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
P = {f['properties']['tavola']: f['properties'] for f in json.load(open(grid))['features']}
tiles = [dict(fid=str(P[n]['fid']), tavola=n, regione=P[n].get('regione') or '', contratto=(P[n].get('contratto') or '')) for n in names]
body = dict(canale='PST2', prodotto='LIDAR_2014', layer=layer, tileList=tiles, metadataList=[])
r = subprocess.run(['curl', '-s', '-m', '120', '-X', 'POST', '-H', 'Content-Type: application/json', '--data', json.dumps(body), API], capture_output=True, text=True)
print(r.stdout[:3000], r.stderr[:300])
