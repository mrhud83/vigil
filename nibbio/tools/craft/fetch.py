# python3 -I fetch.py <outdir> <res> <maps,comma> <asset>...   Poly Haven CC0 downloads for the machine (dl.polyhaven.org)
import sys,json,os,time,urllib.request as U
out,res,maps,assets=sys.argv[1],sys.argv[2],sys.argv[3].split(','),sys.argv[4:]
os.makedirs(out,exist_ok=True)
def get(u):
    return U.urlopen(U.Request(u,headers={'User-Agent':'FlightSimResearch/1.0'}),timeout=90).read()
for a in assets:
    try: f=json.loads(get('https://api.polyhaven.com/files/'+a))
    except Exception as e: print(a,'FAIL',e);continue
    for m in maps:
        k=[x for x in f if x.lower()==m.lower()]
        if not k: print(a,'no',m,list(f));continue
        r=f[k[0]].get(res) or f[k[0]].get('4k') or f[k[0]].get('2k')
        e=r.get('jpg') or r.get('png'); p=f"{out}/{a}_{m}.{e['url'].split('.')[-1]}"
        if os.path.exists(p): continue
        try: open(p,'wb').write(get(e['url']))
        except Exception as x: print(a,m,'FAIL',x)
    time.sleep(.2)
