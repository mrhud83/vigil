"""Piazza della Signoria in April 1505. Local frame = city axes (x east, z south), origin at the middle of the palace front."""
from lib import *
from arch import *
from duomo import WM,GM,PM,statue,panels
OX,ON=-3.0,-417.0
def P(e,n): return np.array([e-OX,-(n-ON)])
NW,SW,SE,NE=P(1.0,-395),P(-7.5,-439),P(20,-451),P(29.5,-401)
def trif_bifora(m,x,y,w=2.35,h=4.6):
    """the palace window: two round-headed trefoiled lights with marble tracery under a rusticated round arch, shields between"""
    g=round_arch(x,y,w,h,12); o=dict(g=g,depth=.75); lw=w/2-.16; hol=[]
    for s in(-1,1):
        c=x+s*w/4; hol.append(unary_union([rect(c,y,lw*.92,h*.5),circle(c-lw*.22,y+h*.52,lw*.3,10),circle(c+lw*.22,y+h*.52,lw*.3,10),circle(c,y+h*.62,lw*.33,10)]))
    pl=g.difference(unary_union(hol)); 
    if m.near: m.extrude(WM,pl.intersection(sbox(x-9,y+h*.42,x+9,y+99)),-.5,-.3); column(m,WM,x,-.4,y,y+h*.45,.1,seg=8); m.extrude(WM,circle(x,y+h*.79,.2,12).difference(circle(x,y+h*.79,.13,12)),-.3,-.24); m.box(ST,x-w/2-.3,y-.22,0,x+w/2+.3,y,.24)
    else: m.poly(WM,pl,-.4)
    return o
def palace_side(m,L,seed,door=None,winx=(),low=(),ybase=0,plain=False):
    H=33.0; ops=[]; f1,f2=12.6,22.6
    for x in winx:
        for y in (f1+1.5,f2+1.4): o=trif_bifora(m,x,y); ops.append(o); voussoirs(m,PF,o['g'],13,.62,.13,seed=int(x*7+y))
    for x in low: ops.append(dict(g=rect(x,7.4,.95,1.35),depth=.6)); 
    for x in low: ops.append(dict(g=rect(x+.0,3.4,.7,1.0),depth=.6))
    if door: 
        g=round_arch(door,1.0,2.7,5.2,12); ops.append(dict(g=g,depth=.8,back='wood_dark',leaves=True)); voussoirs(m,PF,g,15,.8,.14,seed=5)
    wall(m,PF,sbox(0,-1.5,L,H),ops)
    keep=[o['g'].buffer(.62) if o['g'].area>6 else o['g'].buffer(.03) for o in ops]
    blocks(m,PF,sbox(0,0,L,f1-.2),keep,ch=(.45,.66),bl=(.7,1.7),proud=(.07,.17),bevel=.06,seed=seed); blocks(m,PF,sbox(0,f1+.2,L,f2-.2),keep,ch=(.42,.6),bl=(.6,1.5),proud=(.05,.13),bevel=.05,seed=seed+1); blocks(m,PF,sbox(0,f2+.2,L,H),keep,ch=(.4,.56),bl=(.6,1.4),proud=(.04,.11),bevel=.045,seed=seed+2)
    for y in(f1,f2): m.sweep(PF,[(0,-.2),(.16,-.12),(.26,.05),(.26,.16),(0,.22)],[(0,y,0),(L,y,0)]); 
    if m.near:
        rng=np.random.default_rng(seed)
        for x in np.arange(1.5,L-1,3.4):
            for y in(6.3,17.9,27.9): m.box(GD,x-.13,y,0,x+.13,y+.27,.11,skip='kb') if not any(k.buffer(.3).contains(shapely.Point(x,y)) for k in keep) else None
def shield(m,x,y,z,seed):
    """painted coats of arms of the Republic under the gallery arches"""
    c=[((1.5,1.45,1.35),(1.4,.12,.08)),((1.4,.12,.08),(1.5,1.45,1.35)),((.25,.35,.9),(1.5,1.2,.3)),((1.5,1.45,1.35),(1.2,.1,.08)),((1.3,.12,.1),(1.5,1.3,.35))][seed%5]
    g=Polygon([(x-.36,y+.45),(x+.36,y+.45),(x+.36,y-.05),(x+.2,y-.35),(x,y-.5),(x-.2,y-.35),(x-.36,y-.05)]); m.extrude('wall_plaster_white',g,z,z+.05,tint=c[0],smooth=False)
    if seed%5 in(0,): 
        with m.push(T(x,y,z+.055)): m.poly('wall_plaster_white',unary_union([foil(0,.16,.17,3,pi/2,6),sbox(-.04,-.3,.04,.1)]),0,tint=c[1])
    elif seed%5 in(1,3): m.poly('wall_plaster_white',unary_union([sbox(x-.07,y-.42,x+.07,y+.42),sbox(x-.33,y-.02,x+.33,y+.12)]),z+.055,tint=c[1])
    elif seed%5==2: [m.poly('wall_plaster_white',foil(x+dx,y+dy,.1,3,pi/2,5),z+.055,tint=c[1]) for dx,dy in((-.18,.25),(.18,.25),(0,.05),(0,-.25))]
    else: m.poly('wall_plaster_white',sbox(x-.33,y-.05,x+.33,y+.1),z+.055,tint=c[1])
def gallery_top(m,pts,y,h1,out,pitch,par,style,mw,gap,mh,shields=False,cover=None,win=True,thick=.7):
    n=len(pts); d=[]; 
    for i in range(n): a,b=pts[i],pts[(i+1)%n]; corbel_table(m,PF,a,b,y,h1,out,pitch); d.append((a,b))
    Q=offs(pts,out)
    m.prism(PF,Q,y+h1-.02,y+h1+.02)
    for i in range(n):
        a,b=np.array(Q[i]),np.array(Q[(i+1)%n]); L=np.hypot(*(b-a)); 
        with m.push(wallframe(a,b,y+h1)):
            nn=max(1,int(round(L/(pitch*2)))); ops=[dict(g=rect((k+.5)*L/nn,1.0,.62,1.25),depth=thick) for k in range(nn)] if win else []
            wall(m,PF,sbox(0,0,L,par),ops); blocks(m,PF,sbox(0,.2,L,par),[o['g'].buffer(.02) for o in ops],seed=i,proud=(.015,.05),ch=(.3,.42),bl=(.4,.9)); m.sweep(PF,[(0,-.05),(.14,0),(.14,.16),(0,.22)],[(0,0,0),(L,0,0)]); m.sweep(PF,[(0,-.2),(.12,-.12),(.12,.02),(0,.06)],[(0,par,0),(L,par,0)])
        merlons(m,PF,a,b,y+h1+par,mw,gap,mh,thick,style)
        if shields and m.near:
            a,b=np.array(pts[i]),np.array(pts[(i+1)%n]); L=np.hypot(*(b-a)); k=max(1,int(round(L/pitch)))
            with m.push(wallframe(a,b,y+h1*.62)): [shield(m,(q+.5)*L/k,0,.02,q) for q in range(k)]
    return Q
def offs(pts,o):
    n=len(pts); R=[]
    for i in range(n):
        a=np.array(pts[i]); d1=a-np.array(pts[i-1]); d2=np.array(pts[(i+1)%n])-a; f=lambda d:np.array([-d[1],d[0]])/np.hypot(*d); n1,n2=f(d1),f(d2); R.append(a+(n1+n2)/(1+n1@n2)*o)
    return R
def palazzo(m):
    pts=[NW,SW,SE,NE]      # walked with the outside on the right hand of wallframe: west front from its left (north) end
    L=[np.hypot(*(pts[(i+1)%4]-pts[i])) for i in range(4)]
    with m.push(wallframe(NW,SW,0)): palace_side(m,L[0],10,door=L[0]*.52,winx=[L[0]*(k+.5)/8 for k in range(8)],low=[L[0]*(k+.5)/8 for k in range(8) if k!=4 and k!=3])
    with m.push(wallframe(SW,SE,0)): palace_side(m,L[1],20,winx=[L[1]*(k+.5)/5 for k in range(5)],low=[L[1]*(k+.5)/5 for k in range(5)])
    with m.push(wallframe(SE,NE,0)): palace_side(m,L[2],30,winx=[L[2]*(k+.5)/7 for k in range(7)],low=[])
    with m.push(wallframe(NE,NW,0)): palace_side(m,L[3],40,door=L[3]*.45,winx=[L[3]*(k+.5)/5 for k in range(5)],low=[L[3]*(k+.5)/5 for k in range(5) if k!=2])
    Q=gallery_top(m,pts,33.0,3.4,1.75,1.95,3.7,'guelph',1.45,1.15,1.95,shields=True)
    # covered walk: the wooden roof inside the merlons, and the roof over the block with the courtyard well
    I=offs(pts,-2.2); J=offs(pts,-9.0); yr=33+3.4+3.55
    for i in range(4):
        a,b,c,d=Q[i],Q[(i+1)%4],J[(i+1)%4],J[i]; a=a+(np.array(J[i])-a)*.075; b=b+(np.array(J[(i+1)%4])-b)*.075; slope(m,[(a[0],yr-.2,a[1]),(b[0],yr-.2,b[1]),(c[0],yr+2.6,c[1]),(d[0],yr+2.6,d[1])])
        ridge_tiles(m,(a[0],yr-.2,a[1]),(d[0],yr+2.6,d[1]))
    K=offs(pts,-14.0)      # inner slope down to the courtyard
    for i in range(4): c,d,e,f=J[i],J[(i+1)%4],K[(i+1)%4],K[i]; slope(m,[(e[0],yr+.9,e[1]),(f[0],yr+.9,f[1]),(c[0],yr+2.6,c[1]),(d[0],yr+2.6,d[1])]); ridge_tiles(m,(c[0],yr+2.6,c[1]),(d[0],yr+2.6,d[1])); m.quad(PF,(d[0]*0+e[0],10,e[1]),(f[0],10,f[1]),(f[0],yr+.9,f[1]),(e[0],yr+.9,e[1]))
    m.poly('paving_brick',Polygon(K),.02,plane='xz')
    tower(m)
def tower(m):
    """Arnolfo's tower on the front wall, off centre to the south; carried on the gallery"""
    d=(SW-NW)/np.hypot(*(SW-NW)); c0=NW+d*28.7; ang=np.arctan2(-d[1],d[0])     # local x along the front (north to south), z outwards (west)
    F=wallframe(NW,SW,0).copy(); F[:3,3]=(c0[0],0,c0[1])
    with m.push(F):
        w,dp=8.3,6.6; zf=1.75; pts=[np.array(p) for p in((-w/2,zf),(w/2,zf),(w/2,zf-dp),(-w/2,zf-dp))]; y0,y1=33+3.4,66.5
        for i in range(4):
            a,b=pts[i],pts[(i+1)%4]; L=np.hypot(*(b-a))
            with m.push(wallframe(a,b,0)):
                ops=[dict(g=round_arch(L/2,y,.62,1.7,8),depth=.9) for y in((56,61.5) if i==0 else (47,54,60.5))]
                wall(m,PF,sbox(0,y0,L,y1),ops); blocks(m,PF,sbox(0,y0,L,y1),[o['g'].buffer(.02) for o in ops],seed=60+i,proud=(.015,.055),ch=(.34,.5),bl=(.45,1.1),bevel=.03)
                if i in(0,): 
                    with m.push(T(L/2,49.6,.06)):   # the clock of 1353: painted face, one hand
                        m.lathe(ST,[(1.75,0),(1.75,.2),(1.5,.24),(1.45,.1),(0,.1)],36) if False else None
                        m.extrude(ST,circle(0,0,1.72,36).difference(circle(0,0,1.45,36)),0,.16); m.poly('wall_plaster_white',circle(0,0,1.46,36),.02,tint=(1.0,.95,.82))
                        for k in range(24): a_=k*pi/12; m.poly('wall_plaster_white',Polygon([(1.28*np.cos(a_-.03),1.28*np.sin(a_-.03)),(1.4*np.cos(a_-.03),1.4*np.sin(a_-.03)),(1.4*np.cos(a_+.03),1.4*np.sin(a_+.03)),(1.28*np.cos(a_+.03),1.28*np.sin(a_+.03))]),.03,tint=.12)
                        m.extrude('gold',foil(0,0,.55,8,0,4),.03,.05,smooth=False); m.extrude('iron',Polygon([(-.05,-.3),(.05,-.3),(.03,1.1),(0,1.3),(-.03,1.1)]),.06,.09,smooth=False)
        Q=gallery_top(m,pts,y1,2.7,1.25,1.12,2.7,'ghibelline',1.15,.85,1.75,win=True,thick=.5)
        yf=y1+2.7; m.poly('paving_brick',Polygon(Q),yf+.05,plane='xz'); zc=zf-dp/2
        # bell chamber on four stout round columns
        yb=yf+.1; yc=83.6
        for sx in(-1,1):
            for sz in(-1,1):
                x,z=sx*(w/2-1.25),zc+sz*(dp/2-1.15); m.box(PF,x-1.1,yb,z-1.1,x+1.1,yb+1.9,z+1.1); column(m,PF,x,z,yb+1.9,yc-2.3,.88,seg=20 if m.near else 7,cap='cushion')
        bx,bz=w/2-.15,dp/2-.05; R=[np.array(p) for p in((-bx,zc+bz),(bx,zc+bz),(bx,zc-bz),(-bx,zc-bz))]
        for i in range(4):
            a,b=R[i],R[(i+1)%4]; L=np.hypot(*(b-a))
            with m.push(wallframe(a,b,0)):
                sp=L-4.1; g=pointed(L/2,yc-3.6,sp,sp*.62+1.0,.75,8); wall(m,PF,sbox(0,yc-2.6,L,yc+1.0).difference(g),[]); m.reveal(PF,g.exterior.coords,-1.7,0)
        m.poly(PF,Polygon(R),yc-.4,plane='xz',flip=True)
        QQ=gallery_top(m,R,yc,1.35,.6,.85,1.0,'ghibelline',.85,.7,1.35,win=False,thick=.35); m.poly(PF,Polygon(QQ),yc+1.4,plane='xz')
        with m.push(T(0,0,zc)):
            hiprect(m,-bx+.35,bx-.35,-bz+.35,bz-.35,yc+1.5,4.2,.1,'roof_embrice'); yk=yc+5.6
            for x in(0,): m.lathe('gold',[(.1,yk-.2),(.12,yk+.3),(.42,yk+.6),(.52,yk+.98),(.42,yk+1.36),(.1,yk+1.6),(.05,yk+2.4)],16)
            with m.push(T(0,yk+2.2,0)): m.extrude('gold',Polygon([(-.75,.0),(-.55,.0),(-.5,.45),(.1,.45),(.1,0),(.3,0),(.35,.6),(.55,.7),(.75,1.0),(.6,1.25),(.35,1.15),(.2,.9),(-.5,.85),(-.75,1.3),(-.85,1.25),(-.68,.8)]),-.05,.05,back=True); m.lathe('gold',[(.04,0),(.04,1.7),(.16,1.85),(0,2.0)],8)       # the lion (Marzocco) vane
            with m.push(T(0,yc-3.4,0)): m.lathe('bronze_verdigris',[(.95,0),(.9,.12),(.7,.35),(.6,1.0),(.45,1.35),(0,1.5)],18)    # the great bell
            m.box('wood_dark',-w/2+1.2,yc-1.95,-.16,w/2-1.2,yc-1.65,.16)
def salone(m):
    """the Great Council hall of 1495-96, still a bare brick and rubble box, lower than today (Vasari raised it about 7 m after 1563)"""
    p=[P(31,-401.5),P(21.5,-451.8),P(44,-459.5),P(55.5,-402)]; H=21.0
    for i in range(4):
        a,b=p[i],p[(i+1)%4]; L=np.hypot(*(b-a))
        with m.push(wallframe(a,b,0)):
            n=int(L/7); ops=[dict(g=round_arch((k+.5)*L/n,13.2,1.7,4.6,10),depth=.6,frame=(ST,.2,.06)) for k in range(n)]+[dict(g=rect((k+.5)*L/n,7.6,1.0,1.5),depth=.5) for k in range(n)]+[dict(g=round_arch((k+.5)*L/n,0,2.6,4.8,10),depth=.7) for k in range(0,n,2)]
            wall(m,'stone_rubble',sbox(0,-1.5,L,H),ops)
    m.push(np.eye(4)); c=sum(p)/4; d=(p[1]-p[0]); a=np.arctan2(-d[1],d[0]); 
    with m.push(T(c[0],0,c[1]),RY(a)): hiprect(m,-27.5,27.5,-11.9,11.9,H,5.0,.9)
    m.pop()
def ringhiera(m):
    """raised stone platform along the front and round the north corner, with seats and steps; speeches were given from it. Removed 1812"""
    f=wallframe(NW,SW,0); L=np.hypot(*(SW-NW))
    with m.push(f):
        D=5.2
        for i,(o,h) in enumerate(((.8,.3),(.4,.6),(0,.98))): m.box(ST,-6.2-o,-1.0 if i==0 else h-.35,0,L+.0,h,D+o,skip='kb') 
        m.box(ST,-6.2,-1,-22,0,.98,0,skip='b') if False else None
        # bench and parapet along the outer edge, left open in front of the door
        for a,b in((-6.0,L*.52-3.0),(L*.52+3.0,L-.4)):
            m.box(ST,a,.98,D-.55,b,1.42,D-.12); m.box(ST,a,1.42,D-.62,b,1.52,D-.05); 
            if m.near:
                for x in np.arange(a+.6,b,1.9): m.box(ST,x-.5,1.05,D-.13,x+.5,1.36,D-.09)
        m.box(ST,-6.2,.98,.4,-5.7,1.5,D-.1)
        # Michelangelo's David, on its pedestal at the left of the door since 8 September 1504 (moved in May 1504)
        x=L*.52-2.9
        m.box(WM,x-.95,.98,.55,x+.95,2.75,2.45); m.sweep(WM,[(0,0),(.16,.05),(.16,.22),(0,.35)],[(x-.95,.98,.55),(x-.95,.98,2.45),(x+.95,.98,2.45),(x+.95,.98,.55)][::1]) ; m.box(WM,x-1.08,2.75,.42,x+1.08,2.95,2.58)
        david(m,x,2.95,1.5)
        # the old weathered Marzocco lion (before Donatello's was brought here) at the north corner of the platform
        with m.push(T(-4.6,.98,D-1.2)): m.box(WM,-.55,0,-.9,.55,1.7,.9); m.box(WM,-.65,1.7,-1.0,.65,1.85,1.0); lion(m,0,1.85,0)
def david(m,x,y,z):
    """5.17 m with its base: contrapposto figure, right arm hanging, left hand at the shoulder with the sling"""
    n=16 if m.cine else 11; mt=WM; t=(1.08,1.06,1.0); s=5.0/1.80
    with m.push(T(x,y,z),S(s)):
        m.lathe(mt,[(.26,0),(.25,.05),(.2,.09)],10,tint=t)
        def limb(p,r): m.tube(mt,p,r,n,tint=t)
        limb([(-.1,.08,.02),(-.1,.3,.0),(-.1,.47,.02),(-.105,.62,.02),(-.095,.8,.01),(-.08,.93,0)],[.045,.062,.05,.075,.09,.08])      # engaged right leg
        limb([(.2,.08,.12),(.17,.3,.1),(.14,.48,.13),(.12,.65,.09),(.085,.82,.03),(.06,.93,0)],[.042,.058,.05,.072,.088,.08])      # free left leg
        limb([(-.2,.0,-.1),(-.17,.3,-.09),(-.13,.5,-.07)],[.07,.08,.03])                                                          # tree stump
        for f,(px,pz) in enumerate(((-.1,.08),(.2,.18))): m.tube(mt,[(px,.09,pz-.09),(px,.085,pz),(px,.075,pz+.07)],[.04,.045,.03],7,tint=t)
        th=np.linspace(0,2*pi,n*2+1); G=[]
        for yy,a,b,ox in((.88,.145,.095,-.015),(.97,.15,.1,-.012),(1.05,.128,.085,.0),(1.13,.13,.088,.01),(1.24,.165,.105,.012),(1.34,.185,.11,.01),(1.42,.17,.095,.01),(1.475,.09,.065,.01),(1.5,.055,.055,.012)): G.append(np.c_[ox+a*np.sin(th),np.full(len(th),yy),b*np.cos(th)*(1+.06*np.cos(2*th))])
        m.grid(mt,np.array(G),tint=t)
        limb([(-.18,1.4,0),(-.225,1.28,-.01),(-.25,1.1,.0),(-.25,.98,.03),(-.24,.86,.05)],[.055,.055,.043,.038,.03]); limb([(-.24,.87,.05),(-.235,.78,.06)],[.042,.03])      # right arm, big hand
        limb([(.18,1.4,0),(.25,1.27,.03),(.3,1.15,.08),(.26,1.28,.13),(.18,1.41,.1)],[.055,.052,.045,.036,.032])                                                         # left arm bent to the shoulder
        limb([(.012,1.48,.01),(.02,1.58,.02)],[.05,.048])
        with m.push(T(.03,1.66,.03),RY(.9)): m.lathe(mt,[(0,-.12),(.05,-.1),(.075,-.03),(.088,.04),(.075,.1),(.04,.135),(0,.145)],n,scale=(.88,1.08),tint=t); m.box(mt,-.012,-.03,.08,.012,.03,.11,tint=t); m.lathe(mt,[(.085,.0),(.105,.04),(.1,.1),(.06,.15),(0,.16)],n,pi*.45,pi*1.55,tint=np.array(t)*.92)
def lion(m,x,y,z,mt=None):
    mt=mt or 'marble_aged'
    with m.push(T(x,y,z)):
        m.tube(mt,[(0,.25,-.75),(0,.5,-.5),(0,.85,.0),(0,1.15,.35)],[.28,.36,.34,.3],10); m.lathe(mt,[(0,0),(.3,.02),(.34,.3),(.2,.5),(0,.6)],8) 
        with m.push(T(0,1.45,.5)): m.lathe(mt,[(0,-.4),(.3,-.25),(.4,.02),(.34,.26),(.15,.38),(0,.4)],12); m.tube(mt,[(0,-.08,.25),(0,-.1,.5)],[.18,.13],8)
        for s in(-1,1): m.tube(mt,[(s*.2,1.1,.4),(s*.22,.6,.62),(s*.22,.08,.6),(s*.22,.05,.78)],[.14,.11,.1,.08],7); m.tube(mt,[(s*.3,.5,-.5),(s*.36,.25,-.2),(s*.34,.08,.05)],[.2,.15,.09],7)
def loggia(m):
    """Loggia della Signoria 1376-82: three great round arches to the north, one to the west, on compound piers; Virtues in blue-ground foils; no terrace garden yet"""
    A,B,Cc=P(-52.5,-417.5),P(-16.0,-434.6),P(-20.5,-447.6); d=(B-A)/np.hypot(*(B-A)); L=np.hypot(*(B-A))
    with m.push(wallframe(B,A,0)):    # seen from the north the left end is the east end
        D=13.6; H=20.6; yb=1.1; ps=[1.05+k*(L-2.1)/3 for k in range(4)]; sp=(L-2.1)/3-2.1; ysp=9.6; r=sp/2
        m.box(ST,-.4,-1,-D,L+.4,yb-.0,.9); [m.box(ST,-.4,-1,.9+i*.36,L+.4,yb-.18*(i+1),.9+(i+1)*.36,skip='kb') for i in range(5)]
        def arc(L_,xs,span,front): 
            ar=[round_arch(x,yb,span,ysp-yb+span/2,24) for x in xs]; g=sbox(0,yb,L_,H-3.4).difference(unary_union(ar)); m.poly(PF,g,front)
            for a in ar:
                m.reveal(PF,[q for q in a.exterior.coords if q[1]>ysp-.01][::1],front-1.35,front,closed=False) if False else m.reveal(PF,a.exterior.coords,front-1.35,front)
                x0,_,x1,y1=a.bounds; cx=(x0+x1)/2
                for k,(w,pz) in enumerate(((.42,.16),(.85,.07))): m.extrude(PF,circle(cx,ysp,span/2+w,40).difference(circle(cx,ysp,span/2+(w-.4 if k else 0),40)).intersection(sbox(cx-99,ysp,cx+99,99)),front,front+pz)
            return g
        xs=[(ps[k]+ps[k+1])/2 for k in range(3)]; arc(L,xs,sp,0)
        for x in xs[:]: pass
        if m.near:
            for x in ps: # compound piers: bundled shafts with leafy capitals and a base
                for ang_ in np.linspace(0,2*pi,8,endpoint=False): column(m,PF,x+.82*np.sin(ang_),-.68+.72*np.cos(ang_),yb,ysp+.1,.24,seg=8)
                m.box(PF,x-1.15,yb,-1.75,x+1.15,yb+.7,.35); m.box(PF,x-1.2,ysp,-1.7,x+1.2,ysp+.35,.32)
            for k,x in enumerate(ps[1:3]+[ps[0]+.6,ps[3]-.6]):   # Virtues, enamel ground
                y=14.2; g=foil(x,y,1.0,3,pi/2,8); m.extrude(WM,g.buffer(.12).difference(g),0,.12); m.poly('majolica',g,.02); statue(m,x,y-.75,.1,1.45,WM,90+k,seated=True)
        with m.push(T(L,0,0),RY(pi/2)):   # west side arch (x runs south)
            pass
        for xx,ry in((L,pi/2),(0,-pi/2)):
            with m.push(T(xx,0,0 if ry>0 else -D),RY(ry)):
                if ry>0: arc(D,[D/2],D-3.0,0) if False else None
                a=round_arch(D/2,yb,D-4.0,ysp-yb+(D-4.0)/2,24); m.poly(PF,sbox(0,yb,D,H-3.4).difference(a),0); m.reveal(PF,a.exterior.coords,-1.2,0)
        m.quad(PF,(L,yb,-D),(0,yb,-D),(0,H,-D),(L,H,-D)); m.quad('wall_plaster_cream',(0,yb,-D+1.0),(L,yb,-D+1.0),(L,H-3.5,-D+1.0),(0,H-3.5,-D+1.0)); m.quad('paving_flag',(0,yb+.01,0),(L,yb+.01,0),(L,yb+.01,-D),(0,yb+.01,-D)) 
        n=9 if m.near else 3      # three cross vaults
        for x in xs:
            w=(L-2.1)/3; U=np.linspace(-1,1,n*2+1); X,Z=np.meshgrid(U,U); Y=ysp+.4+(D/2-1.6)*np.maximum(np.sqrt(np.maximum(0,1-X*X)),np.sqrt(np.maximum(0,1-Z*Z)))*.98; m.grid('wall_plaster_cream',np.stack([x+X*w/2,np.minimum(Y,H-3.5),-D/2-Z*(D/2-.7)],2),flip=True)
        # frieze, corbelled arcade cornice and pierced parapet
        path=[(L,-D),(L,0),(0,0),(0,-D)][::-1]
        per=[(0,-D),(0,0),(L,0),(L,-D)]
        for a,b in zip(per[:-1],per[1:]):
            corbel_table(m,PF,a,b,H-3.6,2.2,.95,1.25)
            Ls=np.hypot(b[0]-a[0],b[1]-a[1])
            with m.push(wallframe(a,b,H-1.4)):
                k=max(1,int(round(Ls/1.35))); p=Ls/k; m.box(PF,-.95,0,-.2,Ls+.95,.25,1.05); f=sbox(-.95,.25,Ls+.95,1.45)
                if m.near: m.extrude(PF,f.difference(unary_union([foil((q+.5)*p,.85,.44,4,pi/4,6) for q in range(k)])),.72,.92,back=True,smooth=False)
                else: m.box(PF,-.95,.25,.72,Ls+.95,1.45,.92)
                m.box(PF,-.95,1.45,.62,Ls+.95,1.65,1.02)
        hiprect(m,0,L,-D,0,H-1.2,1.9,.4)
def pier_scheraggio(m):
    """San Pier Scheraggio (consecrated 1068, one aisle lost in 1410): plain Romanesque basilica between the palace and the later Uffizi, with a small tower, and the houses down to the river"""
    F=wallframe(P(-14,-452.5),P(-22.5,-475),0)
    with m.push(F):   # west front; the nave runs east
        W=17.5; 
        wall(m,PF,Polygon([(0,-1),(W,-1),(W,8.5),(W-4.6,10.2),(W-4.6,12.6),(W/2,15.2),(4.6,12.6),(4.6,10.2),(0,8.5)]),[dict(g=round_arch(W/2,.5,2.2,4.6),depth=.6,back='wood_dark',leaves=True),dict(g=circle(W/2,11.2,.95,24),depth=.6,frame=(ST,.2,.06),open_bottom=False),dict(g=round_arch(2.4,.4,1.3,3.1),depth=.5,back='wood_dark')])
        for x0,x1,h,zz in((4.6,W-4.6,12.6,1),): gable(m,-31,0,-(W-4.6),-4.6,h,2.6,.5,ends=PF) if False else None
        with m.push(RY(pi/2)):  # x now runs into the building (east = -z of the front)
            m.box(PF,0,-1,.0,32,8.5,W,skip='ltb') if False else None
        m.box(PF,0,-1,-32,W,8.5,-.01,skip='ftb'); m.box(PF,4.6,8.5,-32,W-4.6,12.6,-.01,skip='ftb')
        slope(m,[(-.5,8.3,.3) ,(-.5,8.3,-32.3),(4.6,10.3,-32.3),(4.6,10.3,.3)][::-1][::-1]); slope(m,[(W+.5,8.3,-32.3),(W+.5,8.3,.3),(W-4.6,10.3,.3),(W-4.6,10.3,-32.3)][::1])
        slope(m,[(4.1,12.4,-32.3),(4.1,12.4,.3),(W/2,15.3,.3),(W/2,15.3,-32.3)][::1] if False else [(4.1,12.4,.3)][:0] or [(4.1,12.4,-32.3),(4.1,12.4,.3),(W/2,15.3,.3),(W/2,15.3,-32.3)]); slope(m,[(W-4.1,12.4,.3),(W-4.1,12.4,-32.3),(W/2,15.3,-32.3),(W/2,15.3,.3)])
        with m.push(T(1.9,0,-27)): tower_house(m,4.2,4.2,22,7,top='roof',windows=True)
def houses(m):
    # behind the council hall towards Via dei Leoni: the Captain's and Executor's old quarters, prison and lion house
    for a,b,s in((P(118,-410),P(62,-402),11),(P(77,-483),P(117,-411),12),(P(47,-461),P(76,-484),13)): row(m,a,b,s,depth=14,hr=(12,19))
    row(m,P(64,-446),P(82,-440),14,depth=16,hr=(10,15))
def build(m): palazzo(m); salone(m); ringhiera(m)
def build_loggia(m): loggia(m)
def build_quarter(m): pier_scheraggio(m); houses(m)
if __name__=='__main__':
    for f in(build,build_loggia,build_quarter): m=Mesh(0); f(m); D=merged(m); print(f.__name__,sum(len(v[4]) for v in D.values()),max(v[0][:,1].max() for v in D.values()))
