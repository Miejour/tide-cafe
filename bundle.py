"""Bundle trained parameters, shader, and UI into a standalone HTML file."""
from pathlib import Path
import base64,json,numpy as np
root=Path(__file__).resolve().parent
def bundle():
    d=np.load(root/'results/model.npz')
    a,b,c=np.exp(d['log_scale'].clip(-5.4,-1.8)).T
    x,y,z=d['shear'].T
    cov=np.stack([a*a,a*x,a*y,x*x+b*b,x*y+b*z,y*y+z*z+c*c],1)
    alpha=1/(1+np.exp(-d['opacity'][:,None]))
    data=np.hstack([d['xyz'],cov,alpha,d['base'],d['code'],d['key'].transpose(1,0,2).reshape(len(a),15)])
    layers=[d[f'net.{i}.{s}'].flatten().tolist() for i in [0,2,4] for s in ['weight','bias']]
    pack=dict(data=base64.b64encode(data.astype('<f4').tobytes()).decode(),layers=layers,n=len(a),metrics=json.loads((root/'results/metrics.json').read_text()))
    page=(root/'src/app.html').read_text(encoding='utf8').replace('/*ENGINE*/',(root/'src/renderer.js').read_text(encoding='utf8')).replace('/*MODEL*/',json.dumps(pack))
    license_text=(root/'src/THREE-LICENSE.txt').read_text(encoding='utf8')
    page=page.replace('/*three.min.js*/','/*\n'+license_text+'\n*/\n/*three.min.js*/')
    for file in ['three.min.js','world.js','play.js']:
        page=page.replace('/*'+file+'*/',(root/'src'/file).read_text(encoding='utf8'))
    (root/'index.html').write_text(page,encoding='utf8')
    return len(a)
if __name__=='__main__':print('Bundled points:',bundle())



