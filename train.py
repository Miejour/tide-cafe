"""Torch CPU 3DGS. Adapted covariance and differentiable rasterizer from chapter N10."""
import json, time
import numpy as np
import torch as t
from torch import nn
from latte import ROOT,N,F,BG,build,camera,raster,paint,save
t.set_num_threads(1)
t.use_deterministic_algorithms(True)
B=t.tensor(BG)
OUT=ROOT/'results'
OUT.mkdir(exist_ok=True)
TRAIN=np.arange(16)*22.5
TEST=11.25+np.arange(8)*45
TIMES=np.arange(5)/4
SEED=41
def covariance(log_scale,shear):
    # Sigma = L L^T. Lower-triangular L with positive diagonal avoids invalid covariances.
    a,b,c=log_scale.clamp(-5.4,-1.8).exp().T
    d,e,f=shear.T;z=t.zeros_like(a)
    L=t.stack([a,z,z,d,b,z,e,f,c],1).view(-1,3,3)
    return L@L.transpose(1,2)
def weights(params,pose,scale=1,radius=5,order=True):
    xyz,rgb,opacity,log_scale,shear=params
    w,h=N*scale,N*scale
    f=F*scale
    R=pose[:,:3]
    X,Y,Z=(xyz@R.T+pose[:,3]).T
    iz=Z.clamp_min(.1).reciprocal()
    u=f*X*iz+w/2-.5;v=f*Y*iz+h/2-.5
    z=t.zeros_like(iz)
    J=t.stack([f*iz,z,-f*X*iz**2,z,f*iz,-f*Y*iz**2],1).reshape(-1,2,3)
    A=J@R
    C=A@covariance(log_scale,shear)@A.transpose(1,2)
    a=C[:,0,0]+.24;b=C[:,0,1];c=C[:,1,1]+.24
    det=(a*c-b*b).clamp_min(1.e-6)
    # Truncate to a finite square, then retain the part inside 3 sigma.
    with t.no_grad():
        ids=t.argsort(Z) if order else t.arange(len(Z))
        ids=ids[(Z[ids]>.1)&(u[ids]>-radius)&(u[ids]<w+radius)&(v[ids]>-radius)&(v[ids]<h+radius)]
        q=t.arange(-radius,radius+1)
        dy,dx=t.meshgrid(q,q,indexing='ij')
        xx=u[ids].round().long()[:,None]+dx.flatten()
        yy=v[ids].round().long()[:,None]+dy.flatten()
        du=xx-u[ids,None];dv=yy-v[ids,None]
        dist=(c[ids,None]*du**2+a[ids,None]*dv**2-2*b[ids,None]*du*dv)/det[ids,None]
        ii,jj=t.where((xx>=0)&(xx<w)&(yy>=0)&(yy<h)&(dist<9))
        pix=yy[ii,jj]*w+xx[ii,jj]
        # Stable sort groups pixels, preserving the original depth order inside each group.
        perm=t.argsort(pix,stable=True)
        pix=pix[perm];i=ids[ii[perm]]
        x=pix%w;y=pix//w
        first=t.cat([t.tensor([True]),pix[1:]!=pix[:-1]])
        start=t.where(first,t.arange(len(i)),0).cummax(0).values
    dx=x-u[i];dy=y-v[i]
    power=-.5*(c[i]*dx**2+a[i]*dy**2-2*b[i]*dx*dy)/det[i]
    alpha=opacity.sigmoid()[i]*t.exp(power).clamp_max(1)*.995
    # Exclusive prefix sum of log(1-alpha) per ray. Float64 avoids cancellation on long arrays.
    acc=t.nn.functional.pad(t.log1p(-alpha).double().cumsum(0),(1,0))[:-1]
    T=(acc-acc[start]).float().exp()
    return pix,i,T*alpha

def draw(cache,colors,n=N):
    pix,i,w=cache
    return t.zeros(n*n,3).index_add(0,pix,w[:,None]*(colors[i]-B)).view(n,n,3)+B

def setup():
    mesh=build(); points=[];colors=[];refs=[];poses=[]
    for a in TRAIN:
        M=camera(a);poses.append(t.tensor(M))
        ids,z=raster(mesh,M)
        imgs=np.stack([paint(mesh,ids,k) for k in TIMES])
        refs.append(t.tensor(imgs))
        y,x=np.where(ids>=0)
        ray=np.stack([(x+.5-N)/(2*F),(y+.5-N)/(2*F),np.ones_like(x)],1)
        points.append((ray*z[y,x,None]-M[:,3])@M[:,:3])
        colors.append(imgs.mean(0)[y//2,x//2])
    p,c=np.vstack(points),np.vstack(colors)
    rng=np.random.default_rng(SEED)
    perm=rng.permutation(len(p))
    _,ix=np.unique(np.floor(p[perm]/.064),axis=0,return_index=True)
    use=perm[ix]
    print('Training views',len(poses),'Gaussians',len(use),flush=True)
    xyz=t.tensor(p[use],dtype=t.float32)
    rgb=t.logit(t.tensor(c[use]).clamp(.015,.985))
    n=len(use)
    return [xyz,rgb,t.zeros(n),t.full((n,3),-3.18),t.zeros(n,3)],poses,refs

def geometry(init,poses,refs,steps=224):
    params=[a.clone().requires_grad_() for a in init]
    opt=t.optim.Adam([{'params':[x],'lr':lr} for x,lr in zip(params,[.0035,.05,.048,.022,.0025])])
    refs=[r.mean(0) for r in refs]
    rng=np.random.default_rng(SEED);hist=[]
    for it in range(steps):
        if it%16==0:order=rng.permutation(16)
        j=order[it%16];opt.zero_grad(set_to_none=True)
        err=draw(weights(params,poses[j]),params[1].sigmoid())-refs[j]
        loss=err.square().mean()+.08*err.abs().mean()
        loss.backward();opt.step()
        hist.append(float(loss.detach()))
        if (it+1)%32==0:print('geometry',it+1,np.mean(hist[-32:]),flush=True)
    return [x.detach() for x in params],hist

class Light(nn.Module):
    def __init__(self,base):
        super().__init__()
        self.register_buffer('base',base)
        self.code=nn.Parameter(.04*t.randn(len(base),5))
        self.net=nn.Sequential(nn.Linear(11,24),nn.SiLU(),nn.Linear(24,24),nn.SiLU(),nn.Linear(24,3))
    def forward(self,u):
        phase=t.tensor([u,np.sin(np.pi*u),np.cos(np.pi*u)],dtype=t.float32)
        x=t.cat([self.base.sigmoid(),self.code,phase.expand(len(self.base),3)],1)
        return (self.base+self.net(x)).sigmoid()

def learn(params,poses,refs,steps=800):
    cache=[weights(params,M) for M in poses]
    keys=nn.Parameter(params[1][None].repeat(5,1,1))
    net=Light(params[1])
    opt=t.optim.Adam([{'params':[keys],'lr':.083},{'params':[net.code],'lr':.033},{'params':net.net.parameters(),'lr':.009}])
    rng=np.random.default_rng(SEED);hist=[]
    for it in range(steps):
        if it%80==0:order=rng.permutation(80)
        j,k=divmod(int(order[it%80]),5)
        opt.zero_grad(set_to_none=True)
        losses=[]
        for col in [keys[k].sigmoid(),net(TIMES[k])]:
            err=draw(cache[j],col)-refs[j][k]
            losses.append(err.square().mean()+.035*err.abs().mean())
        sum(losses).backward();opt.step()
        hist.append([float(loss.detach()) for loss in losses])
        if (it+1)%160==0:print('appearance',it+1,np.mean(hist[-80:],0),flush=True)
    return keys.detach().sigmoid(),net.eval(),hist

def train():
    t.manual_seed(SEED);start=time.perf_counter()
    init,poses,refs=setup()
    params,h1=geometry(init,poses,refs)
    key,net,h2=learn(params,poses,refs)
    np.savez_compressed(OUT/'model.npz',**{k:v.numpy() for k,v in zip(['xyz','base','opacity','log_scale','shear'],params)},key=key.numpy(),**{k:v.detach().numpy() for k,v in net.state_dict().items() if k!='base'})
    log=dict(seed=SEED,points=len(params[0]),seconds=time.perf_counter()-start,geometry=h1,appearance=h2,angles=TRAIN.tolist(),times=TIMES.tolist())
    (OUT/'training.json').write_text(json.dumps(log))
    print('done',log['seconds'])
    return log
def load():
    data=np.load(OUT/'model.npz')
    p=[t.tensor(data[k]) for k in ['xyz','base','opacity','log_scale','shear']]
    net=Light(p[1])
    net.load_state_dict({k:t.tensor(data[k]) for k in net.state_dict()})
    return p,t.tensor(data['key']),net.eval()
if __name__=='__main__':train()



