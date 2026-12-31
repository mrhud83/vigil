"""shared building parts: rusticated stone, palace fronts, tower houses, ordinary houses of about 1500"""
from lib import *
PF,ST,GD='stone_pietraforte','stone_serena','glass_dark'
PLA=['wall_plaster_ochre','wall_plaster_cream','wall_plaster_grey','wall_plaster_white','wall_plaster_ochre','wall_plaster_cream']
def blocks(m,mat,outline,ops=(),ch=(.38,.58),bl=(.6,1.5),proud=(.03,.09),bevel=.035,seed=0,tint=None,joint=.02,z=0,fine=False):
    """squared masonry with real raised, bevelled blocks over the wall plane. openings: polygons that stay free"""
    if not m.near: return
    rng=np.random.default_rng(seed); x0,y0,x1,y1=outline.bounds; k=1.0 if m.cine or fine else getattr(m,'bk',1.5); y=y0; full=shapely.box(x0,y0,x1,y1).equals(outline)
    U=unary_union([o.buffer(.01) for o in ops]) if ops else None; pu=shapely.prepared.prep(U) if ops else None; po=shapely.prepared.prep(outline); B=[]
    while y<y1-.1:
        h=min(rng.uniform(*ch)*k,y1-y); x=x0-rng.uniform(0,bl[1]*.5)
        while x<x1:
            L=rng.uniform(*bl)*k; a=max(x,x0)+joint/2; b=min(x+L,x1)-joint/2; x+=L
            if b-a<.12: continue
            q=(a,y+joint/2,b,y+h-joint/2)
            if pu or not full:
                g=sbox(*q)
                if (pu and pu.intersects(g)) or (not full and not po.contains(g)):
                    g=g.intersection(outline); g=g.difference(U) if U is not None else g; d=rng.uniform(*proud); 
                    for s in (g.geoms if hasattr(g,'geoms') else [g]):
                        if s.geom_type=='Polygon' and s.area>.03: m.extrude(mat,s,z,z+d*.7,tint=(np.ones(3) if tint is None else tint)*rng.uniform(.86,1.1),smooth=False)
                    continue
            B.append((*q,rng.uniform(*proud),rng.uniform(.84,1.12)))
        y+=h
    if not B: return
    B=np.array(B); n=len(B); a,c,b,d,p,t=B.T; bv=np.minimum(bevel,.3*np.minimum(b-a,d-c)); Z=np.full(n,float(z)); f=z+p
    V=np.stack([np.c_[a,c,Z],np.c_[b,c,Z],np.c_[b,d,Z],np.c_[a,d,Z],np.c_[a+bv,c+bv,f],np.c_[b-bv,c+bv,f],np.c_[b-bv,d-bv,f],np.c_[a+bv,d-bv,f]],1).reshape(-1,3)
    if m.cine:   # hand-dressed face: the four front corners are not quite in one plane, and a middle vertex swells
        pass
    F=np.array([[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]]); FF=(F[None]+8*np.arange(n)[:,None,None]).reshape(-1,3)
    tt=np.repeat(t,8)[:,None]*(np.ones(3) if tint is None else np.asarray(tint)*np.ones(3))
    # one shared set of corners per stone with normals leaning out: rounded, worn edges at a third of the vertices
    sx=np.array([-1,1,1,-1.]); sy=np.array([-1,-1,1,1.]); N8=np.r_[np.c_[sx,sy,np.full(4,.75)],np.c_[sx*.22,sy*.22,np.ones(4)]]; N8/=np.linalg.norm(N8,axis=1)[:,None]; m.add(mat,V,FF,N=np.tile(N8,(n,1)),UV=V[:,:2],tint=tt)
def voussoirs(m,mat,g,n=11,w=.55,proud=.09,z=0,tint=None,seed=0,keyed=False):
    """ring of wedge stones round the arched top of an opening"""
    if not m.near: return
    x0,y0,x1,y1=g.bounds; cx=(x0+x1)/2; r=(x1-x0)/2; cy=y1-r; rng=np.random.default_rng(seed)
    for i in range(n):
        a,b=pi*i/n+.008,pi*(i+1)/n-.008; R=r+w*(1.0 if not keyed else 1.0+.25*np.sin((a+b)/2)); m.extrude(mat,Polygon([(cx+r*np.cos(a),cy+r*np.sin(a)),(cx+R*np.cos(a),cy+R*np.sin(a)),(cx+R*np.cos(b),cy+R*np.sin(b)),(cx+r*np.cos(b),cy+r*np.sin(b))]),z,z+proud*rng.uniform(.8,1.2),tint=rng.uniform(.88,1.1)*(np.ones(3) if tint is None else np.asarray(tint)),smooth=False)
def shutters(m,x,y,w,h,z,open_=.0,rng=None,mat='wood_dark'):
    """solid board shutters, partly open"""
    if not m.near: return
    for s in(-1,1):
        with m.push(T(x+s*w/2,y,z),RY(-s*open_)):
            a,b=sorted((0,-s*w/2)); n=3
            for i in range(n): m.box(mat,a+(b-a)*i/n+.006,.02,-.02,a+(b-a)*(i+1)/n-.006,h-.02,.02,tint=.8+.3*((i*7+int(x*13))%5)/5)
            for q in(.18,.8): m.box(mat,a+.03,h*q,.02,b-.03,h*q+.09,.045,tint=.7)
def small_window(m,x,y,w,h,style,rng,ops,stone=ST,z=0):
    """returns after adding the opening to ops; style rect|arch"""
    g=rect(x,y,w,h) if style=='rect' else round_arch(x,y,w,h,8); ops.append(dict(g=g,depth=.28,frame=(stone,.16,.05) if m.near else None))
    if m.near:
        m.box(stone,x-w/2-.2,y-.14,0,x+w/2+.2,y,.16)
        r=rng.random()
        if r<.55 and style=='rect': shutters(m,x,y,w,h,.02 if r<.35 else -.12,rng.choice([0,.0,1.9,2.4,2.8]) if r<.35 else 0,rng)
        elif r<.8 and style=='rect':   # oiled linen on a frame
            m.box('cloth_awning',x-w/2+.05,y+.04,-.2,x+w/2-.05,y+h-.04,-.18,tint=(.78,.68,.46)); m.box('wood_dark',x-.025,y,-.18,x+.025,y+h,-.15); m.box('wood_dark',x-w/2,y+h*.55,-.18,x+w/2,y+h*.55+.05,-.15)
def house(m,W,D,H,seed,front='z',floors=None,jetty=None,mat=None,shop=None,roof='gable',back=True,blind=(),loggia=False):
    """ordinary house, x 0..W, front on z=0 facing +z, depth D behind. party walls closed"""
    rng=np.random.default_rng(seed); fl=floors or max(2,int(round(H/3.7))); mat=mat or PLA[rng.integers(len(PLA))]; t=rng.uniform(.78,1.08)*np.array([1,rng.uniform(.95,1.0),rng.uniform(.86,.98)]); jetty=(rng.random()<.22 if jetty is None else jetty); shop=(rng.random()<.6 if shop is None else shop)
    gh=4.2 if fl>1 else H; fh=(H-gh)/max(fl-1,1); J=.75 if jetty else 0; low=PF if rng.random()<.55 else mat
    ops=[]
    if shop:
        n=max(1,int(W/3.1)); 
        for i in range(n):
            x=(i+.5)*W/n; g=round_arch(x,.0,min(2.3,W/n-.7),3.3,8) if i or n==1 else round_arch(x,0,1.35,2.9,8); ops.append(dict(g=g,depth=.4,back='wood_dark' if rng.random()<.5 else GD)); 
            if m.near: voussoirs(m,PF,g,9,.38,.05,seed=seed+i)
            if m.near and g.bounds[2]-g.bounds[0]>1.6: m.box(ST,g.bounds[0]+.0,.0,-.1,g.bounds[2]-.55,.95,.22)      # stone counter
    else: ops.append(dict(g=round_arch(W*rng.uniform(.3,.7),0,1.3,2.8,8),depth=.35,back='wood_dark',leaves=True)); 
    if not shop and W>4: small_window(m,W*.15+.4,2.0,.7,.8,'rect',rng,ops)
    m_low=sbox(0,-1.5,W,gh); wall(m,low,m_low,ops,tint=t if low==mat else 1.0)
    if low==PF and m.near: blocks(m,PF,sbox(0,0,W,gh),[o['g'].buffer(.4) for o in ops],seed=seed,proud=(.01,.035),bl=(.4,1.0))
    ops=[]; n=max(1,int(round(W/2.5))); style='arch' if rng.random()<.35 else 'rect'; ww=rng.uniform(.8,1.05)
    with m.push(T(0,0,J)):
        for f in range(1,fl):
            y=gh+(f-1)*fh; hh=min(1.75,fh*.52) if f<fl-1 or fl<4 else min(1.1,fh*.4)
            if loggia and f==fl-1: continue
            for i in range(n):
                if rng.random()<.1: continue
                small_window(m,(i+.5)*W/n+rng.uniform(-.1,.1),y+fh*.27,ww,hh,style,rng,ops)
        top=gh+(fl-2)*fh if loggia and fl>2 else H
        wall(m,mat,sbox(0,gh,W,top),ops,tint=t)
        if top<H:      # open drying loggia (altana) under the eaves
            m.box(mat,0,top,-.3,W,top+.95,0,tint=t); q=max(2,int(W/2.2)); 
            for i in range(q+1): column(m,ST,.15+i*(W-.3)/q,-.15,top+.95,H-.18,.13,seg=8,cap='doric') if m.near else m.box(ST,.05+i*(W-.3)/q,top,-.25,.25+i*(W-.3)/q,H,-.05)
            m.box('wood_dark',0,H-.18,-.3,W,H,0); m.box(GD,0,top,-3.0,W,H,-2.9,skip='kb')
        for y in ((gh,) if m.near else ()): m.box(ST,0,y-.02,-J,W,y+.12,.05,skip='k')
        if J: 
            m.quad(mat,(0,gh,0),(0,gh,-J),(W,gh,-J),(W,gh,0),tint=t*.8)
            if m.near:
                for i in range(int(W/1.2)+1): x=.12+i*(W-.24)/max(1,int(W/1.2)); m.add('wood_dark',[(x-.09,gh,-.02),(x+.09,gh,-.02),(x+.09,gh-1.0,-J),(x-.09,gh-1.0,-J),(x-.09,gh-.2,-.02),(x+.09,gh-.2,-.02)],[[0,1,5],[0,5,4],[4,5,2],[4,2,3]]); m.add('wood_dark',[(x-.09,gh,-.02),(x-.09,gh-.2,-.02),(x-.09,gh-1.0,-J),(x-.09,gh,-J),(x+.09,gh,-.02),(x+.09,gh-.2,-.02),(x+.09,gh-1.0,-J),(x+.09,gh,-J)],[[0,2,1],[0,3,2],[4,5,6],[4,6,7]])
            for x,s in((0,-1),(W,1)): P=[(x,gh,0),(x,H,0),(x,H,-J),(x,gh,-J)]; m.add(mat,P,[[0,1,2],[0,2,3]] if s>0 else [[0,2,1],[0,3,2]],tint=t)
    m.box(mat,0,-1.5,-D,W,H,-.31,tint=t*.95,skip='ftb' ); 
    k=.32; rise=k*(D+J)/2; zc=(J-D)/2; ov=rng.uniform(.6,.95)
    if roof=='gable': gable(m,0,W,-D,J,H,rise,ov,'roof_coppo',mat,rover=.12)
    elif roof=='hip': hiprect(m,0,W,-D,J,H,k*min(W,D+J)/2,ov,'roof_coppo')
    else: slope(m,[(-.1,H-ov*k*.6,J+ov),(W+.1,H-ov*k*.6,J+ov),(W+.1,H+k*.6*(D+J),-D),(-.1,H+k*.6*(D+J),-D)]); m.add(mat,[(0,H,J),(0,H,-D),(0,H+k*.6*(D+J),-D)],[[0,2,1]]); m.add(mat,[(W,H,J),(W,H,-D),(W,H+k*.6*(D+J),-D)],[[0,1,2]]); m.quad(mat,(W,H,-D),(0,H,-D),(0,H+k*.6*(D+J),-D),(W,H+k*.6*(D+J),-D))
    if m.near:
        n=int(W/.55); 
        for i in range(n+1): x=.08+i*(W-.16)/n; dy=k*ov; m.add('wood_dark',[(x-.05,H-.02,J),(x+.05,H-.02,J),(x+.05,H-dy-.02,J+ov-.05),(x-.05,H-dy-.02,J+ov-.05),(x-.05,H-.16,J),(x+.05,H-.16,J),(x+.05,H-dy-.13,J+ov-.05),(x-.05,H-dy-.13,J+ov-.05)],[[4,7,6],[4,6,5],[7,3,2],[7,2,6],[4,0,3],[4,3,7],[1,5,6],[1,6,2]])
        if rng.random()<.6: chimney(m,W*rng.uniform(.2,.8),H+rise*.55,zc-rng.uniform(.8,1.6),rng)
        for i in range(rng.integers(0,3)): x=rng.uniform(.4,W-.4); y=gh+rng.uniform(.3,.6); m.tube('iron',[(x,y,J),(x,y+.05,J+.35),(x,y+.3,J+.42)],.02,4)
    return H+rise
def chimney(m,x,y,z,rng):
    w,d,h=.55,.45,rng.uniform(1.0,1.7); m.box('brick_medieval',x-w/2,y-1.2,z-d/2,x+w/2,y+h,z+d/2,skip='b'); m.box('brick_medieval',x-w/2-.06,y+h,z-d/2-.06,x+w/2+.06,y+h+.08,z+d/2+.06)
    for sx in(-1,1): m.box('brick_medieval',x+sx*w*.36-.06,y+h+.08,z-d/2,x+sx*w*.36+.06,y+h+.38,z+d/2,skip='b')
    slope(m,[(x-w/2-.08,y+h+.38,z+d/2+.05),(x+w/2+.08,y+h+.38,z+d/2+.05),(x+w/2+.08,y+h+.52,z),(x-w/2-.08,y+h+.52,z)],thick=.04) if False else m.box('roof_coppo',x-w/2-.08,y+h+.38,z-d/2-.06,x+w/2+.08,y+h+.46,z+d/2+.06)
def row(m,a,b,seed,depth=11,hr=(10,17),wr=(4.8,8.2),**k):
    """terrace of houses along a->b (left to right seen from the street)"""
    a=np.asarray(a,float); b=np.asarray(b,float); L=np.hypot(*(b-a)); rng=np.random.default_rng(seed); x=0
    with m.push(wallframe(a,b,0)):
        while x<L-1:
            w=min(rng.uniform(*wr),L-x); 
            if L-x-w<3.5: w=L-x
            H=rng.uniform(*hr)
            with m.push(T(x,0,-rng.uniform(0,.25))): house(m,w,depth*rng.uniform(.85,1.05),H,int(rng.integers(1<<30)),roof=rng.choice(['gable','gable','gable','lean']),loggia=rng.random()<.16,**k)
            x+=w
def tower_house(m,W,D,H,seed=0,mat=PF,top='flat',windows=True,crown=False):
    """medieval family tower cut down to H; centred at the origin"""
    rng=np.random.default_rng(seed); p=[(-W/2,D/2),(W/2,D/2),(W/2,-D/2),(-W/2,-D/2)]
    for i in range(4):
        a,b=np.array(p[i]),np.array(p[(i+1)%4]); L=np.hypot(*(b-a))
        with m.push(wallframe(a,b,0)):
            ops=[]; y=5.5; 
            if i%2==0 or rng.random()<.5: ops.append(dict(g=round_arch(L/2,0,min(1.7,L*.4),3.6,8),depth=.8,back='wood_dark'))
            while y<H-4 and windows: ops.append(dict(g=round_arch(L/2+rng.uniform(-.2,.2),y,.8,1.9,7),depth=.7)); y+=rng.uniform(4.5,6)
            wall(m,mat,sbox(0,-2,L,H),ops); blocks(m,mat,sbox(0,0,L,H),[o['g'].buffer(.02) for o in ops],seed=seed+i,proud=(.015,.05),ch=(.3,.5),bl=(.45,1.2))
            if m.near:
                for y in np.arange(4.6,H-1,3.1):     # putlog holes, stone brackets for the lost timber galleries
                    for x in(L*.18,L*.82): m.box(GD,x-.12,y,0,x+.12,y+.25,.06,skip='kb'); m.box(PF,x-.14,y-.32,0,x+.14,y-.05,.35,tint=.9,skip='k')
    if crown:
        for i in range(4): a,b=np.array(p[i]),np.array(p[(i+1)%4]); corbel_table(m,mat,a,b,H-1.8,1.8,.6,1.2); 
        q=[(x+.6*np.sign(x),z+.6*np.sign(z)) for x,z in p]; m.prism(mat,q,H-.1,H+.1); [merlons(m,mat,q[i],q[(i+1)%4],H+.1,1.0,.8,1.4,.45,base=.9) for i in range(4)]
    elif top=='roof': hiprect(m,-W/2,W/2,-D/2,D/2,H,min(W,D)*.16,.5)
    else: m.prism(mat,p,H-.6,H-.5); [m.box(mat,*q) for q in ((-W/2,H-.5,D/2-.4,W/2,H+.5,D/2),(-W/2,H-.5,-D/2,W/2,H+.5,-D/2+.4),(-W/2,H-.5,-D/2,-W/2+.4,H+.5,D/2),(W/2-.4,H-.5,-D/2,W/2,H+.5,D/2))]
def stepsill(m,mat,pts,n,rise=.17,run=.34,y=0):
    """n steps round plan polygon pts (outside walked)"""
    for i in range(n):
        g=Polygon(pts).buffer((n-1-i)*run,join_style=2); c=np.array(g.exterior.coords)[:-1]; m.prism(mat,c,y+i*rise-(1.0 if i==0 else 0),y+(i+1)*rise)
def beam_gronda(m,a,b,y,out=1.6,mat='wood_dark'):
    """deep Florentine timber eaves on carved brackets under a roof edge"""
    a=np.asarray(a,float); b=np.asarray(b,float); L=np.hypot(*(b-a)); n=int(L/.9)
    with m.push(wallframe(a,b,y)):
        if m.near:
            for i in range(n+1): x=.1+i*(L-.2)/n; m.box(mat,x-.08,-.3,0,x+.08,-.06,out*.92,skip='k'); m.box(mat,x-.08,-.55,0,x+.08,-.3,out*.5,skip='k')
        m.box(mat,0,-.06,0,L,.02,out)
