"""Giotto's bell tower (Giotto, Andrea Pisano, Talenti, 1334-59): 14.45 m square over octagonal corner buttresses, five storeys, 84.7 m to the terrace parapet"""
from lib import *
from duomo import WM,GM,PM,statue,put,panels
S0=5.25; BR=1.75      # half distance to the buttress centres; buttress radius
H=[0,12.4,23.6,38.2,53.0,77.6]   # storey floors: two sculpted zones, two storeys of paired two-light windows, tall belfry
def relief(m,x,y,z,r,hexa=True,seed=0):
    """small relief panel: hexagon (zone 1) or lozenge (zone 1 upper), framed, with carved figures"""
    n=6 if hexa else 4; g=Polygon([(x+r*np.cos(2*pi*i/n+(pi/6 if hexa else 0)),y+r*np.sin(2*pi*i/n+(pi/6 if hexa else 0))) for i in range(n)]); m.extrude(WM,g.buffer(.09,join_style=2).difference(g),z,z+.07,smooth=False)
    if not hexa: m.poly('majolica',g,z+.005)
    if m.near:
        rng=np.random.default_rng(seed); 
        for k in range(2 if hexa else 1): statue(m,x+(k-.5)*r*.75*(1 if hexa else 0),y-r*.72,z+.02,r*1.3,WM,seed+k)
        if hexa: m.extrude(WM,Polygon([(x-r*.8,y-r*.78),(x+r*.8,y-r*.78),(x+r*.6,y-r*.68),(x-r*.7,y-r*.62)]),z,z+.1)
def aed_window(m,W,x,y,w,h,lights,gab):
    o=bifora(m,x,y,w,h,WM,depth=1.05,lights=lights,k=1.0 if lights<3 else .8,plate=.22,frame=(WM,.16,.1))
    k=1.0 if lights<3 else .8; rise=np.sqrt((k*w)**2-(k*w-w/2)**2); a=w/2+.42
    if m.near:
        for s in(-1,1):
            column(m,PM,x+s*(w/2+.24),.1,y,y+h-rise,.11,seg=10,cap='doric'); m.box(WM,x+s*(a+.12)-.13,y-.3,0,x+s*(a+.12)+.13,y+h-rise+.5,.26,skip='kb')
            with m.push(T(x+s*(a+.12),y+h-rise+.5,.13)): m.lathe(WM,[(.17,0),(.2,.1),(.1,.2),(.02,1.1),(.08,1.18),(0,1.35)],4,a0=pi/4,a1=2*pi+pi/4,smooth=False)
        yb=y+h-rise+.35; top=y+h+gab; op=pointed(x,y,w+.34,h+.17,k,8); gb=Polygon([(x-a,yb),(x+a,yb),(x,top)]).difference(op); m.poly(WM,gb,.04); m.extrude(WM,Polygon([(x-a,yb),(x,top),(x+a,yb),(x+a-.18,yb),(x,top-.36),(x-a+.18,yb)]),0,.24,smooth=False)
        cy=y+h+gab*.33; m.extrude(GM,circle(x,cy,.3,16).difference(circle(x,cy,.19,16)),.04,.1)
        for s in(-1,1):
            for i in range(6): 
                t=(i+.6)/6.4
                with m.push(T(x+s*a*(1-t),yb+(top-yb)*t+.03,.12)): m.lathe(WM,[(0,-.05),(.09,.06),(.05,.14),(0,.2)],5)
        with m.push(T(x,top-.05,.12)): m.lathe(WM,[(.07,0),(.06,.2),(.17,.34),(.08,.52),(0,.7)],7)
        m.box(WM,x-w/2-.4,y-.28,0,x+w/2+.4,y,.3)
        if lights==3 or w>2: # balustrade of the window
            pass
    return o
def face(m,i):
    """one side, drawn between the buttresses: x -hw..hw at z = front"""
    hw=S0-BR*.55; W=2*hw
    def zone(y0,y1,ops=(),inl=()): put(m,WM,sbox(-hw,y0,hw,y1),ops,inl)
    # 1 base with hexagon and lozenge reliefs
    inl=[]
    if m.lod<1:
        for r,(a,b) in enumerate(((1.3,3.9),(4.1,6.3),(6.6,8.9),(9.1,11.9))):
            n=7; w=W/n
            for q in range(n):
                g=sbox(-hw+q*w+.07,a+.06,-hw+(q+1)*w-.07,b-.06); inl.append(((GM,PM)[r%2] if r in(0,3) else GM,g.difference(g.buffer(-.12,join_style=2)),0)); 
                if r==0: inl.append((PM,g.buffer(-.34,join_style=2),0))
                if r==3: inl.append((GM,g.buffer(-.5,join_style=2),0))
    door=[dict(g=rect(0,1.3,1.35,3.1),depth=.6,back='wood_dark',frame=(WM,.25,.18),leaves=True)] if i==2 else []
    zone(0,H[1],door,inl)
    if m.lod<1:
        for q in range(7):
            x=-hw+(q+.5)*W/7; 
            if not(i==2 and q==3): relief(m,x,5.2,.0,.55,True,q+i*10)
            relief(m,x,7.75,.0,.62,False,q+i*10+50)
    # 2 niches with the prophets: four per side, blind niches above
    zone(H[1],H[2],[],[] if m.lod>0 else [(GM,sbox(-hw+.1,a,hw-.1,a+.14),0) for a in(13.0,17.9,22.6)]+[(PM,sbox(-hw+.1,a,hw-.1,a+.2),0) for a in(13.3,18.2)])
    for q in range(4):
        x=-hw+(q+.5)*W/4
        for y,h,fig in((13.7,3.7,True),(18.6,3.5,False)):
            g=pointed(x,y,1.05,h,1.0,6)
            if m.near:
                m.extrude(WM,g.buffer(.16,join_style=2).difference(g).intersection(sbox(-99,y,99,99)),0,.28); m.poly(GM if not fig else 'marble_aged',g,.012)
                for s in(-1,1): column(m,WM,x+s*.66,.2,y,y+h*.7,.075,seg=8,cap='doric')
                m.extrude(WM,Polygon([(x-.8,y+h*.72),(x,y+h+.75),(x+.8,y+h*.72),(x+.66,y+h*.72),(x,y+h+.5),(x-.66,y+h*.72)]),0,.3,smooth=False)
                if fig: m.box(WM,x-.55,y-.25,0,x+.55,y,.5); statue(m,x,y,.27,2.15,'marble_aged',i*4+q)
    # 3, 4 paired two-light windows
    for z in(2,3):
        y0,y1=H[z],H[z+1]; ops=[]; inl=[]
        for x in(-1.72,1.72): ops.append(aed_window(m,W,x,y0+3.5,1.75,6.6,2,2.6))
        if m.lod<1:
            for a,b in((.25,1.3),(1.5,2.8)): inl+=panels(-hw+.05,hw-.05,y0+a,y0+b,6 if a<1 else 9,[1],m,.09,.1,pink=False)
            for a,b in((-hw+.05,-2.95),(2.95,hw-.05)): inl+=panels(a,b,y0+3.2,y1-1.5,1,[1,1,1],m,.09,.1)
            inl+=panels(-.42,.42,y0+3.2,y1-1.5,1,[1,1,1],m,.08,.08); inl+=[(PM if q%2 else GM,sbox(-hw+q*W/16+.06,y1-1.25,-hw+(q+1)*W/16-.06,y1-.75),0) for q in range(16)]
        clr=unary_union([sbox(x-1.5,y0+3.1,x+1.5,y0+13.0) for x in(-1.72,1.72)]); zone(y0,y1,ops,[t for t in inl if not t[1].intersects(clr)])
        if m.near:
            for x in(-1.72,1.72): m.box(WM,x-.9,y0+3.5,-.5,x+.9,y0+4.4,-.38); 
    # 5 belfry, one great three-light window
    y0,y1=H[4],H[5]; ops=[aed_window(m,W,0,y0+4.6,4.3,14.2,3,3.4)]; inl=[]
    if m.lod<1:
        inl+=panels(-hw+.05,hw-.05,y0+.3,y0+1.6,7,[1],m,.09,.1,pink=False)+panels(-hw+.05,hw-.05,y0+1.8,y0+3.6,7,[1],m,.09,.1)
        for a,b in((-hw+.05,-2.95),(2.95,hw-.05)): inl+=panels(a,b,y0+4.4,y1-1.6,1,[1,1,1,1,1],m,.09,.1)
        inl+=[(PM if q%2 else GM,sbox(-hw+q*W/16+.06,y1-1.3,-hw+(q+1)*W/16-.06,y1-.7),0) for q in range(16)]
    clr=sbox(-3.0,y0+4.2,3.0,y1-1.7); zone(y0,y1,ops,[t for t in inl if not t[1].intersects(clr)])
    if m.near:
        for q in range(9): x=-2.0+q*.5; m.box(WM,x-.06,y0+4.6,-.6,x+.06,y0+5.6,-.48)
        m.box(WM,-2.15,y0+5.6,-.65,2.15,y0+5.75,-.43)
def build(m):
    fz=S0+BR*.62      # front plane of the walls
    for i in range(4):
        with m.push(RY(i*pi/2),T(0,0,fz)):
            face(m,i)
            hw=S0-BR*.5
            for y,h,o in [(1.0,.3,.22)]+[(y-.25,.5,.35) for y in H[1:5]]+[(4.0,.14,.1),(6.4,.14,.1),(9.0,.14,.1),(17.6,.18,.14)]:
                p=[(-hw,0),(hw,0)]; m.sweep(WM,[(0,0),(o*.5,h*.15),(o,h*.5),(o,h*.85),(0,h)] if m.near else [(0,0),(o,h*.5),(0,h)],[(a,y,b) for a,b in p])
                if m.near and h>.4: m.box(GM,-hw,y-.22,0,hw,y,.03,skip='kb')
    # octagonal corner buttresses with inlaid stripes
    oc=lambda cx,cz,r:[(cx+r*np.sin(pi/8+k*pi/4),cz+r*np.cos(pi/8+k*pi/4)) for k in range(8)]
    for sx in(-1,1):
        for sz in(-1,1):
            c=(sx*S0,sz*S0); p=oc(*c,BR); m.prism(WM,p,0,H[5],top=False); 
            m.prism(WM,oc(*c,BR+.45),0,1.0); 
            for y,h,o in [(1.0,.35,.45)]+[(y-.25,.5,.32) for y in H[1:5]]+[(4.0,.14,.1),(9.0,.14,.1),(17.6,.18,.14)]:
                m.sweep(WM,[(0,0),(o*.5,h*.15),(o,h*.5),(o,h*.85),(0,h)] if m.near else [(0,0),(o,h*.5),(0,h)],[(a,y,b) for a,b in p],True)
            if m.near:
                for k in range(8):
                    a,b=np.array(p[k]),np.array(p[(k+1)%8]); mid=(a+b)/2-c
                    if mid[0]*sx<-.6 and mid[1]*sz<-.6: continue
                    L=np.hypot(*(b-a))
                    with m.push(wallframe(a,b,0)):
                        for z0,z1 in zip([1.4]+H[1:5],H[1:6]):
                            n=max(2,int(round((z1-z0)/2.7))); hh=(z1-z0-1.0)/n
                            for q in range(n):
                                y=z0+.5+q*hh; g=sbox(.16,y+.12,L-.16,y+hh-.12); 
                                with m.push(T(0,0,.004)): m.poly(GM,g.difference(g.buffer(-.1,join_style=2)),0); m.poly(PM if q%2 else GM,g.buffer(-.3,join_style=2),0)
    # terrace: deep machicolated gallery on brackets, then the low tile roof inside the parapet
    e=S0+BR*.92; c=.75*BR; P=[(-e,-e+c),(-e+c,-e),(e-c,-e),(e,-e+c),(e,e-c),(e-c,e),(-e+c,e),(-e,e-c)][::-1]; P=[P[k] for k in range(8)]
    if area2(P)>0: P=P[::-1]
    # walk with the outside on +z of wallframe: from the south-west going east along the south side
    n=8
    for k in range(n):
        a,b=np.array(P[k]),np.array(P[(k+1)%n]); corbel_table(m,WM,a,b,H[5]-.3,3.0,1.15,1.05,arch='round')
    y=H[5]+2.7; o=1.15; Q=[]
    for k in range(n):
        a=np.array(P[k]); d1=a-np.array(P[k-1]); d2=np.array(P[(k+1)%n])-a; n1=np.array([-d1[1],d1[0]])/np.hypot(*d1); n2=np.array([-d2[1],d2[0]])/np.hypot(*d2); mi=(n1+n2)/(1+n1@n2); Q.append(tuple(a+mi*o))
    m.prism(WM,Q,y-.05,y+.35); band(m,GM,Q,y+.35,.2,.05,True)
    for k in range(n):
        a,b=np.array(Q[k]),np.array(Q[(k+1)%n]); L=np.hypot(*(b-a)); q=max(1,int(round(L/1.05))); p=L/q
        with m.push(wallframe(a,b,y+.55)):
            f=sbox(0,0,L,1.25)
            if m.near: m.extrude(WM,f.difference(unary_union([foil((j+.5)*p,.62,min(.42,p*.42),4,pi/4,8) for j in range(q)])),-.22,0,back=True,smooth=False)
            else: m.box(WM,0,0,-.2,L,1.25,0)
            m.box(WM,-.0,1.25,-.32,L,1.5,.1)
    hiprect(m,-S0-.4,S0+.4,-S0-.4,S0+.4,y+.45,2.6,.3,'roof_embrice')
    m.prism(WM,[(-S0-.4,S0+.4),(S0+.4,S0+.4),(S0+.4,-S0-.4),(-S0-.4,-S0-.4)],y,y+.5,top=False)
    with m.push(T(0,y+3.0,0)): m.lathe('iron',[(.05,0),(.05,2.0),(0,2.1)],6)      # Talenti's spire was never built; a short iron pole
if __name__=='__main__':
    m=Mesh(0); build(m); D=merged(m); print(sum(len(v[4]) for v in D.values()),max(v[0][:,1].max() for v in D.values()))
