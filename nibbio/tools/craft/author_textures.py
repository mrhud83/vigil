# python3 -I author_textures.py <src dir> <lines.json> <out dir> [master=2048]
# Builds the machine's texture sets from Poly Haven CC0 photographs, re-toned to colours measured in the owner's renders.
#  <size>/<layer>_a.webp  rgb = albedo (sRGB), a = height       <size>/<layer>_n.webp  rg = normal xy, b = roughness, a = cavity
#  <size>/cloth<k>_a.webp rgb = stain tint (x0.5), a = thickness  <size>/cloth<k>_n.webp  rg = wrinkle normal, b = pucker shade, a = wear
import sys,json,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
SRC,LINES,OUT=sys.argv[1:4]; M=int(sys.argv[4]) if len(sys.argv)>4 else 2048
rng=np.random.default_rng(1505)
def lin(a): return np.where(a<=.04045,a/12.92,((np.maximum(a,0)+.055)/1.055)**2.4)
def srgb(a): a=np.clip(a,0,1); return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def load(n,m,size=None,crop=None):
    im=Image.open(f'{SRC}/{n}_{m}.jpg'); im=im.convert('RGB') if m in('Diffuse','nor_gl') else im.convert('F') if im.mode.startswith('I') else im.convert('L')
    if crop: im=im.crop(crop)
    if size: im=im.resize(size,Image.LANCZOS)
    a=np.asarray(im).astype(np.float32); return a/255. if a.max()<=256 else a/65535.
class Mat:                      # colour linear, normal xy with +y down the rows, rough, height, ao
    def __init__(s,n,size,crop=None,rot=False):
        s.c=lin(load(n,'Diffuse',size,crop)).astype(np.float32); nn=load(n,'nor_gl',size,crop)*2-1
        s.n=np.stack([nn[...,0],-nn[...,1]],-1); s.r=load(n,'Rough',size,crop); s.h=load(n,'Displacement',size,crop); s.o=load(n,'AO',size,crop)
        if rot:                 # quarter turn so that the grain runs down the rows
            t=lambda a:np.swapaxes(a,0,1); s.c,s.r,s.h,s.o=t(s.c),t(s.r),t(s.h),t(s.o); s.n=t(s.n)[...,::-1].copy()
    def view(s,fx,fy,su,sv):
        o=object.__new__(Mat)
        for k in 'crho': setattr(o,k,np.roll(getattr(s,k),(sv,su),(0,1)))
        o.n=np.roll(s.n,(sv,su),(0,1)).copy()
        for k in 'crhon':
            a=getattr(o,k)
            if fx:a=a[:,::-1]
            if fy:a=a[::-1]
            setattr(o,k,a.copy())
        if fx:o.n[...,0]*=-1
        if fy:o.n[...,1]*=-1
        return o
def noise(shape,cell,seed,ani=(1,1)):    # soft value noise that wraps
    r=np.random.default_rng(seed); g=(max(2,int(shape[0]/cell/ani[0])),max(2,int(shape[1]/cell/ani[1]))); a=r.random(g).astype(np.float32); a=np.pad(a,2,mode='wrap')
    y=np.linspace(0,g[0],shape[0],endpoint=False)+1.5; x=np.linspace(0,g[1],shape[1],endpoint=False)+1.5
    return nd.map_coordinates(a,np.meshgrid(y,x,indexing='ij'),order=3,mode='nearest')
def tone(c,target,keep=1.0,contrast=1.0):  # match the linear mean; keep = share of the photograph's own hue variation
    L=c.mean(-1,keepdims=True); g=c*keep+L*(1-keep); m=g.reshape(-1,3).mean(0); r=(g/m); r=1+(r-1)*contrast; return np.maximum(r,.03)*np.array(target,np.float32)
def save(name,a,n,size0):
    s=M
    for s in SIZES:
        d=f'{OUT}/{s}'; os.makedirs(d,exist_ok=True); w=s; h=int(round(a.shape[0]/a.shape[1]*s))
        for k,x in(('a',a),('n',n)):
            x=(np.clip(x,0,1)*255+.5).astype(np.uint8); ch=[Image.fromarray(x[...,i]) for i in range(4)]        # channel by channel: alpha is data here
            if ch[0].size!=(w,h): ch=[c.resize((w,h),Image.LANCZOS) for c in ch]
            Image.merge('RGBA',ch).save(f'{d}/{name}_{k}.webp',quality=82 if k=='a' else 84,alpha_quality=80,method=4,exact=True)
    print(name,a.shape,'lin mean',lin(a[...,:3]).reshape(-1,3).mean(0).round(3),flush=True)
SIZES=[x for x in(4096,2048,1024,512) if x<=M] if M<4096 else [4096]
def pack(c,h,n,r,o): return np.concatenate([srgb(c),h[...,None]],-1),np.concatenate([n*.5+.5,r[...,None],o[...,None]],-1)
only=sys.argv[5].split(',') if len(sys.argv)>5 else None
def want(n): return not only or n in only

# ---- old timber: 0.5 m round the pole x 2 m along it, four turned and shifted takes joined along the height field
if want('timber') or want('pilot') or want('rope'): W=Mat('rough_wood',(M,M//4))
if want('timber'):
    H=M//4; seg=[W.view(0,0,0,0),W.view(1,0,M*5//16,H//3),W.view(0,1,M*9//16,H//5),W.view(1,1,M*13//16,H*2//3)]
    F=H//5; out={k:np.concatenate([getattr(s,k) for s in seg],0) for k in 'crhon'}
    for i in range(4):                        # hide the four joints: wander, choose by height
        y=(i*H)%M; A=seg[i-1]; B=seg[i]; rows=np.arange(-F,F); t=(rows/F)[:,None]+(noise((2*F,M),M/60,10+i,(3,1))-.5)*1.5
        w=1/(1+np.exp(-t*7-(B.h[np.arange(-F,F)%H]-A.h[np.arange(-F,F)%H])*3))
        for k in 'crhon':
            a=getattr(A,k)[rows%H]; b=getattr(B,k)[rows%H]; ww=w if a.ndim==2 else w[...,None]; out[k][(y+rows)%M]=a*(1-ww)+b*ww
    big=noise((M,M),M/5,3,(2.5,1)); fine=noise((M,M),M/22,4,(3,1))
    c=tone(out['c'],(.150,.110,.066),.65,1.15)*(0.72+0.56*big[...,None])
    c*=1+(fine[...,None]-.5)*np.array([.10,.0,-.16])                         # drift between warm brown and silver grey
    sh=1/(.35+.65*np.clip(out['o'],0,1)); c/=sh[...,None]**.5
    save('timber',*pack(c,out['h'],out['n']*1.25,np.clip(out['r']*.25+.66,0,1),out['o']**1.6),M)
# ---- pilot: pale figured hardwood, worn varnish, drying cracks. 0.5 m x 1 m
if want('pilot'):
    O=Mat('oak_veneer_01',(M,M),(300,200,2100,3800)); T=Mat('teak_veneer',(M,M),(0,0,4096,2048),rot=False)
    T=Mat('teak_veneer',(M,M),None,rot=True)
    C=W.view(1,0,M//3,M//16); rep=lambda a:np.concatenate([a,a[::-1],a,a[::-1]],0)
    crack=rep(C.o); ch=rep(C.h); cn=np.concatenate([C.n,C.n[::-1]*[1,-1],C.n,C.n[::-1]*[1,-1]],0)
    c=tone(O.c,(1,1,1),.8,1.5)*tone(T.c,(1,1,1),.7,1.7); wornm=noise((M,M),M/7,21,(1.6,1))*.65+noise((M,M),M/28,22,(1.6,1))*.35; worn=np.clip((wornm-.47)*5,0,1)
    c=tone(c,(.345,.205,.108),1,1)*(.80+.40*noise((M,M),M/4,23))[...,None]; cav=np.clip((1-crack)*1.6,0,1)[...,None]
    c=c*(1-.55*cav); c=c*(1-worn[...,None])+(c*np.array([1.10,1.10,1.16]))*worn[...,None]
    save('pilot',*pack(c,ch*.6+T.h*.4,(cn*.55+O.n*.8+T.n*.8),np.clip(.46+.26*worn+.15*(O.r-.5),0,1),np.clip(crack**1.2,0,1)),M)
# ---- forged iron, 0.5 m: rust photograph over hammered plate
if want('iron'):
    A=Mat('rust_coarse_01',(M,M),(900,900,2948,2948)); B=Mat('metal_plate_02',(M,M),(740,700,1360,1320)); 
    # crop is not seamless: mirror it
    q=lambda a:np.concatenate([np.concatenate([a,a[:,::-1]],1),np.concatenate([a[::-1],a[::-1,::-1]],1)],0)
    def mir(m):
        for k in 'crho': a=getattr(m,k); a=a[::2,::2]; setattr(m,k,q(a))
        n=m.n[::2,::2]; m.n=np.concatenate([np.concatenate([n,n[:,::-1]*[-1,1]],1),np.concatenate([n[::-1]*[1,-1],n[::-1,::-1]*[-1,-1]],1)],0)
    mir(A);mir(B)
    dents=np.full((M,M),9.,np.float32); yy,xx=np.mgrid[0:M,0:M].astype(np.float32)/M        # hammer marks: overlapping shallow facets
    for px,py in rng.random((420,2)):
        d=((xx-px+.5)%1-.5)**2*rng.uniform(.8,1.25)+((yy-py+.5)%1-.5)**2; dents=np.minimum(dents,d)
    dh=np.clip(np.sqrt(dents)*22,0,1.0); dh=nd.gaussian_filter(dh,M/300,mode='wrap'); gx=(np.roll(dh,-1,1)-np.roll(dh,1,1)); gy=(np.roll(dh,-1,0)-np.roll(dh,1,0)); k=M/2*.0045/.5*2.2
    m=np.clip((noise((M,M),M/9,31)*.6+A.c.mean(-1)/A.c.mean()*.25-.42)*4,0,1)[...,None]
    c=tone(A.c,(.110,.044,.024),.9,1.1)*m+tone(B.c,(.062,.046,.036),.7,1.4)*(1-m); c*=(1.06-.22*dh)[...,None]
    n=A.n*.9*m+B.n*.9*(1-m)-np.stack([gx,gy],-1)*k
    save('iron',*pack(c,1-dh*.5,n,np.clip(.74*m[...,0]+.50*(1-m[...,0])+.12*(B.r-.5),0,1),np.clip(A.o*.6+.45-.1*dh,0,1)),M)
# ---- leather, 0.4 m: dark red-brown straps
if want('leather'):
    A=Mat('fabric_leather_02',(M,M),(1720,300,3768,2348)); a=A
    for k in 'crho': v=getattr(A,k)[::2,::2]; setattr(A,k,np.concatenate([np.concatenate([v,v[:,::-1]],1),np.concatenate([v[::-1],v[::-1,::-1]],1)],0))
    n=A.n[::2,::2]; A.n=np.concatenate([np.concatenate([n,n[:,::-1]*[-1,1]],1),np.concatenate([n[::-1]*[1,-1],n[::-1,::-1]*[-1,-1]],1)],0)
    g=noise((M,M),M/6,41)*.6+noise((M,M),M/30,42)*.4
    c=tone(A.c,(.098,.040,.023),.8,1.6)*(.6+.8*g)[...,None]
    save('leather',*pack(c,A.h,A.n*1.5,np.clip(.52+.35*(g-.4),0,1),A.o),M)
# ---- rope yarn: fibres running down the rows, 0.06 m tile
if want('rope'):
    t=W.view(0,0,M//7,0); hp=lambda a,s:a-nd.gaussian_filter(a,(s*2,s) if a.ndim==2 else (s*2,s,0),mode='wrap')
    lum=hp(np.concatenate([t.c.mean(-1),t.c.mean(-1)[::-1]]*2,0),M/40); lum/=lum.std()
    c=np.clip(1+lum[...,None]*.20,.3,1.8)*np.array([.52,.385,.225])*(.8+.4*noise((M,M),M/8,51))[...,None]
    nn=np.concatenate([t.n,t.n[::-1]*[1,-1]]*2,0)
    save('rope',*pack(c,np.clip(.5+lum*.15,0,1),nn*[1.2,.4],np.full((M,M),.88),np.clip(1-np.maximum(-lum,0)*.25,.3,1)),M)
# ---- linen weave, 0.27 m tile, macro tone removed: the stain atlas carries that
if want('linen'):
    A=Mat('hessian_380',(M,M)); L=A.c/ (nd.gaussian_filter(A.c,(M/45,M/45,0),mode='wrap')+1e-3); 
    c=np.clip(1+(L-1)*.85,.25,2)*np.array([.455,.350,.190]); h=np.clip(A.h,0,1)
    save('linen',*pack(c,h,A.n*1.05,np.full((M,M),.90),np.clip(A.o,0,1)),M)

# ---- cloth atlases: right wing, left wing, tail. Unique stains, seams, patches, puckers and creases on the true rib lines
if want('cloth'):
    D=json.load(open(LINES)); W0=M; H0=int(M*.625)
    def seg_dist(P,q,sc):     # distance (m) from each texel to a polyline and position along it
        best=np.full(P.shape[:2],9.,np.float32); al=np.zeros(P.shape[:2],np.float32); side=np.zeros(P.shape[:2],np.float32); acc=0
        for a,b in zip(q[:-1],q[1:]):
            a=np.array(a);b=np.array(b);d=b-a;l=np.hypot(*d)+1e-9;v=P-a;t=np.clip((v@d)/l/l,0,1);e=v-t[...,None]*d;r=np.hypot(e[...,0],e[...,1]);m=r<best
            best[m]=r[m];al[m]=(acc+t*l)[m];side[m]=np.sign(v[...,0]*d[1]-v[...,1]*d[0])[m];acc+=l
        return best,al,side
    ph=lambda n,crop,f=0:(lambda a:(a-a.mean())/a.std())(lin(load(n,'Diffuse',(W0,H0),crop)).mean(-1)*(1 if not f else 1))
    P1=ph('rust_coarse_01',(0,0,4096,2560)); P2=ph('metal_plate_02',(760,700,1360,1075)); P3=ph('fabric_leather_02',(1700,0,4096,1497)); P4=ph('weathered_planks',(0,0,4096,2560)); P5=ph('rust_coarse_01',(0,1536,4096,4096))
    for k,tag in enumerate('RLT'):
        s=1009*(k+1); N=lambda c,i,an=(1,1):noise((H0,W0),W0/c,s+i,an)
        yy,xx=np.mgrid[0:H0,0:W0].astype(np.float32); u=(xx+.5)/W0; v=(yy+.5)/H0
        if k<2: P=np.stack([.55+u*2.85,-.80+v*1.78125],-1); lines=D['ribs']; edge=D['le']; hem=D['hem']; mid=D['mid']
        else: P=np.stack([.15+u*2.25,(v-.5)*1.40625],-1); lines=D['tail'][:2]+D['tail'][3:]; edge=[[.2,-.6],[.2,.6]]; hem=None; mid=[[.62,-.5],[.62,.5]]
        px=(2.85 if k<2 else 2.25)/W0
        r=[seg_dist(P,q,1) for q in lines]; dr=np.min([a[0] for a in r],0); ir=np.argmin([a[0] for a in r],0); al=np.choose(ir,[a[1] for a in r]); sd=np.choose(ir,[a[2] for a in r])
        de=seg_dist(P,edge,1)[0]; dm=seg_dist(P,mid,1)[0]; dh,ah,_=seg_dist(P,hem,1) if hem else (np.full_like(de,9.),de,0)
        p1,p2,p3,p5=[np.roll(np.flip(a,1) if k==1 else np.flip(a,0) if k==2 else a,(k*H0//3,k*W0//4),(0,1)) for a in (P1,P2,P3,P5)]
        grime=.50*np.exp(-dr/.055)+.62*np.exp(-de/.11)+.25*np.exp(-dm/.07)+.30*np.exp(-dh/.05)
        blot=np.clip((N(7,1)*.6+N(19,2)*.4-.46)*2.6+p1*.045,0,1); speck=np.clip((p2*.5+N(40,3)*1.2+N(9,4)*1.6-1.95)*1.8,0,1)
        dark=np.clip(grime*(.55+.75*N(11,5)+.18*p3)+blot*.40+speck*.17,0,1.25)
        run=np.clip((N(26,6,(7.,1.)) if k<2 else N(26,6))-.52,0,1)*1.3*np.exp(-de/.6)                    # water runs aft from the leading spar
        dark=np.clip(dark+run*.8,0,1.08)[...,None]
        tint=np.array([1.12,1.12,1.10])*(1-dark)+np.array([.46,.345,.225])*dark
        tint*=(1+.10*p5[...,None]*np.array([1.,.85,.6]))*(.90+.20*N(4,7)[...,None])
        ring=np.exp(-((N(9,8)+.10*N(45,18)-.70)/.012)**2)*np.clip((N(5,9)-.5)*5,0,1); tint*=(1-.20*ring[...,None]*np.array([.7,.9,1.1]))   # dried tide marks
        # thickness: selvedge seams between loom widths, patches, hem, rib tapes
        thick=np.ones_like(u); hgt=np.zeros_like(u)
        X=P[...,0]+.10*P[...,1]*(1 if k==0 else -1); seams=[1.31,1.98,2.63] if k==0 else [1.12,1.83,2.49] if k==1 else [.86,1.52]
        for q in seams:
            d=np.abs(X-q+.004*np.sin(P[...,1]*9+q)); thick+=1.0*(d<.011); hgt+=.0016*np.clip(1-d/.013,0,1)**.5; st=(np.sin(P[...,1]*2*np.pi/.0085)>.1)&(np.abs(d-.0085)<.0011); tint[st]*=[.62,.58,.5]; hgt-=.0010*st
        pr=np.random.default_rng(s); pat=[]
        for _ in range(4 if k<2 else 1):
            cx,cy=(pr.uniform(1.,2.9),pr.uniform(-.45,.6)) if k<2 else (pr.uniform(.4,1.6),pr.uniform(-.3,.3)); w,h=pr.uniform(.035,.085,2); an=pr.uniform(-.5,.5); ca,sa=np.cos(an),np.sin(an)
            a=(P[...,0]-cx)*ca+(P[...,1]-cy)*sa; b=-(P[...,0]-cx)*sa+(P[...,1]-cy)*ca; jag=.0045*(N(90,17)-.5)+.006*(N(26,18)-.5); d=np.maximum(np.abs(a)-w,np.abs(b)-h)+jag
            m=d<0; thick+=m; hgt+=.0015*np.clip(-d/.0025,0,1); g=pr.uniform(.86,1.06); tint[m]=tint[m]*.65*np.array([g,g*.985,g*.94])+.35*np.array([1.,.97,.90])*g; e=(np.abs(d+.007)<.0011)&(np.sin((a+b)*2*np.pi/.011)>0); tint[e]*=[.5,.42,.32]; hgt-=.0014*e
        hemm=np.clip(1-dh/.017,0,1)>0; thick+=1.*hemm*(dh<.017); hst=(np.abs(dh-.0155)<.001)&(np.sin(ah*2*np.pi/.010)>0); tint[hst]*=[.6,.55,.45]
        # puckers: short folds square to the laced ribs, one per stitch, plus drag lines and old fold creases
        pit=.036; side=np.sign(sd); ph0=np.mod(al,pit)/pit-.5; pk=np.exp(-dr/.030)*np.cos(ph0*2*np.pi)*(.65+.7*N(30,10)); hgt+=.0021*pk
        hole=np.exp(-(((dr-.019)/.0021)**2+((ph0*pit)/.0021)**2)); tint*=(1-.62*hole[...,None]); hgt-=.0012*hole
        leal=seg_dist(P,edge,1)[1]; ph1=np.mod(leal,.064)/.064-.5; hgt+=.0024*np.exp(-de/.045)*np.cos(ph1*2*np.pi)
        warp=N(6,11)*.5; dg=np.sin((P[...,0]*.55+P[...,1]+warp*.45)*2*np.pi/.115)*.5+.5; amp=np.clip((N(5,12)-.42)*3,0,1); hgt+=.0040*dg**2*amp
        dg2=np.sin((P[...,0]-P[...,1]*.35+N(5,13)*.6)*2*np.pi/.19)*.5+.5; hgt+=.0040*dg2**3*np.clip((N(4,14)-.45)*3,0,1)
        for i in range(5):                                            # creases from having lain folded
            a=pr.uniform(-.25,.25)+(np.pi/2 if i%2 else 0); d=(P[...,0]-(1.0+.45*i if k<2 else .5+.35*i))*np.cos(a)+(P[...,1]-(-.1+.12*i if k<2 else 0))*np.sin(a)+.006*(N(14,20+i)-.5); hgt+=.0016*np.exp(-np.abs(d)/.004); tint*=(1-.10*np.exp(-np.abs(d)/.003))[...,None]
        hgt+=.0008*N(70,15)+.0012*N(33,16)
        hgt=nd.gaussian_filter(hgt,.0009/px); gx=(np.roll(hgt,-1,1)-np.roll(hgt,1,1))/(2*px); gy=(np.roll(hgt,-1,0)-np.roll(hgt,1,0))/(2*px)
        n=np.stack([-gx,-gy],-1); n/=np.sqrt(1+(n**2).sum(-1,keepdims=True))
        cav=np.clip(1-(nd.gaussian_filter(hgt,.012/px)-hgt)*190,.45,1); wear=np.clip(np.exp(-dh/.012)*.8+.3*speck,0,1)
        mean=(tint*(dr<2)[...,None]).reshape(-1,3).mean(0); print(tag,'tint mean',mean.round(2))
        a=np.concatenate([srgb(np.clip(tint*.5,0,1)),np.clip(thick*.25,0,1)[...,None]],-1); save('cloth'+tag,a,np.concatenate([np.clip(n*.5+.5,0,1),cav[...,None],wear[...,None]],-1),M)
