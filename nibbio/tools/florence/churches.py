"""Santa Croce, Santa Maria Novella, San Miniato, San Salvatore, San Lorenzo, Santo Spirito, Carmine, San Marco, Annunziata, Ognissanti, Santa Trinita, Orsanmichele"""
from lib import *
from arch import *
from duomo import WM,GM,PM,statue,panels,put
def F(at): return lambda e,n: np.array([e-at[0],-(n-at[1])])
def nave(m,L,W,H,rise,mat,win=None,ends=(True,True),x0=0,z0=0,roof='roof_coppo',buttress=0,over=.7,skirt=0,wmat=None,wz=(True,True),corb=False):
    """long box along +x from x0, centred on z0. win: (n, sill, w, h, kind)"""
    for s in(1,-1):
        a,b=((x0,z0+W/2),(x0+L,z0+W/2)) if s>0 else ((x0+L,z0-W/2),(x0,z0-W/2))
        with m.push(wallframe(a,b,0)):
            ops=[]
            if win and wz[0 if s>0 else 1]:
                n,y,w,h,k=win; 
                for i in range(n):
                    x=(i+.5)*L/n
                    if k=='bif': ops.append(bifora(m,x,y,w,h,wmat or ST,depth=.8))
                    elif k=='pt': ops.append(dict(g=pointed(x,y,w,h),depth=.8))
                    elif k=='ro': ops.append(dict(g=circle(x,y,w/2,24),depth=.8,frame=(wmat or mat,.25,.08),open_bottom=False))
                    else: ops.append(dict(g=round_arch(x,y,w,h),depth=.7,frame=(wmat or mat,.2,.06) if m.near else None))
            wall(m,mat,sbox(0,skirt-1.5 if skirt==0 else skirt,L,H),ops)
            if corb and m.near:
                n=int(L/.9); [m.box(mat,(i+.5)*L/n-.14,H-.75,0,(i+.5)*L/n+.14,H-.3,.3,skip='k') for i in range(n)]; m.box(mat,0,H-.3,0,L,H,.35,skip='k')
            if buttress:
                for i in range(buttress+1): x=i*L/buttress; m.box(mat,x-.5,-1,0,x+.5,H-1.2,.9,skip='kb')
    if rise: gable(m,x0,x0+L,z0-W/2,z0+W/2,H,rise,over,roof,mat,endz=ends)
    for on,x,ry in((ends[0],x0,-pi/2),(ends[1],x0+L,pi/2)):      # end walls below the gable
        if on:
            with m.push(T(x,0,z0),RY(ry)): m.quad(mat,(-W/2,-1.5,0),(W/2,-1.5,0),(W/2,H,0),(-W/2,H,0)); blocks(m,mat,sbox(-W/2,0,W/2,H),seed=int(L+W),proud=(.01,.04),ch=(.3,.46),bl=(.4,1.1)) if m.near else None
def belltower(m,x,z,w,H,stages,mat=PF,top='spire',th=8,trim=None,seed=0,bells=None):
    """square campanile; stages: list of (y0, y1, kind n) openings kind 'mono','bif','trif'"""
    trim=trim or mat; p=[(x-w/2,z+w/2),(x+w/2,z+w/2),(x+w/2,z-w/2),(x-w/2,z-w/2)]
    for i in range(4):
        with m.push(wallframe(p[i],p[(i+1)%4],0)):
            ops=[]
            for y0,y1,k in stages:
                if k=='mono': ops.append(dict(g=round_arch(w/2,y0,.9,min(2.2,y1-y0-.6),8),depth=.7))
                elif k=='bif': ops.append(bifora(m,w/2,y0,min(2.2,w*.42),min(3.8,y1-y0-.7),WM,depth=.8,round_=True,oculus=None))
                elif k=='trif': ops.append(bifora(m,w/2,y0,min(3.2,w*.55),min(4.2,y1-y0-.7),WM,depth=.8,lights=3,round_=True,oculus=None))
                elif k=='pt': ops.append(bifora(m,w/2,y0,min(2.4,w*.42),min(4.4,y1-y0-.7),WM,depth=.8))
            wall(m,mat,sbox(0,-2,w,H),ops); blocks(m,mat,sbox(0,0,w,H),[(o['g']).buffer(.05) for o in ops],seed=seed+i,proud=(.01,.04),ch=(.32,.5),bl=(.45,1.1)) if m.near else None
            for y0,_,_ in stages: m.sweep(trim,[(0,0),(.16,.08),(.16,.24),(0,.3)],[(0,y0-.75,0),(w,y0-.75,0)])
            corbel_table(m,trim,(0,0),(w,0),H-1.2,1.2,.35,.95) if m.near else None
    q=[(x+sx*(w/2+.42),z+sz*(w/2+.42)) for sx,sz in((-1,1),(1,1),(1,-1),(-1,-1))]; m.prism(trim,q,H,H+.35)
    if top=='spire':
        for i in range(4):   # little gables at the foot
            with m.push(wallframe(p[i],p[(i+1)%4],0)): m.extrude(mat,Polygon([(.1,H+.35),(w-.1,H+.35),(w/2,H+.35+w*.55)]),-.35,0,back=True,smooth=False) 
        m.lathe('brick_medieval' if mat!=PF else mat,[(w*.5,H+.35),(w*.42,H+1.6),(.12,H+.35+th)],8,pi/8,2*pi+pi/8,smooth=False)
        with m.push(T(x*0,0,0)): pass
    elif top=='pyr': hip(m,q,H+.35,th,.35)
    else: pass
    return H
def spirefix(m,x,z,f):  # lathe is centred on the axis, so draw the tower at the origin
    with m.push(T(x,0,z)): f()
# ---------------------------------------------------------------------------------------- Santa Croce
AT_SC=(500,-494.2)
def santa_croce(m):
    """Arnolfo 1294, consecrated 1443. Local x runs from the front to the choir. Bare stone front in broad steps, one small marble trial piece; painted Gothic windows;
    gabled bays along the aisles; the first bell tower stood beside the south transept until lightning brought it down in 1512"""
    ax=np.array([.8707,-.4918]); 
    with m.push(RY(np.arctan2(ax[1],ax[0]))):       # city axis east,north -> x east, z south
        W=38.4; NW=20.5; Hn=30.5; Ha=17.5; Ln=76; tz=0
        # front
        with m.push(T(0,0,0),RY(-pi/2)):
            pr=Polygon([(-W/2,-1),(W/2,-1),(W/2,Ha+3.2),(NW/2+.3,Ha+8.0),(NW/2+.3,Hn+1.0),(0,Hn+8.6),(-NW/2-.3,Hn+1.0),(-NW/2-.3,Ha+8.0),(-W/2,Ha+3.2)])
            ops=[dict(g=rect(0,1.2,3.4,6.6),depth=1.0,back='wood_dark',leaves=True,frame=(ST,.5,.2)),dict(g=rect(-13.6,1.2,2.4,4.8),depth=.9,back='wood_dark',leaves=True,frame=(ST,.4,.15)),dict(g=rect(13.6,1.2,2.4,4.8),depth=.9,back='wood_dark',leaves=True,frame=(ST,.4,.15)),
                 dict(g=circle(0,22.4,3.1,40),depth=1.5,frame=('brick_medieval',.55,.08),open_bottom=False)]+[dict(g=pointed(s*13.6,10.2,1.6,6.0),depth=1.0,frame=('brick_medieval',.35,.05)) for s in(-1,1)]
            wall(m,PF,pr,ops); blocks(m,PF,pr.intersection(sbox(-99,0,99,99)).buffer(-.02),[o['g'].buffer(.6) for o in ops],seed=11,proud=(.01,.07),ch=(.26,.42),bl=(.35,1.0),bevel=.025)
            with m.push(T(0,0,1.55)): m.reveal('brick_medieval',circle(0,22.4,.01,8).exterior.coords,0,.01) if False else None
            for x in(-W/2+.9,-NW/2,NW/2,W/2-.9):      # flat piers waiting for marble
                m.box(PF,x-1.1,0,0,x+1.1,(Ha+2.0 if abs(x)>12 else Hn-.5),.75,skip='kb')
                if m.near: blocks(m,PF,sbox(x-1.1,.2,x+1.1,(Ha+2.0 if abs(x)>12 else Hn-.5)),seed=int(x+90),z=.75,proud=(.01,.05),ch=(.26,.42),bl=(.35,.8))
            if m.near:
                for y in np.arange(9.5,30,2.3):
                    for x in np.arange(-W/2+3,W/2-2,2.9):
                        b=sbox(x,y,x+.25,y+.27)
                        if pr.buffer(-.8).contains(b) and not any(o['g'].buffer(.7).intersects(b) for o in ops): m.box(GD,x,y,0,x+.25,y+.27,.075,skip='kb')
            inl=panels(-3.6,-1.9,.6,3.4,2,[1],m,pink=False)  # the marble trial begun by Cronaca's generation at the foot of the main door (documented attempt, abandoned)
            m.box(WM,-4.6,0,0,-2.3,3.6,.28,skip='kb'); m.box(GM,-4.4,.5,.28,-2.5,.7,.29,skip='kb'); m.box(GM,-4.4,3.1,.28,-2.5,3.3,.29,skip='kb')
            for i in range(5): m.box(ST,-W/2-.6*0-1,-1,0,W/2+1,1.2-i*.24,1.6+i*.42,skip='kb')
            # Donatello's gilded St Louis stood in a niche above the main door
            m.lathe(ST,[(.0,0)],3) if False else None
            with m.push(T(0,9.6,.0)): m.extrude(ST,round_arch(0,0,2.1,4.0).difference(round_arch(0,.0,1.5,3.6)),0,.7); m.poly('wood_dark',round_arch(0,0,1.5,3.6),.03); statue(m,0,.05,.4,2.7,'gold',77)
        # nave and aisles: aisle bays have cross gables, a very Florentine row of points
        nave(m,Ln,NW,Hn,6.4,PF,win=(7,20.6,2.1,8.2,'bif'),corb=True,wmat=ST,over=.9)
        n=7; bw=Ln/n
        for s in(1,-1):
            with m.push(S(1,1,s)):
                for i in range(n):
                    with m.push(T(i*bw,0,W/2)):
                        o=bifora(m,bw/2,6.2,2.5,9.4,ST,depth=.9); wall(m,PF,Polygon([(0,-1),(bw,-1),(bw,Ha-1.5),(bw/2,Ha+3.0),(0,Ha-1.5)]),[o]); blocks(m,PF,Polygon([(.05,0),(bw-.05,0),(bw-.05,Ha-1.6),(bw/2,Ha+2.8),(.05,Ha-1.6)]),[o['g'].buffer(.3)],seed=i*3+(s>0),proud=(.01,.05),ch=(.3,.46),bl=(.4,1.1))
                        m.box(PF,-.55,0,0,.55,Ha-1.0,.8,skip='kb'); 
                        for q,(xa,xb) in enumerate(((0,bw/2),(bw/2,bw))):
                            ya,yb_=(Ha-1.7,Ha+3.0) if q==0 else (Ha+3.0,Ha-1.7); lo,hi=(xa,xb) if q==0 else (xb,xa)
                            slope(m,[(lo,Ha-1.7,-(W-NW)/2-.3),(lo,Ha-1.7,.6),(hi,Ha+3.0,.6),(hi,Ha+3.0,-(W-NW)/2-.3)] if q==0 else [(lo,Ha-1.7,.6),(lo,Ha-1.7,-(W-NW)/2-.3),(hi,Ha+3.0,-(W-NW)/2-.3),(hi,Ha+3.0,.6)])
                        ridge_tiles(m,(bw/2,Ha+3.0,.6),(bw/2,Ha+3.0,-(W-NW)/2))
                m.box(PF,Ln-.55,0,W/2,Ln+.2,Ha-1.0,W/2+.8,skip='b')
        # transept, chapels, polygonal choir
        TL=74.0; TW=14.5; xt=Ln+TW/2
        with m.push(T(xt,0,0),RY(pi/2)): nave(m,TL,TW,28.5,5.0,PF,win=(8,19.5,1.6,6.2,'pt'),x0=-TL/2,over=.9,corb=True); 
        with m.push(T(xt,0,TL/2)): 
            o=bifora(m,0,8.5,4.2,15.5,ST,depth=1.0,lights=2); m.box(PF,-TW/2,0,.0,TW/2,.1,.1); m.extrude(ST,o['g'].buffer(.35).difference(o['g']),0,.15); m.poly(GD,o['g'],.02)
        m.box(PF,Ln+TW,-1,-28,Ln+TW+7.5,14.5,28,skip='b'); slope(m,[(Ln+TW+8.2,14.2,28.4),(Ln+TW+8.2,14.2,-28.4),(Ln+TW-.1,18.2,-28.4),(Ln+TW-.1,18.2,28.4)])
        for z in [q for q in np.arange(-25.4,26,5.65) if abs(q)>5]:
            with m.push(T(Ln+TW+7.5,0,z),RY(pi/2)): g=pointed(0,4.0,1.35,7.5); m.extrude(ST,g.buffer(.25).difference(g),0,.12); m.poly(GD,g,.02)
        # choir: seven sides of a polygon, tall lights between buttresses
        ch=[(-5.4,0),(-5.4,6.5),(-3.0,11.2),(3.0,11.2),(5.4,6.5),(5.4,0)]; ch=[(Ln+TW+b,-a) for a,b in ch]; ch=ch[::-1]; ch=ch if True else ch; Hc=29.5
        P=[(q[0],q[1]) for q in ch]; 
        if area2(P)>0: P=P[::-1]
        for a,b in zip(P[:-1],P[1:]):
            a,b=np.array(a),np.array(b); L=np.hypot(*(b-a))
            with m.push(wallframe(a,b,0)): wall(m,PF,sbox(0,-1,L,Hc),[bifora(m,L/2,9.5,1.9,17.0,ST,depth=.8)] if L<7 else []); m.box(PF,-.5,0,-.2,.5,Hc-2,.9,skip='b')
        c=np.array([Ln+TW+3.5,0]); PP=[(a[0],a[1]) for a in P]; hip(m,PP,Hc,5.0,.6,apex=c)
        # the medieval bell tower (fell in 1512): position beside the south transept arm and height are estimates from the first plan and early views
        with m.push(T(Ln+TW+4.0,0,10.6)): belltower(m,0,0,7.2,46,[(9,14,'mono'),(16,22,'mono'),(24,31,'pt'),(33,43,'pt')],PF,'spire',14,seed=5)
        pazzi(m,W)
        cloister(m,8,W/2+1.5,40,34,m.lod,PF); cloister(m,58,W/2+36,44,42,m.lod,PF)
def cloister(m,x0,z0,Lx,Lz,lod,mat=PF,H=5.2,up=True):
    """arcaded court with a lean-to walk all round and garden"""
    w=4.6; m.poly('grass',sbox(x0+w,z0+w,x0+Lx-w,z0+Lz-w),.05,plane='xz')
    for (a,b) in (((x0+w,z0+Lz-w),(x0+w,z0+w)),((x0+w,z0+w),(x0+Lx-w,z0+w)),((x0+Lx-w,z0+w),(x0+Lx-w,z0+Lz-w)),((x0+Lx-w,z0+Lz-w),(x0+w,z0+Lz-w))):
        a,b=np.array(a),np.array(b); L=np.hypot(*(b-a)); n=max(3,int(round(L/3.3))); p=L/n
        with m.push(wallframe(a,b,0)):
            g=sbox(0,.7,L,H).difference(unary_union([round_arch((i+.5)*p,.7,p-.45,3.7,12 if m.near else 6) for i in range(n)])); m.extrude('wall_plaster_cream',g,-.42,0,back=True)
            m.box(ST,0,0,-.45,L,.7,.05)
            if m.near: [column(m,ST,i*p,-.21,.7,2.95,.17,seg=9,cap='ionic') for i in range(n+1)]
            slope(m,[(-w,H-.1,.45)] and [(0-.4,H-.1,.4),(L+.4,H-.1,.4),(L+w,H+1.6,-w),(-w,H+1.6,-w)]); m.quad('wall_plaster_cream',(-w,0,-w+.02),(L+w,0,-w+.02),(L+w,H+1.6,-w+.02),(-w,H+1.6,-w+.02))
            m.quad('wall_plaster_cream',(L+w,-1,-w),(-w,-1,-w),(-w,H+1.6,-w),(L+w,H+1.6,-w)) 
def pazzi(m,W):
    """Pazzi chapel: porch of six columns with a central arch, square hall, ribbed umbrella dome with lantern and ring of oculi. Porch attic was still under a plain roof"""
    with m.push(T(52,0,W/2+22),RY(-pi/2)):       # porch looks west down the first cloister
        Lx=18.2; D=5.4; z0=0
        for s in(-1,1):
            for k in range(3): column(m,ST,s*(2.75+k*2.95),z0,.5,7.3,.36,seg=16 if m.near else 6)
        m.box(ST,-Lx/2,-1,-D-12,Lx/2,.5,1.0)
        for s in(-1,1):
            m.box(ST,s*2.3,7.3,-.45,s*Lx/2,8.1,.45); m.box(ST,s*2.45,8.1,-.4,s*Lx/2,11.4,.36)
            if m.near: [m.extrude(ST,sbox(s*(3.3+k*1.45)-.55,8.5,s*(3.3+k*1.45)+.55,11.0).difference(sbox(s*(3.3+k*1.45)-.42,8.63,s*(3.3+k*1.45)+.42,10.87)),.36,.42,smooth=False) for k in range(4)]
        g=sbox(-2.5,8.1,2.5,11.4).difference(circle(0,8.1,2.3,30)); m.extrude(ST,g,-.4,.36,back=True); m.box(ST,-Lx/2-.3,11.4,-.6,Lx/2+.3,11.95,.75)
        m.box('wall_plaster_cream',-Lx/2,.5,-D-11.5,Lx/2,12.6,-D,skip='b'); slope(m,[(-Lx/2-.5,11.9,1.1),(Lx/2+.5,11.9,1.1),(Lx/2+.5,13.6,-D),(-Lx/2-.5,13.6,-D)])
        m.poly('wood_dark',rect(0,.5,2.6,5.4),-D+.03); [m.poly(GD,round_arch(s*k,2.0,1.1,3.8),-D+.03) for s in(-1,1) for k in(3.6,6.6)]
        with m.push(T(0,0,-D-5.7)):
            m.box('wall_plaster_cream',-6.2,12,-6.2,6.2,14.0,6.2,skip='b'); m.lathe('wall_plaster_cream',[(5.9,13.5),(5.9,17.2)],36 if m.near else 12); 
            if m.near:
                for k in range(12):
                    with m.push(RY(k*pi/6),T(0,0,5.92)): m.extrude(ST,circle(0,15.6,.62,18).difference(circle(0,15.6,.45,18)),0,.08); m.poly(GD,circle(0,15.6,.45,18),.02)
            m.lathe('roof_embrice',[(6.4,17.1),(4.6,18.9),(2.4,20.4),(.8,21.1)],36 if m.near else 12,smooth=True); m.lathe(WM,[(.75,21.0),(.75,23.2),(1.0,23.3),(1.0,23.5),(.05,25.2)],12); m.lathe('gold',[(0,25.1),(.2,25.3),(0,25.55)],8)
# ---------------------------------------------------------------------------------------- Santa Maria Novella
AT_NV=(-535.8,123.7)
def smn(m):
    """front to the south, finished by Alberti for Giovanni Rucellai in 1470; bell tower about 69 m"""
    W=34.8; NWd=14.4
    with m.push(RY(np.radians(1.5))):
        with m.push(T(0,0,0)): smn_front(m,W)
        with m.push(RY(pi/2)):    # x now runs north, into the building
            nave(m,64,13.6,24.0,4.6,PF,win=(6,20.6,2.0,2.0,'ro'),ends=(False,True),corb=True,x0=.3)
            for s in(1,-1):
                with m.push(S(1,1,s)):
                    W2=30.0; b=6; bw=64/b
                    for i in range(b):
                        with m.push(T(.3+i*bw,0,W2/2)): o=bifora(m,bw/2,6.0,1.9,7.0,WM,depth=.8); wall(m,PF,sbox(0,-1,bw,15.0),[o]); m.box(PF,-.5,0,0,.5,14.0,.8,skip='kb'); m.box(PF,0,14.4,0,bw,15.0,.35,skip='k')
                    slope(m,[(.3,14.8,W2/2+.7),(64.3,14.8,W2/2+.7),(64.3,18.6,6.8),(.3,18.6,6.8)])
            with m.push(T(64+7,0,0),RY(pi/2)): nave(m,61,13.4,24.5,4.6,PF,win=(8,17,1.6,5.0,'pt'),x0=-30.5,corb=True)
            m.box(PF,78,-1,-22,86,12.5,22,skip='b'); slope(m,[(86.6,12.3,22.4),(86.6,12.3,-22.4),(77.7,16.0,-22.4),(77.7,16.0,22.4)]); nave(m,14,13.2,23.5,4.4,PF,x0=77,ends=(False,True))
            with m.push(T(91,0,0),RY(pi/2)): g=pointed(0,6.0,6.2,14.5); m.extrude(WM,g.buffer(.4).difference(g),0,.2); m.poly(GD,g,.03); [m.box(WM,q-.12,6,.03,q+.12,18,.2) for q in(-1.0,1.0)]
        with m.push(T(-19.6,0,-78)): belltower(m,0,0,7.4,46,[(10,15,'mono'),(17.5,23,'mono'),(25,30,'bif'),(32,37,'bif'),(39,44.5,'trif')],PF,'spire',22,seed=9)
        with m.push(T(-63,0,-44)): cloister(m,4,6,38,40,m.lod)
        # avelli: the row of Gothic tomb niches in white and green marble along the old cemetery wall, east of the front
        with m.push(T(W/2,0,.2)): avelli(m,0,26,0)
        with m.push(T(W/2+26,0,.2),RY(pi/2)): avelli(m,0,48,0)
def avelli(m,x0,x1,z):
    n=int((x1-x0)/3.1); p=(x1-x0)/n; 
    for i in range(n):
        x=x0+(i+.5)*p; g=pointed(x,1.5,p-.7,3.7,.85,8); wall(m,PF,sbox(x-p/2,-1,x+p/2,6.6),[dict(g=g,depth=.75,back=PF)])
        if m.near:
            r=g.buffer(.3).difference(g).intersection(sbox(-999,2.9,999,99)); m.extrude(WM,r,0,.08); 
            m.box(WM,x-p/2+.3,.35,-.02,x+p/2-.3,1.5,.12,skip='k'); [m.poly(GM,sbox(x+q*.72-.28,.55,x+q*.72+.28,1.3),.125) for q in(-1,0,1)]; m.extrude(PM,foil(x,1.0-.07,.0+.2,4),.12,.14)
        m.box(WM,x-p/2-.14,0,0,x-p/2+.14,6.2,.22,skip='kb'); m.box(PF,x-p/2,6.6-.35,-.6,x+p/2,6.6,.35)
def smn_front(m,W):
    h1,h2,hw=14.0,18.3,W/2
    inl=[]; ops=[]
    if m.lod<1:
        for a,b in((-14.8,-10.4),(-9.7,-4.7),(4.7,9.7),(10.4,14.8)): pass
    ops=[dict(g=round_arch(0,.9,3.2,7.8,16),depth=1.6,back='wood_dark',leaves=True)]+[dict(g=rect(s*10.0,.9,1.9,4.6),depth=.9,back='wood_dark',leaves=True) for s in(-1,1)]
    # lower storey: Gothic tomb recesses (1300s), round blind arcade above, four great green half columns by Alberti
    put(m,WM,sbox(-hw,0,hw,h1),ops,[]); z=.02
    cols=(-hw+1.1,-4.35,4.35,hw-1.1)
    if m.near:
        # six tomb niches
        for s in(-1,1):
            for x in(6.3,13.4): 
                g=pointed(s*x,2.1,2.0,3.9,.9,8); m.extrude(WM,g.buffer(.28).difference(g).intersection(sbox(-99,3.6,99,99)),0,.2); m.poly(PF,g,.03); m.box(WM,s*x-1.0,.9,0,s*x+1.0,2.1,.25); [m.poly(GM,sbox(s*x+q*.6-.23,1.1,s*x+q*.6+.23,1.9),.255) for q in(-1,0,1)]
                k=11; [m.poly(GM,Polygon([(s*x+(1.05)*np.cos(a),4.27+1.6*np.sin(a)),(s*x+1.24*np.cos(a),4.27+1.8*np.sin(a)),(s*x+1.24*np.cos(a+.13),4.27+1.8*np.sin(a+.13)),(s*x+1.05*np.cos(a+.13),4.27+1.6*np.sin(a+.13))]),.205) for a in np.linspace(.2,2.8,k)]
            for x in(6.05,8.55,11.4,13.95):     # tall round-headed blind arches with green panels
                w=2.15; g=round_arch(s*x,7.0,w,5.6,14); m.extrude(WM,g.buffer(.2).difference(g).intersection(sbox(-99,7.0,99,99)),0,.12); r=g.buffer(-.16,join_style=2); m.poly(GM,r.difference(r.buffer(-.15,join_style=2)),.012); 
                for q in(0,1): b=sbox(s*x-w/2+.42,7.5+q*2.2,s*x+w/2-.42,9.3+q*2.2); m.poly(GM,b.difference(b.buffer(-.12,join_style=2)),.012)
                k=9; [m.poly(GM,Polygon([(s*x+r0*np.cos(a),7.0+5.6-w/2+r0*np.sin(a)) for r0,a in((w/2+.03,pi*i/k),(w/2+.17,pi*i/k),(w/2+.17,pi*(i+1)/k),(w/2+.03,pi*(i+1)/k))]),.125) for i in range(0,k,2)]
            for y in(6.3,13.05): m.box(GM,min(s*4.8,s*(hw-1.8)),y,0,max(s*4.8,s*(hw-1.8)),y+.3,.03,skip='kb')
        # Alberti's portal: coffered barrel arch between fluted pilasters
        g=round_arch(0,.9,3.2,7.8,16); [m.extrude((WM,GM,WM)[k],g.buffer(.22*(k+1)).difference(g.buffer(.22*k)).intersection(sbox(-9,.9,9,99)),0,.12+.05*(k%2)) for k in range(3)]
        for s in(-1,1): pilaster(m,WM,s*2.75,.9,10.2,.85,.35); [m.box(GM,s*2.75+q-.045,2.0,.35,s*2.75+q+.045,8.9,.356,skip='kb') for q in(-.25,0,.25)]
        m.box(WM,-3.3,10.2,0,3.3,11.2,.42); m.box(GM,-3.2,10.5,.42,3.2,10.9,.43,skip='kb')
    for x in cols:
        if abs(x)>5:       # striped corner piers
            m.box(WM,x-1.1,0,0,x+1.1,h1,.45,skip='kb'); n=22 if m.near else 0; hh=(h1-1.4)/max(n,1); [m.box(GM,x-1.1,1.2+q*hh,0,x+1.1,1.2+(q+1)*hh,.456,skip='kb') for q in range(0,n,2)]
        if m.near or True: column(m,GM,x if abs(x)<5 else x*.985,.5 if abs(x)>5 else .2,1.0,h1,.52,seg=16 if m.near else 6,capmat=WM)
    pth=[(-hw,0),(hw,0)]; [m.box(ST,-hw-1+0*i,-1,0,hw+1,.9-i*.18,1.2+i*.4,skip='kb') for i in range(5)]
    path=[(-hw,-.4),(-hw,.75),(hw,.75),(hw,-.4)]; m.box(WM,-hw,h1,-.4,hw,h1+.1,.75); cornice(m,WM,path,h1,1.5,.75,dent=.45)
    m.box(PF,-hw+.3,0,-1.3,hw-.3,h2+1.7,-.38 if False else -1.0,skip='b'); m.box(WM,-hw+.02,h1,-.9,hw-.02,h2+1.75,-.02,skip='bf')
    # attic with fifteen square inlays with rosettes, each different
    y0,y1=h1+1.5,h2+.9; put(m,WM,sbox(-hw,y0,hw,y1),[],[]) 
    if m.near:
        n=15; p=(W-1.0)/n
        for i in range(n):
            x=-hw+.5+(i+.5)*p; y=(y0+y1)/2; q=sbox(x-1.0,y-1.0,x+1.0,y+1.0); m.poly(GM,q.difference(q.buffer(-.13,join_style=2)),.012); k=(3,4,6,8,5)[i%5]; c=circle(x,y,.72,28); m.poly(GM,c.difference(foil(x,y,.62,k,i*.4,6)),.012)
    cornice(m,WM,path,y1,.7,.5)
    # upper temple front: four striped pilasters, rose window, frieze with the inscription, pediment with the sun; two great volutes
    yu=y1+.7; ht=8.6; hu=8.3; ro=dict(g=circle(0,yu+4.1,2.55,44 if m.near else 16),depth=1.1,frame=(WM,.3,.12),open_bottom=False)
    put(m,WM,sbox(-hu,yu,hu,yu+ht),[ro],[])
    if m.near:
        [m.extrude((GM,WM,GM)[k],circle(0,yu+4.1,3.35+.22*k,40).difference(circle(0,yu+4.1,3.13+.22*k,40)),0,.02+.05*(k==1)) for k in range(3)]
        for k in range(12): a=k*pi/6; column_=m.tube(WM,[(.4*np.cos(a),yu+4.1+.4*np.sin(a),-.7),(2.5*np.cos(a),yu+4.1+2.5*np.sin(a),-.7)],.09,6)
        m.lathe(WM,[(0,0)],3) if False else None
        for s in(-1,1):
            for q in range(3): b=sbox(s*5.45-1.0,yu+.6+q*2.5,s*5.45+1.0,yu+2.7+q*2.5); m.poly(GM,b.difference(b.buffer(-.16,join_style=2)),.012); m.poly(GM,b.buffer(-.4,join_style=2).difference(b.buffer(-.5,join_style=2)),.012)
    for x in(-7.55,-3.95,3.95,7.55):
        if abs(x)<5 and False: continue
        m.box(WM,x-.6,yu,0,x+.6,yu+ht-.9,.32,skip='kb'); m.box(WM,x-.75,yu+ht-.9,0,x+.75,yu+ht,.5,skip='kb')
        if m.near: n=15; hh=(ht-1.3)/n; [m.box(GM,x-.603,yu+.3+q*hh,0,x+.603,yu+.3+(q+1)*hh,.326,skip='kb') for q in range(0,n,2)]
    ye=yu+ht; m.box(WM,-hu,ye,-.4,hu,ye+1.7,.4); pp=[(-hu,-.4),(-hu,.4),(hu,.4),(hu,-.4)]
    if m.near:   # IOHANES ORICELLARIVS PAV F AN SAL MCCCCLXX in green letters (drawn as strokes at true size)
        letters(m,'IOHANES·ORICELLARIVS·PAV·F·AN·SAL·MCCCCLXX',-hu+.5,hu-.5,ye+.45,.8,.405,GM)
    cornice(m,WM,pp,ye+1.7,.8,.7,dent=.35); yp=ye+2.5; hp=4.0
    m.extrude(WM,Polygon([(-hu-.2,yp),(hu+.2,yp),(0,yp+hp)]),-.4,.3,back=True,smooth=False)
    for s in(-1,1): m.sweep(WM,[(0,0),(.25,.05),(.55,.3),(.6,.5),(0,.55)],[(-hu-.8,yp-.1,.3),(0,yp+hp,.3)] if s<0 else [(0,yp+hp,.3),(hu+.8,yp-.1,.3)])
    if m.near:
        m.extrude(GM,circle(0,yp+1.45,1.05,32).difference(circle(0,yp+1.45,.88,32)),.3,.34); m.extrude('gold',circle(0,yp+1.45,.45,20),.3,.38); [m.extrude('gold',shapely.affinity.rotate(Polygon([(-.07,yp+1.95),(.07,yp+1.95),(0,yp+2.3)]),k*22.5,origin=(0,yp+1.45)),.3,.34) for k in range(16)]
        for s in(-1,1): t=Polygon([(s*1.7,yp+.35),(s*6.2,yp+.35),(s*1.7,yp+2.5)]); m.poly(GM,t.difference(t.buffer(-.16,join_style=2)),.312)
    for s in(-1,1):       # volutes masking the aisle roofs
        th=np.linspace(0,1,26); x=hu+.0+(hw-hu-1.6)*th; y=yu+.2+(ht+.8-2.6)*(1-th)**2.2+2.2*(1-th*0); up=[(s*a,b) for a,b in zip(x,yu+1.1+(ht-.6)*(1-th)**2.1)]
        pol=Polygon([(s*hu,yu)]+[(s*(hw-.4),yu)]+[(s*(hw-.4),yu+1.4)]+up[::-1]); pol=pol if pol.is_valid else pol.buffer(0); m.extrude(WM,pol,-.4,.25,back=True)
        if m.near:
            m.poly(GM,pol.buffer(-.28).difference(pol.buffer(-.42)),.262); c=(s*(hu+2.75),yu+2.45); k=circle(*c,1.72,36); m.extrude(WM,k.buffer(.3).difference(k),.25,.45); m.poly(WM,k,.256); m.poly(GM,k.difference(foil(*c,1.5,8,0,5)),.27); m.poly(GM,circle(*c,.42,16),.275)
def letters(m,txt,x0,x1,y,h,z,mat):
    """Roman capitals from strokes"""
    G={'I':[((.5,0),(.5,1))],'O':[((.5+.42*np.cos(a),.5+.5*np.sin(a)),(.5+.42*np.cos(a+.7),.5+.5*np.sin(a+.7))) for a in np.arange(0,6.2,.7)],'H':[((.1,0),(.1,1)),((.9,0),(.9,1)),((.1,.5),(.9,.5))],'A':[((.05,0),(.5,1)),((.5,1),(.95,0)),((.22,.35),(.78,.35))],'N':[((.1,0),(.1,1)),((.1,1),(.9,0)),((.9,0),(.9,1))],'E':[((.2,0),(.2,1)),((.2,0),(.8,0)),((.2,.5),(.7,.5)),((.2,1),(.8,1))],'S':[((.8,.85),(.5,1)),((.5,1),(.2,.78)),((.2,.78),(.8,.25)),((.8,.25),(.5,0)),((.5,0),(.18,.15))],
       'R':[((.2,0),(.2,1)),((.2,1),(.7,.95)),((.7,.95),(.75,.6)),((.75,.6),(.2,.5)),((.45,.5),(.9,0))],'C':[((.5+.42*np.cos(a),.5+.5*np.sin(a)),(.5+.42*np.cos(a+.6),.5+.5*np.sin(a+.6))) for a in np.arange(.7,5.2,.6)],'L':[((.2,0),(.2,1)),((.2,0),(.8,0))],'V':[((.05,1),(.5,0)),((.5,0),(.95,1))],'P':[((.2,0),(.2,1)),((.2,1),(.7,.95)),((.7,.95),(.75,.6)),((.75,.6),(.2,.5))],'F':[((.2,0),(.2,1)),((.2,.5),(.7,.5)),((.2,1),(.8,1))],'M':[((.05,0),(.15,1)),((.15,1),(.5,.1)),((.5,.1),(.85,1)),((.85,1),(.95,0))],'X':[((.1,0),(.9,1)),((.1,1),(.9,0))],'·':[((.45,.5),(.55,.5))]}
    w=(x1-x0)/len(txt)
    for i,c in enumerate(txt):
        for (a,b),(e,f) in G.get(c,[]):
            p=np.array([x0+(i+.12+a*.76)*w,y+b*h]); q=np.array([x0+(i+.12+e*.76)*w,y+f*h]); d=q-p; L=max(np.hypot(*d),1e-3); n=np.array([-d[1],d[0]])/L*.04*(1.4 if abs(d[1])>abs(d[0]) else .8); m.quad(mat,(*(p-n),z),(*(q-n),z),(*(q+n),z),(*(p+n),z))
# ---------------------------------------------------------------------------------------- San Miniato
AT_SM=(714.5,-1500.1)
def san_miniato(m):
    """front 1062-1207 looking north-west over the city. The old bell tower fell in 1499; Baccio d'Agnolo's was begun only in the 1520s, so in 1505 there is a stump and a bell frame"""
    ax=np.array([.752,-.659])    # axis from the front to the apse (east, north)
    with m.push(RY(np.arctan2(ax[1],ax[0]))):
        W=21.6; hw=W/2; NW=9.4; h1=8.6; Ha=10.6; Hn=16.8
        with m.push(RY(-pi/2)):
            ops=[]; doors=(-8.1,0,8.1); xs=np.linspace(-hw+.55,hw-.55,6); 
            for i in(0,2,4): x=(xs[i]+xs[i+1])/2; ops.append(dict(g=rect(x,.6,1.65 if i!=2 else 1.9,3.9),depth=.6,back='wood_dark',leaves=True,frame=(WM,.25,.12)))
            put(m,WM,sbox(-hw,0,hw,h1+1.0),ops,[])
            for i in range(5):
                x=(xs[i]+xs[i+1])/2; w=xs[i+1]-xs[i]-.62; g=round_arch(x,.6,w,h1-1.0,16)
                if m.near:
                    o=g.buffer(.34).difference(g).intersection(sbox(-99,h1-.4-w/2-.0,99,99)); m.extrude(WM,o,0,.2); r0=w/2; cy=h1-.4-w/2; k=17
                    [m.poly(GM,Polygon([(x+r*np.cos(a),cy+r*np.sin(a)) for r,a in((r0+.05,pi*q/k),(r0+.28,pi*q/k),(r0+.28,pi*(q+1)/k),(r0+.05,pi*(q+1)/k))]),.206) for q in range(0,k,2)]
                    if i%2: 
                        for y0,y1 in((.9,2.9),(3.1,5.1)): b=sbox(x-w/2+.35,y0,x+w/2-.35,y1); m.poly(GM,b.difference(b.buffer(-.15,join_style=2)),.012); m.poly(GM,b.buffer(-.45,join_style=2).difference(b.buffer(-.55,join_style=2)),.012)
                    b=round_arch(x,5.4,w-.7,h1-.8-5.4+.0,12); m.poly(GM,b.difference(b.buffer(-.13)),.012)
            for x in xs: column(m,GM,x,.12,.6,h1-1.0-1.0 if False else 5.95,.3,seg=14 if m.near else 6,capmat=WM); m.box(WM,x-.36,5.95,0,x+.36,h1,.22,skip='kb')
            path=[(-hw,-.5),(-hw,.3),(hw,.3),(hw,-.5)]; cornice(m,WM,path,h1+.45,.75,.5,dent=.3)
            # inlaid wings over the aisles (lattice of green and white) and the temple-like centre with the mosaic
            for s in(-1,1):
                tr=Polygon([(s*NW/2,h1+1.2),(s*hw,h1+1.2),(s*NW/2,Ha+3.0)]); m.poly(WM,tr,0)
                if m.near:
                    L=[]; 
                    for q in range(-14,30): 
                        for d in(1,-1): L.append(Polygon([(s*(q*.62),h1+1.2),(s*(q*.62+.1),h1+1.2),(s*(q*.62+.1+d*4),h1+5.2),(s*(q*.62+d*4),h1+5.2)]))
                    m.poly(GM,unary_union(L).intersection(tr.buffer(-.18)),.012); m.poly(GM,tr.difference(tr.buffer(-.13,join_style=2)),.013)
                m.sweep(WM,[(0,0),(.3,.1),(.42,.35),(0,.42)],[(-hw-.4,h1+1.0,.0),(-NW/2,Ha+3.1,.0)] if s<0 else [(NW/2,Ha+3.1,.0),(hw+.4,h1+1.0,.0)])
            yc=h1+1.2; put(m,WM,sbox(-NW/2,yc,NW/2,Hn),[dict(g=rect(0,yc+1.7,1.15,2.4),depth=.5)],[])
            if m.near:
                for x in(-3.0,3.0): 
                    for y0 in(yc+.5,yc+2.9): b=sbox(x-1.15,y0,x+1.15,y0+2.1); m.poly(GM,b.difference(b.buffer(-.13,join_style=2)),.012); m.poly(GM,foil(x,y0+1.05,.7,4,pi/4,6).difference(circle(x,y0+1.05,.3,14)),.012)
                m.extrude(WM,Polygon([(-1.15,yc+4.2),(1.15,yc+4.2),(0,yc+5.0)]),0,.3,smooth=False); [column(m,WM,s*.85,.16,yc+1.6,yc+4.2,.12,seg=8) for s in(-1,1)]
                b=sbox(-1.55,yc+5.05,1.55,Hn-.2); m.poly('gold',b,.02); [m.poly(c,g,.03) for c,g in(('majolica',rect(0,yc+5.15,.7,1.5)),('marble_pink',rect(-1.0,yc+5.15,.45,1.4)),('marble_pink',rect(1.0,yc+5.15,.45,1.4)))]
            for x in(-NW/2+.32,-1.75,1.75,NW/2-.32): m.box(WM,x-.3,yc,0,x+.3,Hn-.7,.16,skip='kb'); [m.box(GM,x+q-.03,yc+.5,.16,x+q+.03,Hn-1.2,.165,skip='kb') for q in(-.15,.15)] if m.near else None; m.box(WM,x-.38,Hn-.7,0,x+.38,Hn,.24,skip='kb')
            pp=[(-NW/2,-.5),(-NW/2,.18),(NW/2,.18),(NW/2,-.5)]; cornice(m,WM,pp,Hn,.6,.45,dent=.28); hp=3.5
            m.extrude(WM,Polygon([(-NW/2-.2,Hn+.6),(NW/2+.2,Hn+.6),(0,Hn+.6+hp)]),-.45,.1,back=True,smooth=False)
            if m.near:
                [m.poly(GM,round_arch(x,Hn+.85,.42,1.1 + (2.6-abs(x))*.28,8),.112) for x in np.arange(-3,3.1,.6)]; m.poly(GM,Polygon([(-.3,Hn+3.0),(.3,Hn+3.0),(.0,Hn+3.4)]),.112)
                for s in(-1,1): m.sweep(WM,[(0,0),(.25,.08),(.36,.3),(0,.36)],[(-NW/2-.5,Hn+.45,.1),(0,Hn+.6+hp,.1)] if s<0 else [(0,Hn+.6+hp,.1),(NW/2+.5,Hn+.45,.1)])
                with m.push(T(0,Hn+.6+hp,-.1)): m.lathe('bronze_verdigris',[(.05,-.1),(.06,.3),(.2,.45),(.12,.8),(.25,1.0),(.05,1.25)],8)   # the Calimala eagle on its bale (1401)
        nave(m,46,NW,Hn-1.2,2.3,PF,win=(7,12.4,.7,1.5,'r'),x0=.4,ends=(False,True),corb=True)
        for s in(1,-1):
            with m.push(S(1,1,s)):
                with m.push(T(.4,0,hw)): 
                    ops=[dict(g=round_arch(4+i*7.5,5.0,.8,2.0),depth=.6) for i in range(6)]; wall(m,PF,sbox(0,-3,45,Ha-2.2),ops); blocks(m,PF,sbox(0,-1,45,Ha-2.2),[o['g'].buffer(.1) for o in ops],seed=50+(s>0),proud=(.01,.05),ch=(.28,.42),bl=(.4,1.0))
                slope(m,[(.4,Ha-2.4,hw+.5),(45.4,Ha-2.4,hw+.5),(45.4,Ha+1.4,NW/2),(.4,Ha+1.4,NW/2)]); 
        m.quad(PF,(45.4,-3,hw),(45.4,-3,-hw),(45.4,Ha-2.2,-hw),(45.4,Ha-2.2,hw)); m.add(PF,[(45.4,Ha-2.2,hw),(45.4,Ha-2.2,-hw),(45.4,Ha+1.4,-NW/2),(45.4,Ha+1.4,NW/2)],[[0,1,2],[0,2,3]])
        with m.push(T(45.4,0,0),RY(pi/2)): 
            m.lathe(PF,[(4.4,-4),(4.4,11.6)],20 if m.near else 8,-pi/2,pi/2); m.lathe('roof_coppo',[(4.9,11.5),(0,13.6)],20 if m.near else 8,-pi/2,pi/2); 
            [column(m,PF,4.45*np.sin(a),4.45*np.cos(a),0,10.6,.2,seg=8) for a in np.linspace(-1.35,1.35,7)] if m.near else None
        # stump of the fallen tower on the north-east side, with rubble, timber shoring and a temporary bell frame
        with m.push(T(39,0,-hw-3.6)):
            s=3.5; rng=np.random.default_rng(1499); pr=[(-s,s),(s,s),(s,-s),(-s,-s)]
            for i in range(4):
                xs_=np.linspace(0,2*s,9); ys=rng.uniform(4.0,8.8,9)
                with m.push(wallframe(pr[i],pr[(i+1)%4],0)): g=Polygon([(0,-3),(2*s,-3)]+[(x,y) for x,y in zip(xs_[::-1],ys[::-1])]); m.extrude('stone_rubble',g,-1.1,0,back=True,smooth=False)
            if m.near:
                for k in range(60): a=rng.uniform(0,6.28); r=rng.uniform(3.6,8.5); q=rng.uniform(.2,.7); m.push(T(r*np.cos(a),0,r*np.sin(a)),RY(rng.uniform(0,3))); m.box(PF,-q/2,-.2,-q/2,q/2,q*.6,q/2); m.pop()
        with m.push(T(28,0,-hw-5)):
            for x in(-1.4,1.4): m.tube('wood_dark',[(x,-.5,-1.2),(x*.8,6.2,0)],.13,6); m.tube('wood_dark',[(x,-.5,1.2),(x*.8,6.2,0)],.13,6)
            m.tube('wood_dark',[(-1.6,6.0,0),(1.6,6.0,0)],.14,6); m.lathe('bronze_verdigris',[(.55,4.4),(.5,4.55),(.36,5.0),(.3,5.4),(0,5.6)],14)
        # the bishop's palace and Olivetan house along the south-west flank
        with m.push(T(6,0,hw+.5)):
            for i,(L,H) in enumerate(((22,11.5),(16,9.5))): 
                with m.push(T(i*21,0,16)): house(m,L,14,H,600+i,mat=PF,shop=False,jetty=False,floors=3 if i==0 else 2,roof='hip')
def san_salvatore(m):
    """San Francesco (San Salvatore) al Monte, Cronaca, dedicated 1504: Michelangelo's 'pretty country girl'"""
    ax=np.array([.80,-.60]); 
    with m.push(RY(np.arctan2(ax[1],ax[0]))):
        L,W=40,13.5; nave(m,L,W,15.5,3.2,PF,win=(6,10.2,1.3,3.0,'r'),x0=-20,ends=(True,True),wmat=ST,over=1.0)
        for s in(1,-1): 
            with m.push(S(1,1,s)): m.push(T(-20,0,W/2+4.4)); wall(m,PF,sbox(0,-3,L,8.2),[dict(g=round_arch(4+i*6.4,4.4,.9,2.0),depth=.5) for i in range(6)]); m.pop(); slope(m,[(-20.3,8.0,W/2+5.0),(20.3,8.0,W/2+5.0),(20.3,10.0,W/2),(-20.3,10.0,W/2)]); m.quad(PF,(-20,-3,W/2),(-20,-3,W/2+4.4),(-20,8.2,W/2+4.4),(-20,10,W/2))
        with m.push(T(-20,0,0),RY(-pi/2)): 
            m.extrude(ST,rect(0,0,3.2,5.6).difference(rect(0,0,2.1,4.7)),0,.3); m.poly('wood_dark',rect(0,0,2.1,4.7),.03); [m.box(ST,x-.4,0,0,x+.4,15.2,.18,skip='kb') for x in(-6.3,-2.6,2.6,6.3)]; [m.box(ST,-W/2,y,0,W/2,y+.5,.35) for y in(7.6,14.9)]; m.extrude(ST,circle(0,11.4,1.4,24).difference(circle(0,11.4,1.05,24)),0,.12); m.poly(GD,circle(0,11.4,1.05,24),.02)
        m.box(PF,20,-3,-5,28,13.0,5,skip='b'); gable(m,20,28,-5,5,13.0,2.2,.6,ends=PF); m.push(T(24,0,-7.5)); belltower(m,0,0,3.4,20,[(15,19,'mono')],PF,'pyr',2.2); m.pop()
if __name__=='__main__':
    for f in(santa_croce,smn,san_miniato,san_salvatore): m=Mesh(0); f(m); D=merged(m); print(f.__name__,sum(len(v[4]) for v in D.values()),max(v[0][:,1].max() for v in D.values()))
