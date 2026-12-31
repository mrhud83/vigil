"""Santa Maria del Fiore as it stood in April 1505. Local frame: origin = centre of the octagon at pavement level, x along the nave axis (east +),
z south. Plan from the Overture parts; heights and profiles from docs/FLORENCE.md."""
from lib import *
F2=26.75                       # half the octagon across flats at the drum (Overture: 53.2-53.5 m)
CR=F2/np.cos(pi/8)             # corner radius
SP=54.6                        # springing of the outer shell
RI=36.0; OFF=RI-22.5/np.cos(pi/8)   # pointed fifth of the inner corner rib: 36 m radius, centre this far beyond the axis
WM,GM,PM='marble_white','marble_green','marble_pink'
AIS=21.1                       # half width of the nave outside the aisles (Overture 43.2 m less the plinth)
NAV=10.7                       # half width of the clerestory (Overture part 21.4)
XW=-107.6                      # west front
XE=-26.0
def corner(i,r): a=pi/8+i*pi/4; return np.array([r*np.sin(a),r*np.cos(a)])      # plan (x,z), a from +z to +x
def side(i,r=CR): return corner(i-1,r),corner(i,r)     # side i faces angle i*45 deg from +z towards +x: 0 S,1 SE,2 E,3 NE,4 N,5 NW,6 W,7 SW
def panels(x0,x1,y0,y1,nx,rows,m,frame=.13,edge=.16,pink=True,rosette=False):
    """grid of marble panels: green frame flush, white field, thin pink line. returns inlays for wall()"""
    L=[]; w=(x1-x0)/nx; ys=np.r_[0,np.cumsum(rows)]; ys=y0+(y1-y0)*ys/ys[-1]
    for i in range(nx):
        for j in range(len(rows)):
            a,b,c,d=x0+i*w+edge/2,x0+(i+1)*w-edge/2,ys[j]+edge/2,ys[j+1]-edge/2
            o=sbox(a,c,b,d); q=sbox(a+frame,c+frame,b-frame,d-frame); L.append((GM,o.difference(q),0.0));
            if m.near and pink and b-a>.75 and d-c>1.2:
                p=q.buffer(-.2,join_style=2); r=p.buffer(-.07,join_style=2); L.append((PM,p.difference(r),0.0))
                if m.cine or rosette:
                    k=r.buffer(-.18,join_style=2)
                    if not k.is_empty and d-c>2.2:
                        g=pointed((a+b)/2,k.bounds[1],(k.bounds[2]-k.bounds[0]),k.bounds[3]-k.bounds[1],1,6); L.append((GM,g.difference(g.buffer(-.05)),0.0))
    return L
def put(m,W,outline,ops=(),inl=(),**k):
    """as wall(), but ring inlays (with a hole) keep the white inside: works by overlaying cut polygons"""
    face=outline; ops=[o if isinstance(o,dict) else dict(g=o) for o in ops]; keep=[]
    U=unary_union([o['g'].buffer((o.get('frame') or (0,0.05))[1]) for o in ops]) if ops else None
    pu=shapely.prepared.prep(U) if ops else None; po=shapely.prepared.prep(outline.buffer(.01))
    for it in inl:
        if (pu and pu.intersects(Polygon(it[1].exterior) if it[1].geom_type=='Polygon' else it[1])) or not po.contains(it[1]): continue
        keep.append(it)
    cut=[o['g'] for o in ops]+[i[1] for i in keep]
    if cut: face=face.difference(unary_union(cut))
    m.poly(W,face,0)
    rng=np.random.default_rng(int(outline.area*10)%99991)
    for it in keep: m.poly(it[0],it[1],-it[2],rng.uniform(.88,1.1))
    if ops: wall(m,W,Polygon(),[dict(o) for o in ops],**k)
def gallery(m,path,y,h=3.0,out=1.05,closed=False,pitch=1.15):
    """the ballatoio: arches on brackets, a slab and a pierced marble parapet"""
    n=len(path)
    for i in range(n if closed else n-1):
        a,b=np.asarray(path[i],float),np.asarray(path[(i+1)%n],float); L=np.hypot(*(b-a))
        if L<.3: continue
        corbel_table(m,WM,a,b,y,h*.5,out,pitch,arch='pointed')
        with m.push(wallframe(a,b,y+h*.5)):
            k=max(1,int(round(L/pitch))); p=L/k
            m.box(WM,-.0,0,-.3,L,.16,out+.14); m.box(GM,0,.16,-.0,L,.26,out+.02,skip='b')
            H=h*.5-.26; face=sbox(0,0,L,H);
            if m.near:
                hol=[foil((j+.5)*p,H*.5,min(p*.36,H*.36),4,pi/4,5 if not m.cine else 10) for j in range(k)]
                with m.push(T(0,.26,out)): m.extrude(WM,face.difference(unary_union(hol)),-.16,0,back=True,smooth=False)
            else: m.box(WM,0,.26,out-.16,L,.26+H,out)
            m.box(WM,-.0,.26+H,out-.22,L,.26+H+.14,out+.08)
def tall_window(m,x,y,w,h,gable_h=2.2):
    """aisle window: two lights, twisted-column jambs, marble aedicule with steep gable"""
    o=bifora(m,x,y,w,h,WM,depth=.95,frame=(GM,.14,.03)); r=w*.866
    if m.near:
        for s in(-1,1):
            for q,dx in enumerate((.34,.62)):
                column(m,PM if q else WM,x+s*(w/2+dx),.12,y,y+h-r,.1,seg=8,cap='doric')
            m.box(WM,x+s*(w/2+.95)-.18,y-.5,0,x+s*(w/2+.95)+.18,y+h+.2,.42,skip='kb')
            with m.push(T(x+s*(w/2+.95),y+h+.2,.21)): m.lathe(WM,[(.24,0),(.26,.15),(.17,.2),(.03,1.5),(.1,1.58),(0,1.75)],4,a0=pi/4,a1=2*pi+pi/4,smooth=False)
        g=pointed(x,y,w+.9,h+.42,1.0,8).difference(pointed(x,y,w+.28,h+.12,1.0,8)); m.extrude(WM,g,0,.3)
        ytop=y+h+.45; a=w/2+.95
        gb=Polygon([(x-a,ytop-r*.55),(x-a+.25,ytop-r*.55),(x,ytop+gable_h-.32),(x+a-.25,ytop-r*.55),(x+a,ytop-r*.55),(x,ytop+gable_h)]); m.extrude(WM,gb,0,.36,smooth=False)
        m.extrude(PM,circle(x,ytop+gable_h*.36,.33,14).difference(circle(x,ytop+gable_h*.36,.2,14)),0,.1)
        n=6 if m.cine else 4
        for s in(-1,1):
            for i in range(n):   # crockets
                t=(i+.5)/n; m_x=x+s*a*(1-t); my=ytop-r*.55+(gable_h+r*.55)*t
                with m.push(T(m_x+s*.06,my+.05,.2)): m.lathe(WM,[(0,-.02),(.1,.06),(.07,.15),(0,.22)],5)
        with m.push(T(x,ytop+gable_h,.2)): m.lathe(WM,[(.09,-.1),(.07,.25),(.2,.42),(.12,.6),(0,.85)],8)
        m.box(WM,x-a,y-.5,0,x+a,y-.28,.45); m.box(GM,x-a+.1,y-.28,0,x+a-.1,y-.12,.3)
    return o
def oculus(m,x,y,r0,r1,d=1.0,rings=3,mat=WM,wheel=False):
    """round window with a stepped, splayed moulding from r0 (outside) to r1 (glass)"""
    n=48 if m.near else 20
    m.reveal(mat,circle(x,y,r1,n).exterior.coords,-d-.35,-d); m.poly('glass_dark',circle(x,y,r1,n),-d-.35)
    st=rings if m.near else 1
    for i in range(st):
        a=r0+(r1-r0)*i/st; b=r0+(r1-r0)*(i+1)/st; z0=-d*i/st; z1=-d*(i+1)/st; mt=(mat,GM,mat,PM)[i%4] if m.near else mat
        splay(m,mt,circle(x,y,a,n),circle(x,y,a+(b-a)*.72,n),z0,z0+(z1-z0)*.75); splay(m,mat,circle(x,y,a+(b-a)*.72,n),circle(x,y,b,n),z0+(z1-z0)*.75,z1)
    if m.near:
        m.sweep(mat,[(0,0),(.0,.1),(.12,.18),(.2,.12),(.26,0)],[(0,0),(1,0)],caps=False) if False else None
        th=np.linspace(0,2*pi,n+1); pr=[(r0,0),(r0+.05,.14),(r0+.2,.2),(r0+.34,.12),(r0+.4,0)]
        G=np.stack([np.c_[x+q*np.cos(th),y+q*np.sin(th),np.full(n+1,h)] for q,h in pr[::-1]]); m.grid(mat,G)
        for k in range(8):   # iron glazing bars
            a=k*pi/8; m.tube('iron',[(x-r1*np.cos(a),y-r1*np.sin(a),-d-.2),(x+r1*np.cos(a),y+r1*np.sin(a),-d-.2)],.03,4)
        m.reveal('iron',circle(x,y,r1*.55,24).exterior.coords,-d-.23,-d-.17,outward=True)
def statue(m,x,y,z,h=2.0,mat='marble_aged',seed=0,ry=0,seated=False):
    """draped standing figure: lathed robe with folds, shoulders, arms, head"""
    rng=np.random.default_rng(seed); seg=22 if m.cine else 14 if m.near else 6; k=h/1.8
    with m.push(T(x,y,z),RY(ry),S(k)):
        ys=[0,.05,.35,.75,1.0,1.2,1.38,1.47,1.52]; rs=[.27,.28,.24,.22,.2,.22,.215,.13,.07]; ph=rng.uniform(0,6); f=7+seed%3
        if seated: rs[1:4]=[.34,.36,.34]
        th=np.linspace(0,2*pi,seg+1); G=[]
        for i,(yy,r) in enumerate(zip(ys,rs)):
            fold=1+(.12 if i<6 else .02)*np.sin(f*th+ph+yy*1.5)*(1-yy/2.2); d=.72 if i>3 else .85; G.append(np.c_[r*fold*np.sin(th)+.04*np.sin(yy*3+ph),np.full(seg+1,yy),r*d*fold*np.cos(th)])
        m.grid(mat,np.array(G))
        with m.push(T(0,1.65,.03)): m.lathe(mat,[(.0,-.16),(.06,-.13),(.085,-.05),(.1,.03),(.085,.1),(.05,.14),(0,.155)],10 if m.near else 5,scale=(.88,1.05))
        if m.near:
            for s in(-1,1):
                el=(s*.33,1.02+.05*rng.random(),.08); ha=(s*(.1+.12*rng.random()),1.05+.2*rng.random(),.27); m.tube(mat,[(s*.19,1.36,0),(s*.28,1.22,.02),el,((el[0]+ha[0])/2,(el[1]+ha[1])/2,.2),ha],[.075,.075,.065,.055,.04],7)
# ------------------------------------------------------------------------------------------------------ dome
def shell(phi_n,r_out):  # outer corner profile: concentric with the inner pointed fifth
    R=OFF+r_out; return R
def dome(m):
    R=OFF+CR*.965; rs=CR*.965          # the shell starts a little behind the drum cornice
    rt=6.1; hy=lambda r: np.sqrt(np.maximum(R*R-(OFF+r)**2,0)); a1=np.arccos((OFF+rt)/R)
    TOP=SP+hy(rt)
    n=170 if m.cine else 92 if m.near else 9; nu=60 if m.cine else 22 if m.near else 1
    # tile courses: each course is a strip that overhangs the one below by a tile thickness
    aa=np.linspace(0,a1,n+1); r=R*np.cos(aa)-OFF; y=SP+R*np.sin(aa); lip=.035 if m.near else 0
    nr=np.c_[np.cos(aa),np.sin(aa)]
    rng=np.random.default_rng(1420)
    # putlog and light holes in the vele (three rows, documented on every face)
    for i in range(8):
        A,B=corner(i-1,1.0),corner(i,1.0); ur=np.array([(A+B)[0],(A+B)[1]]); L=np.linalg.norm(A-B)
        base=rng.normal(0,.05); P=[];UV=[];C=[];F_=[];c=0
        u=np.linspace(0,1,nu+1)
        for j in range(n):
            lo=(r[j]+lip*nr[j,0]*1.0,y[j]+lip*nr[j,1]) ; hi=(r[j+1],y[j+1])
            wob=(rng.normal(0,.012,nu+1) if m.near else np.zeros(nu+1)); wob[0]=wob[-1]=0
            bl=A[None]*(1-u)[:,None]+B[None]*u[:,None]; p0=bl*(lo[0]+wob)[:,None]; p1=bl*hi[0]
            P+=[np.c_[p0[:,0],np.full(nu+1,lo[1])+wob*.5,p0[:,1]],np.c_[p1[:,0],np.full(nu+1,hi[1]),p1[:,1]]]
            s0,s1=R*aa[j],R*aa[j+1]; UV+=[np.c_[(u-.5)*L*r[j],np.full(nu+1,s0)],np.c_[(u-.5)*L*r[j+1],np.full(nu+1,s1)]]
            t=1+base+rng.normal(0,.05)+(rng.normal(0,.06,nu+1) if m.near else 0); C+=[np.repeat(np.broadcast_to(t,(nu+1,))[:,None],3,1)*[1.04,.98,.94]]*2
            k=np.arange(nu)+c; F_+=[np.c_[k,k+1,k+nu+2],np.c_[k,k+nu+2,k+nu+1]]; c+=2*(nu+1)
            if m.near and j: # riser under the lip
                P+=[np.c_[(bl*r[j])[:,0],np.full(nu+1,y[j]),(bl*r[j])[:,1]],P[-2]]; UV+=[np.c_[(u-.5)*L*r[j],np.full(nu+1,s0-.03)],np.c_[(u-.5)*L*r[j],np.full(nu+1,s0)]]; C+=[C[-1]*.7]*2; F_+=[np.c_[k*0+np.arange(nu)+c,np.arange(nu)+c+1,np.arange(nu)+c+nu+2],np.c_[np.arange(nu)+c,np.arange(nu)+c+nu+2,np.arange(nu)+c+nu+1]]; c+=2*(nu+1)
        P=np.vstack(P);UV=np.vstack(UV);C=np.vstack(C);F_=np.vstack(F_); m.add('roof_embrice',P,F_,UV=UV,tint=C)
        # cover tiles (coppi) running up the slope, as low half rounds, in cine: they give the dome its fine vertical grain at 3 m
        if m.cine:
            pit=.62
            for q in np.arange(-int(L*r[0]/2/pit),int(L*r[0]/2/pit)+1):
                off=q*pit; ok=np.where(L*r/2-.9>abs(off))[0];
                if len(ok)<3: continue
                e=(B-A)/L; mid=(A+B)/2; ks=np.arange(0,ok[-1]+1); c0=mid[None]*r[ks][:,None]+e*off; th=np.linspace(0,pi,5); w=.085
                nn=nr[ks]; G=np.stack([np.c_[c0[:,0]+e[0]*w*np.cos(t)+ur[0]/np.linalg.norm(ur)*nn[:,0]*w*1.0*np.sin(t),y[ks]+nn[:,1]*w*np.sin(t),c0[:,1]+e[1]*w*np.cos(t)+ur[1]/np.linalg.norm(ur)*nn[:,0]*w*np.sin(t)] for t in th],1)
                m.grid('roof_embrice',G,tint=rng.uniform(.85,1.1,(len(ks),1,1))*np.ones((1,5,3)),flip=True)
        if m.near:   # little framed windows between the shells: rows at three heights
            for ring_,(fr,cnt) in enumerate(((.16,3),(.40,3),(.64,1))):
                aq=a1*fr; rq=R*np.cos(aq)-OFF; yq=SP+R*np.sin(aq); fl=rq*np.cos(pi/8);
                for c_ in range(cnt):
                    ox=(c_-(cnt-1)/2)*(L*rq*.25)
                    with m.push(RY(i*pi/4),T(ox,yq,fl)):
                        m.extrude(WM,sbox(-.36,-.25,.36,.62).difference(circle(0,.2,.22,14)),-.5,.2,smooth=True); m.poly('glass_dark',circle(0,.2,.23,14),-.05); m.box('roof_embrice',-.44,.62,-.5,.44,.70,.3)
    # eight white ribs, tapering from 2.0 m to 1.1 m, stepped with a rounded crest
    N_=60 if m.near else 9; ab=np.linspace(-.005,a1+.01,N_+1); rr=R*np.cos(ab)-OFF; yy=SP+R*np.sin(ab)
    for i in range(8):
        d=corner(i,1.0); e=np.array([d[1],-d[0]]); t=np.linspace(0,1,N_+1); w=2.05*(1-t)+1.15*t; h=1.15*(1-t)+.85*t
        pr=[(-1,-.5),(-1,.25),(-.80,.45),(-.72,.72),(-.52,.92),(0,1.0),(.52,.92),(.72,.72),(.80,.45),(1,.25),(1,-.5)] if m.near else [(-1,-.4),(-.8,.9),(.8,.9),(1,-.4)]
        G=[]
        for a,b in pr:
            q=rr+np.cos(ab)*b*h; G.append(np.c_[d[0]*q+e[0]*a*w/2,yy+np.sin(ab)*b*h,d[1]*q+e[1]*a*w/2])
        G=np.array(G); m.grid(WM,G.transpose(1,0,2),smooth=False,flip=(np.cross(G[1,0]-G[0,0],G[0,1]-G[0,0])@np.array([-e[0],0,-e[1]]))<0)
        # foot block of the rib on the drum cornice
        with m.push(RY(pi/8+i*pi/4),T(0,SP,rr[0])): m.box(WM,-1.35,-.9,-1.6,1.35,.55,.9); m.box(WM,-1.5,.55,-1.4,1.5,.75,1.02)
    return TOP,rt
def ladder(*a): pass
def lantern(m,y0,rt):
    """marble lantern: platform, eight buttresses with volutes and shell niches, eight tall windows, fluted cone, gilt ball and cross; 22 m"""
    ap=rt*np.cos(pi/8)+.55; C8=lambda r:[tuple(corner(i,r/np.cos(pi/8))) for i in range(8)]
    m.prism(WM,C8(ap+.55),y0-.7,y0+.15); cornice(m,WM,C8(ap+.35)[::1],y0-.9,1.0,.65,True);
    # parapet of the walkway
    for i in range(8):
        a,b=corner(i-1,(ap+.45)/np.cos(pi/8)),corner(i,(ap+.45)/np.cos(pi/8)); L=np.hypot(*(b-a))
        with m.push(wallframe(a,b,y0+.15)):
            m.box(WM,0,0,-.16,L,.12,0); m.box(WM,0,.95,-.2,L,1.1,.04)
            if m.near:
                for q in np.arange(.25,L-.1,.28):
                    with m.push(T(q,.12,-.08)): m.lathe(WM,[(.05,0),(.085,.22),(.045,.5),(.07,.72),(.07,.83)],6)
            else: m.box(WM,0,.12,-.12,L,.95,-.04)
    R0=3.05                       # drum of the lantern, apothem
    m.prism(WM,C8(R0+.35),y0+.15,y0+1.35); m.sweep(WM,[(0,0),(.16,0),(.16,.12),(0,.2)],[(p[0],y0+1.35-.2,p[1]) for p in C8(R0+.35)],True)
    H=8.6; yb=y0+1.35; s=2*R0*np.tan(pi/8)
    for i in range(8):
        a,b=corner(i-1,R0/np.cos(pi/8)),corner(i,R0/np.cos(pi/8))
        with m.push(wallframe(a,b,yb)):
            o=round_arch(s/2,.35,.98,H-1.2,12); wall(m,WM,sbox(0,0,s,H),[dict(g=o,depth=.5,frame=(WM,.18,.1))])
            if m.near:
                m.box('iron',s/2-.02,.35,-.42,s/2+.02,H-.95,-.38)
                for q in np.arange(1.2,H-1.2,1.0): m.box('iron',s/2-.49,q,-.42,s/2+.49,q+.04,-.38)
        with m.push(RY(pi/8+i*pi/4)):       # the corner: a pilaster on the drum, then a flying buttress with a shell-headed passage
            r=R0/np.cos(pi/8); m.box(WM,-.3,yb,r-.3,.3,yb+H,r+.28,skip='b'); column(m,WM,0,r+.42,yb,yb+H,.2,cap='corinthian')
            ro=ap/np.cos(pi/8)*.985; zi=r+.3; zo=ro-.05; bh=5.2
            with m.push(T(0,yb-1.2,0),RY(-pi/2)):      # draw in the plane through the axis: local x = outward distance
                solid=Polygon([(zi,0),(zo,0),(zo,bh),(zo-.35,bh+.1),(zo-.55,bh+.75)]+[(zi+(zo-zi)*.62*(1-t)**1.7+.05,bh+.75+t*2.1) for t in np.linspace(.12,1,9 if m.near else 3)]+[(zi,bh+2.9)])
                ps=round_arch((zi+zo)/2-.02,.75,(zo-zi)*.56,2.75,10); m.extrude(WM,solid.difference(ps),-.36,.36,back=True,smooth=False)
                if m.near:
                    for sg in(-1,1):
                        with m.push(T(zo-.52,bh+.55,sg*.36 if sg>0 else -.36-.12)): m.lathe(WM,[(0,0),(.46,0),(.46,.12),(0,.12)],16) if False else None
                    th=np.linspace(0,2.2*2*pi,40); sp=np.c_[zo-.5+(.44*(1-th/16))*np.cos(th),bh+.62+(.44*(1-th/16))*np.sin(th)]
                    for sg in(-1,1): m.tube(WM,np.c_[sp,np.full(40,sg*.38)],.055,5)
            m.box(WM,-.48,yb-1.2,zo-.12,.48,yb-.9,zo+.12); m.box(WM,-.46,yb-1.2+bh,zo-.6,.46,yb-1.2+bh+.16,zo+.14)
            pilaster(m,WM,0,yb-1.0,yb-1.2+bh,.42,.1,z=zo)
            if m.near:   # niche in the outer face
                with m.push(T(0,yb+.7,zo+.02)): m.lathe(WM,[(.2,0),(.2,1.2),(.14,1.4),(0,1.45)],8,-pi/2,pi/2)
    yc=yb+H; P8=C8(R0+.32); band(m,WM,P8,yc,.35,.18,True); m.prism(WM,P8,yc,yc+.9); cornice(m,WM,P8,yc+.85,.8,.75,True,dent=.3)
    # attic with shell niches alternating with little volute blocks, then the fluted cone
    ya=yc+1.65; R1=R0-.1
    m.prism(WM,C8(R1),ya-.1,ya+1.5)
    for i in range(8):
        with m.push(RY(pi/8+i*pi/4),T(0,ya,R1/np.cos(pi/8))):
            m.lathe(WM,[(.36,0),(.4,.12),(.26,.25),(.3,.95),(.42,1.15),(.3,1.4),(.12,1.75),(.2,2.0),(0,2.35)],8 if m.near else 4)
        if m.near:
            with m.push(RY(i*pi/4),T(0,ya+.1,R1)): m.extrude(WM,circle(0,.65,.75,16).intersection(sbox(-1,.3,1,1.5)).difference(circle(0,.6,.52,14)),0,.12); m.lathe(WM,[(.5,.25),(.5,.6),(.35,.95),(0,1.1)],8,-pi/2,pi/2,scale=(1,.3))
    band(m,WM,C8(R1),ya+1.5,.25,.2,True)
    n=48 if m.near else 8; th=np.linspace(0,2*pi,n+1); hs=np.linspace(0,1,9 if m.near else 2); G=[]
    for t in hs:
        r=(R1+.05)*(1-t)**.92+.34*t; fl=1-(.07*np.abs(np.sin(th*8)) if m.near else 0)*(1-t*.6); G.append(np.c_[r*fl*np.sin(th),np.full(n+1,ya+1.7+t*5.9),r*fl*np.cos(th)])
    m.grid(WM,np.array(G)); yk=ya+7.6
    m.lathe(WM,[(.36,0),(.55,.1),(.55,.22),(.32,.35),(.28,.7),(.5,.85)] if False else [(.36,yk),(.55,yk+.1),(.55,yk+.22),(.3,yk+.38),(.26,yk+.7),(.46,yk+.85),(.3,yk+.95)],16)
    yb_=yk+.95+1.17; sg=36 if m.near else 10; a=np.linspace(-pi/2,pi/2,sg//2+1); m.lathe('gold',[(1.17*np.cos(t),yb_+1.17*np.sin(t)) for t in a],sg)       # Verrocchio's ball, 4 braccia (2.34 m)
    yx=yb_+1.17; m.lathe('gold',[(.16,yx-.05),(.2,yx+.15),(.09,yx+.3),(.09,yx+.4)],10); g=unary_union([sbox(-.1,0,.1,2.9),sbox(-.85,1.65,.85,1.85)]+[circle(x,y,.17,10) for x,y in((0,2.95),(-.9,1.75),(.9,1.75))]);
    with m.push(T(0,yx+.35,0),RY(pi/2)): m.extrude('gold',g,-.07,.07,back=True)
    return yx+3.35
def drum(m,y0,y1):
    """each side: panelled marble lower field with one great oculus; bare brick and stone toothing above, where the gallery was never begun by 1505"""
    s=2*F2*np.tan(pi/8); yr=y1-5.1; oc=(y0+yr)/2+.35
    for i in range(8):
        a,b=side(i)
        with m.push(wallframe(a,b,0)):
            O=circle(s/2,oc,3.95,48 if m.near else 20); inl=[]
            if m.lod<1:
                L=2.55
                for x0,x1 in((1.6,s/2-4.6),(s/2+4.6,s-1.6)): inl+=panels(x0,x1,y0+.8,yr-.5,3,[1,1],m)
                sq=sbox(s/2-4.4,oc-4.4,s/2+4.4,oc+4.4); inl.append((GM,sq.difference(sq.buffer(-.22,join_style=2)),0));
                for sx in(-1,1):
                    for sy in(-1,1):
                        tr=circle(s/2+sx*3.72,oc+sy*3.72,.36,12); inl.append((GM,tr.difference(circle(s/2+sx*3.72,oc+sy*3.72,.24,12)),0))
            put(m,WM,sbox(0,y0,s,yr),[dict(g=O,back=None,depth=.02)],inl); oculus(m,s/2,oc,3.95,2.35,1.55,4)
            m.box(GM,0,y0,0,s,y0+.35,.1,skip='kb'); m.box(WM,0,yr-.12,-.3,s,yr+.12,.22)
            # corner pilaster strips
            for x in(0,s):
                m.box(WM,x-(0 if x==0 else 1.05),y0,0,x+(1.05 if x==0 else 0),yr,.26,skip='kb')
                if m.near:
                    for k in range(4): q=y0+.6+k*(yr-y0-1)/4; m.box(GM,x+(.2 if x==0 else -.85),q,.26,x+(.85 if x==0 else -.2),q+(yr-y0-1)/4-.35,.275,skip='kb')
            # rough zone: courses of stone and brick with putlog holes and projecting toothing stones
            rng=np.random.default_rng(i); m.box('stone_pietraforte',0,yr+.12,-1.5,s,y1-.9,-.35,skip='kb',tint=(.84,.80,.76))
            if m.near:
                for y in (yr+.7,yr+2.95):          # putlog holes in two rows
                    for q in range(8): x=1.3+q*(s-2.6)/7+rng.uniform(-.15,.15); m.box('glass_dark',x-.11,y,-.36,x+.11,y+.24,-.345,skip='kb')
                for q in range(70 if m.cine else 22):   # stones left proud to bond a facing that never came
                    x=rng.uniform(.4,s-1.0); y=yr+.35+rng.integers(0,12)*.27; 
                    if y<y1-1.5: m.box('stone_pietraforte',x,y,-.36,x+rng.uniform(.25,.6),y+.2,-.35+rng.uniform(.03,.14),tint=rng.uniform(.85,1.1),skip='k')
                for q in range(9): x=1.2+q*(s-2.4)/8; m.box('stone_pietraforte',x-.2,yr+1.9,-.36,x+.2,yr+2.3,.42,tint=.95,skip='k')   # projecting beam stones (morse)
            m.box('brick_medieval',0,y1-1.25,-2.2,s,y1-.55,-.12,skip='b'); m.box('stone_pietraforte',-.05,y1-.55,-2.6,s+.05,y1+.02,.12)
# ------------------------------------------------------------------------------------------------------ tribunes
def octa(cx,cz,ap,ang,sides): pass
YC=23.4; YR=28.6; YT=34.3     # chapel wall top, wall behind the chapel roof, tribune half-dome springing
def tribune(m,i):
    """apse with five chapels: outer wall panelled like the aisles, tile lean-to, upper wall with spur buttresses and a tiled half dome. drawn facing +z"""
    with m.push(RY(i*pi/4)):
        # plan from Overture: outer face reaches 49.4 m from the centre, 37-42 wide; upper body 39.9 out, 21-22 wide
        zo=48.9; c=np.array([0,26.0]); Ro=zo-c[1]; k=np.tan(pi/8)
        ou=[(-Ro*1.0,c[1]-2.6),(-Ro*1.0,c[1]+Ro*k),(-Ro*k,zo),(Ro*k,zo),(Ro*1.0,c[1]+Ro*k),(Ro*1.0,c[1]-2.6)]
        ou=[(x*.81,z) for x,z in ou]
        for j in range(5):
            a,b=np.array(ou[j]),np.array(ou[j+1]); L=np.hypot(*(b-a))
            with m.push(wallframe(a,b,0)): flank_bay(m,L,YC,win=(L>8),edge=True)
        gallery(m,ou,YC-.3,3.1)
        P=np.array(ou); inn=[]; Ri=13.4; iz=[(-Ri*.82,c[1]-2),(-Ri*.82,c[1]+Ri*k),(-Ri*k*.95,c[1]+Ri),(Ri*k*.95,c[1]+Ri),(Ri*.82,c[1]+Ri*k),(Ri*.82,c[1]-2)]
        for j in range(5):   # chapel roofs
            a,b,e,f=ou[j],ou[j+1],iz[j+1],iz[j]; g=lambda p,y,q=0:(p[0],y,p[1]); slope(m,[g(a,YC+1.0),g(b,YC+1.0),g(e,YR),g(f,YR)],'roof_embrice')
            if j: ridge_tiles(m,g(a,YC+1.0),g(f,YR),'roof_embrice',.16)
        m.poly('stone_pietraforte',Polygon([(p[0],p[1]) for p in ou]).difference(Polygon(iz)),YC+1.0,plane='xz') if False else None
        for j in range(5):
            a,b=np.array(iz[j]),np.array(iz[j+1]); L=np.hypot(*(b-a))
            with m.push(wallframe(a,b,0)):
                inl=panels(.5,L-.5,YR+.5,YT-.6,max(2,int(L/1.7)),[1],m) if m.near else []
                ops=[dict(g=circle(L/2,YR+2.7,1.15,24),depth=1.1,frame=(WM,.3,.12),open_bottom=False)] if L>7 and 0<j<4 else []
                put(m,WM,sbox(0,YR-3,L,YT),ops,inl)
        gallery(m,iz,YT-.4,2.4,.8)
        # spur buttresses on the chapel roof: quarter arches in marble
        for j in range(1,5):
            p,q=np.array(iz[j]),np.array(ou[j]); d=(q-p)/np.hypot(*(q-p)); L=np.hypot(*(q-p))*.93
            with m.push(T(p[0],0,p[1]),RY(-np.arctan2(d[1],d[0]))):
                t=np.linspace(0,1,14 if m.near else 4); up=[(L*x,YT-1.2-(YT-1.2-YC-2.4)*x**1.25) for x in t]; sl=lambda x:YR+(YC+1-YR)*x/ (L/.93)
                pol=Polygon([(0,YR-2)]+[(L,YC)]+[(L,YC+2.6)]+up[::-1][1:]); m.extrude(WM,pol,-.55,.55,back=True,smooth=False)
                for x0,x1 in zip(up[:-1],up[1:]): m.add(WM,[(x0[0],x0[1]+.16,.7),(x1[0],x1[1]+.16,.7),(x1[0],x1[1]+.16,-.7),(x0[0],x0[1]+.16,-.7)],[[0,1,2],[0,2,3]]); m.add(WM,[(x0[0],x0[1]-.02,.7),(x1[0],x1[1]-.02,.7),(x1[0],x1[1]+.16,.7),(x0[0],x0[1]+.16,.7)],[[0,1,2],[0,2,3]]); m.add(WM,[(x1[0],x1[1]-.02,-.7),(x0[0],x0[1]-.02,-.7),(x0[0],x0[1]+.16,-.7),(x1[0],x1[1]+.16,-.7)],[[0,1,2],[0,2,3]])
                if m.near:
                    for sg in(1,-1):
                        with m.push(T(0,0,.555 if sg>0 else -.555),RY(0 if sg>0 else pi)): m.poly(GM,(lambda g: g if sg>0 else shapely.affinity.scale(g,-1,1,origin=(0,0)))(pol.buffer(-.35,join_style=2).difference(pol.buffer(-.55,join_style=2))),0)
        # tiled half dome over the five sides with white ribs, rising to the drum
        yb=YT+.9; n=26 if m.cine else 16 if m.near else 5; H=5.5; ap=np.array([0,c[1]-1.4]); tt=np.linspace(0,1,n+1); rng=np.random.default_rng(i)
        for j in range(5):
            a,b=np.array(iz[j]),np.array(iz[j+1])
            for q in range(n):
                f0,f1=np.cos(tt[q]*pi/2*.97),np.cos(tt[q+1]*pi/2*.97); h0,h1=yb+H*np.sin(tt[q]*pi/2*.97),yb+H*np.sin(tt[q+1]*pi/2*.97); lp=.04 if m.near else 0
                A=ap+(a-ap)*(f0*1.03+.0),ap+(b-ap)*(f0*1.03); B=ap+(b-ap)*f1*1.03,ap+(a-ap)*f1*1.03; L0=np.hypot(*(A[1]-A[0])); L1=np.hypot(*(B[1]-B[0])); s0=q*.75
                m.add('roof_embrice',[(A[0][0],h0+lp,A[0][1]),(A[1][0],h0+lp,A[1][1]),(B[0][0],h1,B[0][1]),(B[1][0],h1,B[1][1])],[[0,1,2],[0,2,3]],UV=[(-L0/2,s0),(L0/2,s0),(L1/2,s0+.75),(-L1/2,s0+.75)],tint=rng.uniform(.86,1.08))
            if j:
                pr=[];
                for q in range(n+1): f=np.cos(tt[q]*pi/2*.97)*1.03; p=ap+(a-ap)*f; pr.append((p[0],yb+H*np.sin(tt[q]*pi/2*.97)+.08,p[1]))
                m.tube(WM,pr,.36,6 if m.near else 4)
def flank_bay(m,L,H,win=True,edge=False,x0=0):
    """a stretch of the lower wall, 0..L wide, plinth to the foot of the gallery: three plinth steps, three panel zones, string courses"""
    with m.push(T(x0,0,0)):
        ops=[tall_window(m,L/2,6.4,2.5,9.6)] if win else []; inl=[]
        if m.lod<1:
            nx=max(2,int(round(L/1.42))); inl=panels(.2,L-.2,1.75,5.2,nx,[1],m)+panels(.2,L-.2,5.75,14.4,nx,[1,1],m)+panels(.2,L-.2,14.95,20.3,nx,[1],m)
            nb=nx*2; inl+=[(PM if q%2 else GM,sbox(.2+q*(L-.4)/nb+.08,20.95,.2+(q+1)*(L-.4)/nb-.08,H-.75),0) for q in range(nb)]
        if ops:
            u=ops[0]; clr=sbox(L/2-2.35,5.7,L/2+2.35,19.6); inl=[t for t in inl if not t[1].intersects(clr)];
        put(m,WM,sbox(0,0,L,H),ops,inl)
        m.box(WM,0,0,0,L,.55,.75,skip='kb'); m.box(WM,0,.55,0,L,1.1,.45,skip='kb'); m.box(GM,0,1.1,0,L,1.45,.24,skip='kb')
        for y,h,o,mt in((1.45,.16,.3,WM),(5.3,.14,.12,WM),(5.44,.16,.05,GM),(14.5,.16,.16,WM),(14.66,.18,.06,GM),(20.45,.16,.16,WM),(20.61,.2,.06,GM)):
            if m.near or y in(1.45,14.5): m.box(mt,0,y,0,L,y+h,o,skip='kb')
def dead_tribune(m,i):
    """Brunelleschi's exedra on a diagonal: five shell niches between paired half columns, entablature, conical tile roof"""
    with m.push(RY(i*pi/4)):
        cz=F2-.3; R=9.3; y0=27.4; H=6.4; seg=44 if m.near else 12
        m.prism(WM,[(R*1.0*np.sin(t)+0,cz+R*np.cos(t)) for t in np.linspace(-pi/2,pi/2,25)],YC-2,y0)
        sect=pi/5; Rr=R-.7
        for j in range(5):
            c=-pi/2+sect*(j+.5)
            with m.push(T(0,0,cz),RY(c)):
                hw=Rr*np.tan(sect/2)
                with m.push(T(-hw,0,Rr*1.0)):
                    o=round_arch(hw,y0+1.0,1.75,4.2,12); wall(m,WM,sbox(0,y0,2*hw,y0+H),[dict(g=o,depth=.001,back=None,frame=(WM,.16,.08))])
                with m.push(T(0,y0+1.0,Rr)):
                    m.lathe(WM,[(.875,0),(.875,3.32)]+[(.875*np.cos(t),3.32+.875*np.sin(t)) for t in np.linspace(.2,pi/2,6)],14 if m.near else 6,pi/2,3*pi/2); m.poly(WM,round_arch(0,0,1.75,4.2,12).intersection(sbox(-1,-1,1,.0)),0)
                    if m.cine:
                        for q in range(7): t=-pi/2+(q+.5)*pi/7; m.tube(WM,[(0,3.35,-.8),(np.sin(t)*.5,3.35+np.cos(t)*.5,-.62),(np.sin(t)*.85,3.35+np.cos(t)*.85,-.1)],.05,5)
            for s in(-1,1) if True else ():
                with m.push(T(0,0,cz),RY(c+s*(sect/2-.052))): column(m,WM,0,Rr+.12,y0+.2,y0+H,.3,seg=12 if m.near else 5)
        P=[(R*np.sin(t),cz+R*np.cos(t)) for t in np.linspace(-pi/2,pi/2,seg//2+1)]
        m.prism(WM,P,y0-.5,y0+.2); cornice(m,WM,P,y0-.7,.6,.35); m.prism(WM,[(p[0]*.985,cz+(p[1]-cz)*.985) for p in P],y0+H,y0+H+.8); cornice(m,WM,P,y0+H+.6,.95,.7,dent=.42)
        yt=y0+H+1.5; m.lathe('roof_embrice',[(R+.75,0),(0,4.0)],seg,-pi/2,pi/2,smooth=False) if False else None
        nr_=14 if m.near else 1; rng=np.random.default_rng(i)
        with m.push(T(0,0,cz)):
            for q in range(nr_):
                a_=(R+.65)*(1-q/nr_); b_=(R+.65)*(1-(q+1)/nr_); ya,yb=yt+4.0*q/nr_,yt+4.0*(q+1)/nr_; m.lathe('roof_embrice',[(a_+.03,ya+.03),(b_,yb)],seg,-pi/2,pi/2,tint=rng.uniform(.86,1.1),smooth=False)
def body(m):
    L=XE-XW; bays=4; w=(L-3.0)/bays
    for sgn in(1,-1):   # the two flanks; the north flank is the mirror image
        with m.push(S(1,1,sgn)):
            with m.push(T(0,0,AIS)):
                for b in range(bays):
                    with m.push(T(XW+1.5+b*w,0,0)):
                        door=b in(1,3); flank_bay(m,w,YC,win=False)
                        # each bay: buttress strip, two windows in the outer bays, a portal in bays 2 and 4 (Porta del Campanile / dei Canonici)
                        m.box(WM,-.95,0,0,.95,YC-.3,.62,skip='kb')
                        if m.near:
                            for q in range(5): yy=1.6+q*4.25; m.box(GM,-.62,yy,.62,.62,yy+3.7,.635,skip='kb'); m.box(WM,-.44,yy+.18,.635,.44,yy+3.52,.65,skip='kb')
                m.box(WM,XW,0,0,XW+1.5,YC,.62,skip='kb'); m.box(WM,XE-1.5,0,0,XE,YC,.3,skip='kb')
            path=[(XW,AIS),(XE,AIS)]; gallery(m,path,YC-.3,3.1)
            slope(m,[(XW,YC+1.0,AIS+.1),(XE+3,YC+1.0,AIS+.1),(XE+3,YC+7.0,NAV),(XW,YC+7.0,NAV)],'roof_embrice')
            # clerestory: one oculus per bay, panelled, with its own gallery
            y0,y1=YC+6.6,YC+18.0
            with m.push(T(0,0,NAV)):
                for b in range(bays):
                    x=XW+1.5+b*w
                    with m.push(T(x,0,0)):
                        oy=(y0+y1)/2+.4; O=circle(w/2,oy,2.55,40 if m.near else 16); inl=[]
                        if m.lod<1:
                            inl=panels(1.1,w/2-3.2,y0+.6,y1-.7,4,[1,1],m)+panels(w/2+3.2,w-1.1,y0+.6,y1-.7,4,[1,1],m); q=sbox(w/2-2.95,oy-2.95,w/2+2.95,oy+2.95); inl.append((GM,q.difference(q.buffer(-.16,join_style=2)),0))
                        put(m,WM,sbox(0,y0,w,y1),[dict(g=O,back=None,depth=.02)],inl); oculus(m,w/2,oy,2.55,1.7,1.0,3)
                        m.box(WM,-.8,y0,0,.8,y1,.55,skip='kb')
                        with m.push(T(0,0,0)):   # sloping spur under the aisle roof line
                            m.add(WM,[(-.55,y0-.2,6.8),(.55,y0-.2,6.8),(.55,y0+3.6,.5),(-.55,y0+3.6,.5)],[[0,1,2],[0,2,3]])
                            m.add(WM,[(-.55,y0-3.2,6.8),(-.55,y0-.2,6.8),(-.55,y0+3.6,.5),(-.55,y0-3.2,.5),(.55,y0-3.2,6.8),(.55,y0-.2,6.8),(.55,y0+3.6,.5),(.55,y0-3.2,.5)],[[0,1,2],[0,2,3],[4,6,5],[4,7,6]]); m.box(WM,-.55,YC,6.8,.55,y0-.2,7.4)
                m.box(WM,XW,y0,-.4,XW+1.5,y1,.5,skip='b'); m.box(WM,XE-1.5,y0,-.4,XE+2,y1,.2,skip='b')
            gallery(m,[(XW,NAV),(XE+1,NAV)],y1-.3,2.5,.85)
            slope(m,[(XW-.3,y1+.7,NAV+.1),(XE+3,y1+.7,NAV+.1),(XE+3,y1+5.4,0),(XW-.3,y1+5.4,0)],'roof_embrice')
    ridge_tiles(m,(XW,YC+18+5.4,0),(XE+3,YC+18+5.4,0),'roof_embrice',.2)
    portals(m,w)
def portal(m,x,z,w=2.7,h=6.2,rich=1.0):
    """projecting marble portal with steep gable, on the plane z"""
    with m.push(T(x,0,z)):
        o=rect(0,.75,w,h-.75); g0=pointed(0,.75,w+2.6,h+2.6,1.0,10)
        m.box('stone_serena',-w/2-1.8,0,0,w/2+1.8,.25,2.0,skip='kb'); m.box('stone_serena',-w/2-1.5,.25,0,w/2+1.5,.5,1.6,skip='kb'); m.box('stone_serena',-w/2-1.2,.5,0,w/2+1.2,.75,1.2,skip='kb')
        body_=Polygon([(-w/2-1.7,.5),(w/2+1.7,.5),(w/2+1.7,h+1.2),(0,h+5.8),(-w/2-1.7,h+1.2)]); arch=pointed(0,.75,w+1.7,h+1.9,1.0,10)
        m.extrude(WM,body_.difference(arch),0,1.05,smooth=False)
        for k in range(3 if m.near else 1):       # receding orders, alternating marbles
            a=pointed(0,.75,w+1.7-k*.56,h+1.9-k*.44,1.0,10); b=pointed(0,.75,w+1.7-(k+1)*.56,h+1.9-(k+1)*.44,1.0,10); zf=1.0-k*.3; m.extrude((GM,WM,PM)[k],a.difference(b),zf-.32,zf-.12)
        inner=pointed(0,.75,w+.1,h+.6,1.0,10); ty=sbox(-w,h,w,h+9).intersection(inner)
        m.poly('majolica' if False else WM,ty,.12); m.box(WM,-w/2-.3,h-.45,.0,w/2+.3,h,.3)
        wall(m,WM,sbox(-w/2-.05,.75,w/2+.05,h-.45),[dict(g=rect(0,.75,w,h-1.2),depth=.35,back='wood_dark',leaves=True)],z=.1)
        for s in(-1,1):
            m.box(WM,s*(w/2+1.4)-.38,.5,1.0,s*(w/2+1.4)+.38,h+1.4,1.5,skip='b')
            with m.push(T(s*(w/2+1.4),h+1.4,1.2)): m.lathe(WM,[(.42,0),(.5,.1),(.3,.4),(.05,2.6),(.16,2.75),(0,3.1)],4 if not m.cine else 8,a0=pi/4,a1=2*pi+pi/4,smooth=False)
        for s in(-1,1): statue(m,s*.55,h+.05,.5,1.25,WM,3+s)
        statue(m,0,h+.05,.42,1.6,WM,2)
        for s in(-1,1):
            n=7
            for q in range(n):
                t=(q+.5)/n;
                with m.push(T(s*(w/2+1.7)*(1-t),h+1.25+4.6*t,.8)): m.lathe(WM,[(0,-.05),(.16,.1),(.1,.26),(0,.36)],6 if m.near else 3)
        with m.push(T(0,h+5.7,.7)): m.lathe(WM,[(.14,0),(.12,.4),(.32,.65),(.18,.95),(0,1.3)],8 if m.near else 4)
def portals(m,w):
    for sgn in(1,-1):
        with m.push(S(1,1,sgn)):
            portal(m,XW+1.5+1.5*w,AIS); portal(m,XW+1.5+3.5*w-.8,AIS,3.0,6.6)
            with m.push(T(0,0,AIS)):   # windows: two per bay in the first two bays (small old module), one either side of the doors
                for x in (XW+1.5+w*.3,XW+1.5+w*.72,XW+1.5+w*2.5,XW+1.5+w*3.16):
                    o=tall_window(m,x,6.6,1.9,9.2,2.0); d=o['depth']; m.box('glass_dark',x-1.2,6.4,.0,x+1.2,16.4,.02) if False else None; window_box(m,o,x)
def window_box(m,o,x):
    # shallow recess in front of the already closed wall: the reveal is built outwards in a marble surround .5 m deep
    g=o['g']; fr=g.buffer(.3,join_style=2).difference(g); m.extrude(WM,fr,0,.52); m.poly('glass_dark',g,.015)
def facade(m):
    """west front in 1505: Arnolfo's marble-faced lower part with three portals and statue niches, stopping unfinished a little above the side doors
    (about 18 m; the Opera museum model shows the same limit), bare rubble and brick above to the nave gable"""
    H=18.0
    with m.push(T(XW,0,0),RY(-pi/2)):     # facing west: local x runs north(-) to south(+)... x = +z world, z out
        W=AIS+.6; yN=YC+18.0; big=Polygon([(-W,0),(W,0),(W,YC+1.0),(NAV+.4,YC+7.0),(NAV+.4,yN+.7),(0,yN+5.4),(-NAV-.4,yN+.7),(-NAV-.4,YC+7.0),(-W,YC+1.0)])
        rough=big.intersection(sbox(-99,H-2,99,99)); ocu=[dict(g=circle(0,33.5,2.9,40),depth=1.4,frame=('brick_medieval',.45,.06),open_bottom=False)]+[dict(g=circle(s*15.6,21.4,1.7,30),depth=1.2,frame=('brick_medieval',.35,.05),open_bottom=False) for s in(-1,1)]
        wall(m,'stone_pietraforte',rough,ocu,tint=(.84,.80,.76))
        rng=np.random.default_rng(1296)
        if m.near:      # toothing for the never-finished revetment, putlog holes, brick patches
            free=lambda b: rough.buffer(-.5).contains(b) and not any(o['g'].buffer(.7).intersects(b) for o in ocu)
            for y in np.arange(H+1.2,44,2.1):
                for x in np.arange(-W+1.2,W-1,2.6):
                    b=sbox(x,y,x+.24,y+.26)
                    if free(b): m.box('glass_dark',x,y,0,x+.24,y+.26,.012,skip='kb')
            for q in range(420 if m.cine else 110):
                x=rng.uniform(-W+.6,W-1.4); y=H+.2+rng.integers(0,95)*.27; b=sbox(x,y,x+rng.uniform(.25,.65),y+.2)
                if free(b): m.box('stone_pietraforte',*b.bounds[:2],0,*b.bounds[2:],rng.uniform(.03,.13),tint=rng.uniform(.85,1.1),skip='k')
            for c0,c1,h0,h1 in((-W+.1,-W+1.0,H,YC+.8),(W-1.0,W-.1,H,YC+.8)):   # brick quoins ready for the facing
                for q in np.arange(h0,h1,.55): m.box('brick_medieval',c0,q,0,c1-(.25 if int(q/.55)%2 else 0),q+.27,.06,skip='k')
        # the marble front: strongly stepped top edge
        st=[(-W,0),(W,0),(W,H-1.2),(15.2,H-1.2),(15.2,H+.2),(9.6,H+.2),(9.6,H+1.3),(4.4,H+1.3),(4.4,H+.4),(-3.8,H+.4),(-3.8,H+1.6),(-9.8,H+1.6),(-9.8,H-.6),(-15.6,H-.6),(-15.6,H-1.9),(-W,H-1.9)]
        doors=[(0,4.1,8.6),(-13.6,2.9,6.2),(13.6,2.9,6.2)]; inl=[]
        if m.lod<1:
            for a,b in((-20.4,-17.6),(-9.6,-5.4),(5.4,9.6),(17.6,20.4)): inl+=panels(a,b,1.6,4.4,2,[1],m)+panels(a,b,11.3,15.6,2,[1],m)
        with m.push(T(0,0,.85)):
            put(m,WM,Polygon(st),[dict(g=rect(x,0,w+2.2,h+.5),back=None,depth=.85) for x,w,h in doors],inl)
        m.reveal(WM,np.array(st)[1:],0,.85,closed=False,outward=True,smooth=False)
        for k in range(9):   # striped courses on the pilasters
            pass
        for x in(-W+.8,-9.95+.0,-5.0,5.0,9.95,W-.8):   # four great piers and the corner piers
            m.box(WM,x-.75,0,.85,x+.75,H-2.0,1.5,skip='kb')
            if m.near:
                for q in range(6): m.box((GM,PM)[q%2],x-.5,1.8+q*2.4,1.5,x+.5,3.9+q*2.4,1.515,skip='kb')
        for y,h_,o,mt in((0,1.2,.5,WM),(1.2,.3,.3,GM),(4.7,.3,.35,WM),(5.0,.25,.15,GM),(10.3,.35,.4,WM),(10.65,.25,.2,PM),(16.0-.4,.35,.45,WM)):
            for a,b in((-W,-15.9),(-11.3,-3.2),(3.2,11.3),(15.9,W)): m.box(mt,a,y,.85,b,y+h_,.85+o,skip='kb')
        for x,w,h in doors:
            with m.push(T(0,0,-.1)): portal(m,x,.0,w,h)
        # tabernacles with seated evangelists beside the main door and standing figures above (Donatello's St John and companions stood here)
        for n,x in enumerate((-7.45,-3.55,3.55,7.45)):
            niche(m,x,5.5 if True else 0,.9,1.7,3.9); statue(m,x,5.75,1.15,2.5,WM,20+n,seated=True)
        for n,x in enumerate((-18.7,-10.6,10.6,18.7,-6.4,6.4)): niche(m,x,11.2,.9,1.25,3.1); statue(m,x,11.4,1.12,1.95,WM,30+n)
def niche(m,x,y,z,w,h):
    d=.55;
    with m.push(T(x,y,z)):
        for s in(-1,1):
            if m.near: column(m,PM,s*(w/2+.12),.42,0,h*.62,.1,seg=8,cap='doric')
            m.box(WM,s*(w/2+.12)-.14,h*.62,0,s*(w/2+.12)+.14,h*.68,.6)
        m.box(WM,-w/2-.35,-.35,0,w/2+.35,0,.75); a=pointed(0,h*.1,w,h*.82,1,8)
        g=Polygon([(-w/2-.28,h*.68),(w/2+.28,h*.68),(0,h*1.38)]).difference(a); m.extrude(WM,g,.0,.6,smooth=False); m.poly(GM,a.intersection(sbox(-9,0,9,h*.68)),.02)
        with m.push(T(0,h*1.36,.35)): m.lathe(WM,[(.06,0),(.14,.18),(0,.42)],6)
def build(m):
    y0=YC+18.0-1.2
    body(m);
    for i in(0,2,4): tribune(m,i)
    for i in(1,3,5,7):
        dead_tribune(m,i)
        # sacristy blocks in the diagonal corners, below the exedrae
        with m.push(RY(i*pi/4)):
            hw=11.2 if i in(1,3) else 10.2; zz=35.4; P=[(-hw,20),(-hw,zz-3.4),(-hw+5.2,zz),(hw-5.2,zz),(hw,zz-3.4),(hw,20)]
            for j in range(5):
                a,b=np.array(P[j]),np.array(P[j+1]); L=np.hypot(*(b-a))
                with m.push(wallframe(a,b,0)): flank_bay(m,L,YC,win=False)
            gallery(m,P,YC-.3,3.1); m.poly('roof_embrice',Polygon(P),YC+1.2,plane='xz'); m.prism(WM,[(p[0]*.86,20+(p[1]-20)*.86) for p in P],YC,27.0)
    # octagon body between the roofs and the drum
    m.prism(WM,[tuple(corner(i,CR-.05)) for i in range(8)],YC,y0,top=False)
    gallery(m,[tuple(corner(i,CR)) for i in range(8)],y0-2.6,2.6,.85,closed=True)
    drum(m,y0,SP); T_,rt=dome(m); top=lantern(m,T_,rt); facade(m)
    m.info=dict(top=top,lantern_base=T_,drum0=y0)
if __name__=='__main__':
    m=Mesh(0); build(m); D=merged(m); print({k:len(v[4]) for k,v in D.items()},sum(len(v[4]) for v in D.values()),m.info)
