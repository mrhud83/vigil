"""Where the people, stalls, cloth, carts, boats and birds stand on 14 April 1505. Positions are chosen by rule and checked against the plan's footprints and mine.
writes data/florence/landmarks/life.json: {kind: [[x, z, rot, scale, r, g, b, y?], ...]}  y present = height above the river pool (41.8) or absolute when 'abs'"""
import pickle,json,numpy as np,shapely,sys
from shapely.geometry import *
from shapely.ops import unary_union
sys.path.insert(0,'/home/user/data/florence')
from hgt import H
OUT='/home/user/vigil/nibbio/data/florence/landmarks/'
P=pickle.load(open('/home/user/data/geo/work/florence_plan.pkl','rb')); MAN=json.load(open(OUT+'index.json'))
rep={r for e in MAN.values() for r in e['replaces']}
solid=[p['g'] for p in P['plots'] if p.get('id') not in rep]
ov=lambda e,pts: Polygon([(x,-n) for x,n in pts])
import registry
mine=[ov(0,[(-40,20),(105,30),(165,0),(100,-45),(-40,-22)]),box(-33,20,-16,36),Point(-76.3,-5.3).buffer(17),Polygon([(-24,392),(-30,445),(60,470),(66,405)]),box(-58,418,-32,452),
  Polygon([(500,465),(512,520),(620,590),(660,520),(560,460)]),Polygon([(-556,-123),(-516,-123),(-505,-230),(-566,-230)]),Polygon([(703,1503),(722,1485),(770,1535),(745,1560)]),box(725,1280,772,1325)]
S=shapely.STRtree(solid+mine); river=P['river']
def free(x,z,r=.6):
    q=Point(x,z).buffer(r); return not len(S.query(q,predicate='intersects')) and not river.intersects(q)
rng=np.random.default_rng(1505); L={}
def put(k,x,z,rot=0,s=1,c=(1,1,1),y=None): L.setdefault(k,[]).append([round(float(x),2),round(float(z),2),round(float(rot),3),round(float(s),3),*[round(float(v),3) for v in c]]+([round(float(y),2)] if y is not None else []))
WOOL=[(.62,.10,.07),(.55,.16,.11),(.10,.15,.34),(.13,.21,.42),(.62,.48,.13),(.78,.72,.6),(.80,.75,.66),(.22,.30,.12),(.30,.10,.18)]
DRESS=[(.50,.10,.07),(.42,.08,.06),(.10,.10,.11),(.12,.11,.12),(.10,.14,.27),(.17,.24,.13),(.42,.30,.17),(.55,.46,.33),(.33,.20,.13),(.62,.55,.44),(.27,.10,.14),(.45,.24,.09)]
W=dict(p_tunic=22,p_tunic2=20,p_gown=16,p_woman=16,p_basket=8,p_friar=5,p_porter=7,p_worker=4)
K=list(W); w=np.array(list(W.values()),float); w/=w.sum()
def one(x,z,rot,k=None,y=None):
    k=k or K[rng.choice(len(K),p=w)]; c=np.array(DRESS[rng.integers(len(DRESS))])*rng.uniform(.75,1.2)*1.12
    if k=='p_friar': c=np.array([(.33,.24,.16),(.72,.69,.62)][rng.integers(2)])*1.2
    put(k,x,z,rot,rng.uniform(.93,1.05),np.clip(c,0,2),y)
def crowd(area,n,lone=.35):
    x0,z0,x1,z1=area.bounds; k=0; t=0
    while k<n and t<n*60:
        t+=1; x,z=rng.uniform(x0,x1),rng.uniform(z0,z1)
        if not area.contains(Point(x,z)) or not free(x,z,1.0): continue
        if rng.random()<lone: one(x,z,rng.uniform(0,6.28)); k+=1
        else:
            m=rng.integers(2,6); r=.45+.16*m
            for i in range(m): 
                a=i*6.283/m+rng.normal(0,.15); xx,zz=x+r*np.sin(a),z+r*np.cos(a)
                if free(xx,zz,.3): one(xx,zz,a+np.pi+rng.normal(0,.25)); k+=1
sq=dict(signoria=(Polygon([(-85,345),(20,352),(40,385),(-24,392),(-30,418),(-60,418),(-90,400)]),130),duomo_w=(box(-135,-45,-42,50),75),duomo_s=(box(-40,38,100,62),45),duomo_n=(box(-40,-62,110,-34),22),mercato=(P['areas']['mercato'],115),croce=(Polygon([(330,395),(495,440),(480,500),(330,440)]),70),
  smn=(box(-590,-112,-480,-10),45),pv_n=(box(-215,488,-185,515),18),annunziata=(box(360,-400,440,-330),28),marco=(box(210,-590,280,-530),18),lorenzo=(box(-190,-190,-120,-110),25),spirito=(box(-580,600,-530,690),18),carmine=(box(-960,560,-900,620),10))
for k,(a,n) in sq.items(): crowd(a,n)
# streets: people walk along the lines of the old streets
for n,g in P['lined'].items():
    for ln in ([g] if g.geom_type=='LineString' else g.geoms if hasattr(g,'geoms') else []):
        for d in np.arange(8,ln.length,34):
            if rng.random()<.42:
                p=ln.interpolate(d); q=ln.interpolate(min(d+1,ln.length)); a=np.arctan2(q.x-p.x,q.y-p.y)+(np.pi if rng.random()<.5 else 0); x,z=p.x+rng.uniform(-1.6,1.6),p.y+rng.uniform(-1.6,1.6)
                if free(x,z,.35): one(x,z,a)
for ln in (LineString([(-126,45),(-125,320)]),LineString([(-310,180),(-55,177)]),LineString([(-126,60),(-60,58)])):
    for d in np.arange(3,ln.length,7):
        p=ln.interpolate(d); x,z=p.x+rng.uniform(-1.5,1.5),p.y+rng.uniform(-1.5,1.5)
        if free(x,z,.35): one(x,z,rng.uniform(0,6.28))
# Ponte Vecchio: along the deck; y above the pool from the same curve as bridges.py
a=np.array([-210,519.5]); b=np.array([-250.5,613]); BL=np.hypot(*(b-a)); u=(b-a)/BL; nrm=np.array([u[1],-u[0]])
deck=lambda x: 8.35+1.75*np.sin(np.pi*x/BL)+.9*x/BL
for i in range(74):
    x=rng.uniform(4,BL-4); o=rng.uniform(-3.0,3.0) if abs(x-BL/2)>8 else rng.uniform(-7.5,7.5); p=a+u*x+nrm*o; one(p[0],p[1],np.arctan2(u[0],u[1])+(np.pi if rng.random()<.5 else 0)+rng.normal(0,.3),None if rng.random()<.85 else 'p_porter',deck(x))
for x,s in((BL/2-3,1),(BL/2+1,1),(BL/2+3.6,-1),(BL/2-5,-1)): p=a+u*x+nrm*s*7.9; put('p_sit',p[0],p[1],np.arctan2(*(-nrm*s)),1,np.array(DRESS[int(x)%12])*1.12,deck(x)+.0)
p=a+u*30; put('mule',*p,np.arctan2(*u),1,(1,1,1),deck(30)); p=a+u*71+nrm*1.6; put('cart',*p,np.arctan2(*-u),.9,(1,1,1),deck(71))
# markets
def stalls(area,n,rot,kinds=('stall','stall_big')):
    t=0;k=0; pl=[]
    while k<n and t<n*80:
        t+=1; x0,z0,x1,z1=area.bounds; x,z=rng.uniform(x0,x1),rng.uniform(z0,z1); 
        if not area.contains(Point(x,z).buffer(2)) or not free(x,z,2.2) or any(np.hypot(x-p[0],z-p[1])<4.6 for p in pl): continue
        r=rot+rng.integers(4)*np.pi/2+rng.normal(0,.08); pl.append((x,z)); c=np.array([(.80,.75,.64),(.76,.70,.56),(.70,.60,.42),(.62,.34,.22),(.55,.56,.60)][rng.choice(5,p=[.35,.27,.2,.1,.08])])*1.35; put(kinds[rng.integers(len(kinds))],x,z,r,rng.uniform(.95,1.08),c); k+=1
        put('p_sit' if rng.random()<.5 else 'p_woman',x-1.5*np.sin(r),z-1.5*np.cos(r),r,1,np.clip(np.array(DRESS[rng.integers(12)])*1.12,0,2))
    return pl
me=P['areas']['mercato'].buffer(-1.5).difference(box(-172,135,-148,154)); stalls(me,34,.03); put('beccherie',-160,144.5,.035); put('dovizia',-139,126,.4); put('well',-181,165,.2)
stalls(box(-110,395,-62,440),5,.1); stalls(box(-118,36,-60,58),5,0); stalls(box(-190,-190,-125,-110),7,.3); stalls(box(-560,-60,-500,-20),4,0)
for x,z,r in((-135,160,1.2),(-184,122,.3),(-150,168,2)): put('barrels',x,z,r) if free(x,z,.6) else None
for x,z,r in((-182,128,1.6),(300,470,.4),(-640,300,1.0),(180,650,.2)): put('wood',x,z,r)
for x,z,r in((-70,370,2.2),(-120,-30,.8),(-142,172,1.6),(420,440,2.0),(-540,-40,.2),(-1255,275,1.7),(1170,262,-1.6),(470,-1150,.2)): put('cart',x,z,r) if free(x,z,1.6) else print('cart blocked',x,z)
for x,z,r in((-50,365,1),(-128,150,2),(-575,-70,.4),(380,430,1.2),(-1140,1340,.1)): put('mule',x,z,r) if free(x,z,1.2) else print('mule blocked',x,z)
# cloth works. The great shed of the Arte della Lana stood by the river between Ponte alle Grazie and the Castle of Altafronte (Piazza d'Arno); others at Uguccione, the Angel, by San Frediano: sites after the names in the sources, exact plots estimated
def shed(x,z):
    best=None
    for dx in range(-90,91,6):
        for dz in range(-70,71,6):
            for r in np.arange(0,np.pi,np.pi/12):
                q=shapely.affinity.translate(shapely.affinity.rotate(box(-19,-7.5,19,7.5),-np.degrees(r),origin=(0,0)),x+dx,z+dz)
                if river.intersects(q) or len(S.query(q,predicate='intersects')): continue
                d=np.hypot(dx,dz)
                if best is None or d<best[0]: best=(d,x+dx,z+dz,r)
    if best: put('tiratoio',best[1],best[2],best[3]); print('shed',best); mine.append(None)
    else: print('no plot for a shed near',x,z)
for x,z in((165,680),(-820,215),(-560,335),(520,-300),(-1050,420)): shed(x,z)
ring=P['ring']; gard=[]; t=0
while len(gard)<26 and t<60000:     # tenter grounds on the open land inside the walls, by the river and the mill stream, in rows
    t+=1; x,z=rng.uniform(-1300,1150),rng.uniform(-1000,1250)
    if river.distance(Point(x,z))>420 and rng.random()<.8: continue
    if not ring.buffer(-40).contains(Point(x,z)) or not free(x,z,15) or any(np.hypot(x-g[0],z-g[1])<60 for g in gard) or P['core'].contains(Point(x,z)): continue
    r=rng.uniform(0,np.pi); h=[H(x+15*np.cos(k),-(z+15*np.sin(k))) for k in(0,1.5,3,4.6)]
    if max(h)-min(h)>2.5: continue
    gard.append((x,z)); 
    for i in range(rng.integers(3,6)): put('tenter',x+(i-2)*3.2*np.sin(r),z+(i-2)*3.2*np.cos(r),r,1,np.array(WOOL[rng.choice(9)])*1.35)
    one(x+4*np.cos(r),z+5,r,'p_worker')
# cloth and washing across the lanes: at house walls that face a lane, 7 to 11 m up
lanes=list(P['lined'].values())+[LineString(l[0]) if not hasattr(l,'geom_type') else l for l in P['lanes']]
nw=0
for g in lanes:
    for ln in ([g] if g.geom_type=='LineString' else [q for q in getattr(g,'geoms',[]) if q.geom_type=='LineString']):
        for d in np.arange(6,ln.length-3,15):
            if rng.random()>.24: continue
            p=ln.interpolate(d); q=ln.interpolate(d+1); a=np.arctan2(q.x-p.x,q.y-p.y); v=np.array([np.cos(a),-np.sin(a)]); s=1 if rng.random()<.5 else -1
            for k in np.arange(.8,9,.2):
                c=np.array([p.x,p.y])+v*s*k
                if len(S.query(Point(c),predicate='intersects')):
                    c-=v*s*.25; rot=np.arctan2(-v[0]*s,-v[1]*s); h=rng.uniform(6.0,9.0)
                    if rng.random()<.62: [put('hang',c[0]+np.sin(a)*j*1.1,c[1]+np.cos(a)*j*1.1,rot,1,np.array(WOOL[rng.choice(9)])*1.35,h) for j in range(rng.integers(1,4))]
                    elif k<4.2: put('washline',p.x+v[0]*s*(k-3),p.y+v[1]*s*(k-3),np.arctan2(-v[1],v[0]),1,(1,1,1),h)
                    elif k<9: put("shrine",c[0]+v[0]*s*.2,c[1]+v[1]*s*.2,rot,1,(1,1,1),0)
                    nw+=1; break
# river: pools at 45.0 / 41.8 / 38.0
def rv(x): 
    c=river.intersection(LineString([(x,-2000),(x,2000)])); g=c if c.geom_type=='LineString' else max(c.geoms,key=lambda q:q.length); z=[p[1] for p in g.coords]; return min(z),max(z)
for x,f,k in((-420,.3,'boat'),(-560,.7,'boat_sand'),(-150,.25,'boat'),(-60,.6,'boat_sand'),(120,.4,'boat'),(300,.7,'boat_sand'),(430,.35,'boat'),(-330,.82,'boat'),(-800,.4,'boat_sand'),(60,.86,'boat'),(690,.5,'boat')):
    a_,b_=rv(x); z=a_+f*(b_-a_); r=np.arctan2(1,-.35)+rng.normal(0,.25)-np.pi/2; put(k,x,z,r,1,(1,1,1),.0); one(x+2.6*np.cos(r),z-2.6*np.sin(r),rng.uniform(0,6),'p_worker',.38); (one(x-1.8*np.cos(r),z+1.8*np.sin(r),rng.uniform(0,6),'p_tunic',.38) if rng.random()<.6 else None)
# building sites: Palazzo Strozzi (upper wall and cornice), Santo Spirito bell tower and sacristy (Cronaca), the masons at the cathedral
def against(name,ang,off=0,gap=.15):      # a point on the footprint's wall seen from its centre in direction ang (0 = south), with the outward turn
    g=[p['g'] for p in P['plots'] if (p['name'] or '')==name][0]; c=g.centroid; e=g.exterior; best=None
    for a_,b_ in zip(e.coords[:-1],e.coords[1:]):
        a_,b_=np.array(a_),np.array(b_); d=b_-a_; l=np.hypot(*d); 
        if l<6: continue
        n=np.array([d[1],-d[0]])/l; m=(a_+b_)/2; n=n if not g.contains(Point(m+n*.5)) else -n; s=n@np.array([np.sin(ang),np.cos(ang)])*l
        if best is None or s>best[0]: best=(s,m+d/l*off+n*gap,np.arctan2(*n))
    return best[1],best[2]
for nm,ang,offs,cr in(('Palazzo Strozzi',np.pi/2,(-9.5,0,9.5),16),('Basilica di Santa Maria del Santo Spirito',-np.pi/2,(-5,4.6),11)):
    for o in offs: p,r=against(nm,ang,o); put('scaffold',*p,r)
    p,r=against(nm,ang,cr,5.5); put('crane',*p,r+.5); print(nm,p,r)
# birds circle a point: [x, z, radius, height, phase, speed...]
B=dict(pigeon=[[-60,380,26,30,46],[-76,5,30,24,40],[-160,145,24,20,34],[440,450,28,26,26],[-535,-70,26,24,26]],swift=[[10,0,75,95,40],[-24,28,30,70,22],[10,420,45,75,30],[-225,565,60,22,34],[540,520,55,45,24],[714,1510,45,30,16]])
L={k:sorted(v) for k,v in L.items()}; json.dump(dict(inst=L,birds=B,smoke=[]),open(OUT+'life.json','w'),separators=(',',':')); print({k:len(v) for k,v in L.items()}, 'people',sum(len(v) for k,v in L.items() if k.startswith('p_')))
