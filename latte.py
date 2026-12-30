"""Procedural latte. All geometry, materials and cameras are generated locally."""
import numpy as np
from PIL import Image
from pathlib import Path
from math import pi,sin,cos
ROOT=Path(__file__).resolve().parent
N=160
F=264.
BG=np.array([10,22,39],np.float32)/255
V=[]; C=[]; E=[]
def rgb(s):return np.array(list(bytes.fromhex(s)),float)/255
def tri(a,b,c,color,light=0):
    a,b,c=map(np.asarray,(a,b,c))
    n=np.cross(b-a,c-a)
    n=n/max(1e-9,np.linalg.norm(n))
    shade=.63+.37*max(0,n@[-.57,-.47,.67])
    V.append([a,b,c]);C.append(rgb(color)*(1 if light else shade));E.append(light)
def quad(a,b,c,d,*m):
    tri(a,b,c,*m);tri(a,c,d,*m)
def ring(x,y,z,r,n,phase=0):
    return [(x+r*cos(i*2*pi/n+phase),y+r*sin(i*2*pi/n+phase),z) for i in range(n)]
def drum(x,y,z,h,r,s,color,n=16,light=0):
    a=ring(x,y,z,r,n);b=ring(x,y,z+h,s,n)
    for i in range(n):
        quad(a[i-1],a[i],b[i],b[i-1],color,light)
        if s>0:tri((x,y,z+h),b[i-1],b[i],color,light)
def box(x,y,z,w,d,h,color,light=0):
    a=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    b=[(u,v,z+h) for u,v,_ in a]
    for i in range(4):quad(a[i-1],a[i],b[i],b[i-1],color,light)
    quad(*b,color,light)
def build():
    V.clear();C.clear();E.clear()
    drum(0,0,-.53,.09,1.28,1.52,'297f7b',48)
    drum(0,0,-.44,.055,1.52,1.55,'efb968',48)
    drum(0,0,-.385,.03,1.55,1.44,'fcf1ce',48)
    drum(0,0,-.355,.18,.61,.64,'174d4b',40)
    drum(0,0,-.175,.24,.64,.88,'298d80',40)
    drum(0,0,.065,.73,.88,1.01,'28a394',40)
    drum(0,0,.795,.095,1.01,1.025,'f8c374',40)
    drum(0,0,.89,.115,1.025,1.03,'fff5de',40)
    drum(0,0,1.005,.012,.93,.93,'9b4521',48)
    drum(0,0,1.017,.012,.81,.81,'c6763b',48)
    # Heart-shaped milk foam
    for k,(scale,c) in enumerate([(.044,'fff1cd'),(.033,'cb7236'),(.026,'fff1cd')]):
        P=[]
        for a in np.arange(64)*pi/32:
            P.append((scale*16*sin(a)**3,scale*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.05,1.04+k*.01))
        for i in range(64):tri((0,.05,1.04+k*.01),P[i],P[i-1],c,2)
    for i in range(16):
        a=pi*2*i/16
        drum(.951*cos(a),.951*sin(a),.39,.115,.066,.061,'ffe5a1',8,1)
    def handle(a,b):
        return (1+.45*cos(a)+.113*cos(b)*cos(a),.113*sin(b),.44+.38*sin(a)+.113*cos(b)*sin(a))
    for i in range(28):
        a=i*pi/14
        for j in range(8):
            b=j*pi/4
            quad(handle(a,b),handle(a,b+pi/4),handle(a+pi/14,b+pi/4),handle(a+pi/14,b),'fff3d6')
    for x,y in [(-.66,-1.02),(-1,-.67)]:
        drum(x,y,-.35,.105,.249,.238,'d9944a',10)
        for j in range(5):
            drum(x+.13*cos(j*1.25),y+.13*sin(j*1.25),-.245,.034,.043,.03,'57271c',6)
    return np.array(V),np.array(C),np.array(E)
def camera(deg,elev=32):
    a,b=np.deg2rad([deg,elev]);right=np.array([cos(a),sin(a),0])
    front=np.array([-sin(a)*cos(b),cos(a)*cos(b),-sin(b)])
    R=np.array([right,np.cross(front,right),front])
    center=np.array([0,0,.45])-front*6.75
    return np.c_[R,-R@center].astype('f')
def raster(mesh,M,ss=2):
    V,C,E=mesh
    size=N*ss;depth=np.full((size,size),np.inf);ids=np.full((size,size),-1)
    P=V@M[:,:3].T+M[:,3]
    uv=P[:,:,:2]/P[:,:,2:]*(F*ss)+(size-1)/2
    for i,pts in enumerate(uv):
        x0,y0=np.maximum(0,np.ceil(pts.min(0)).astype(int))
        x1,y1=np.minimum(size-1,np.floor(pts.max(0)).astype(int))
        if x0>x1 or y0>y1:continue
        (u,v),(a,b),(c,d)=pts
        a-=u;b-=v;c-=u;d-=v;det=a*d-b*c
        if abs(det)<1e-8:continue
        x=np.arange(x0,x1+1)[None,:]-u;y=np.arange(y0,y1+1)[:,None]-v
        r=(x*d-y*c)/det;s=(a*y-b*x)/det
        z=1/np.maximum(1e-8,(1-r-s)/P[i,0,2]+r/P[i,1,2]+s/P[i,2,2])
        sub=depth[y0:y1+1,x0:x1+1]
        valid=(r>=0)&(s>=0)&(r+s<=1)&(z<sub)
        sub[valid]=z[valid];ids[y0:y1+1,x0:x1+1][valid]=i
    return ids,depth
def paint(mesh,ids,t):
    _,C,E=mesh
    palette=C*(np.array([1,.97,.91])*(1-t)+np.array([.34,.40,.65])*t)
    for k,when in [(1,.44),(2,.68)]:
        w=1/(1+np.exp(-21*(t-when)))
        palette[E==k]=palette[E==k]*(1-w)+np.array([1,.76,.285] if k==1 else [.85,.63,.45])*w
    ss=len(ids)//N
    return np.vstack([palette,BG])[ids].reshape(N,ss,N,ss,3).mean((1,3)).astype('f')
def save(name,x):
    Image.fromarray((np.clip(x,0,1)*255+.5).astype('uint8')).save(name)
if __name__=='__main__':
    mesh=build()
    ids,z=raster(mesh,camera(18))
    save(ROOT/'preview.png',paint(mesh,ids,.12))



