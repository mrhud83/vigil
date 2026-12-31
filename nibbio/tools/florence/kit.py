"""Repeated parts: city wall, wall tower, gate, people, stalls, carts, boats, cloth works. python3 kit.py -> data/florence/landmarks/kit/*.glb + kit.json.
Every part stands on y = 0. For walls +z looks out of the city. cloth_awning in people and cloth works is near white: the runtime dyes it per instance."""
from lib import *
from arch import *
from bridges import *
from duomo import WM,GM,PM,statue
SKIN=(1.05,.86,.72); CL='cloth_awning'
# ------------------------------------------------------------------------------ walls
CUR=12.0
def curtain(m):
    """third circuit, 1284-1333. Height and thickness after Villani (20 braccia with the battlements, 3.5 thick; 1 braccio = 0.583 m)"""
    L=CUR; H=10.0; t=2.04; rng=np.random.default_rng(3)
    holes=[dict(g=rect(x,y,.16,.18),depth=.35,back=GD) for y in(2.6,5.0,7.4) for x in np.arange(1.2,L,2.4)] if m.near else []
    slit=[dict(g=rect(6.0,4.2,.22,1.3),depth=.7,back=GD)]
    with m.push(T(-L/2,0,t/2)):
        wall(m,PF,sbox(0,-4,L,H),holes+slit); blocks(m,PF,sbox(0,-.5,L,H),[h['g'].buffer(.03) for h in holes+slit],ch=(.24,.42),bl=(.35,1.0),proud=(.01,.06),seed=5)
        m.box(PF,0,-4,0,L,.7,.32,skip='kb'); 
        m.box(PF,0,H-.05,0,L,H+.12,.14,skip='k')
    m.quad(PF,(L/2,-4,-t/2),(-L/2,-4,-t/2),(-L/2,H-.9,-t/2),(L/2,H-.9,-t/2)); m.quad('paving_flag',(-L/2,H-.9,t/2-.6),(L/2,H-.9,t/2-.6),(L/2,H-.9,-t/2),(-L/2,H-.9,-t/2)); m.quad(PF,(L/2,H-.9,t/2-.6),(-L/2,H-.9,t/2-.6),(-L/2,H+.1,t/2-.6),(L/2,H+.1,t/2-.6))
    if m.near: [m.box(PF,x-.35,H-1.5,-t/2-.5,x+.35,H-.9,-t/2,skip='b') for x in(-4,0,4)]
    merlons(m,PF,(-L/2,t/2),(L/2,t/2),H+.1,w=1.35,gap=1.05,h=1.55,t=.6)
def wtower(m,H=23.3,W=8.2,D=6.4):
    """wall tower: 40 braccia high, 14 wide, standing out of the curtain, open towards the town with timber floors"""
    z0,z1=-2.2,D-2.2; P=[(-W/2,z1),(W/2,z1),(W/2,z0),(-W/2,z0)]
    for i in range(4):
        a,b=P[i],P[(i+1)%4]; L=W if i%2==0 else D
        with m.push(wallframe(a,b,0)):
            if i==2: ops=[dict(g=round_arch(L/2,0,4.4,7.0),depth=1.1,open_bottom=True),dict(g=round_arch(L/2,9.0,3.8,5.2),depth=1.1),dict(g=round_arch(L/2,16.2,3.0,4.2),depth=1.1)]
            else: ops=[dict(g=rect(L/2,y,.3,1.5),depth=.8,back=GD) for y in(6,12.5,18.5)]
            wall(m,PF,sbox(0,-4,L,H),ops); blocks(m,PF,sbox(0,0,L,H),[o['g'].buffer(.05) for o in ops],ch=(.28,.46),bl=(.4,1.1),proud=(.01,.06),seed=20+i)
    Q=offs_(P,.0); ledge=offs_(P,.38)
    for i in range(4): corbel_table(m,PF,P[i],P[(i+1)%4],H-1.1,1.1,.38,.95); merlons(m,PF,ledge[i],ledge[(i+1)%4],H,w=1.2,gap=.95,h=1.5,t=.45,base=.9)
    m.poly('paving_brick',sbox(-W/2,-z1,W/2,-z0),H+.05,plane='xz') if False else m.quad('paving_brick',(-W/2,H+.05,z1),(W/2,H+.05,z1),(W/2,H+.05,z0),(-W/2,H+.05,z0))
def offs_(P,o): c=np.mean(P,0); return [(p[0]+o*np.sign(p[0]-c[0]),p[1]+o*np.sign(p[1]-c[1])) for p in P]
def wgate(m,H=34.0,W=13.0,D=9.5):
    """city gate at its first height (cut down only from the 1520s; San Niccolo kept its own). Great arch, painted lunette, timber leaves, lily shields; floors open to the town in stacked arches"""
    z0,z1=-4.0,D-4.0; P=[(-W/2,z1),(W/2,z1),(W/2,z0),(-W/2,z0)]
    for i in range(4):
        a,b=P[i],P[(i+1)%4]; L=W if i%2==0 else D
        with m.push(wallframe(a,b,0)):
            if i==0: ops=[dict(g=round_arch(L/2,0,4.7,7.2,18),depth=1.6,open_bottom=True)]+[dict(g=rect(x,y,.45,1.6),depth=.9,back=GD) for y in(16.5,24.5) for x in(L*.28,L*.72)]
            elif i==2: ops=[dict(g=round_arch(L/2,0,5.2,8.2,18),depth=1.6,open_bottom=True)]+[dict(g=round_arch(L/2,y,w,h,14),depth=1.3,back=GD) for y,w,h in((11.0,6.4,7.4),(20.4,5.6,6.6),(28.6,2.2,3.0))]
            else: ops=[dict(g=rect(L/2,y,.35,1.6),depth=.9,back=GD) for y in(9.5,17,25)]
            wall(m,PF,sbox(0,-4,L,H),ops); blocks(m,PF,sbox(0,0,L,H),[o['g'].buffer(.65 if o['g'].area>8 else .05) for o in ops]+([rect(L/2,8.6,5.4,4.4)] if i==0 else []),ch=(.34,.55),bl=(.5,1.4),proud=(.02,.08),seed=40+i)
            for o in ops:
                if o['g'].area>8: voussoirs(m,PF,o['g'],15,.6,.1,seed=i)
            if i==0:
                g=round_arch(L/2,8.8,4.6,4.0,16); m.extrude(ST,g.buffer(.25).difference(g),0,.2); m.poly('wall_plaster_rose',g,.03,tint=(.75,.72,1.1)); 
                for k,(xx,c) in enumerate(((-1.1,(1.25,.5,.35)),(0,(.35,.45,1.2)),(1.1,(1.3,.95,.4)))): m.poly('wall_plaster_rose',round_arch(L/2+xx,8.95,.85,2.4+.4*(k==1),8),.045,tint=c); m.poly('gold',circle(L/2+xx,10.85+.4*(k==1),.32,14),.05); m.poly('wall_plaster_rose',circle(L/2+xx,10.82+.4*(k==1),.2,10),.06,tint=SKIN)
                for xx in(-3.6,3.6): 
                    s=Polygon([(L/2+xx-.55,14.6),(L/2+xx+.55,14.6),(L/2+xx+.5,13.7),(L/2+xx,13.1),(L/2+xx-.5,13.7)]); m.extrude(WM,s,0,.18); m.poly('wall_plaster_rose',s.buffer(-.1).intersection(circle(L/2+xx,14.0,.3,10).union(sbox(L/2+xx-.09,13.3,L/2+xx+.09,14.45)).union(sbox(L/2+xx-.35,13.75,L/2+xx+.35,13.85))),.19,tint=(1.2,.3,.22))
    # leaves folded back against the passage, vault of the passage
    for s in(-1,1): m.box('wood_dark',s*2.35-.1,0,z1-4.1,s*2.35+.1,5.6,z1-1.7); m.quad(PF,*([(s*2.6,0,z1-1.6),(s*2.6,0,z0+1.6),(s*2.6,8,z0+1.6),(s*2.6,8,z1-1.6)] if s<0 else [(s*2.6,0,z0+1.6),(s*2.6,0,z1-1.6),(s*2.6,8,z1-1.6),(s*2.6,8,z0+1.6)]))
    m.quad(PF,(-2.6,7.9,z0+1.6),(2.6,7.9,z0+1.6),(2.6,7.9,z1-1.6),(-2.6,7.9,z1-1.6)); m.quad('paving_flag',(-2.7,.04,z1+4),(2.7,.04,z1+4),(2.7,.04,z0-3),(-2.7,.04,z0-3))
    ledge=offs_(P,.6)
    for i in range(4): corbel_table(m,PF,P[i],P[(i+1)%4],H-1.7,1.7,.6,1.25); merlons(m,PF,ledge[i],ledge[(i+1)%4],H,w=1.4,gap=1.1,h=1.7,t=.5,base=1.0)
    m.quad('paving_brick',(-W/2,H+.05,z1),(W/2,H+.05,z1),(W/2,H+.05,z0),(-W/2,H+.05,z0))
    # timber bridge over the ditch
    if True:
        m.box('wood_dark',-2.6,.02,z1+3.8,2.6,.22,z1+26); [m.box('wood_dark',s*2.5-.07,.2,z1+4,s*2.5+.07,1.15,z1+26) for s in(-1,1)] if m.near else None
# ------------------------------------------------------------------------------ people. origin at the feet, facing +z
def person(m,kind,seed=0):
    rng=np.random.default_rng(seed); n=9 if m.near else 5; th=np.linspace(0,2*pi,n*(2 if m.near else 1)+1)
    def robe(rows,f=7,mat=CL,t=(1,1,1),amp=.1):
        G=[np.c_[a*(1+amp*np.sin(f*th+y*3)*(1-y/2))*np.sin(th),np.full(len(th),y),b*(1+amp*np.sin(f*th+y*3)*(1-y/2))*np.cos(th)] for y,a,b in rows]; m.grid(mat,np.array(G),tint=t)
    def limb(p,r,mat=CL,t=(1,1,1)): m.tube(mat,p,r,7 if m.near else 4,tint=t)
    long=kind in('gown','woman','friar'); H=1.66 if kind=='woman' else 1.72
    if kind=='sit':
        with m.push(T(0,-.42,0)): 
            robe([(.78,.23,.2),(1.0,.18,.13),(1.25,.2,.13),(1.42,.19,.11),(1.5,.07,.06)]); [limb([(s*.1,.88,.0),(s*.13,.92,.42),(s*.12,.5,.48)],[.09,.085,.06]) for s in(-1,1)]; m.box('wood_dark',-.2,.42,-.2,.2,.84,.2)
            head(m,1.67,kind); [limb([(s*.2,1.4,0),(s*.29,1.15,.08),(s*.14,1.05,.34)],[.06,.055,.04]) for s in(-1,1)]
        return
    if long: robe([(.03,.27,.25),(.4,.23,.21),(.8,.19,.16),(1.0,.165,.125),(1.2,.19,.13),(1.38,.195,.11),(1.46,.12,.085),(1.5,.06,.055)],f=8 if kind!='friar' else 6)
    else:
        robe([(.72,.24,.2),(.9,.19,.15),(1.0,.165,.125),(1.2,.19,.13),(1.38,.195,.11),(1.46,.12,.085),(1.5,.06,.055)],f=9)
        hose=[(.8,.12,.1),(.3,.28,.25),(.95,.9,.85),(.2,.24,.45)][seed%4]
        a=.16 if kind!='worker' else .22
        for s in(-1,1): limb([(s*.09,.85,0),(s*.1,.48,s*a*.7),(s*.1,.08,s*a-.02*(s<0))],[.085,.062,.042],'wall_plaster_rose',np.array(hose)); limb([(s*.1,.05,s*a-.04),(s*.1,.035,s*a+.16)],[.045,.03],'wood_dark')
    if kind=='friar': limb([(-.17,1.0,.05),(0,1.0,.14),(.17,1.0,.05)],[.012]*3,'rope'); limb([(-.12,1.44,-.1),(0,1.42,-.16),(.12,1.44,-.1)],[.06,.09,.06])
    head(m,H+.0,kind)
    if kind=='worker': A=[[(-.2,1.4,0),(-.32,1.55,.1),(-.25,1.8,.22)],[(.2,1.4,0),(.32,1.2,.1),(.2,1.15,.32)]]
    elif kind=='porter': A=[[(-.2,1.4,0),(-.33,1.55,0),(-.22,1.72,-.02)],[(.2,1.4,0),(.33,1.55,0),(.22,1.72,-.02)]]; m.lathe(CL,[(0,1.62),(.2,1.66),(.27,1.8),(.24,1.98),(.1,2.08),(0,2.1)],8,scale=(1.35,.9),tint=(.72,.6,.42))
    elif kind=='basket': A=[[(-.2,1.4,0),(-.3,1.18,.08),(-.28,.98,.18)],[(.2,1.4,0),(.33,1.2,.03),(.3,1.05,.24)]]; m.push(T(.3,.78,.26)); m.lathe('wood_shutter_brown',[(.0,.0),(.13,0),(.18,.2)],9,tint=(1.6,1.3,.8)); m.lathe('wall_plaster_rose',[(.17,.18),(.12,.24),(0,.26)],9,tint=(.6,.8,.25)); m.pop()
    else: A=[[(-.2,1.4,0),(-.29,1.15,.04),(-.2,.95,.2)],[(.2,1.4,0),(.29,1.15,-.02),(.24,.92,.1)]]
    for a in A: limb(a,[.065,.058,.04]); 
    if m.near:
        for a in A: m.lathe('wall_plaster_rose',[(0,-.05),(.035,0),(0,.05)],5,tint=SKIN) if False else m.tube('wall_plaster_rose',[a[-1],tuple(np.array(a[-1])*1.0+np.array([0,.0,.07]))],[.032,.02],5,tint=SKIN)
def head(m,y,kind):
    n=10 if m.near else 5
    with m.push(T(0,y-.1,.02)):
        m.tube('wall_plaster_rose',[(0,-.16,-.01),(0,-.05,0)],[.05,.05],6,tint=SKIN); m.lathe('wall_plaster_rose',[(0,-.13),(.055,-.105),(.078,-.03),(.085,.03),(.06,.1),(0,.12)],n,scale=(.9,1.08),tint=SKIN)
        dk=(.35,.26,.2)
        if kind=='woman': m.lathe('wall_plaster_white',[(.13,-.2),(.11,-.05),(.105,.05),(.07,.125),(0,.145)],n,pi*.32,pi*1.68,tint=(1.15,1.13,1.08))
        elif kind=='friar': m.lathe('wall_plaster_rose',[(.09,-.02),(.095,.05),(.07,.09)],n,tint=dk)
        elif kind in('gown','porter'): m.lathe('wall_plaster_rose',[(.092,.03),(.098,.06),(.1,.15),(0,.165)],n,tint=(.95,.22,.18)); m.lathe('wall_plaster_rose',[(.09,-.1),(.093,.04)],n,pi*.35,pi*1.65,tint=dk)
        elif kind=='worker': m.lathe('wall_plaster_white',[(.09,.02),(.1,.08),(.06,.14),(0,.15)],n,tint=(1.05,1,.9))
        else: m.lathe('wall_plaster_rose',[(.095,-.09),(.1,.03),(.07,.11),(0,.13)],n,pi*.3,pi*1.7,tint=dk); m.lathe('wall_plaster_rose',[(.12,.055),(.1,.1),(0,.14)],n,tint=(.25,.27,.3))
        if m.near: m.box('wall_plaster_rose',-.012,-.03,.08,.012,.015,.108,tint=SKIN)
PEOPLE=dict(p_tunic=('tunic',0),p_tunic2=('tunic',2),p_gown=('gown',1),p_woman=('woman',2),p_basket=('basket',3),p_friar=('friar',4),p_porter=('porter',1),p_worker=('worker',3),p_sit=('sit',5))
# ------------------------------------------------------------------------------ trade
def goods(m,x0,x1,y,z0,z1,seed):
    rng=np.random.default_rng(seed); 
    for i in range(int((x1-x0)/.42)):
        x=x0+.2+i*.42; c=[(.55,.85,.22),(1.2,.75,.2),(.95,.3,.2),(1.2,1.1,.85),(.8,.55,.3)][rng.integers(5)]
        for z in np.arange(z0+.2,z1-.1,.42):
            with m.push(T(x,y,z)): m.lathe('wood_shutter_brown',[(.12,0),(.18,.13),(.17,.13)],8,tint=(1.7,1.35,.8)); m.lathe('wall_plaster_rose',[(.17,.12),(.13,.2),(.05,.235),(0,.24)],7,tint=c)
def cloth(m,x0,x1,y0,z0,y1,z1,sag=.12,nx=8,nz=5,tint=(1,1,1)):
    G=np.array([[(x0+(x1-x0)*u,y0+(y1-y0)*v-sag*np.sin(pi*u)*np.sin(pi*(.15+.7*v)),z0+(z1-z0)*v) for u in np.linspace(0,1,nx if m.near else 3)] for v in np.linspace(0,1,nz if m.near else 2)]); m.grid(CL,G,tint=tint,flip=True)
def stall(m,seed=0,big=False):
    W=3.6 if big else 2.6; [m.tube('wood_dark',[(x,0,z),(x,h,z)],.045,5) for x in(-W/2,W/2) for z,h in((-.9,2.75),(1.0,2.15))]
    m.box('wood_dark',-W/2+.1,.78,-.35,W/2-.1,.86,.85); 
    if m.near: [m.box('wood_dark',x-.05,0,z-.05,x+.05,.78,z+.05) for x in(-W/2+.3,W/2-.3) for z in(-.2,.7)]; goods(m,-W/2+.15,W/2-.15,.86,-.3,.8,seed); 
    cloth(m,-W/2-.25,W/2+.25,2.1,1.45,2.8,-1.05); 
    if m.near:
        for x in(-W/2-.5,W/2+.45): m.push(T(x,0,.2)); barrel(m); m.pop()
def barrel(m): m.lathe('wood_shutter_brown',[(0,.0),(.24,0),(.3,.4),(.24,.82),(.22,.82),(.22,.78),(0,.78)],10,tint=(1.3,1.0,.7)); [m.lathe('iron',[(.27,y-.02),(.278,y),(.27,y+.02)],10) for y in(.14,.66)] if m.near else None
def barrels(m):
    for x,z in((0,0),(.68,.1),(.3,.62)): m.push(T(x,0,z)); barrel(m); m.pop()
    m.push(T(.34,.85,.2)); barrel(m); m.pop()
def wood(m):
    rng=np.random.default_rng(2)
    for r in range(6 if m.near else 0):
        for i in range(12): x=-1.3+i*.24+rng.normal(0,.02); m.push(T(x,.12+r*.21,0),RX(pi/2)); m.lathe('wood_dark',[(0,-.5),(rng.uniform(.08,.115),-.5),(.1,.5),(0,.5)],6,tint=(1.5,1.3,1.0)); m.pop()
    if not m.near: m.box('wood_dark',-1.4,0,-.5,1.4,1.3,.5,tint=(1.3,1.1,.9))
def wheel(m,x,y,z,R):
    with m.push(T(x,y,z),RY(pi/2)):
        g=circle(0,0,R,20 if m.near else 8); m.extrude('wood_dark',g.difference(circle(0,0,R-.1,20 if m.near else 8)),-.05,.05,back=True,tint=(1.3,1.15,1)); 
        for k in range(4 if m.near else 2): m.extrude('wood_dark',shapely.affinity.rotate(sbox(-.035,-R+.05,.035,R-.05),k*45,origin=(0,0)),-.03,.03,back=True,smooth=False)
        m.push(RX(pi/2)); m.lathe('wood_dark',[(0,-.14),(.1,-.14),(.1,.14),(0,.14)],8); m.pop()
def beast(m,ox=True):
    t=(1.35,1.3,1.18) if ox else (.55,.42,.33); s=1.0 if ox else .92; mt='wall_plaster_rose'
    with m.push(S(s)):
        m.tube(mt,[(0,1.05,-1.0),(0,1.12,-.8),(0,1.1,-.2),(0,1.15,.45),(0,1.2,.75)],[.16,.34,.38,.34,.2],10 if m.near else 5,tint=t)
        m.tube(mt,[(0,1.2,.65),(0,1.38,1.05),(0,1.4,1.2)] if ox else [(0,1.2,.6),(0,1.6,1.0),(0,1.68,1.1)],[.24,.18,.15] if ox else [.2,.13,.12],8 if m.near else 5,tint=t); hy=1.36 if ox else 1.66; m.tube(mt,[(0,hy,1.15),(0,hy-.16,1.42),(0,hy-.24,1.58)],[.15,.11,.085],8 if m.near else 4,tint=t)
        for x in(-.2,.2):
            for z,k in((-.75,-.06),(.5,.05)): m.tube(mt,[(x,1.0,z),(x*1.05,.55,z+k),(x,.28,z-.02),(x,0,z+.03)],[.13,.075,.05,.055],6 if m.near else 4,tint=t)
            if ox: m.tube('wall_plaster_white',[(x*.4,1.5,1.16),(x*1.3,1.58,1.18),(x*1.7,1.82,1.22)],[.035,.028,.008],5)
            else: m.tube(mt,[(x*.35,1.78,1.05),(x*.55,2.02,1.05)],[.035,.01],5,tint=t)
        m.tube(mt,[(0,1.2,-1.1),(0,.95,-1.2),(0,.5,-1.18)],[.03,.025,.045],5,tint=np.array(t)*.8)
def cart(m):
    for x in(-.62,.62): m.push(T(x,0,3.2)); beast(m); m.pop(); wheel(m,x*1.35,.78,0,.78)
    m.tube('wood_dark',[(-.85,.78,0),(.85,.78,0)],.06,6); m.box('wood_dark',-.6,.95,-1.6,.6,1.03,1.3); m.tube('wood_dark',[(0,.95,1.2),(0,1.15,3.5)],.055,6); m.tube('wood_dark',[(-1.0,1.45,3.85),(1.0,1.45,3.85)],.07,6)
    for x in(-.6,.6): 
        for z in np.linspace(-1.5,1.2,6): m.tube('wood_dark',[(x,1.0,z),(x*1.2,1.65,z)],.025,4)
        m.tube('wood_dark',[(x*1.2,1.62,-1.6),(x*1.2,1.62,1.3)],.03,4)
    for k,(x,z) in enumerate(((-.3,-1.0),(.3,-.9),(-.25,-.2),(.3,-.1),(0,.6),(.05,-.55))): m.push(T(x,1.05+.42*(k==5),z)); m.lathe(CL,[(0,0),(.25,.03),(.3,.2),(.22,.42),(.06,.5),(.1,.6),(0,.6)],8,tint=(.95,.8,.55)); m.pop()
def mule(m): beast(m,False); [m.lathe('wood_shutter_brown',[(0,0),(0,0)],3) for _ in()]; [(m.push(T(x,.75,-.15)),m.lathe('wood_shutter_brown',[(0,0),(.2,0),(.28,.55),(.2,.7),(0,.72)],8,tint=(1.6,1.25,.75)),m.pop()) for x in(-.48,.48)]; m.box(CL,-.36,1.32,-.45,.36,1.44,.2,tint=(.9,.35,.25))
# ------------------------------------------------------------------------------ cloth works
def tenter(m):
    """stretching frame for fulled cloth: posts, two rails with hooks, a 12 m length of wool"""
    for x in np.linspace(-6,6,7): m.tube('wood_dark',[(x,-.3,0),(x,2.0,0)],.055,5); m.tube('wood_dark',[(x,1.3,0),(x,0,-.8)],.035,4) if m.near else None
    for y in(.45,1.95): m.box('wood_dark',-6.1,y-.05,-.04,6.1,y+.05,.04)
    G=np.array([[(x,.52+1.38*v+.03*np.sin(x*2.1)*np.sin(pi*v),.06+.05*np.sin(x*.9+v*2)*np.sin(pi*v)) for x in np.linspace(-5.9,5.9,24 if m.near else 4)] for v in np.linspace(0,1,4 if m.near else 2)]); m.grid(CL,G)
def hang(m):
    """a dyed length thrown over a pole high up, two falls of cloth"""
    m.tube('wood_dark',[(0,0,-.4),(0,0,3.2)],.05,5)
    for x,s in((-.07,1),(.07,-1)): 
        G=np.array([[(x*(1+2.5*v)+.05*np.sin(z*5+v*3),-v*(5.2 if s>0 else 4.4),z) for z in np.linspace(.5,2.6,9 if m.near else 3)] for v in np.linspace(0,1,8 if m.near else 2)]); m.grid(CL,G,flip=s>0)
def tiratoio(m):
    """wool guild drying shed: tall timber galleries, open sides, one long tiled roof (after the Chain Map and Buonsignori; size estimated)"""
    L,W,H=36.0,13.0,15.5
    for x in np.linspace(-L/2,L/2,10):
        for z in(-W/2,0,W/2): m.box(PF if abs(z)>0 and True else 'wood_dark',x-.35,-1,z-.35,x+.35,4.6,z+.35,skip='b'); m.box('wood_dark',x-.14,4.6,z-.14,x+.14,H+(2.6 if z==0 else 0),z+.14,skip='tb')
        if m.near: [m.tube('wood_dark',[(x,y,-W/2),(x,y,W/2)],.11,5) for y in(4.7,8.2,11.8,15.2)]; [m.tube('wood_dark',[(x,y,s*W/2),(x+1.5,y+1.6,s*W/2)],.07,4) for y in(6.4,10.0) for s in(-1,1) if x<L/2-1]
    for y in(4.6,8.1,11.7): m.box('wood_dark',-L/2-.4,y,-W/2-.4,L/2+.4,y+.12,W/2+.4)
    for y in(5.6,9.1,12.7,15.3): [m.tube('wood_dark',[(-L/2,y,s*W/2),(L/2,y,s*W/2)],.06,5) for s in(-1,1)]
    rng=np.random.default_rng(8); D=[(1.0,.2,.13),(.95,.27,.2),(.16,.24,.55),(.2,.33,.68),(1.1,.85,.2),(1.15,1.08,.92),(1.1,1.05,.95),(.35,.5,.2),(.5,.16,.3)]
    for s in(-1,1):
        for y in(8.1,11.7,15.3):
            x=-L/2+.6
            while x<L/2-1.6:
                if rng.random()<.72: 
                    w=rng.uniform(1.1,1.5); h=rng.uniform(2.6,3.2); G=np.array([[(x+w*u,y-.2-h*v,s*(W/2+.12)+.08*np.sin(u*6+v*2+x)*v) for u in np.linspace(0,1,6 if m.near else 2)] for v in np.linspace(0,1,5 if m.near else 2)]); m.grid(CL,G,tint=D[rng.integers(9)],flip=s>0)
                x+=1.75
    gable(m,-L/2,L/2,-W/2,W/2,H,2.8,1.4,ends=None)
def washline(m):
    m.tube('rope',[(x,-.35*np.sin(pi*(x+3)/6),0) for x in np.linspace(-3,3,9)],.012,4); rng=np.random.default_rng(4); x=-2.6
    while x<2.3:
        w=rng.uniform(.5,1.1); h=rng.uniform(.6,1.4); G=np.array([[(x+w*u,-.35*np.sin(pi*(x+w*u+3)/6)-h*v,.05*np.sin(u*7+v*2)*v) for u in np.linspace(0,1,6 if m.near else 2)] for v in np.linspace(0,1,4 if m.near else 2)]); m.grid(CL,G,tint=(1.2,1.17,1.1) if rng.random()<.75 else (.8,.45,.35)); x+=w+.12
# ------------------------------------------------------------------------------ river, sites, shrines
def boat(m,sand=False):
    """navicello of the Arno: flat, high at both ends, tarred"""
    L,B=8.4,1.9; xs=np.linspace(-1,1,15 if m.near else 7)
    def sec(u,o): b=(B/2)*(1-abs(u)**2.6)+.08; y0=-.12+.75*abs(u)**3; y1=.5+.65*abs(u)**3; return [(u*L/2,y1,-(b+.1-o)),(u*L/2,y0+o*1.5,-(b*.72-o)),(u*L/2,y0+o*1.5,b*.72-o),(u*L/2,y1,b+.1-o)]
    for o,f in((0,True),(.05,False)): m.grid('wood_dark',np.array([sec(u,o) for u in xs]),flip=f,tint=(.6,.52,.46) if f else (1.1,.95,.8),smooth=False)
    for s in(0,3): m.tube('wood_dark',[tuple(sec(u,.02)[s]) for u in xs],.04,5)
    for u in(-.55,0,.5): m.box('wood_dark',u*L/2-.12,.32,-.8,u*L/2+.12,.37,.8)
    if sand: m.lathe('sand',[(0,.75),(.3,.62),(.65,.3),(.7,.1)][::-1],10,scale=(2.4,1.0))
    m.tube('wood_dark',[(-3.4,.55,.5),(2.6,.62,.15)],.03,5)
def scaffold(m,W=9.0,H=22.0):
    """pole scaffold tied with rope, put-logs into the wall at z = 0 (stands on +z)"""
    rng=np.random.default_rng(6); xs=np.linspace(-W/2,W/2,5)
    for x in xs:
        for z in(.35,1.7): m.tube('wood_dark',[(x+rng.normal(0,.05),-.2,z),(x+rng.normal(0,.08),H/2,z),(x+rng.normal(0,.1),H+rng.uniform(.4,1.5),z)],[.085,.075,.05],5,tint=(1.5,1.35,1.1))
    for y in np.arange(1.9,H,1.95):
        [m.tube('wood_dark',[(-W/2-.5,y,z),(W/2+.5,y+rng.normal(0,.05),z)],.05,5,tint=(1.5,1.35,1.1)) for z in(.35,1.7)]
        if m.near: [m.tube('wood_dark',[(x,y+.06,-.15),(x,y+.06,1.95)],.045,4,tint=(1.4,1.2,1)) for x in xs]; [m.box('wood_shutter_brown',-W/2+rng.uniform(-.4,.2),y+.1,z,W/2+rng.uniform(-.2,.5),y+.15,z+.28,tint=(1.5,1.35,1.1)) for z in(.45,.77,1.09,1.4)]
        else: m.box('wood_shutter_brown',-W/2,y+.1,.4,W/2,y+.15,1.7)
    [m.tube('wood_dark',[(-W/2,y,1.75),(W/2,y+5.4,1.75)],.045,4) for y in np.arange(.2,H-5.4,5.8)]
def crane(m):
    """treadwheel hoist on a timber tower, as used by the cathedral works and at Palazzo Strozzi"""
    for s in(-1,1): m.tube('wood_dark',[(s*1.6,0,-1.2),(s*.5,7.6,0)],.13,6); m.tube('wood_dark',[(s*1.6,0,1.2),(s*.5,7.6,0)],.13,6); m.tube('wood_dark',[(s*1.6,.4,-1.3),(s*1.6,.4,1.3)],.12,6)
    m.tube('wood_dark',[(0,0,0),(0,8.4,0)],.2,8); m.tube('wood_dark',[(-2.6,6.6,0),(4.2,10.6,0)],.15,7); m.tube('wood_dark',[(0,8.4,0),(4.2,10.6,0)],.04,4); 
    m.tube('rope',[(4.2,10.5,0),(4.2,3.4,0)],.022,5); m.box(PF,3.75,2.6,-.35,4.65,3.3,.35); m.tube('rope',[(4.2,3.4,0),(4.2,3.3,0)],.03,4)
    with m.push(T(-2.6,2.1,0),RY(pi/2),RY(pi/2)):
        R=2.0; 
        for z in(-.55,.55): m.extrude('wood_dark',circle(0,0,R,22).difference(circle(0,0,R-.16,22)),z-.05,z+.05,back=True); [m.extrude('wood_dark',shapely.affinity.rotate(sbox(-.05,-R+.1,.05,R-.1),a,origin=(0,0)),z-.04,z+.04,back=True,smooth=False) for a in(0,60,120)]
        for k in range(22 if m.near else 0): m.push(RZ(k*2*pi/22)); m.box('wood_shutter_brown',R-.16,-.24,-.55,R-.11,.24,.55); m.pop()
    m.tube('rope',[(-2.6,4.1,0),(-2.3,6.7,0),(4.2,10.6,0)],.022,4)
def shrine(m):
    """street tabernacle on a wall (z = 0): painted Madonna under a tiled hood with a lamp"""
    y=2.6; g=round_arch(0,y,.95,1.55,12); m.extrude(ST,rect(0,y-.3,1.5,2.3).difference(g),0,.2,smooth=False); m.poly('wall_plaster_rose',g,.02,tint=(.35,.42,1.1)); m.poly('gold',circle(0,y+1.0,.27,18),.03); m.poly('wall_plaster_rose',Polygon([(-.38,y),(.38,y),(.24,y+.8),(0,y+1.12),(-.24,y+.8)]),.035,tint=(.22,.28,.85)); m.poly('wall_plaster_rose',circle(0,y+.95,.12,12),.045,tint=SKIN); m.poly('wall_plaster_rose',circle(.14,y+.6,.09,10),.045,tint=SKIN); m.poly('wall_plaster_rose',Polygon([(.02,y+.25),(.26,y+.25),(.22,y+.55),(.06,y+.55)]),.044,tint=(1.3,.6,.3))
    m.box(ST,-.85,y-.45,0,.85,y-.3,.32); slope(m,[(-.95,y+2.0,.65),(.95,y+2.0,.65),(.95,y+2.35,0),(-.95,y+2.35,0)],thick=.05); m.tube('iron',[(0,y+1.9,.05),(0,y+1.75,.42)],.012,4); m.lathe('glass_window',[(0,y+1.42),(.06,y+1.48),(.07,y+1.62)],8) if m.near else None
    for x in(-.45,.45): m.push(T(x,y-.3,.22)); m.lathe('majolica',[(0,0),(.05,.01),(.07,.1),(.05,.16)],8); m.lathe('wall_plaster_rose',[(.05,.15),(.1,.27),(0,.32)],7,tint=(1.1,.4,.45) if x<0 else (.5,.75,.3)); m.pop()
def dovizia(m):
    """Column of Abundance, Mercato Vecchio, 1431, with Donatello's figure in pietra serena (lost 1721): basket on the head, horn of plenty; two iron collars and a bell"""
    for k in range(4 if m.near else 2): r=2.0-.38*k; m.box(ST,-r,k*.24-.5*(k==0),-r,r,(k+1)*.24,r,skip='b')
    column(m,'stone_travertine',0,0,.96,9.4,.44,seg=24 if m.near else 8,cap='ionic'); m.box(ST,-.55,9.4,-.55,.55,9.75,.55); 
    with m.push(T(0,9.75,0)): 
        statue(m,0,0,0,2.5,'stone_serena',7); m.lathe('stone_serena',[(0,2.42),(.2,2.45),(.36,2.68),(.33,2.7),(.24,2.86),(0,2.92)],12); m.tube('stone_serena',[(.36,1.2,.2),(.5,1.7,.15),(.44,2.1,.1)],[.05,.12,.2],8)
    m.lathe('iron',[(.46,2.5),(.49,2.55),(.46,2.6)],16); m.tube('iron',[(.45,8.7,0),(1.1,8.8,0)],.03,5); m.push(T(1.0,8.2,0)); m.lathe('bronze_verdigris',[(.22,0),(.18,.1),(.13,.35),(0,.45)],10); m.pop()
def well(m):
    m.lathe(ST,[(1.05,-.2),(1.05,.9),(1.12,.92),(1.12,1.05),(.78,1.05),(.78,.2),(0,.2)],16,smooth=False); [m.box('iron',s*.95-.05,1.0,-.05,s*.95+.05,3.0,.05) for s in(-1,1)]; m.box('iron',-1.0,2.95,-.05,1.0,3.05,.05); m.tube('rope',[(0,2.95,0),(0,1.2,0)],.018,4); m.lathe('wood_dark',[(.0,.95),(.14,.95),(.17,1.25)],8)
    [m.box(ST,-1.7+.2*k,-.3+.18*k,-1.7+.2*k,1.7-.2*k,-.12+.18*k,1.7-.2*k) for k in(0,1)]
def beccherie(m):
    """loggia of the butchers in the middle of the Mercato Vecchio: stone piers, timber roof, hooks and blocks (form estimated)"""
    W,D=19,14; [m.box(PF,x-.35,-.5,z-.35,x+.35,4.2,z+.35,skip='tb') for x in np.linspace(-W/2,W/2,6) for z in(-D/2,-D/6,D/6,D/2)]; m.box('wood_dark',-W/2-.4,4.2,-D/2-.4,W/2+.4,4.55,D/2+.4); hiprect(m,-W/2,W/2,-D/2,D/2,4.6,2.6,1.1)
    if m.near:
        for x in np.linspace(-W/2+1.9,W/2-1.9,5):
            for z in(-D/2+.8,D/2-.8): m.box('wood_shutter_brown',x-1.2,.8,z-.45,x+1.2,.95,z+.45); m.box('wood_dark',x-1.1,0,z-.3,x+1.1,.8,z+.3); m.tube('iron',[(x-1.3,2.7,z),(x+1.3,2.7,z)],.025,4); [ (m.push(T(x+q,2.7,z)),m.lathe('wall_plaster_rose',[(0,-1.2),(.15,-1.05),(.2,-.6),(.09,-.1),(0,0)],7,tint=(1.0,.42,.33)),m.pop()) for q in(-.8,0,.8)]
def bird(m,w=.62,L=.32,c=(.5,.55,.62)):
    """body and two flat wings; the runtime beats the wings with the vertex x distance"""
    m.tube('wood_dark',[(0,0,-L*.6),(0,0,-L*.1),(0,.01,L*.3),(0,.015,L*.5)],[L*.05,L*.17,L*.14,L*.03],6,tint=np.array(c)*4)
    for s in(-1,1): m.add('wood_dark',[(0,.01,-.05),(0,.01,.06),(s*w*.25,.02,.1),(s*w*.5,.01,-.03),(s*w*.25,.02,-.03)],[[0,1,2],[0,2,4],[4,2,3]] if s<0 else [[2,1,0],[4,2,0],[3,2,4]],tint=np.array(c)*4); m.add('wood_dark',[(0,.009,-.05),(0,.009,.06),(s*w*.25,.019,.1),(s*w*.5,.009,-.03),(s*w*.25,.019,-.03)],[[0,1,2],[0,2,4],[4,2,3]] if s>0 else [[2,1,0],[4,2,0],[3,2,4]],tint=np.array(c)*3)
KIT=dict(curtain=(curtain,1),wtower=(wtower,1),wgate=(wgate,1),stall=(lambda m:stall(m,1),0),stall_big=(lambda m:stall(m,2,True),0),barrels=(barrels,0),wood=(wood,0),cart=(cart,0),mule=(mule,0),tenter=(tenter,0),hang=(hang,0),tiratoio=(tiratoio,1),washline=(washline,0),boat=(boat,0),boat_sand=(lambda m:boat(m,True),0),scaffold=(scaffold,0),crane=(crane,0),shrine=(shrine,0),dovizia=(dovizia,0),well=(well,0),beccherie=(beccherie,0),
    pigeon=(bird,0),swift=(lambda m:bird(m,.42,.17,(.12,.11,.11)),0),**{k:((lambda m,v=v:person(m,*v)),0) for k,v in PEOPLE.items()})
if __name__=='__main__':
    D0=OUT+'/kit'; os.makedirs(D0,exist_ok=True); IX=D0+'/kit.json'; J=json.load(open(IX)) if os.path.exists(IX) else {}; todo=sys.argv[1:] or list(KIT); tot=0
    for k in todo:
        f,stone=KIT[k]; J[k]={}
        for l,lod in(('near',0),('far',1)):
            m=Mesh(lod); f(m); D=merged(m); 
            if stone and lod==0:
                for q in D: D[q]=subdivide(D[q],3.0)
            bake(D,24,ground=0.0 if k not in('hang','washline','pigeon','swift') else -50.); 
            if stone: weather(D,1.0)
            fn=f'{D0}/{k}{"" if lod==0 else "_far"}.glb'; n=write_glb(fn,[(k,D)],{}); b=os.path.getsize(fn); tot+=b; J[k][l]=dict(tris=n,bytes=b); print(k,l,n,b)
    json.dump(J,open(IX,'w')); print('MB',tot/1e6)
