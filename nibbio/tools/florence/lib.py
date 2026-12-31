"""Mesh library for the Florence landmarks. Metres. Builder frame: x right (east), y up, z towards the viewer (south).
Every primitive takes a material name from docs/CONTRACT.md. UV0 is metres. Colour = tint/2 (RGB) + ambient occlusion (A)."""
import numpy as np, shapely, shapely.affinity, shapely.prepared, json, os, subprocess, struct, sys, zlib
from shapely.geometry import Polygon, box as sbox
from shapely.ops import unary_union
pi=np.pi
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..')
RAW=os.environ.get('FLO_DATA','/home/user/data/florence')
OUT=ROOT+'/data/florence/landmarks'
# ---------------------------------------------------------------- transforms
def T(x=0,y=0,z=0): m=np.eye(4); m[:3,3]=(x,y,z); return m
def RY(a): c,s=np.cos(a),np.sin(a); m=np.eye(4); m[0,0]=c;m[0,2]=s;m[2,0]=-s;m[2,2]=c; return m
def RX(a): c,s=np.cos(a),np.sin(a); m=np.eye(4); m[1,1]=c;m[1,2]=-s;m[2,1]=s;m[2,2]=c; return m
def RZ(a): c,s=np.cos(a),np.sin(a); m=np.eye(4); m[0,0]=c;m[0,1]=-s;m[1,0]=s;m[1,1]=c; return m
def S(x,y=None,z=None): return np.diag([x,x if y is None else y,x if z is None else z,1.0])
def wallframe(a,b,y=0):
    """Frame whose x runs a->b (plan points in x,z), z points to the RIGHT-hand side of travel seen from above with z south, i.e. outward for a
    building walked with its outside on the viewer's side: from outside, a is the left end and b the right end."""
    a=np.asarray(a,float); b=np.asarray(b,float); d=(b-a)/np.linalg.norm(b-a)
    m=np.eye(4); m[:3,0]=(d[0],0,d[1]); m[:3,1]=(0,1,0); m[:3,2]=np.cross(m[:3,0],m[:3,1]); m[:3,3]=(a[0],y,a[1]); return m
class Mesh:
    def __init__(s,lod=0): s.lod=lod; s.near=lod<=0; s.cine=lod<0; s.d={}; s.M=np.eye(4); s.stack=[]; s.tint=np.ones(3)
    def push(s,*ms):
        s.stack.append(s.M.copy())
        for m in ms: s.M=s.M@m
        return s
    def pop(s): s.M=s.stack.pop()
    def __enter__(s): return s
    def __exit__(s,*a): s.pop()
    def add(s,mat,P,F,N=None,UV=None,tint=None):
        P=np.asarray(P,float).reshape(-1,3); F=np.asarray(F,int).reshape(-1,3)
        if len(F)==0: return
        tint=np.ones(3) if tint is None else np.asarray(tint,float)*np.ones(3) if np.ndim(tint)<2 else np.asarray(tint,float)
        if N is None:   # flat shading
            P=P[F].reshape(-1,3); 
            if UV is not None: UV=np.asarray(UV,float)[F].reshape(-1,2)
            if tint.ndim==2: tint=tint[F].reshape(-1,3)
            n=np.cross(P[1::3]-P[0::3],P[2::3]-P[0::3]); l=np.linalg.norm(n,axis=1); ok=l>1e-9; n=n/np.maximum(l,1e-12)[:,None]
            if not ok.all():
                k=np.repeat(ok,3); P=P[k]; UV=None if UV is None else UV[k]; tint=tint if tint.ndim==1 else tint[k]; n=n[ok]
            N=np.repeat(n,3,0); F=np.arange(len(P)).reshape(-1,3)
            if len(P)==0: return
        else: N=np.asarray(N,float); N=N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
        if UV is None:
            up=np.where(np.abs(N[:,1:2])>0.999,[[0,0,-1.]],[[0,1.,0]]); u=np.cross(up,N); u/=np.maximum(np.linalg.norm(u,axis=1),1e-9)[:,None]; v=np.cross(N,u)
            UV=np.c_[(P*u).sum(1),(P*v).sum(1)]
        R=s.M[:3,:3]; det=np.linalg.det(R)
        P=P@R.T+s.M[:3,3]; N=N@np.linalg.inv(R); N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
        if det<0: F=F[:,::-1]
        C=np.broadcast_to(tint*s.tint,(len(P),3)).copy()
        L=s.d.setdefault(mat,[]); L.append((P,N,np.asarray(UV,float),C,F))
    # ------------------------------------------------------------ flat pieces
    def quad(s,mat,a,b,c,d,tint=None,uv=None): s.add(mat,[a,b,c,d],[[0,1,2],[0,2,3]],UV=uv,tint=tint)
    def box(s,mat,x0,y0,z0,x1,y1,z1,tint=None,skip='',bev=0):
        if x1<x0:x0,x1=x1,x0
        if y1<y0:y0,y1=y1,y0
        if z1<z0:z0,z1=z1,z0
        P=[(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)]
        Q={'f':(0,1,2,3),'k':(5,4,7,6),'r':(1,5,6,2),'l':(4,0,3,7),'t':(3,2,6,7),'b':(4,5,1,0)}
        F=[t for k,q in Q.items() if k not in skip for t in ((q[0],q[1],q[2]),(q[0],q[2],q[3]))]
        s.add(mat,P,F,tint=tint)
    def poly(s,mat,g,z=0,tint=None,plane='xy',flip=False):
        """fill a shapely (multi)polygon, in the xy plane at depth z facing +z, or in the xz plane at height z facing up (y=z)"""
        if g.is_empty: return
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            if q.geom_type!='Polygon' or q.area<1e-5: continue
            V,F=tri(q)
            if plane=='xy': P=np.c_[V[:,0],V[:,1],np.full(len(V),z)]; 
            else: P=np.c_[V[:,0],np.full(len(V),z),V[:,1]]; F=F[:,::-1]
            if flip: F=F[:,::-1]
            s.add(mat,P,F,tint=tint)
    def reveal(s,mat,ring,z0,z1,tint=None,smooth=True,closed=True,outward=False):
        """strip along a 2D outline between depth z1 (front) and z0 (back); faces the inside of the ring unless outward"""
        c=np.asarray(ring,float); 
        if closed and np.allclose(c[0],c[-1]): c=c[:-1]
        if closed and area2(c)<0: c=c[::-1]
        n=len(c); nx=np.roll(c,-1,0) if closed else c[1:]; e=(nx-(c if closed else c[:-1])); L=np.linalg.norm(e,axis=1); k=L>1e-6; 
        A=(c if closed else c[:-1])[k]; Bb=nx[k]; e=e[k]/L[k][:,None]; nn=np.c_[-e[:,1],e[:,0]]  # inward normal for ccw
        if outward: nn=-nn
        m=len(A); na=nn.copy(); nb=nn.copy()
        if smooth and m>2:
            pv=np.roll(nn,1,0); nt=np.roll(nn,-1,0); ca=(pv*nn).sum(1)>0.75; cb=(nt*nn).sum(1)>0.75
            if not closed: ca[0]=False; cb[-1]=False
            na[ca]=(nn+pv)[ca]; nb[cb]=(nn+nt)[cb]
        u=np.r_[0,np.cumsum(L[k])]
        P=np.concatenate([np.c_[A,np.full(m,z1)],np.c_[Bb,np.full(m,z1)],np.c_[Bb,np.full(m,z0)],np.c_[A,np.full(m,z0)]])
        N=np.concatenate([np.c_[na,np.zeros(m)],np.c_[nb,np.zeros(m)],np.c_[nb,np.zeros(m)],np.c_[na,np.zeros(m)]])
        UV=np.concatenate([np.c_[u[:-1],np.full(m,z1)],np.c_[u[1:],np.full(m,z1)],np.c_[u[1:],np.full(m,z0)],np.c_[u[:-1],np.full(m,z0)]])
        i=np.arange(m); F=np.concatenate([np.c_[i,i+3*m,i+2*m],np.c_[i,i+2*m,i+m]]) 
        g=np.cross(P[F[0,1]]-P[F[0,0]],P[F[0,2]]-P[F[0,0]])
        if (g*N[F[0,0]]).sum()<0: F=F[:,::-1]
        s.add(mat,P,F,N,UV,tint)
    def extrude(s,mat,g,z0,z1,tint=None,back=False,smooth=True,side=None):
        """solid from a polygon in xy, front at z1"""
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            if q.geom_type!='Polygon': continue
            s.poly(mat,q,z1,tint); 
            if back: s.poly(mat,q,z0,tint,flip=True)
            s.reveal(side or mat,q.exterior.coords,z0,z1,tint,smooth,outward=True)
            for h in q.interiors: s.reveal(side or mat,h.coords,z0,z1,tint,smooth)
    def prism(s,mat,pts,y0,y1,tint=None,top=True,bottom=False,topmat=None,smooth=False):
        """vertical prism from plan points (x,z)"""
        with s.push(np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]])):   # local xy -> x,-z ; local z -> y
            g=Polygon([(p[0],-p[1]) for p in pts])
            if not g.is_valid: g=g.buffer(0)
            if top: s.poly(topmat or mat,g,y1,tint)
            if bottom: s.poly(mat,g,y0,tint,flip=True)
            s.reveal_v(mat,np.array(shapely.get_coordinates(g.exterior)),y0,y1,tint,smooth)
    def reveal_v(s,mat,ring,z0,z1,tint,smooth):   # outward side strip with v vertical (uv natural)
        c=ring[:-1]; 
        if area2(c)<0: c=c[::-1]
        a=c; b=np.roll(c,-1,0); e=b-a; L=np.linalg.norm(e,axis=1); k=L>1e-6; a=a[k]; b=b[k]; e=e[k]/L[k][:,None]; nn=np.c_[e[:,1],-e[:,0]]; m=len(a); na=nn.copy(); nb=nn.copy()
        if smooth: 
            pv=np.roll(nn,1,0); nt=np.roll(nn,-1,0); ca=(pv*nn).sum(1)>0.75; cb=(nt*nn).sum(1)>0.75; na[ca]=(nn+pv)[ca]; nb[cb]=(nn+nt)[cb]
        u=np.r_[0,np.cumsum(L[k])]; z=lambda v:np.full(m,float(v))
        P=np.concatenate([np.c_[a,z(z0)],np.c_[b,z(z0)],np.c_[b,z(z1)],np.c_[a,z(z1)]]); N=np.concatenate([np.c_[q,z(0)] for q in (na,nb,nb,na)])
        UV=np.concatenate([np.c_[u[:-1],z(z0)],np.c_[u[1:],z(z0)],np.c_[u[1:],z(z1)],np.c_[u[:-1],z(z1)]]); i=np.arange(m)
        s.add(mat,P,np.concatenate([np.c_[i,i+m,i+2*m],np.c_[i,i+2*m,i+3*m]]),N,UV,tint)
    # ------------------------------------------------------------ swept mouldings
    def sweep(s,mat,prof,path,closed=False,tint=None,caps=True,smooth=False):
        """prof: (out, up) points from the bottom at the wall to the top at the wall. path: plan points (x,z) walked with the OUTSIDE on the +z side
        of wallframe, or 3D points. Corners are mitred."""
        pth=np.asarray(path,float); 
        if pth.shape[1]==2: pth=np.c_[pth[:,0],np.zeros(len(pth)),pth[:,1]]
        if closed and np.allclose(pth[0],pth[-1]): pth=pth[:-1]
        prof=np.asarray(prof,float); n=len(pth); m=len(prof)
        nxt=np.roll(pth,-1,0)-pth; 
        if not closed: nxt[-1]=nxt[-2]
        d=nxt.copy(); d[:,1]=0; d/=np.maximum(np.linalg.norm(d,axis=1),1e-9)[:,None]; o=np.cross(d,[0,1.,0]); po=np.roll(o,1,0)
        if not closed: po[0]=o[0]
        mi=o+po; mi/=np.maximum((mi*o).sum(1),0.25)[:,None]
        R=pth[:,None,:]+mi[:,None,:]*prof[None,:,0,None]+np.array([0,1.,0])*prof[None,:,1,None]   # n,m,3
        u=np.r_[0,np.cumsum(np.linalg.norm(nxt,axis=1))]; pv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]
        ns=n if closed else n-1
        for j in range(m-1):
            i=np.arange(ns); i2=(i+1)%n; a=R[i,j];b=R[i2,j];c=R[i2,j+1];e=R[i,j+1]
            P=np.stack([a,b,c,e],1).reshape(-1,3); UV=np.stack([np.c_[u[i],np.full(ns,pv[j])],np.c_[u[i+1],np.full(ns,pv[j])],np.c_[u[i+1],np.full(ns,pv[j+1])],np.c_[u[i],np.full(ns,pv[j+1])]],1).reshape(-1,2)
            q=4*i[:,None]; F=np.concatenate([q+[0,1,2],q+[0,2,3]])
            s.add(mat,P,F,UV=UV,tint=tint)
        if caps and not closed:
            for r,fl in ((R[0],False),(R[-1],True)):
                V=np.vstack([r]); c=[[0,k,k+1] for k in range(1,m-1)]; F=np.array(c); 
                nn=np.cross(V[1]-V[0],V[2]-V[0]) 
                s.add(mat,V,F if fl else F[:,::-1],tint=tint)
    # ------------------------------------------------------------ round things
    def lathe(s,mat,prof,seg=16,a0=0,a1=2*pi,tint=None,smooth=True,flute=0,scale=(1,1)):
        """prof: (r,y) bottom to top around the y axis; a=0 is +z (towards the viewer), growing to +x"""
        prof=np.asarray(prof,float); m=len(prof); th=np.linspace(a0,a1,seg+1); dp=np.diff(prof,axis=0); L=np.linalg.norm(dp,axis=1); 
        keep=L>1e-7
        v=np.r_[0,np.cumsum(L)]; rr=max(prof[:,0].max(),1e-3)
        sn,cs=np.sin(th)*scale[0],np.cos(th)*scale[1]
        fn=np.c_[dp[:,1],-dp[:,0]]/np.maximum(L,1e-9)[:,None]
        for j in range(m-1):
            if not keep[j]: continue
            n0=fn[j].copy(); n1=fn[j].copy()
            if smooth:
                if j>0 and keep[j-1] and fn[j]@fn[j-1]>0.55: n0=fn[j]+fn[j-1]
                if j<m-2 and keep[j+1] and fn[j]@fn[j+1]>0.55: n1=fn[j]+fn[j+1]
            P=[];N=[];UV=[]
            for q,nn in ((j,n0),(j+1,n1)):
                r,y=prof[q]; P.append(np.c_[r*sn,np.full(seg+1,y),r*cs]); N.append(np.c_[nn[0]*np.sin(th)/scale[0],np.full(seg+1,nn[1]),nn[0]*np.cos(th)/scale[1]]); UV.append(np.c_[th*rr,np.full(seg+1,v[q])])
            i=np.arange(seg); k=seg+1; F=[]
            if prof[j,0]>1e-6: F.append(np.c_[i,i+1,i+1+k])
            if prof[j+1,0]>1e-6: F.append(np.c_[i,i+1+k,i+k])
            if F: s.add(mat,np.concatenate(P),np.concatenate(F),np.concatenate(N),np.concatenate(UV),tint)
    def grid(s,mat,P,UV=None,tint=None,flip=False,smooth=True):
        """P (rows, cols, 3) surface; normal = d/dcol x d/drow (ccw seen from outside with rows going up)"""
        P=np.asarray(P,float); r,c=P.shape[:2]
        du=np.gradient(P,axis=1); dv=np.gradient(P,axis=0); N=np.cross(du,dv)
        i=np.arange((r-1)*c).reshape(r-1,c)[:,:-1].ravel(); F=np.concatenate([np.c_[i,i+1,i+1+c],np.c_[i,i+1+c,i+c]])
        if UV is None:
            u=np.concatenate([np.zeros((r,1)),np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2),1)],1); v=np.concatenate([np.zeros((1,c)),np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2),0)],0); UV=np.stack([u,v],2)
        if flip: N=-N; F=F[:,::-1]
        t=tint if tint is None or np.ndim(tint)<3 else np.asarray(tint).reshape(-1,3)
        s.add(mat,P.reshape(-1,3),F,N.reshape(-1,3) if smooth else None,np.asarray(UV).reshape(-1,2),t)
    def tube(s,mat,pts,r,seg=6,tint=None,caps=False):
        pts=np.asarray(pts,float); d=np.gradient(pts,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1),1e-9)[:,None]
        ref=np.array([0,1.,0]) if abs(d[:,1]).mean()<0.8 else np.array([1.,0,0]); u=np.cross(d,ref); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(d,u)
        th=np.linspace(0,2*pi,seg+1); r=np.broadcast_to(r,(len(pts),)); 
        G=pts[:,None]+r[:,None,None]*(u[:,None]*np.cos(th)[None,:,None]+w[:,None]*np.sin(th)[None,:,None]); s.grid(mat,G,tint=tint,flip=True)
def area2(c): c=np.asarray(c); x,y=c[:,0],c[:,1]; return 0.5*np.sum(x*np.roll(y,-1)-np.roll(x,-1)*y)
def tri(q):
    import mapbox_earcut as E
    q=shapely.geometry.polygon.orient(q); rs=[np.array(q.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in q.interiors]
    try:
        G=shapely.constrained_delaunay_triangles(q); T3=np.array([np.array(t.exterior.coords)[:3] for t in G.geoms])[:,:,:2]; V=T3.reshape(-1,2)
        V,inv=np.unique(np.round(V,7),axis=0,return_inverse=True); F=inv.reshape(-1,3)
    except Exception:
        V=np.vstack(rs)[:,:2]; F=np.asarray(E.triangulate_float64(V,np.cumsum([len(r) for r in rs]).astype(np.uint32))).reshape(-1,3).astype(int)
    a=V[F[:,0]];b=V[F[:,1]];c=V[F[:,2]]; cr=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); F[cr<0]=F[cr<0][:,::-1]
    return V,F[np.abs(cr)>1e-9]
# ---------------------------------------------------------------- opening outlines (2D, base centre at x,y)
def rect(x,y,w,h): return sbox(x-w/2,y,x+w/2,y+h)
def round_arch(x,y,w,h,n=14):
    """w wide, h total height"""
    r=w/2; a=np.linspace(0,pi,n+1); return Polygon([(x-r,y),(x+r,y)]+[(x+r*np.cos(t),y+h-r+r*np.sin(t)) for t in a])
def seg_arch(x,y,w,h,rise,n=10):
    R=(w*w/4+rise*rise)/(2*rise); a=np.arcsin(w/2/R); c=y+h-R; return Polygon([(x-w/2,y),(x+w/2,y)]+[(x+R*np.sin(t),c+R*np.cos(t)) for t in np.linspace(a,-a,n+1)])
def pointed(x,y,w,h,k=1.0,n=8):
    """pointed arch; k = radius / width (1 equilateral)"""
    R=k*w; cx=R-w/2; rise=np.sqrt(R*R-cx*cx); a=np.arccos(cx/R); yy=y+h-rise
    rgt=[(x-cx+R*np.cos(t),yy+R*np.sin(t)) for t in np.linspace(0,a,n+1)]; lft=[(2*x-p[0],p[1]) for p in rgt[::-1]][1:]
    return Polygon([(x-w/2,y),(x+w/2,y)]+rgt+lft)
def circle(x,y,r,n=32): return Polygon([(x+r*np.cos(t),y+r*np.sin(t)) for t in np.linspace(0,2*pi,n,endpoint=False)])
def foil(x,y,r,k=4,rot=0,n=8):
    """k-foil inscribed in a circle of radius r"""
    q=r/(1+np.sin(pi/k)) ; rr=r-q; return unary_union([circle(x+q*np.cos(2*pi*i/k+rot),y+q*np.sin(2*pi*i/k+rot),rr*1.02,n*2) for i in range(k)]+[circle(x,y,q*0.9,16)])
# ---------------------------------------------------------------- composite wall
def wall(m,mat,outline,openings=(),depth=0.5,inlays=(),tint=None,back='glass_dark',reveal=None,z=0):
    """outline polygon at z=0 facing +z, with openings punched and lined. openings: polygon or dict(g,depth,back,frame)
    inlays: list of (material, polygon, inset depth, tint) sunk or flush in the face."""
    ops=[o if isinstance(o,dict) else dict(g=o) for o in openings]; face=outline
    cut=[o['g'] for o in ops]
    inl=[]
    if cut: CU=shapely.prepared.prep(unary_union(cut).buffer(0.02)); 
    for it in inlays:
        if cut and CU.intersects(it[1]): 
            continue
        inl.append(it)
    if cut or inl: face=face.difference(unary_union(cut+[i[1] for i in inl]))
    m.poly(mat,face,z,tint)
    for it in inl:
        dd=it[2] if len(it)>2 else 0; tt=it[3] if len(it)>3 else None
        m.poly(it[0],it[1],z-dd,tt)
        if dd>0 and m.near: m.reveal(mat,it[1].exterior.coords,z-dd,z,tint)
    for o in ops:
        g=o['g']; d=o.get('depth',depth); m.reveal(o.get('reveal') or reveal or mat,g.exterior.coords,z-d,z,o.get('tint',tint))
        bk=o.get('back',back)
        if bk: m.poly(bk,g,z-d)
        if o.get('leaves') and m.near:   # wooden door boards and rails
            x0,y0,x1,y1=g.bounds; w=x1-x0; nb=max(4,int(w/0.35))
            for i in range(nb): m.extrude('wood_dark',shapely.intersection(g,sbox(x0+i*w/nb+.012,y0,x0+(i+1)*w/nb-.012,y1)),z-d,z-d+0.05+0.012*(i%2),tint=0.9+0.2*((i*37)%7)/7)
        fr=o.get('frame')
        if fr: # (material, width, projection)
            ring=g.buffer(fr[1],join_style=1 if g.exterior.coords.__len__()>8 else 2,quad_segs=4).difference(g); x0,y0,x1,y1=g.bounds
            if o.get('open_bottom',True): ring=ring.intersection(sbox(x0-9,y0,x1+9,y1+9))
            m.extrude(fr[0],ring,z,z+fr[2],smooth=True)
def splay(m,mat,g0,g1,z0,z1,tint=None,steps=1):
    """funnel between two similar outlines (outer g0 at z0, inner g1 at z1)"""
    a=np.array(g0.exterior.coords)[:-1]; b=np.array(g1.exterior.coords)[:-1]; n=min(len(a),len(b)); a=a[:n]; b=b[:n]
    P=np.stack([np.c_[a,np.full(n,z0)],np.c_[b,np.full(n,z1)]]); P=np.concatenate([P,P[:,:1]],1)
    m.grid(mat,P,tint=tint,flip=area2(a)<0)
def column(m,mat,x,z,y0,y1,r,seg=None,cap='corinthian',base=True,tint=None,entasis=0.12,capmat=None):
    seg=seg or (14 if m.near else 6); hb=r*0.9 if base else 0; hc={'corinthian':r*2.3,'ionic':r*1.1,'doric':r*0.9,'cushion':r*1.6,None:0}[cap]
    with m.push(T(x,0,z)):
        if base:
            m.box(mat,-r*1.45,y0,-r*1.45,r*1.45,y0+hb*.35,r*1.45,tint)
            m.lathe(mat,[(r*1.4,y0+hb*.35),(r*1.42,y0+hb*.55),(r*1.15,y0+hb*.65),(r*1.12,y0+hb*.8),(r*1.2,y0+hb*.92),(r,y0+hb)] if m.near else [(r*1.3,y0+hb*.35),(r,y0+hb)],seg,tint=tint)
        yt=y1-hc; m.lathe(mat,[(r,y0+hb),(r*(1-entasis*.3),y0+hb+(yt-y0-hb)*.5),(r*(1-entasis),yt)],seg,tint=tint)
        cm=capmat or mat; rt=r*(1-entasis)
        if cap=='corinthian':
            if m.near:
                m.lathe(cm,[(rt*1.12,yt),(rt*1.12,yt+.06*hc),(rt,yt+.08*hc),(rt*1.05,yt+.5*hc),(rt*1.25,yt+.78*hc),(rt*1.4,yt+.86*hc)],seg,tint=tint)
                for row,(h0,h1,rr,k,off) in enumerate(((.06,.42,1.0,8,0),(.3,.72,1.04,8,.5))):
                    for i in range(k):
                        with m.push(RY(2*pi*(i+off)/k),T(0,yt,rt*rr)):
                            w=rt*.36; P=[[(-w,h0*hc,0),(0,h0*hc,.05*r),(w,h0*hc,0)],[(-w,(h0+.6*(h1-h0))*hc,.05*r),(0,(h0+.6*(h1-h0))*hc,.16*r),(w,(h0+.6*(h1-h0))*hc,.05*r)],[(-w*.6,h1*hc,.3*r),(0,h1*hc,.42*r),(w*.6,h1*hc,.3*r)],[(-w*.3,(h1-.08)*hc,.42*r),(0,(h1-.1)*hc,.5*r),(w*.3,(h1-.08)*hc,.42*r)]]
                            m.grid(cm,P,tint=tint)
                for i in range(4):
                    with m.push(RY(pi/4+i*pi/2),T(0,yt+.8*hc,rt*1.45)): m.lathe(cm,[(0,-.12*hc),(.18*r,-.06*hc),(.2*r,0),(.12*r,.07*hc)],6,tint=tint)
            else: m.lathe(cm,[(rt,yt),(rt*1.1,yt+.5*hc),(rt*1.5,yt+.86*hc)],seg,tint=tint)
            a=rt*1.5; m.box(cm,-a,yt+.86*hc,-a,a,y1,a,tint)
        elif cap in('ionic','doric','cushion'):
            m.lathe(cm,[(rt*1.1,yt),(rt*1.1,yt+.1*hc),(rt,yt+.14*hc),(rt*1.05,yt+.4*hc),(rt*1.4,yt+.72*hc)],seg,tint=tint); a=rt*1.5; m.box(cm,-a,yt+.7*hc,-a,a,y1,a,tint)
            if cap=='ionic' and m.near:
                for sx in(-1,1):
                    with m.push(T(sx*a*.95,yt+.55*hc,-a*.9),RX(pi/2)): m.lathe(cm,[(.0,0),(.42*r,0),(.32*r,a*.9),(.42*r,a*1.8),(0,a*1.8)],10,tint=tint)
def pilaster(m,mat,x,y0,y1,w,d=0.12,cap=True,tint=None,z=0,capmat=None):
    hb=w*.45; hc=w*1.05 if cap else 0
    m.box(mat,x-w/2,y0+hb,z,x+w/2,y1-hc,z+d,tint,skip='kbt'); m.box(mat,x-w*.62,y0,z,x+w*.62,y0+hb*.4,z+d*1.7,tint,skip='kb'); m.box(mat,x-w*.56,y0+hb*.4,z,x+w*.56,y0+hb,z+d*1.35,tint,skip='kb')
    if cap:
        c=capmat or mat; yt=y1-hc
        if m.near:
            m.box(c,x-w*.53,yt,z,x+w*.53,yt+hc*.08,z+d*1.2,tint,skip='k'); 
            P=[[(-w*.5,0,d),(-w*.25,0,d),(0,0,d),(w*.25,0,d),(w*.5,0,d)],[(-w*.5,.45*hc,d*1.1),(-w*.25,.42*hc,d*1.5),(0,.45*hc,d*1.15),(w*.25,.42*hc,d*1.5),(w*.5,.45*hc,d*1.1)],[(-w*.62,.84*hc,d*1.9),(-w*.3,.8*hc,d*1.3),(0,.84*hc,d*1.7),(w*.3,.8*hc,d*1.3),(w*.62,.84*hc,d*1.9)]]
            with m.push(T(x,yt+hc*.06,z)): m.grid(c,P,tint=tint,smooth=False)
        else: m.box(c,x-w*.55,yt,z,x+w*.55,yt+hc*.86,z+d*1.4,tint,skip='kb')
        m.box(c,x-w*.68,yt+hc*.86,z,x+w*.68,y1,z+d*2.1,tint,skip='k')
CORN=[(0,0),(.12,.0),(.12,.12),(.22,.18),(.30,.30),(.62,.36),(.62,.52),(.74,.62),(.80,.76),(.80,.84),(0,1.0)]
def cornice(m,mat,path,y,h=1.0,out=0.8,closed=False,tint=None,dent=0,prof=None):
    p=np.array(prof or CORN)*[out/.8,h]; 
    if not m.near: p=np.array([(0,0),(.25*out,.25*h),(out,.4*h),(out,.85*h),(0,h)])
    pth=np.asarray(path,float); pth=np.c_[pth[:,0],np.full(len(pth),y),pth[:,-1]]
    m.sweep(mat,p,pth,closed,tint)
    if dent and m.near:   # modillions / dentils every `dent` metres
        n=len(pth); 
        for i in range(n if closed else n-1):
            a,b=pth[i],pth[(i+1)%n]; L=np.hypot(b[0]-a[0],b[2]-a[2]); 
            if L<dent: continue
            k=int(L/dent); 
            with m.push(wallframe(a[[0,2]],b[[0,2]],y)):
                for j in range(k): x=(j+.5)*L/k; m.box(mat,x-dent*.22,h*.12,out*.1,x+dent*.22,h*.36,out*.68,tint,skip='kt')
def band(m,mat,path,y,h,out,closed=False,tint=None):
    pth=np.asarray(path,float); m.sweep(mat,[(0,0),(out,0),(out,h),(0,h)],np.c_[pth[:,0],np.full(len(pth),y),pth[:,-1]],closed,tint)
def merlons(m,mat,a,b,y,w=1.3,gap=1.0,h=1.6,t=0.6,style='guelph',tint=None,ends=True,base=0.0):
    """battlements on the line a->b (plan), outer face on the line, thickness t inwards. ghibelline = swallow tail"""
    a=np.asarray(a,float); b=np.asarray(b,float); L=np.hypot(*(b-a)); n=max(1,int(round((L+gap)/(w+gap)))); p=(L+gap)/n; w2=p-gap
    with m.push(wallframe(a,b,y)):
        if base: m.box(mat,0,0,-t,L,base,0,tint,skip='b')
        for i in range(n):
            x=i*p
            if style=='guelph': 
                m.box(mat,x,base,-t,x+w2,base+h,0,tint,skip='b')
                if m.near: m.box(mat,x-.05,base+h,-t-.05,x+w2+.05,base+h+.12,.05,tint)
            else:
                g=Polygon([(x,base),(x+w2,base),(x+w2,base+h),(x+w2*.72,base+h*.97),(x+w2*.5,base+h*.62),(x+w2*.28,base+h*.97),(x,base+h)]); m.extrude(mat,g,-t,0,tint,back=True,smooth=False)
def corbel_table(m,mat,a,b,y,h,out,pitch,tint=None,arch='round',thick=0.5,ends=True,facemat=None):
    """arches on brackets carrying a wall face that stands `out` metres proud; y is the springing foot of the brackets, y+h the top of the arch band"""
    a=np.asarray(a,float); b=np.asarray(b,float); L=np.hypot(*(b-a)); n=max(1,int(round(L/pitch))); p=L/n; bw=p*.24; clear=p-bw
    with m.push(wallframe(a,b,y)):
        m.quad(facemat or mat,(0,0,0),(L,0,0),(L,h,0),(0,h,0),tint); m.quad(facemat or mat,(0,h,out),(0,h,0),(L,h,0),(L,h,out),tint) if m.near else None
        yb=h*.52; rise=min(clear/2,h-yb-.12) if arch=='round' else min(clear*.8,h-yb-.1)
        if m.near:
            kk=max(.5,(rise/clear)**2+.25); rr=clear*np.sqrt(kk-.25)
            holes=[round_arch((i+.5)*p,yb-.01,clear,rise+.01,8) if arch=='round' else pointed((i+.5)*p,yb-.01,clear,rr+.01,kk,4 if not m.cine else 8) for i in range(n)]
            if arch=='round' and rise<clear/2-1e-3: holes=[seg_arch((i+.5)*p,yb-.01,clear,rise+.01,rise,6) for i in range(n)]
            f=sbox(0,yb,L,h).difference(unary_union(holes)); m.poly(facemat or mat,f,out,tint)
            for g in holes:
                c=np.array(g.exterior.coords)[1:-1]; c=np.array(sorted(c.tolist(),key=lambda q:-q[0])); m.reveal(mat,c[::-1],0,out,tint,closed=False) if False else m.reveal(mat,g.exterior.coords,0,out,tint)
            for i in range(n+1):
                x0=max(0,i*p-bw/2); x1=min(L,i*p+bw/2)
                q=np.array([(0,0),(out*.3,h*.08),(out*.34,h*.2),(out*.62,h*.26),(out*.66,h*.38),(out*.97,h*.44),(out,yb),(0,yb)])
                P=np.vstack([np.c_[np.full(8,x0),q[:,1],q[:,0]],np.c_[np.full(8,x1),q[:,1],q[:,0]]]); F=[]
                for k in range(6): F+= [[k,k+8,k+9],[k,k+9,k+1]]
                for k in range(1,7): F+=[[0,k,k+1],[8,8+k+1,8+k]]
                m.add(mat,P,F,tint=tint)
        else:
            m.quad(mat,(0,0,0),(L,0,0),(L,yb,out),(0,yb,out),tint); m.box(facemat or mat,0,yb,0,L,h,out,tint,skip='kt')
# ---------------------------------------------------------------- roofs
def eave_tiles(m,a,b,mat='roof_coppo',pitch=0.34,r=0.1,L=0.5,slope=0.35,tint=None):
    """row of half-round cover tiles poking over an eave a->b (3D points), pointing outward and down"""
    if not m.near: return
    a=np.asarray(a,float); b=np.asarray(b,float); d=b-a; D=np.hypot(d[0],d[2]); n=int(D/pitch); 
    if n<1: return
    dx=d/np.linalg.norm(d); o=np.cross([d[0]/D,0,d[2]/D],[0,1.,0]); dn=o*np.cos(slope)-np.array([0,1.,0])*np.sin(slope); up=np.cross(dn,-dx) ; up=up if up[1]>0 else -up
    th=np.linspace(0,pi,5); t=(np.arange(n)+.5)/n; C=a+t[:,None]*d; rng=np.random.default_rng(n)
    P=[];F=[];Tn=[]
    ring=np.cos(th)[:,None]*dx*r+np.sin(th)[:,None]*up*r
    for i in range(n):
        k=len(P)*1; j=rng.normal(0,.015); c0=C[i]+dn*(.06+j); c1=C[i]-dn*(L-.06)
        P.append(np.vstack([c0+ring,c1+ring*.86,c0[None]])); q=i*11
        for e in range(4): F+=[[q+e,q+e+1,q+5+e+1],[q+e,q+5+e+1,q+5+e]]
        for e in range(4): F+=[[q+10,q+e+1,q+e]]
        Tn.append(np.full((11,3),rng.uniform(.82,1.12)))
    P=np.vstack(P); F=np.array(F); nr=np.cross(P[F[0,1]]-P[F[0,0]],P[F[0,2]]-P[F[0,0]]); 
    if nr@(P[F[0,0]]-C[0])<0: F=F[:,::-1]
    m.add(mat,P,F,tint=np.vstack(Tn)*(np.ones(3) if tint is None else tint))
def ridge_tiles(m,a,b,mat='roof_coppo',r=0.14,L=0.45,tint=None):
    a=np.asarray(a,float); b=np.asarray(b,float); d=b-a; D=np.linalg.norm(d); d/=D; n=max(1,int(D/L)) if m.near else 1; s=np.cross([0,1.,0],d); s/=np.linalg.norm(s); up=np.cross(d,s); th=np.linspace(0,pi,6 if m.near else 3)
    ring=np.cos(th)[:,None]*s+np.sin(th)[:,None]*up; rng=np.random.default_rng(int(D*100)%9973)
    for i in range(n):
        c0=a+d*(i*D/n); c1=a+d*((i+1)*D/n+(.04 if m.near else 0)); P=np.stack([c0+ring*r*1.08,c1+ring*r*.92]); m.grid(mat,P,tint=rng.uniform(.8,1.1)*(np.ones(3) if tint is None else np.asarray(tint)),flip=True)
def slope(m,pts,mat='roof_coppo',tint=None,eave=(0,1),thick=.12,rake=()):
    """roof plane polygon (3D, ccw from outside), pts[eave[0]]->pts[eave[1]] is the eave edge; UV u along the eave, v up the slope"""
    P=np.asarray(pts,float); n=len(P); a,b=P[eave[0]],P[eave[1]]; u=(b-a)/np.linalg.norm(b-a); N=np.zeros(3)
    for i in range(1,n-1): N+=np.cross(P[i]-P[0],P[i+1]-P[0])
    N/=np.linalg.norm(N); v=np.cross(N,u); UV=np.c_[(P-a)@u,(P-a)@v]
    m.add(mat,P,[[0,i,i+1] for i in range(1,n-1)],UV=UV,tint=tint)
    if m.near:
        dn=np.array([0,thick,0]); m.quad('wood_dark',a-dn,b-dn,b,a); m.quad('wood_dark',(a-dn),(a-dn)+v*1.2*0+np.array([-N[0],0,-N[2]])*1.0*0+v*.9,(b-dn)+v*.9,b-dn)
        for i,j in rake: m.quad('wood_dark',P[i]-dn,P[j]-dn,P[j],P[i]); 
        eave_tiles(m,a,b,mat,slope=float(np.arcsin(np.clip(v[1],0,1))),tint=tint)
def gable(m,x0,x1,z0,z1,y,h,over=.5,mat='roof_coppo',ends='wall_plaster_ochre',tint=None,rover=.3,endz=(True,True)):
    """ridge along x between x0 and x1; eaves at z0 and z1 at height y"""
    zc=(z0+z1)/2; k=h/((z1-z0)/2); d=over*k
    slope(m,[(x0-rover,y-d,z1+over),(x1+rover,y-d,z1+over),(x1+rover,y+h,zc),(x0-rover,y+h,zc)],mat,tint,rake=((1,2),(3,0)))
    slope(m,[(x1+rover,y-d,z0-over),(x0-rover,y-d,z0-over),(x0-rover,y+h,zc),(x1+rover,y+h,zc)],mat,tint,rake=((1,2),(3,0)))
    ridge_tiles(m,(x0-rover,y+h,zc),(x1+rover,y+h,zc),mat,tint=tint)
    if ends:
        if endz[0]: m.add(ends,[(x0,y,z0),(x0,y,z1),(x0,y+h-.05,zc)],[[0,1,2]])
        if endz[1]: m.add(ends,[(x1,y,z1),(x1,y,z0),(x1,y+h-.05,zc)],[[0,1,2]])
def hip(m,pts,y,h,over=.5,mat='roof_coppo',tint=None,apex=None):
    """pyramid (n-gon plan points, ccw seen from above in x,-z i.e. walked with the outside on +z of wallframe) up to an apex"""
    P=np.asarray(pts,float); c=P.mean(0) if apex is None else np.asarray(apex,float); n=len(P)
    r=np.linalg.norm(P-c,axis=1); Q=c+(P-c)*(1+over/r.mean()*1.1)[None] if False else c+(P-c)*(1+over/np.maximum(r,1e-6))[:,None]
    y0=y-h*over/r.mean()
    for i in range(n):
        a,b=Q[i],Q[(i+1)%n]; slope(m,[(a[0],y0,a[1]),(b[0],y0,b[1]),(c[0],y+h,c[1])],mat,tint); ridge_tiles(m,(a[0],y0,a[1]),(c[0],y+h,c[1]),mat,r=.12,tint=tint)
def hiprect(m,x0,x1,z0,z1,y,h,over=.6,mat='roof_coppo',tint=None):
    X0,X1,Z0,Z1=x0-over,x1+over,z0-over,z1+over; alongx=(x1-x0)>=(z1-z0); w=min(X1-X0,Z1-Z0)/2; yy=y-over*h/w; 
    if alongx:
        zc=(Z0+Z1)/2; a,b=(X0+w,y+h-over*h/w*0,zc),(X1-w,y+h,zc)
        slope(m,[(X0,yy,Z1),(X1,yy,Z1),b,a],mat,tint); slope(m,[(X1,yy,Z0),(X0,yy,Z0),a,b],mat,tint); slope(m,[(X1,yy,Z1),(X1,yy,Z0),b],mat,tint); slope(m,[(X0,yy,Z0),(X0,yy,Z1),a],mat,tint)
        ends=[((X0,yy,Z1),a),((X0,yy,Z0),a),((X1,yy,Z1),b),((X1,yy,Z0),b)]
    else:
        xc=(X0+X1)/2; a,b=(xc,y+h,Z1-w),(xc,y+h,Z0+w)
        slope(m,[(X1,yy,Z1),(X1,yy,Z0),b,a],mat,tint); slope(m,[(X0,yy,Z0),(X0,yy,Z1),a,b],mat,tint); slope(m,[(X0,yy,Z1),(X1,yy,Z1),a],mat,tint); slope(m,[(X1,yy,Z0),(X0,yy,Z0),b],mat,tint)
        ends=[((X0,yy,Z1),a),((X1,yy,Z1),a),((X0,yy,Z0),b),((X1,yy,Z0),b)]
    if np.linalg.norm(np.subtract(a,b))>.3: ridge_tiles(m,a,b,mat,tint=tint)
    for p,q in ends: ridge_tiles(m,p,q,mat,r=.12,tint=tint)
# ---------------------------------------------------------------- Gothic two/three-light window with real tracery
def bifora(m,x,y,w,h,mat='marble_white',depth=.45,lights=2,oculus='quatrefoil',colr=None,back='glass_dark',k=1.0,round_=False,z=0,plate=.18,frame=None):
    """returns the outer opening polygon; draws a tracery plate set back inside it plus colonnettes. Punch the returned polygon in the wall."""
    big=round_arch(x,y,w,h) if round_ else pointed(x,y,w,h,k); lw=w/lights; cw=min(.16*lw+.04,.3); rise=(w/2 if round_ else np.sqrt((k*w)**2-(k*w-w/2)**2)); ys=y+h-rise
    subs=[]
    for i in range(lights):
        cx=x-w/2+lw*(i+.5); ww=lw-cw; rr=(ww/2 if round_ else ww*.866); hh=(ys-y)+rr*.55; subs.append(round_arch(cx,y,ww,hh,10) if round_ else pointed(cx,y,ww,hh,1.0,5))
    hol=list(subs)
    if oculus and lights<=3:
        r=min(w*.17,rise*.3); oy=ys+rise*.52
        hol.append(foil(x,oy,r,4,pi/4) if oculus=='quatrefoil' and m.near else circle(x,oy,r,16))
    pl=big.difference(unary_union([g.intersection(big.buffer(-.04)) for g in hol]))
    zc=z-depth*.55
    if m.near: m.extrude(mat,pl,zc-plate,zc)
    else: m.poly(mat,pl,zc)
    if m.near:
        for i in range(1,lights): column(m,mat,x-w/2+lw*i,zc+.02,y,y+(ys-y)*.98,cw*.42,seg=8,cap='doric')
    return dict(g=big,depth=depth,back=back,frame=frame)
# ---------------------------------------------------------------- finishing: subdivide, AO, weathering, GLB
def merged(m):
    out={}
    for mat,L in m.d.items():
        o=0; P=[];N=[];U=[];C=[];F=[]
        for p,n,u,c,f in L: P.append(p);N.append(n);U.append(u);C.append(c);F.append(f+o);o+=len(p)
        out[mat]=[np.vstack(P),np.vstack(N),np.vstack(U),np.vstack(C),np.vstack(F)]
    return out
def subdivide(a,maxlen,it=7):
    P,N,U,C,F=a
    # weld identical vertices first so neighbours split alike
    for _ in range(it):
        e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); L=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1).reshape(3,-1).T; S_=L>maxlen
        if not S_.any(): break
        # split only the longest edge of each triangle (bisection); shared edges are split on both sides eventually
        any_=S_.any(1); k=L[any_].argmax(1); T_=F[any_]; r=np.arange(len(T_)); i0=T_[r,k]; i1=T_[r,(k+1)%3]; i2=T_[r,(k+2)%3]
        n0=len(P); P=np.vstack([P,(P[i0]+P[i1])/2]); nn=N[i0]+N[i1]; N=np.vstack([N,nn/np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None]]); U=np.vstack([U,(U[i0]+U[i1])/2]); C=np.vstack([C,(C[i0]+C[i1])/2]); mid=n0+r
        F=np.vstack([F[~any_],np.c_[i0,mid,i2],np.c_[mid,i1,i2]])
    return [P,N,U,C,F]
def vnoise(P,f,seed=0):
    q=P*f+seed*17.3; i=np.floor(q).astype(np.int64); t=q-i; t=t*t*(3-2*t); r=0
    def h(a): n=(a[:,0]*374761393+a[:,1]*668265263+a[:,2]*2147483647+seed*144665)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1): r=r+h(i+[dx,dy,dz])*(t[:,0] if dx else 1-t[:,0])*(t[:,1] if dy else 1-t[:,1])*(t[:,2] if dz else 1-t[:,2])
    return r
def bake(D,rays=40,dist=22.,ground=0.0,extra=None,seed=1):
    """vertex AO by ray casting against the whole landmark plus a ground plane"""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    allP=[];o=0;Fs=[]
    for a in list(D.values())+(extra or []): allP.append(a[0]);Fs.append(a[4]+o);o+=len(a[0])
    if ground is not None:
        P0=np.vstack(allP); lo=P0.min(0)-60; hi=P0.max(0)+60; allP.append(np.array([[lo[0],ground,lo[2]],[hi[0],ground,lo[2]],[hi[0],ground,hi[2]],[lo[0],ground,hi[2]]])); Fs.append(np.array([[0,2,1],[0,3,2]])+o)
    V=np.vstack(allP).astype(np.float32); FF=np.vstack(Fs).astype(np.int32); sc=rs.EmbreeScene(); TriangleMesh(sc,V,FF)
    rng=np.random.default_rng(seed); g=(np.arange(rays)+.5)/rays; ph=np.arange(rays)*2.399963; r=np.sqrt(g*.98); H=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)]
    for k,a in D.items():
        P,N,U,C,F=a; key=np.round(np.c_[P*100,N*20]).astype(np.int64); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
        cen=np.zeros_like(P); cnt=np.zeros(len(P)); fc=P[F].mean(1)
        for q in range(3): np.add.at(cen,F[:,q],fc); np.add.at(cnt,F[:,q],1)
        cen/=np.maximum(cnt,1)[:,None]; o_=(P*.93+cen*.07) if True else P     # pull towards the face centre so corners do not sit inside a neighbour
        dd=cen-P; dl=np.linalg.norm(dd,axis=1); o_=P+dd*np.minimum(.18,.25*dl)[:,None]/np.maximum(dl,1e-6)[:,None]
        p=o_[ix]; n=N[ix]; ao=np.zeros(len(p)); up=np.where(np.abs(n[:,1:2])>.9,[[1.,0,0]],[[0,1.,0]]); t=np.cross(up,n); t/=np.linalg.norm(t,axis=1)[:,None]; b=np.cross(n,t)
        for s0 in range(0,len(p),20000):
            sl=slice(s0,s0+20000); h=H; dirs=(t[sl][:,None]*h[None,:,:1]+b[sl][:,None]*h[None,:,1:2]+n[sl][:,None]*h[None,:,2:]).reshape(-1,3); org=np.repeat(p[sl]+n[sl]*.03,rays,0)
            d=sc.run(org.astype(np.float32),dirs.astype(np.float32),query='DISTANCE',dists=np.full(len(org),dist,np.float32)); d=np.asarray(d); occ=np.where(d<dist*.999,1-np.clip(d/dist,0,1)**.6,0); ao[sl]=1-occ.reshape(-1,rays).mean(1)
        a.append(np.clip(ao[inv],0.04,1))
    return D
def weather(D,strength=1.0,base=0.0):
    """age: soot and lichen where rain does not wash (low AO), runs below ledges, damp foot, dull upward faces. Marble in 1505 had stood 70-200 years uncleaned"""
    for k,a in D.items():
        P,N,U,C,F,ao=a; big=vnoise(P,1/7.,3)*.6+vnoise(P,1/2.3,5)*.4; v=1+(big-.5)*.22*strength
        grime=np.clip(1-ao,0,1)**1.3*.45*strength; up=np.clip(N[:,1]-.5,0,1)*2; foot=np.exp(-np.maximum(P[:,1]-base,0)/1.1)*.22*strength
        runs=vnoise(P*[1,.07,1],1.6,11)*.65+vnoise(P*[1,.05,1],.55,12)*.35; runs=np.clip((runs-.45)*2.2,0,1)*(1-up)
        if k.startswith('marble') : grime=grime*1.35+up*.32+runs*.20*strength; warm=np.array([1.0,.95,.86]); C=C*np.array([.90,.885,.85])
        elif k.startswith(('stone','brick','wall')): grime=grime+up*.1+runs*.14*strength; warm=np.array([1.,.97,.92])
        elif k.startswith('roof'): grime=grime*.8; v=1+(big-.5)*.34*strength; warm=np.array([1.,.96,.9]); foot=foot*0
        else: grime=grime*.4; warm=np.ones(3); foot=foot*0
        g=(v*(1-np.clip(grime,0,.8))*(1-foot))[:,None]; mix=np.clip(grime+foot,0,1)[:,None]; a[3]=np.clip(C*g*(1-mix+mix*warm),0,2)
    return D
TIGHT=dict(p=16,n=10,uv=4096,c=1)      # live models are rounded harder (make.py); film models keep everything
def write_glb(path,groups,extras):
    """groups: list of (name, D). float GLB, then gltfpack quantises and meshopt-compresses it"""
    bufs=[];views=[];acc=[];meshes=[];nodes=[];mats=[];mi={};off=0
    def put(a,tgt,ct,ty,norm=False,mm=False):
        nonlocal off
        b=a.tobytes(); b+=b'\0'*((4-len(b)%4)%4); views.append(dict(buffer=0,byteOffset=off,byteLength=len(b),target=tgt)); bufs.append(b); off+=len(b)
        d=dict(bufferView=len(views)-1,componentType=ct,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=[float(x) for x in a.min(0)]; d['max']=[float(x) for x in a.max(0)]
        acc.append(d); return len(acc)-1
    tris=0
    for name,D in groups:
        prims=[]
        for k,(P,N,U,C,F,ao) in D.items():
            if len(F)==0: continue
            if k not in mi: mi[k]=len(mats); mats.append(dict(name=k,doubleSided=k in('cloth_awning','rope'),pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.8)))
            col=np.c_[np.clip(C/2,0,1),ao]; col=np.round(col*255/TIGHT['c'])*TIGHT['c']; col=np.clip(col,0,255).astype(np.uint8); U=np.round(U*TIGHT['uv'])/TIGHT['uv']; tris+=len(F)
            prims.append(dict(attributes=dict(POSITION=put(P.astype('<f4'),34962,5126,'VEC3',mm=True),NORMAL=put(N.astype('<f4'),34962,5126,'VEC3'),TEXCOORD_0=put(U.astype('<f4'),34962,5126,'VEC2'),COLOR_0=put(col,34962,5121,'VEC4',True)),indices=put(F.astype('<u4').ravel(),34963,5125,'SCALAR'),material=mi[k]))
        meshes.append(dict(primitives=prims,name=name)); nodes.append(dict(mesh=len(meshes)-1,name=name,extras=extras if len(groups)==1 else dict(extras,part=name)))
    J=dict(asset=dict(version='2.0',generator='nibbio tools/florence'),scene=0,scenes=[dict(nodes=list(range(len(nodes))),extras=extras)],nodes=nodes,meshes=meshes,materials=mats,accessors=acc,bufferViews=views,buffers=[dict(byteLength=off)])
    j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); b=b''.join(bufs)
    raw=path+'.raw.glb'; open(raw,'wb').write(struct.pack('<III',0x46546C67,2,20+len(j)+8+len(b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
    subprocess.run(['node',RAW+'/npm/node_modules/gltfpack/cli.js','-i',raw,'-o',path,'-cc','-kn','-km','-ke','-vp',str(TIGHT['p']),'-vtf','-vn',str(TIGHT['n']),'-vc','8'],check=True,stdout=subprocess.DEVNULL); os.remove(raw); return tris
