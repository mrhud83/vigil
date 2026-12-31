"""python3 tools/florence/make.py <name|all> [near] [far] [cine]  : builds landmark GLBs and data/florence/landmarks/index.json"""
from lib import *
import importlib,time
import registry
MAN=OUT+'/index.json'
def make(name,lods):
    r=registry.R[name]; man=json.load(open(MAN)) if os.path.exists(MAN) else {}
    e=man.get(name,{}); x,n=r['at']; e.update(origin=[round(x,3),r.get('y',50.0),round(-n,3)],replaces=r.get('replaces',[]),clear=r.get('clear',[]),radius=r.get('radius',60),near=r.get('near',500),hero=bool(r.get('hero')),samples=r.get('samples',[])); e.setdefault('files',{}); e.setdefault('tris',{}); e.setdefault('bytes',{})
    if r.get('water'): e['water']=True
    for l in lods:
        if l=='cine' and not r.get('hero'): continue
        t0=time.time(); lod={'near':0,'far':1,'cine':-1}[l]; m=Mesh(lod); m.bk=r.get('bk',1.6); mod=importlib.import_module(r['mod'])
        with m.push(RY(np.radians(r.get('rot',0)))): getattr(mod,r.get('fn','build'))(m)
        D=merged(m); 
        for k in D: D[k]=subdivide(D[k],{0:r.get('sub',3.4),1:14,-1:r.get('csub',1.3)}[lod])
        bake(D,{0:40,1:32,-1:56}[lod],ground=r.get('ground',0.0)); weather(D,1.0)
        import lib; lib.TIGHT.update(dict(p=15,n=8,c=4) if lod>=0 else dict(p=16,n=10,c=1))
        sub='cine/' if l=='cine' else ''; fn=f'{sub}{name}{"" if l!="far" else "_far"}.glb'; os.makedirs(OUT+'/'+sub,exist_ok=True)
        nt=write_glb(OUT+'/'+fn,[(name,D)],dict(origin=e['origin'],replaces=e['replaces'],lod=lod)); b=os.path.getsize(OUT+'/'+fn)
        e['files'][l]=fn; e['tris'][l]=nt; e['bytes'][l]=b; P=np.vstack([a[0] for a in D.values()]); e['box']=[[round(float(v),1) for v in P.min(0)],[round(float(v),1) for v in P.max(0)]]
        print(f'{name:18s} {l:5s} {nt:9d} tris {b/1e6:6.2f} MB  {time.time()-t0:5.1f}s  top {P[:,1].max():.1f}',flush=True)
    man=json.load(open(MAN)) if os.path.exists(MAN) else {}
    man[name]=e; json.dump(man,open(MAN+'.tmp','w'),indent=0,default=float); os.replace(MAN+'.tmp',MAN)
if __name__=='__main__':
    names=[a for a in sys.argv[1:] if a not in('near','far','cine')]; lods=[a for a in sys.argv[1:] if a in('near','far','cine')] or ['near','far']
    if names in(['all'],[]): names=list(registry.R)
    for n in names: make(n,lods)
