"""The four bridges of 1505, the two weirs and the river mills. y = 0 is the water level of the pool between the weirs (41.8 m)."""
from lib import *
from arch import *
from duomo import statue
def frame(m,a,b,at):
    """x runs a->b (plan east,north), z to the right hand = downstream for north->south bridges"""
    A=np.array([a[0]-at[0],-(a[1]-at[1])]); B=np.array([b[0]-at[0],-(b[1]-at[1])]); return wallframe(A,B,0),np.hypot(*(B-A))
def body(m,L,spans,W,deck,ysp=1.0,mat=PF,parapet=1.05,cut=2.6,open_=(),pw=None,seed=1,ring=.75,cut_h=None):
    """spans: (x0,x1,rise). deck(x) = road height. arches are true segments, barrel full width"""
    hw=W/2; xs=np.linspace(0,L,41 if m.near else 13); prof=[(x,deck(x)) for x in xs]; ar=[seg_arch((a+b)/2,ysp-3.4,b-a,3.4+r,r,18 if m.near else 8) for a,b,r in spans]
    side=Polygon([(0,-3)]+[(L,-3)]+prof[::-1]); g=side.difference(unary_union(ar))
    for s in(1,-1):
        with m.push(T(0,0,s*hw),S(1,1,s)):
            m.poly(mat,g,0); blocks(m,mat,Polygon([(0,.1),(L,.1)]+[(x,y-.1) for x,y in prof[::-1]]),[a.buffer(ring) for a in ar],seed=seed+s,proud=(.01,.05),ch=(.35,.55),bl=(.5,1.3))
            if m.near:
                for a,b,r in spans:      # voussoir ring
                    c=(a+b)/2; w=b-a; R=(w*w/4+r*r)/(2*r); cy=ysp+r-R; th=np.arcsin(w/2/R); n=int(2*th*R/.62)
                    for k in range(n): t0,t1=-th+2*th*k/n+.0006,-th+2*th*(k+1)/n-.0006; m.extrude(mat,Polygon([(c+R*np.sin(t0),cy+R*np.cos(t0)),(c+(R+ring)*np.sin(t0),cy+(R+ring)*np.cos(t0)),(c+(R+ring)*np.sin(t1),cy+(R+ring)*np.cos(t1)),(c+R*np.sin(t1),cy+R*np.cos(t1))]),0,.10+.03*(k%3)/3,tint=.88+.24*((k*37)%11)/11,smooth=False)
            for (x0,y0),(x1,y1) in zip(prof[:-1],prof[1:]):
                if any(a<(x0+x1)/2<b for a,b in open_): continue
                m.add(mat,[(x0,y0-.05,.16),(x1,y1-.05,.16),(x1,y1+.12,.16),(x0,y0+.12,.16),(x0,y0-.05,0),(x1,y1-.05,0),(x0,y0+.12,-.0),(x1,y1+.12,0)],[[0,1,2],[0,2,3],[4,5,1],[4,1,0]])
                if parapet: m.add(mat,[(x0,y0,0),(x1,y1,0),(x1,y1+parapet,0),(x0,y0+parapet,0),(x0,y0,-.38),(x1,y1,-.38),(x1,y1+parapet,-.38),(x0,y0+parapet,-.38)],[[0,1,2],[0,2,3],[5,4,7],[5,7,6],[3,2,6],[3,6,7]])
    for a in ar: 
        with m.push(T(0,0,hw)): m.reveal(mat,a.exterior.coords,-W,0)
    for (x0,y0),(x1,y1) in zip(prof[:-1],prof[1:]): m.add('paving_flag',[(x0,y0,hw),(x1,y1,hw),(x1,y1,-hw),(x0,y0,-hw)],[[0,1,2],[0,2,3]])
    pz=[(spans[i][1],spans[i+1][0]) for i in range(len(spans)-1)]
    for a,b in pz:       # piers with pointed cutwaters both sides, capped by stepped stone hoods
        c=(a+b)/2; h=min(cut_h or 99,ysp+1.7)
        for s in(1,-1):
            tip=cut*(1.25 if s<0 else 1.0); P=[(a-.05,s*hw),(c,s*(hw+tip)),(b+.05,s*hw)]; P=P if s>0 else P[::-1]; m.prism(mat,P,-3,h,top=False); 
            for (p,q) in zip(P[:-1],P[1:]):
                e=[(p[0],h,p[1]),(q[0],h,q[1]),(c,h+1.9,s*hw)]; m.add(mat,e,[[0,1,2]],tint=.95)
                if m.near:
                    with m.push(wallframe(p,q,0)): blocks(m,mat,sbox(0,-.2,np.hypot(q[0]-p[0],q[1]-p[1]),h),seed=int(c),proud=(.01,.05))
    return prof,pz
AT_PV=(-230,-566.5)
def shop_row(m,x0,x1,z0,zdir,deck,seed):
    """a block of stone shops of 1345: one arched bay each, one common roof line, a few raised by their private owners after 1495. street face on z=z0, river face 4.7 m out"""
    rng=np.random.default_rng(seed); n=int(round((x1-x0)/3.75)); w=(x1-x0)/n; D=4.7; yb=(deck(x0)+deck(x1))/2; H=5.6
    with m.push(S(1,1,zdir)):      # street face looks to -z, river face to +z
        for i in range(n):
            xa=x0+i*w; y=deck(xa+w/2); top=yb+H; up=rng.random()<.24; t=rng.uniform(.88,1.08)
            with m.push(T(xa,0,z0)):
                # river wall
                with m.push(T(0,0,D)):
                    op=[dict(g=rect(w/2+rng.uniform(-.5,.5),y+1.5,.75,.95),depth=.45)]; 
                    if rng.random()<.6: op.append(dict(g=rect(w*.25,y+3.9,.55,.65),depth=.45))
                    wall(m,PF,sbox(0,y-1.2,w,top),op,tint=t); blocks(m,PF,sbox(0,y-1.1,w,top),[o['g'].buffer(.03) for o in op],seed=seed*50+i,proud=(.01,.04),ch=(.28,.42),bl=(.4,1.0))
                    if m.near:
                        g=op[0]['g'].bounds
                        for q in range(4): xx=g[0]+.1+q*.18; m.box('iron',xx,g[1],-.12,xx+.025,g[3],-.095)
                        shutters(m,(g[0]+g[2])/2,g[1],.75,.95,.04,rng.uniform(1.2,2.9))
                        if rng.random()<.5: k=rng.uniform(.6,w-.6); m.tube('wood_dark',[(k,y+3.0,0),(k,y+3.15,1.7)],.045,5); m.tube('rope',[(k,y+3.14,1.6),(k,y-3.2,1.62)],.014,4); m.lathe('wood_dark',[(.0,0),(.13,0),(.17,.3)],8) if False else None
                        if rng.random()<.35:      # hanging closet over the river on two brackets
                            k=w*.68; m.box('wood_dark',k-.55,y+.4,0,k+.55,y+2.5,1.05,skip='k',tint=1.1); slope(m,[(k-.65,y+2.5,1.2),(k+.65,y+2.5,1.2),(k+.65,y+2.85,0),(k-.65,y+2.85,0)],thick=.05); [m.tube('wood_dark',[(k+q,y+.4,.95),(k+q,y-.6,0)],.06,5) for q in(-.45,.45)]
                    if up:   # a low plastered storey added on top
                        h2=2.5; op=[dict(g=rect(w/2,top+.75,.8,1.0),depth=.25,frame=(ST,.12,.04))]; wall(m,PLA[i%6],sbox(0,top,w,top+h2),op,tint=t)
                # street front
                with m.push(RY(pi),T(-w,0,0)):
                    g=round_arch(w/2,y,w-.95,4.0,10); wall(m,PF,sbox(0,y-.4,w,top),[dict(g=g,depth=.45,back=GD),dict(g=rect(w/2,y+4.45,.5,.55),depth=.3)],tint=t); blocks(m,PF,sbox(0,y,w,top),[g.buffer(.42),rect(w/2,y+4.4,.6,.7)],seed=seed*70+i,proud=(.01,.035),ch=(.28,.42),bl=(.4,1.0)); voussoirs(m,PF,g,11,.4,.06,seed=i)
                    if up: wall(m,PLA[i%6],sbox(0,top,w,top+2.5),[dict(g=rect(w/2,top+.75,.85,1.1),depth=.25,frame=(ST,.12,.04))],tint=t)
                    if m.near:
                        bw=w-1.0; m.box('wood_dark',w/2-bw/2,y+.85,-.35,w/2+bw/2-.8,y+.95,.75); [m.box('wood_dark',w/2-bw/2+q,y,.55,w/2-bw/2+q+.09,y+.85,.64) for q in(.05,bw-1.0)]
                        if rng.random()<.62:   # cloth awning on poles
                            c=[(1.3,1.2,.95),(1.3,.55,.35),(1.0,.9,.55),(.55,.65,.8)][rng.integers(4)]; u=np.linspace(0,1,7); v=np.linspace(0,1,4); G=np.array([[(w/2+(a-.5)*bw*1.05,y+3.15-1.0*b-.12*np.sin(pi*a)*np.sin(pi*b)*1.5,b*1.7) for a in u] for b in v[::-1]]); m.grid('cloth_awning',G,tint=c); [m.tube('wood_dark',[(w/2+q*bw*.5,y+3.1,0),(w/2+q*bw*.5,y+2.1,1.72)],.03,4) for q in(-1,1)]
                        m.tube('wood_dark',[(.55,y+2.75,.12),(w-.55,y+2.75,.12)],.03,5); k=rng.integers(3)
                        for q in range(rng.integers(3,7)):     # the butchers' and poulterers' goods
                            xx=.8+q*(w-1.6)/6; 
                            with m.push(T(xx,y+2.7,.16)): 
                                if k==0: m.lathe('wall_plaster_rose',[(.02,0),(.05,-.12),(.13,-.45),(.16,-.8),(.1,-1.1),(0,-1.15)][::-1],7,tint=(.9,.38,.3))
                                elif k==1: m.lathe('cloth_awning',[(0,-.55),(.09,-.4),(.1,-.25),(.03,-.1),(.02,0)],6,tint=(1.3,1.15,.95))
                                else: m.lathe('wall_plaster_rose',[(0,-.5),(.045,-.45),(.05,-.1),(.02,0)],6,tint=(.75,.3,.2))
            m.box(PF,xa-.12,y-.4,z0+.02,xa+.12,top+(2.5 if up else 0),z0+D-.02,skip='tb')
            # roofs: a low lean-to sheds to the river
            zt=top+(2.5 if up else 0); ov=.5; sl=.30
            with m.push(T(xa,0,z0)): 
                slope(m,[(0,zt-ov*sl,D+ov),(w,zt-ov*sl,D+ov),(w,zt+D*sl*.55,D*.45),(0,zt+D*sl*.55,D*.45)] if zdir>0 else [(0,zt-ov*sl,D+ov),(w,zt-ov*sl,D+ov),(w,zt+D*sl*.55,D*.45),(0,zt+D*sl*.55,D*.45)]); slope(m,[(w,zt-ov*sl,-ov),(0,zt-ov*sl,-ov),(0,zt+D*sl*.55,D*.45),(w,zt+D*sl*.55,D*.45)]); ridge_tiles(m,(0,zt+D*sl*.55,D*.45),(w,zt+D*sl*.55,D*.45))
                for xx,q in((0,1),(w,0)):
                    if up or i in(0,n-1): m.add(PF,[(xx,zt-.02,0),(xx,zt-.02,D),(xx,zt+D*sl*.55,D*.45)],[[0,1,2]] if q else [[0,2,1]])
def ponte_vecchio(m):
    F,L=frame(m,(-210,-519.5),(-250.5,-613),AT_PV)
    with m.push(F):
        W=18.9; deck=lambda x: 8.35+1.75*np.sin(pi*np.clip(x/L,0,1))+.9*x/L; c=L/2
        sp=[(3.0,c-15-6.2,3.9),(c-15,c+15,4.6),(c+15+6.2,L-3.0,3.9)]
        body(m,L,sp,W,deck,ysp=1.3,parapet=1.1,cut=5.6,open_=[(6,c-7.6),(c+7.6,L-6)],seed=7,ring=.85)
        for a,b in((6.2,c-7.4),(c+7.4,L-6.2)):
            for s in(1,-1): shop_row(m,a,b,4.75,s,deck,int(a)+(3 if s>0 else 9))
        # corbel course carrying the shops, and the slim arches between piers
        if m.near:
            for s in(1,-1):
                with m.push(T(0,0,s*W/2),S(1,1,s)):
                    for x in np.arange(6.6,L-6.4,.95): 
                        if abs(x-c)>7.6: y=deck(x)-1.05; m.box(PF,x-.16,y,0,x+.16,y+.4,.34,skip='k',tint=.95)
        # sundial/column in the little square, benches
        y=deck(c); m.box(ST,c-6.5,y,8.2,c+6.5,y+.45,8.95); m.box(ST,c-6.5,y,-8.95,c+6.5,y+.45,-8.2)
        for x in(4.3,L-4.3): pass
        if m.near:   # the gutters under the street and iron rings
            for x in np.arange(8,L-8,5.1): m.box('stone_serena',x-.25,deck(x)-.02,-.2,x+.25,deck(x)+.012,.2)
def towers_pv(m):
    """tower of the Mannelli at the south-east head of the bridge and that of the Rossi-Cerchi at the south-west; both cut down after 1250, still standing"""
    for (e,n,w,d,h,a,s) in((-249,-621,9.4,9.0,23,23.4,3),(-272,-627,6.0,5.4,18,23.4,4)):
        with m.push(T(e-AT_PV[0],9.6,-(n-AT_PV[1])),RY(np.radians(-a))): tower_house(m,w,d,h,s,top='roof',crown=False)
AT_TR=(-457,-451.7); AT_CA=(-699.5,-317); AT_GR=(220.5,-768)
def equal(L,n,pier,e=3.0,rise=.21,peak=None):
    w=(L-2*e-(n-1)*pier)/n; return [(e+i*(w+pier),e+i*(w+pier)+w,w*rise) for i in range(n)]
def trinita(m):
    F,L=frame(m,(-435,-407),(-479,-496.5),AT_TR)
    with m.push(F): body(m,L,equal(L,5,4.0,rise=.27),7.6,lambda x:7.8+2.1*np.sin(pi*np.clip(x/L,0,1)),ysp=1.4,cut=3.2,seed=21)
def carraia(m):
    F,L=frame(m,(-668,-259),(-731,-375.5),AT_CA)
    with m.push(F): body(m,L,equal(L,5,4.6,rise=.24),7.4,lambda x:7.4+2.7*np.sin(pi*np.clip(x/L,0,1))-1.0*x/L,ysp=1.2,cut=3.4,seed=31)
def grazie(m):
    F,L=frame(m,(243,-702),(198,-834),AT_GR)
    with m.push(F):
        deck=lambda x:7.6+1.5*np.sin(pi*np.clip(x/L,0,1))+.8*x/L; sp=equal(L,7,4.4,rise=.30); W=7.2; prof,pz=body(m,L,sp,W,deck,ysp=1.6,cut=4.8,seed=41)
        rng=np.random.default_rng(1424)
        for i,(a,b) in enumerate(pz):       # on every pier a small house, chapel or hermitage (the first nuns of the Murate lived here from 1390/1400 to 1424)
            for s in(1,-1):
                if (i,s) in((2,1),(4,-1)): continue
                c=(a+b)/2; y=deck(c); w,d=(b-a)+1.2,4.7; chap=(i,s) in((0,-1),(3,1),(5,1)); H=rng.uniform(5.0,8.0) if not chap else 5.4
                with m.push(T(c,0,s*(W/2-.0)),RY(0 if s>0 else pi)):      # +z towards the river
                    ops=[dict(g=rect(0,y+1.3,.6,.8),depth=.25)]+([dict(g=rect(0,y+4.3,.7,.95),depth=.25)] if H>6 else []); t=rng.uniform(.85,1.1); mt=PF if chap or rng.random()<.4 else PLA[int(rng.integers(6))]
                    with m.push(T(-w/2,0,d)): wall(m,mt,sbox(0,y-.6,w,y+H),[dict(o,g=shapely.affinity.translate(o['g'],w/2,0)) for o in ops],tint=t)
                    for sx in(-1,1):
                        with m.push(T(sx*w/2,0,d if sx>0 else 0),RY(sx*pi/2)): wall(m,mt,sbox(0,y-.6,d,y+H),[dict(g=rect(d*.55,y+1.6,.5,.7),depth=.25)] if rng.random()<.7 else [],tint=t)
                    with m.push(RY(pi),T(-w/2,0,0)): g=round_arch(w/2,y,1.1,2.5,8); wall(m,mt,sbox(0,y-.6,w,y+H),[dict(g=g,depth=.3,back='wood_dark',leaves=True,frame=(ST,.16,.06))]+([dict(g=circle(w/2,y+3.7,.42,16),depth=.3,frame=(ST,.1,.05),open_bottom=False)] if chap else []),tint=t)
                    m.box(PF,-w/2,y-1.0,0,w/2,y-.55,d); [m.box('wood_dark',x-.09,y-1.3,0,x+.09,y-1.0,d+.1) for x in np.linspace(-w/2+.2,w/2-.2,4)] if m.near else None
                    if m.near: [m.tube('wood_dark',[(x,y-1.1,d-.1),(x,y-3.2,2.2)],.09,5) for x in(-w/2+.25,w/2-.25)]
                    if chap:
                        with m.push(RY(pi/2)): gable(m,-d,0,-w/2,w/2,y+H,1.4,.4,ends=mt)
                        with m.push(T(0,y+H+1.0,.35)): m.box(PF,-.55,0,-.2,-.35,1.3,.2); m.box(PF,.35,0,-.2,.55,1.3,.2); m.extrude(PF,Polygon([(-.65,1.3),(.65,1.3),(0,1.9)]),-.24,.24,back=True,smooth=False); m.lathe('bronze_verdigris',[(.24,.45),(.2,.55),(.14,.9),(0,1.0)],8)
                    else: hiprect(m,-w/2,w/2,0,d,y+H,1.0,.45); chimney(m,w*.2,y+H+.6,d*.35,rng) if m.near else None
        # the oratory of Santa Maria alle Grazie at the north head (1371), which gave the bridge its later name
        with m.push(T(-1.0,0,W/2+4.6)): 
            w,d,h,y=7.5,9.0,8.0,7.4; m.box(PF,-w/2,y-4,-d/2,w/2,y+h,d/2,skip='bt'); 
            for ry in(0,pi/2,pi,-pi/2):
                with m.push(RY(ry)): ww=w if ry in(0,pi) else d; dd=d if ry in(0,pi) else w; g=round_arch(0,y,2.6,4.6,12); m.extrude(ST,g.buffer(.3).difference(g).intersection(sbox(-9,y,9,99)),dd/2,dd/2+.12); m.poly(GD if ry!=pi else 'wood_dark',g,dd/2+.02)
            hiprect(m,-w/2,w/2,-d/2,d/2,y+h,2.0,.7); 
def weir(m,pts,at,yu,yl,seed=0):
    """pescaia: oblique dam of stone in timber cribs, apron on the downstream side. pts in contract x,z; downstream is to -x"""
    P=[np.array([x-at[0],z+at[1]]) for x,z in pts]; rng=np.random.default_rng(seed); sg=1
    for a,b in zip(P[:-1],P[1:]):
        L=np.hypot(*(b-a)); d=(b-a)/L; n=np.array([-d[1],d[0]]); n=n if n[0]<0 else -n     # downstream normal
        k=max(1,int(L/2.2)) if m.near else max(1,int(L/12)); w=13.0; js=np.linspace(0,1,8) if m.near else np.linspace(0,1,3)
        G=np.zeros((len(js),k+1,3)); 
        for i,t in enumerate(js):
            for j in range(k+1):
                p=a+d*L*j/k+n*(-1.2+w*t); y=(yu+.12)+(yl-.35-yu-.12)*max(0,(t-.1)/.9)**.8+rng.normal(0,.07 if m.near else 0); G[i,j]=(p[0],y,p[1])
        up=np.cross(G[0,-1]-G[0,0],G[-1,0]-G[0,0])[1]; m.grid('stone_pietraforte',G,tint=(.62,.6,.55),flip=up<0)
        if m.near:
            for t in(.08,.42,.76):
                q0,q1=a+n*(-1.2+w*t),b+n*(-1.2+w*t); y=(yu+.12)+(yl-.35-yu-.12)*max(0,(t-.1)/.9)**.8+.1; m.tube('wood_dark',[(q0[0],y,q0[1]),(q1[0],y,q1[1])],.16,6)
            for j in range(int(L/2.6)):
                q=a+d*(j+.5)*2.6; s0,s1=q+n*(-.6),q+n*(w*.92-1.2); f=lambda t:(yu+.12)+(yl-.35-yu-.12)*max(0,(t-.1)/.9)**.8+.06; m.tube('wood_dark',[(q[0]+n[0]*(-1.2+w*t),f(t),q[1]+n[1]*(-1.2+w*t)) for t in(.05,.3,.6,.92)],.1,5)
def mill(m,x,z,rot,yw,yg,seed,wheels=2):
    """river mill on piles: stone base with sluices, timber wheel house, tiled roof; wheels stand on the downstream side"""
    with m.push(T(x,0,z),RY(rot)):
        W,D=6.5*wheels,8.5; H=yg+6.5; ops=[dict(g=round_arch(6.5*(i+.5),yw-1.5,3.4,yg-yw+.6,10),depth=2.5) for i in range(wheels)]+[dict(g=rect(6.5*(i+.5)+q,yg+2.2,.9,1.2),depth=.35) for i in range(wheels) for q in(-1.6,1.6)]
        m.push(T(-W/2,0,D/2)); wall(m,'stone_rubble',sbox(0,yw-3,W,H),ops); m.pop(); m.box('stone_rubble',-W/2,yw-3,-D/2,W/2,H,D/2-.02,skip='ftb'); gable(m,-W/2,W/2,-D/2,D/2,H,1.6,.7,ends='stone_rubble')
        for i in range(wheels):
            with m.push(T(-W/2+6.5*(i+.5),yw+1.35,D/2+1.1)):
                R=2.3; 
                for zz in(-.6,.6): m.extrude('wood_dark',circle(0,0,R,20).difference(circle(0,0,R-.22,20)),zz-.05,zz+.05,back=True); [m.extrude('wood_dark',shapely.affinity.rotate(sbox(-.06,-R+.1,.06,R-.1),a_,origin=(0,0)),zz-.04,zz+.04,back=True,smooth=False) for a_ in(0,45,90,135)]
                for k in range(16 if m.near else 8): 
                    with m.push(RZ(k*2*pi/(16 if m.near else 8))): m.box('wood_dark',R-.5,-.03,-.62,R+.18,.03,.62)
                m.tube('wood_dark',[(0,0,-1.2),(0,0,.9)],.16,8)
AT_SN=(900,-842); AT_SR=(-915,-215)
def weir_sn(m): weir(m,[(985,790),(972,808),(828,879),(805,905)],AT_SN,45.0,41.8,1); mill(m,962-900,791-842,-.45+pi,42.0,49.0,1,3); mill(m,836-900,893-842,-.45,42.0,49.0,2,2)
def weir_sr(m): weir(m,[(-958,92),(-912,229),(-880,300),(-874,318)],AT_SR,41.8,38.0,2); mill(m,-972+915,99-215,-pi/2+.35,38.2,45.0,3,3); mill(m,-884+915,322-215,-pi/2+.35,38.2,45.0,4,3)
def pv(m): ponte_vecchio(m); towers_pv(m)
if __name__=='__main__':
    for f in(pv,trinita,carraia,grazie,weir_sn,weir_sr): m=Mesh(0); f(m); D=merged(m); print(f.__name__,sum(len(v[4]) for v in D.values()),max(v[0][:,1].max() for v in D.values()))
