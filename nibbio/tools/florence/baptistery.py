"""San Giovanni in 1505: octagon 32 m across the flats outside, three storeys of white and green marble, pyramid roof of marble slabs, lantern of 1150.
South and north bronze doors by Pisano and Ghiberti, east doors the Gates of Paradise (1452). Rustici's group over the north door came in 1511, Sansovino's over the east
door was commissioned in 1502 and unfinished, so the old Tino di Camaino groups still stand over the doors."""
from lib import *
from duomo import WM,GM,PM,statue,put,panels
AP=15.7; CRB=AP/np.cos(pi/8)
def corner(i,r): a=pi/8+i*pi/4; return np.array([r*np.sin(a),r*np.cos(a)])
def ring_arch(m,x,y,w,h,z,t=.34,d=.22,striped=True):
    g=round_arch(x,y,w,h,18); o=round_arch(x,y,w+2*t,h+t,18).difference(g).intersection(sbox(x-9,y+h-w/2,x+9,99)); m.extrude(WM,o,z,z+d)
    if m.near and striped:
        n=15
        for i in range(0,n,2):
            a0,a1=pi*i/n,pi*(i+1)/n; r0,r1=w/2+.03,w/2+t-.05; cy=y+h-w/2; m.poly(GM,Polygon([(x+r*np.cos(a),cy+r*np.sin(a)) for r,a in((r0,a0),(r1,a0),(r1,(a0+a1)/2),(r1,a1),(r0,a1),(r0,(a0+a1)/2))]),z+d+.004)
def face(m,i,s):
    """x 0..s, i: 0 S, 2 E, 4 N doors; 6 W scarsella"""
    door=i in(0,2,4); H1,H2,H3=8.3,16.9,20.9; pw=s/3; ops=[]; inl=[]
    if door: ops.append(dict(g=rect(s/2,.35,2.9,5.3),depth=.55,back=None,frame=(WM,.62,.3)))
    ed=.62
    if m.lod<1:
        for k in range(3):
            a,b=ed+k*(s-2*ed)/3+.35,ed+(k+1)*(s-2*ed)/3-.35
            if not(door and k==1): inl+=panels(a,b,1.3,6.6,2,[1.2,1],m,.13,.1,pink=False)
            elif door: inl+=[]
    put(m,WM,sbox(0,0,s,H1),ops,inl)
    # storey 1: green columns/pilasters with a straight entablature
    for k in range(4):
        x=ed+k*(s-2*ed)/3
        if m.near and k in(1,2): column(m,GM,x,.22,.6,H1-.75,.27,capmat=WM)
        else: pilaster(m,GM if k in(1,2) else WM,x,.6,H1-.75,.62,.2,capmat=WM)
    if door:
        with m.push(T(s/2,.35,-.55)):      # gilded bronze leaves with panels in relief
            m.box('bronze_verdigris',-1.45,0,-.1,1.45,5.3,0,skip='k',tint=(1.0,.8,.5) if i!=2 else None)
            col,row=(2,5) if i==2 else (4,7); mt='gold' if i==2 else 'bronze_verdigris'; cw=2.9/col; rh=5.3/row
            for a in range(col):
                for b in range(row):
                    x0,y0=-1.45+a*cw,b*rh; g=sbox(x0+.07,y0+.07,x0+cw-.07,y0+rh-.07)
                    if i==2: m.poly('gold',g,.03,tint=.8); m.extrude('gold',g.buffer(.02).difference(g.buffer(-.05)),.0,.07,smooth=False)
                    else: q=foil(x0+cw/2,y0+rh/2,min(cw,rh)*.42,4,0,6); m.extrude('gold',q.difference(q.buffer(-.03)),0,.05,smooth=False)
                    if m.near:
                        rng=np.random.default_rng(a*31+b)
                        for f in range((5 if i==2 else 2) if m.cine else (3 if i==2 else 1)): statue(m,x0+cw*rng.uniform(.25,.75),y0+rh*.18,.05,rh*rng.uniform(.4,.62),'gold',int(rng.integers(99)))
            m.box('iron',-.012,0,.0,.012,5.3,.06)
        for q in(-1,1): column(m,'marble_pink' if i==2 else GM,s/2+q*1.95,.75,.35,6.0,.24,capmat=WM)       # the porphyry columns stand by the east door
        m.box(WM,s/2-2.3,6.0,0,s/2+2.3,6.35,.95); 
        for q,x in enumerate((-1.25,0,1.25)): statue(m,s/2+x,6.35,.5,1.75 if q!=1 else 2.0,'marble_aged',70+i*3+q)
    m.box(GM,0,H1-.75,0,s,H1-.45,.2,skip='kb')
    # storey 2: blind arcade of three round arches on octagonal piers, windows with aedicules
    ops=[]; 
    for k in range(3):
        x=ed+(k+.5)*(s-2*ed)/3; ops.append(dict(g=rect(x,H1+2.2,1.05,3.0) if k!=1 else round_arch(x,H1+2.2,1.15,3.2,10),depth=.6))
    inl=[]
    if m.lod<1:
        for k in range(3):
            a,b=ed+k*(s-2*ed)/3+.45,ed+(k+1)*(s-2*ed)/3-.45
            for y0,y1 in((H1+.5,H1+1.6),(H1+1.75,H1+2.05)): g=sbox(a,y0,b,y1); inl.append((GM,g.difference(g.buffer(-.12,join_style=2)) if y1-y0>.5 else g,0))
            for q in range(5): inl.append((GM,sbox(a,H1+2.3+q*.62,a+.28,H1+2.3+q*.62+.3),0)); inl.append((GM,sbox(b-.28,H1+2.3+q*.62,b,H1+2.3+q*.62+.3),0))
    put(m,WM,sbox(0,H1,s,H2),ops,inl)
    for k in range(3):
        x=ed+(k+.5)*(s-2*ed)/3; w=(s-2*ed)/3-.62; ring_arch(m,x,H1+.4,w,7.35-.2,0.0,.3,.26)
        if m.near:
            y=H1+2.2
            for q in(-1,1): column(m,WM,x+q*.78,.14,y,y+3.1,.1,seg=8)
            m.box(WM,x-1.0,y-.22,0,x+1.0,y,.32); m.box(WM,x-1.0,y+3.1,0,x+1.0,y+3.35,.32)
            if k!=1: m.extrude(WM,Polygon([(x-1.05,y+3.35),(x+1.05,y+3.35),(x,y+4.1)]),0,.3,smooth=False)
            else: m.extrude(WM,round_arch(x,y+3.35,2.1,1.05,10),0,.3)
    for k in range(4):
        x=ed+k*(s-2*ed)/3
        if 0<k<3: 
            with m.push(T(x,0,.16)): m.lathe(GM,[(.31,H1+.4),(.29,H1+4.95)],8,smooth=False); m.box(WM,-.42,H1+4.95,-.3,.42,H1+5.45,.36); m.box(WM,-.4,H1+.05,-.3,.4,H1+.4,.34)
    # storey 3: attic of rectangular panels with small windows
    inl=[]; ops=[]
    if m.lod<1:
        for k in range(3):
            a,b=ed+k*(s-2*ed)/3,ed+(k+1)*(s-2*ed)/3; inl+=panels(a+.15,b-.15,H2+.55,H3-.35,3,[1],m,.13,.12,pink=False)
    for k in range(3): x=ed+(k+.5)*(s-2*ed)/3; ops.append(dict(g=rect(x,H2+1.1,.62,1.5),depth=.6,frame=(WM,.1,.06)))
    put(m,WM,sbox(0,H2,s,H3),ops,[t for t in inl if not any(t[1].buffer(-.2).intersects(o['g'].buffer(.12)) for o in ops)] if False else inl)
    # striped corner piers added by Arnolfo in 1293
    for x0 in(0,s-ed*1.25):
        n=52 if m.near else 0; hh=(H3-.4)/max(n,1); m.box(WM,x0,0,0,x0+ed*1.25,H3,.3,skip='kb')
        for q in range(0,n,2): m.box(GM,x0-.004,.4+q*hh,0,x0+ed*1.25+.004,.4+(q+1)*hh*1.0,.306,skip='kb')
def build(m):
    C=[tuple(corner(i-1,CRB)) for i in range(8)]; s=2*AP*np.tan(pi/8)
    for i in range(8):
        with m.push(wallframe(corner(i-1,CRB),corner(i,CRB),0)): face(m,i,s)
    m.prism('stone_serena',[tuple(corner(i-1,CRB+.9)) for i in range(8)],-.6,.18); m.prism('stone_serena',[tuple(corner(i-1,CRB+.55)) for i in range(8)],.18,.36)
    for y,h,o,g in((.36,.5,.3,0),(8.3-.45,.6,.55,.3),(16.9-.35,.6,.5,.3),(20.9-.3,.95,.85,.42)): cornice(m,WM,C,y,h,o,True,dent=g)
    # roof: eight planes of white marble slabs with raised joints
    y0=21.5; ho=29.3; ro=1.75; e=CRB+.6; n=12
    for i in range(8):
        a,b=corner(i-1,1.0),corner(i,1.0)
        for q in range(n if m.near else 1):
            nn=n if m.near else 1; r0=e+(ro-e)*q/nn; r1=e+(ro-e)*(q+1)/nn; h0=y0+(ho-y0)*q/nn; h1=y0+(ho-y0)*(q+1)/nn; lp=.05 if m.near else 0
            m.add('marble_aged',[(a[0]*r0,h0+lp,a[1]*r0),(b[0]*r0,h0+lp,b[1]*r0),(b[0]*r1,h1,b[1]*r1),(a[0]*r1,h1,a[1]*r1)],[[0,1,2],[0,2,3]],tint=np.random.default_rng(i*50+q).uniform(.85,1.05))
            if m.near:
                m.add('marble_aged',[(a[0]*r0,h0,a[1]*r0),(b[0]*r0,h0,b[1]*r0),(b[0]*r0,h0+lp,b[1]*r0),(a[0]*r0,h0+lp,a[1]*r0)],[[0,1,2],[0,2,3]],tint=.6)
                k=max(1,int(np.linalg.norm(a-b)*r0/1.5))
                for j in range(1,k): 
                    t=j/k; p0=(a*(1-t)+b*t)*r0; p1=(a*(1-t)+b*t)*r1; m.tube('marble_aged',[(p0[0],h0+lp,p0[1]),(p1[0],h1,p1[1])],.06,4)
        m.tube('marble_aged',[(b[0]*e,y0+.1,b[1]*e),(b[0]*ro,ho+.1,b[1]*ro)],.17,8 if m.near else 4)
    # lantern
    R=lambda r:[tuple(corner(i-1,r)) for i in range(8)]
    m.prism(WM,R(1.95),ho-.5,ho+.55); m.prism(WM,R(.95),ho+.5,ho+3.4)
    for i in range(8):
        p=corner(i,1.55); column(m,WM,p[0],p[1],ho+.55,ho+3.3,.15,seg=8 if m.near else 4)
        with m.push(RY(i*pi/4),T(0,0,.95*np.cos(pi/8)+.01)): m.poly('glass_dark',round_arch(0,ho+.8,.42,2.1,8),0)
    m.prism(WM,R(1.8),ho+3.3,ho+3.6); cornice(m,WM,R(1.7),ho+3.55,.4,.3,True); m.lathe('marble_aged',[(1.95,ho+3.95),(.16,ho+6.2)],8,pi/8,2*pi+pi/8,smooth=False)
    with m.push(T(0,ho+6.2,0)): m.lathe('gold',[(.12,0),(.1,.2),(.32,.45),(.4,.7),(.3,.98),(.06,1.1),(.05,1.4)],14); g=unary_union([sbox(-.05,1.3,.05,2.8),sbox(-.42,2.1,.42,2.2)]); m.extrude('gold',g,-.04,.04,back=True)
    # scarsella, the square chapel on the west side
    with m.push(RY(-pi/2),T(0,0,AP)):
        w,d,h=5.3,5.0,13.6
        for a,b in(((-w,-1),(-w,d)),((-w,d),(w,d)),((w,d),(w,-1))):
            L=np.hypot(b[0]-a[0],b[1]-a[1])
            with m.push(wallframe(a,b,0)): 
                inl=[] if m.lod>0 else panels(.5,L-.5,1.2,6.6,max(2,int(L/2)),[1.2,1],m,.13,.1,pink=False)+panels(.5,L-.5,7.4,h-.9,max(2,int(L/2)),[1,1],m,.13,.1,pink=False); ops=[dict(g=round_arch(L/2,8.0,1.3,3.4),depth=.6,frame=(WM,.2,.12))] if L>8 else []
                put(m,WM,sbox(0,0,L,h),ops,inl); m.box(GM,0,6.8,0,L,7.1,.08,skip='kb')
        path=[(-w,-1),(-w,d),(w,d),(w,-1)]; cornice(m,WM,path,h-.3,.8,.6,dent=.4); cornice(m,WM,path,.36,.5,.3)
        slope(m,[(-w-.6,h+.5,d+.6),(w+.6,h+.5,d+.6),(w+.6,h+2.7,-.3),(-w-.6,h+2.7,-.3)],'marble_aged')
        for s_ in(-1,1): m.add(WM,[(s_*w,h+.5,-.3),(s_*w,h+.5,d),(s_*w,h+2.5,-.3)],[[0,1,2]] if s_<0 else [[0,2,1]])
if __name__=='__main__':
    m=Mesh(0); build(m); D=merged(m); print(sum(len(v[4]) for v in D.values()),max(v[0][:,1].max() for v in D.values()))
