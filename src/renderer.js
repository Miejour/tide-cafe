// CPU Gaussian rasterizer. Surface data are packed as float32s by export.py.
function renderer(pack){
 const data=new Float32Array(Uint8Array.from(atob(pack.data),c=>c.charCodeAt(0)).buffer)
 const count=data.length/33, sigmoid=x=>1/(1+Math.exp(-x)), act=x=>x*sigmoid(x)
 const rgb=new Float32Array(3*count),h=new Float32Array(24),k=new Float32Array(24),[a,b,c,d,e,f]=pack.layers;
 const gs=Array.from({length:count},(_,i)=>({i}));let last=''
 function shade(t,mode){
  let id=mode+':'+t;if(last===id)return;last=id
  const u=Math.min(3,Math.floor(t*4)),q=4*t-u,sin=Math.sin(Math.PI*t),cos=Math.cos(Math.PI*t)
  for(let i=0;i<count;i++){
   const l=i*33,o=i*3;
   if(mode===1){for(let j=0;j<3;j++)rgb[o+j]=sigmoid(data[l+10+j]);continue}
   if(mode===2){let r=l+18+u*3;for(let j=0;j<3;j++)rgb[o+j]=data[r+j]*(1-q)+data[r+j+3]*q;continue}
   let r=sigmoid(data[l+10]),g=sigmoid(data[l+11]),bl=sigmoid(data[l+12])
   for(let j=0;j<24;j++){
    let m=j*11,v=b[j]+r*a[m]+g*a[m+1]+bl*a[m+2]+t*a[m+8]+sin*a[m+9]+cos*a[m+10]
    for(let z=0;z<5;z++)v+=data[l+13+z]*a[m+3+z]
    h[j]=act(v)
   }
   for(let j=0;j<24;j++){
    let v=d[j];for(let z=0;z<24;z++)v+=h[z]*c[j*24+z]
    k[j]=act(v)
   }
   for(let j=0;j<3;j++){
    let v=f[j]+data[l+10+j];for(let z=0;z<24;z++)v+=k[z]*e[j*24+z]
    rgb[o+j]=sigmoid(v)
   }
  }
 }
 function draw(size,az,el,time,mode=0,zoom=1,spread=0){
  shade(time,mode)
  let buf=new Float32Array(size*size*4)
  const A=az*Math.PI/180,H=el*Math.PI/180,S=Math.sin(A),C=Math.cos(A),D=Math.sin(H),G=Math.cos(H)
  const fl=size*264/160*zoom,half=(size-1)/2,scale=size/160,rad=Math.ceil(5*scale*zoom)
  for(let j=0;j<count;j++){
   let v=gs[j],l=v.i*33,x=data[l],y=data[l+1],z=data[l+2]-.45
   let X=x*C+y*S,Y=x*S*D-y*C*D-z*G,Z=6.75-x*S*G+y*C*G-z*D
   let m=fl/Z,dx=X/Z,dy=Y/Z
   v.z=Z;v.x=half+X*m*(1+spread);v.y=half+Y*m*(1+spread)
   let p=C+dx*S*G,q=S-dx*C*G,r=dx*D
   let u=S*D+dy*S*G,w=-C*D-dy*C*G,t=-G+dy*D
   let aa=data[l+3],ab=data[l+4],ac=data[l+5],bb=data[l+6],bc=data[l+7],cc=data[l+8]
   let mx=aa*p+ab*q+ac*r,my=ab*p+bb*q+bc*r,mz=ac*p+bc*q+cc*r
   let a=(p*mx+q*my+r*mz)*m*m+.24,b=(u*mx+w*my+t*mz)*m*m,c=(aa*u*u+bb*w*w+cc*t*t+2*(ab*u*w+ac*u*t+bc*w*t))*m*m+.24
   let det=Math.max(1e-6,a*c-b*b)
   v.a=c/det;v.b=-2*b/det;v.c=a/det;v.rx=Math.min(rad,Math.ceil(3*Math.sqrt(a)));v.ry=Math.min(rad,Math.ceil(3*Math.sqrt(c)))
  }
  gs.sort((l,r)=>r.z-l.z||r.i-l.i)
  for(let v of gs){
   let i=v.i*3,px=Math.round(v.x),py=Math.round(v.y),o=data[v.i*33+9]*.995
   let R=rgb[i],G=rgb[i+1],B=rgb[i+2],a=v.a,b=v.b,c=v.c
   if(mode===3){v.rx=v.ry=2;a=c=2;b=0;o=.94}
   for(let y=Math.max(0,py-v.ry),y1=Math.min(size-1,py+v.ry);y<=y1;y++){
    let dy=y-v.y,z=c*dy*dy,s=b*dy
    for(let x=Math.max(0,px-v.rx),x1=Math.min(size-1,px+v.rx);x<=x1;x++){
     let dx=x-v.x,d2=(a*dx+s)*dx+z;if(d2>=9)continue
     let alpha=o*Math.exp(-.5*d2),h=(y*size+x)*4,g=1-alpha
     buf[h]=R*alpha+buf[h]*g;buf[h+1]=G*alpha+buf[h+1]*g;buf[h+2]=B*alpha+buf[h+2]*g;buf[h+3]=alpha+buf[h+3]*g
    }
   }
  }
  return buf
 }
 return draw
}



