"""Draws the moon and the sky. Needs numpy, scipy and Pillow: python3 art/make.py"""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates as mc,gaussian_filter as gf,zoom
from PIL import Image
R=np.random.default_rng(7)
V=R.random((32,32,32)).astype('f4')
def n3(p,o=6,g=.5):
    s=0;a=1;t=0
    for i in range(o):
        s=s+a*mc(V,[(c*2**i+i*5.3) for c in p],order=1,mode='grid-wrap');t+=a;a*=g
    return s/t
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def hx(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def ramp(x,st):
    xs=[s[0] for s in st];c=np.array([hx(s[1]) for s in st]);return np.stack([np.interp(x,xs,c[:,i]) for i in range(3)],-1)
def stars(H,W,n,mx=1.):
    s=np.zeros((H,W));y=R.integers(0,H,n);x=R.integers(0,W,n);s[y,x]=R.random(n)**6*mx+.12
    return s+gf(s,1.1)*3+gf(s*(s>.55),7)*28
def grid(H,W): return np.mgrid[0:H,0:W].astype('f4')
B=np.array([[0]])
for _ in range(3): B=np.block([[4*B,4*B+2],[4*B+3,4*B+1]])
B=(B+.5)/64
O=Path(__file__).resolve().parent.parent
def T(H,W): return np.tile(B,(H//8+1,W//8+1))[:H,:W]
def quant(g,P,H,W):
    n=len(P)-1;q=np.clip(g,0,.999)*n;i=np.clip(np.floor(q).astype(int)+((q%1)>T(H,W)),0,n);return np.array([hx(c) for c in P])[i],i
def out(im,k,f): Image.fromarray((np.kron(im,np.ones((k,k,1)))*255).astype('u1')).quantize(16,dither=0).save(O/f,optimize=True)
R=np.random.default_rng(9)
def scene(name,ph,mid,hi):
    H,W=130,134;y,x=grid(H,W);cx,cy,r=80,46,31;dx,dy=(x-cx)/r,(y-cy)/r;d=np.hypot(dx,dy);z=np.sqrt(np.clip(1-d*d,0,1))
    h=n3([dx*1.8+3,dy*1.8,z*1.8],5);lit=np.clip(-dx*np.sin(ph)+z*np.cos(ph),0,1)
    k=max(.12,np.cos(ph/2))
    fade=ss(0,34,y)
    g=.0+.42*k*np.exp(-np.clip(d-1,0,9)*2.9)*fade
    c=n3([x/46+4,y/9,np.full_like(x,1.)],5);g+=ss(.5,.72,c)*.3*fade
    m=d<1;g=np.where(m,np.clip(lit*(.55+.95*ss(.36,.6,h)),.05,1),g)
    hz=92;sea=y>hz;dep=(y-hz)/(H-hz);wv=n3([x/(5+dep*18),(y-hz)/(.9+dep*2.6),np.full_like(x,6.)],3)
    g=np.where(sea,.04+.10*wv+np.exp(-((x-cx)/(15+dep*34))**2)*ss(.44,.62,wv)*k*.95,g)
    X=np.arange(W);isl=hz-np.clip((n3([X/24+2,X*0+4.,X*0],5)-.42)*75,0,30)*np.exp(-((X-26)/30)**2)*2
    g=np.where((y>isl)&~sea,.0,g);g=np.where(sea,g*(1-.8*ss(.55,1,dep)),g)
    im,i=quant(g,['#0A0B14','#1B2A8F' if hi=='b' else mid[0],mid[1],mid[2]],H,W)
    st=(R.random((H,W))>.996)&(y<80)&~m&(d>1.15)&(y>8);im[st]=hx('#8E9BD8')
    out(im,4,f'mods/orbit-moon/{name}.png')
scene('blocked',.0,('#5A3416','#F0A04B','#FFE9C9'),'a')
scene('done',.65,('#1A4A3C','#4CC38A','#DDFBEA'),'a')
scene('working',1.25,('#1B2A8F','#5B78FF','#E8ECFF'),'b')
scene('idle',2.35,('#1A2050','#4A5AA8','#C9D2FF'),'a')
H,W=450,720;y,x=grid(H,W);c=n3([x/150+4,y/26,np.full_like(x,1.)],6)
g=.02+ss(.52,.8,c)*.5*(1-ss(0,400,y)*.6);im,i=quant(g,['#0A0B14','#141B4A','#24349E'],H,W);st=R.random((H,W))>.9993;im[st]=hx('#7F8CD0');im=np.kron(im,np.ones((4,4,1)))[:108,536:]
out(im,1,'backgrounds/sky.png')
