"""Held-out views, unseen times, and quantitative diagnostics. Never run during training."""
from train import *
import csv
def colors(p,key,net,u):
    i=min(int(u*4),3)
    return (p[1].sigmoid(),t.lerp(key[i],key[i+1],float(4*u-i)),net(u))
@t.no_grad()
def evaluate():
    p,key,net=load()
    mesh=build();rows=[];hold=[];refs=[];masks=[];unsorted=[]
    assert not set(TRAIN)&set(TEST)
    for a in list(TEST)+list(TRAIN[::2]):
        M=camera(a)
        ids,_=raster(mesh,M)
        mask=(ids>=0).reshape(N,2,N,2).any((1,3))
        lamp=(mesh[2][ids]>0)&(ids>=0)
        lamp=lamp.reshape(N,2,N,2).sum((1,3))>=2
        cache=weights(p,t.tensor(M))
        for u in ([.0,.5,1.] if a in TEST else [])+[.125,.375,.625,.875]:
            split='time' if a in TRAIN else ('view' if u in TIMES else 'joint')
            ref=paint(mesh,ids,u)
            cols=colors(p,key,net,u)
            pred=np.stack([draw(cache,col).numpy() for col in cols])
            err=(pred-ref)**2
            for method,e in zip(['static','linear','neural'],err):
                rows.append([split,a,u,method,-10*np.log10(e.mean()),-10*np.log10(e[mask].mean()),np.sqrt(e[lamp]).mean(),int(lamp.sum())])
            if split=='joint':
                hold.append(pred);refs.append(ref);masks.append([mask,lamp])
            if u==.625 and a in TEST:
                raw=draw(weights(p,t.tensor(M),order=False),cols[-1]).numpy()
                unsorted.append(float(-10*np.log10(((raw-ref)[mask]**2).mean())))
                if a==TEST[0]:
                    for name,x in zip(['reference','static','linear','neural','unordered','error'],[ref,*pred,raw,abs(pred[-1]-ref)*4]):save(OUT/(name+'.png'),x)
    with (OUT/'scores.csv').open('w',newline='') as f:
        wr=csv.writer(f)
        wr.writerow(['split','azimuth','time','mode','psnr','foreground_psnr','light_mae','light_pixels'])
        wr.writerows(rows)
    np.savez_compressed(OUT/'joint.npz',ref=refs,pred=hold,mask=masks)
    summary={}
    for split in ['view','time','joint']:
        for method in ['static','linear','neural']:
            s=[r[4:7] for r in rows if r[0]==split and r[3]==method]
            summary[split+'_'+method]=np.mean(s,0).tolist()
    summary['sort_test']=[float(np.mean(unsorted)),float(np.mean([r[5] for r in rows if r[0]=='joint' and r[2]==.625 and r[3]=='neural']))]
    summary['wins']=int((np.array([r[5] for r in rows if r[0]=='joint' and r[3]=='neural'])>np.array([r[5] for r in rows if r[0]=='joint' and r[3]=='linear'])).sum())
    (OUT/'metrics.json').write_text(json.dumps(summary,indent=2))
    print(json.dumps(summary,indent=2))
    return summary
if __name__=='__main__':evaluate()



