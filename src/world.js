// TIDE COFFEE · Procedural building, street and characters. +Y is up, entrance at z=5.
const T=THREE, $=id=>document.getElementById(id), PI=Math.PI, sin=Math.sin,cos=Math.cos
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.045,155)
let gl
try{gl=new T.WebGLRenderer({antialias:true,canvas:$('view'),preserveDrawingBuffer:true})}catch(err){$('fallback').hidden=false;throw err}
gl.setPixelRatio(Math.min(1.5,devicePixelRatio));gl.shadowMap.enabled=true
gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true
scene.fog=new T.FogExp2(0xc4e7ed,.017)
const hemi=new T.HemisphereLight(0xfff7eb,0xffcca1,1.64),sun=new T.DirectionalLight(0xffedcc,2.12)
sun.position.set(10,16,11);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.2,far:55});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.02
scene.add(sun,hemi)
const world=new T.Group();scene.add(world)
let seed=941
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const ink=0x163438,teal=0x186862,mint=0x82b9a0,brown=0x654032,wood=0xb87349,honey=0xd99b5f,cream=0xffedc8,coral=0xe66838,gold=0xf4ba58,white=0xfffbeb,iron=0x302e34
const fixed=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide})
const lamp=new T.MeshBasicMaterial({color:0xffe7a1})
const glass=new T.MeshPhongMaterial({color:0x98e5ea,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide})
const materials=new Map(),obstacles=[],seats=[],doors=[],lights=[]
function mat(c){
 if(typeof c==='object')return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.73}))
 return materials.get(c)
}
function group(x,y,z,parent=world){let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(geo,x,y,z,c,p=world){let m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=!(c===glass||c===lamp||m.material.map);p.add(m);return m}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9)
function box(x,y,z,w,h,d,c,p){let o=mesh(cube,x,y,z,c,p);o.scale.set(w,h,d);return o}
function ball(x,y,z,w,h,d,c,p){let o=mesh(sphere,x,y,z,c,p);o.scale.set(w,h,d);return o}
function cyl(x,y,z,r,h,c,p,top=r,n=20){return mesh(new T.CylinderGeometry(top,r,h,n),x,y,z,c,p)}
function tor(x,y,z,r,t,c,p){return mesh(new T.TorusGeometry(r,t,8,28),x,y,z,c,p)}
function block(x,z,w,d){obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2])}
function canvasMap(w,h,draw){let ca=document.createElement('canvas');ca.width=w;ca.height=h;draw(ca.getContext('2d'),w,h);let tex=new T.CanvasTexture(ca);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function board(x,y,z,w,h,lines,bg='#123f3e',col='#ffebbe',p=world,rot=0){
 let H=Math.round(1024*h/w),tx=canvasMap(1024,H,(g,W,H)=>{
  g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=col;g.textAlign='center';g.textBaseline='middle'
  for(let [str,dy,sz,clr] of lines){g.fillStyle=clr||col;g.font='bold '+Math.floor(H*sz)+'px "Microsoft YaHei",Arial,sans-serif';g.fillText(str,W/2,H*dy,W*.93)}
 })
 let o=mesh(new T.PlaneGeometry(w,h),x,y,z,new T.MeshBasicMaterial({map:tx}),p)
 o.rotation.y=rot;return o
}
function bulb(x,y,z){let l=new T.PointLight(0xffbd78,4,7,1.7);l.position.set(x,y,z);scene.add(l);lights.push(l)}
function pot(x,y,z,s=1,p=world){
 let g=group(x,y,z,p);g.scale.setScalar(s)
 cyl(0,.23,0,.24,.46,0xc66c47,g,.32);cyl(0,.44,0,.34,.08,0xe99869,g);cyl(0,.483,0,.29,.02,0x422d20,g)
 for(let j=0;j<12;j++){
  let a=j*2.4,l=.21+rnd()*.19,k=group(0,.46,0,g);k.rotation.y=a
  let leaf=ball(l,.23+rnd()*.27,0,.129,.36+rnd()*.18,.07,[0x367350,0x619547,0x83ad5d,0x235b42][j%4],k)
  leaf.rotation.z=-.3-rnd()*.72
 }
}
function cup(x,y,z,c,p=world){
 let g=group(x,y,z,p)
 cyl(0,.016,0,.17,.029,cream,g);cyl(0,.1,0,.07,.152,c,g,.119)
 cyl(0,.178,0,.105,.006,0x733520,g);tor(.108,.109,0,.049,.014,c,g)
 tor(0,.183,0,.063,.008,cream,g).rotation.x=PI/2
 return g
}
function stool(x,z,dir,active=false){
 let g=group(x,0,z);g.rotation.y=dir
 for(let a of [-1,1])for(let b of [-1,1])box(.235*a,.24,.225*b,.068,.48,.068,brown,g)
 box(0,.5,0,.66,.13,.61,wood,g);box(0,.585,0,.62,.06,.57,0x579b86,g)
 for(let a of [-1,1])box(a*.254,.84,.25,.06,.65,.06,brown,g)
 box(0,1.084,.26,.64,.21,.076,honey,g)
 block(x,z,.62,.64);if(active)seats.push({x,z,dir})
}
function dine(x,z){
 cyl(x,.05,z,.4,.095,ink);cyl(x,.47,z,.082,.85,ink)
 cyl(x,.923,z,.77,.106,wood,world,.77,36);cyl(x,.986,z,.765,.026,honey,world,.765,36)
 cyl(x,1.107,z,.085,.213,teal,world,.055)
 for(let k=-1;k<=1;k++){cyl(x+k*.038,1.325,z,.009,.26,teal);ball(x+k*.038,1.464-rnd()*.05,z,.05,.06,.046,k?gold:coral)}
 box(x+.3,1.027,z-.2,.26,.048,.36,teal).rotation.y=.24
 block(x,z,1.34,1.34)
 stool(x,z+1.16,0,true);stool(x,z-1.16,PI,true)
}
function pendant(x,z,len){
 cyl(x,4.6-len/2,z,.02,len,iron)
 cyl(x,4.6-len,z,.35,.29,teal,world,.08)
 cyl(x,4.45-len,z,.35,.028,gold)
 ball(x,4.44-len,z,.14,.15,.14,lamp)
}
function person(x,z,staff=false){
 let root=group(x,0,z,scene),body=group(0,0,0,root),legs=[],arms=[]
 const coat=staff?cream:0xffb342,skin=0xe7aa7d,hair=0x402c2a,jeans=0x28415b
 for(let side of [-1,1]){
  let leg=group(.122*side,.66,0,body);legs.push(leg)
  cyl(0,-.26,0,.093,.5,jeans,leg,.109,12)
  box(0,-.55,-.048,.207,.148,.34,0xfdf0d8,leg);box(0,-.605,-.048,.215,.047,.344,0x704231,leg)
  let arm=group(side*.29,1.058,0,body);arms.push(arm)
  cyl(0,-.185,0,.082,.35,coat,arm,.094,12);ball(0,0,0,.099,.1,.1,coat,arm)
  ball(0,-.409,0,.083,.108,.088,skin,arm)
 }
 cyl(0,.866,0,.295,.526,coat,body,.25,14)
 ball(0,1.093,0,.273,.119,.215,coat,body)
 cyl(0,1.215,0,.105,.17,skin,body)
 ball(0,1.482,0,.315,.335,.295,skin,body)
 ball(0,1.608,.052,.342,.316,.307,hair,body)
 for(let side of [-1,1]){
  ball(.109*side,1.472,-.275,.026,.045,.018,iron,body)
  ball(.301*side,1.462,0,.052,.079,.064,skin,body)
  ball(.264*side,1.594,-.082,.067,.145,.115,hair,body)
  ball(.158*side,1.393,-.234,.049,.021,.012,0xe58b6c,body)
 }
 ball(0,1.338,-.269,.048,.012,.01,brown,body)
 if(staff){
  box(0,.849,-.25,.38,.49,.112,teal,body);box(.092,.98,-.31,.122,.055,.013,cream,body)
  ball(0,1.831,.035,.374,.138,.354,teal,body);box(0,1.787,-.283,.48,.05,.25,teal,body)
  root.rotation.y=PI
 }else{
  cyl(0,1.174,0,.265,.112,coral,body)
  box(.126,.968,.268,.11,.365,.052,coral,body)
  ball(0,1.853,.03,.351,.179,.336,0xe46430,body)
  cyl(0,1.789,.03,.361,.105,0xfc8343,body)
  ball(0,2.03,.03,.082,.082,.082,cream,body)
  box(0,.876,.278,.367,.44,.19,teal,body)
  box(0,.83,.382,.255,.177,.043,0x225b55,body);box(0,1.015,.394,.124,.055,.016,cream,body)
  for(let s of [-1,1])box(.16*s,1.066,.19,.048,.184,.13,brown,body)
 }
 root.traverse(o=>{if(o.isMesh)o.castShadow=false})
 return {root,body,legs,arms}
}
// Independent pavement and floorboards
box(0,-.21,2,38,.34,30,0xd5bfa0)
for(let j=0;j<11;j++)for(let i=-10;i<10;i++)box(i*1.59+.8,-.057,5.55+j*1.04,1.577,.09,1.027,[0xc9aea0,0xc6b29e,0xd1c2ae,0xdcc3a8][Math.floor(4*rnd())])
for(let j=0;j<27;j++)for(let i=0;i<5;i++)box(-5.6+i*2.8,-.033,-5.79+j*.406,2.788,.072,.40,[0xc68c59,0xb57a50,0xc08153,0xcb9364][(j+i)&3])
box(0,2.34,-6,14,.2+4.6,.22,0xfadcb3);box(0,4.78,-.5,14.55,.23,11.45,cream)
for(let i=-6;i<=6;i+=2)box(i,4.59,-.5,.16,.19,11,brown)
for(let s of [-1,1]){
 const x=7*s
 box(x,.46,-.5,.2,.93,11,teal);box(x,4.29,-.5,.2,.82,11,cream)
 for(let j=0;j<6;j++)box(x,2.35,-6+2.2*j,.23,4.7,.143,brown)
 box(x,2.4,-.5,.06,3.02,10.93,glass);box(x,2.98,-.5,.17,.08,11,brown)
 box(x,.96,-.5,.42,.11,11,wood)
 let X=s*4.1
 box(X,.425,5,5.78,.85,.22,teal);box(X,.855,5.01,5.78,.099,.45,honey)
 for(let j=0;j<=4;j++)box(s*(1.2+j*1.45),2.26,5,.135,3.2,.19,ink)
 box(X,2.28,5,5.7,2.8,.055,glass);box(X,2.94,5,5.78,.105,.15,ink)
 box(s*1.21,1.93,5,.19,3.85,.34,ink)
 let door=group(.56*s,0,5,scene);doors.push(door)
 box(0,1.64,0,1.112,3.24,.055,glass,door)
 for(let m of [-1,1])box(.539*m,1.68,0,.055,3.36,.08,wood,door)
 for(let y of [.083,1.1,3.28])box(0,y,0,1.094,.085,.08,wood,door)
 box(-s*.43,1.37,.085,.04,.52,.067,gold,door)
 for(let i of [0,1])dine(s*4.9,2.66-i*3.94)
 for(let z of [-1.38,2.53])pendant(s*4.9,z,1.36)
 for(let z of [-4.65,.67,4.19])pot(6.36*s,0,z,1.37)
 pot(s*1.98,0,5.81,1.41);block(s*1.98,5.81,.9,.91)
}
box(0,3.61,5,14,.62,.29,ink)
box(0,4.486,5.05,14.6,1.38,.45,teal)
board(0,4.55,5.291,8.8,1.11,[['T I D E     C O F F E E',.44,.61],['潮   汐   咖   啡     /     S E A S I D E    R O A S T E R S',.843,.16]],'#186862')
for(let j=0;j<26;j++){
 let c=j%2?cream:coral,x=(j-12.5)*.54
 box(x,3.68,5.767,.54,.09,1.44,c).rotation.x=.253
 box(x,3.377,6.457,.54,.25,.08,c)
}
box(0,5.245,5.31,14.86,.14,.62,ink)
box(0,.018,5.59,2.16,.028,1.05,0x875843)
for(let i=-5;i<=5;i++)box(i*.18,.036,5.59,.047,.008,.986,0xae8355)

// Oak bar, pastry case, espresso machine and shelves
box(0,.59,-3.03,7.45,1.18,1.25,teal);block(0,-3.03,7.55,1.32)
for(let j=-24;j<=24;j++)box(.15*j,.59,-2.382,.087,1.07,.045,0x388476)
box(0,1.212,-3.03,7.64,.128,1.42,honey)
box(0,.15,-2.33,7.42,.064,.04,gold)
board(0,.743,-2.339,1.5,.5,[['ORDER   HERE',.37,.33],['点   单',.76,.27]])
box(-.55,1.427,-2.82,.46,.299,.093,iron).rotation.x=-.35
box(-.55,1.399,-2.752,.393,.23,.03,0xa7dbcf).rotation.x=-.35
for(let j of [-1,1])pendant(2.32*j,-2.97,1.25)
pendant(0,-2.97,.67)
for(let x of [-2.96,-2.32,-1.68]){
 for(let h of [1.34,1.77]){
  box(x,h,-2.93,.6,.036,.63,cream)
  cyl(x,h+.11,-2.93,.204,.16,h>1.5?0xe5a668:0x693833,world,.221,12)
  cyl(x,h+.204,-2.93,.224,.039,cream)
  ball(x,h+.272,-2.93,.067,.067,.067,0xc62b26)
 }
}
box(-2.32,1.755,-2.93,2.12,.965,.905,glass)
for(let x of [-3.38,-1.26])for(let z of [-3.39,-2.46])box(x,1.77,z,.048,1,.048,gold)
box(-2.32,2.255,-2.93,2.17,.06,.995,wood)
box(2.68,1.674,-3.183,1.47,.776,.659,0xb73625)
box(2.68,1.647,-2.829,1.347,.569,.071,iron)
box(2.68,1.351,-2.706,1.43,.119,.393,0x908779)
for(let x of [2.37,2.98]){
 cyl(x,1.823,-2.721,.12,.151,0xafa58b)
 cup(x,1.421,-2.635,white)
}
for(let j=0;j<5;j++)cup(2.12+.27*j,2.066,-3.131,cream)
pot(-.99,1.276,-3.23,.55)
box(0,.59,-5.53,12,1.18,.7,brown);box(0,1.22,-5.53,12.1,.1,.8,honey)
for(let x of [-4.49,4.49]){
 for(let y of [1.9,2.79,3.61]){
  box(x,y,-5.61,2.89,.089,.53,wood)
  for(let i=-3;i<=3;i++){
   let k=x+.367*i
   cyl(k,y+.244,-5.59,.143,.394,[cream,0x70452c,teal,coral][Math.floor(4*rnd())])
   cyl(k,y+.453,-5.59,.15,.052,gold)
   box(k,y+.23,-5.439,.147,.129,.018,0xffe3aa)
  }
 }
}
box(0,2.94,-5.78,5.52,2.26,.17,wood)
board(0,2.955,-5.673,5.33,2.08,[['T I D E    /    MENU',.158,.164,'#ffd597'],['01    海盐拿铁     Sea Salt Latte        26',.392,.104],['02    山茶抹茶     Matcha Latte         28',.592,.104],['03    晚霞可可     Sunset Cocoa         24',.792,.104]])
// Splat exhibit and record player
const labX=-2.44, labZ=1.86
cyl(labX,.513,labZ,.509,1.026,ink,world,.448);cyl(labX,1.054,labZ,.552,.093,honey)
tor(labX,1.114,labZ,.408,.018,lamp).rotation.x=PI/2
const floating=cup(labX,1.35,labZ,0x33c4b0,scene);floating.scale.setScalar(2.55)
board(labX,.748,labZ+.49,.91,.398,[['3DGS',.36,.45],['高 斯 展 台',.77,.255]])
block(labX,labZ,1,1)
box(2.65,.45,2.02,1.23,.9,.77,brown);block(2.65,2.02,1.23,.77)
box(2.65,.936,2.02,1.31,.129,.865,honey)
cyl(2.52,1.037,2.02,.35,.056,iron);cyl(2.52,1.07,2.02,.11,.015,coral)
box(2.937,1.104,2.02,.052,.05,.569,gold).rotation.y=.397
board(2.65,.608,2.413,1.03,.41,[['SOUND',.32,.36],['潮 声 唱 片',.735,.26]])
for(let i=0;i<10;i++)box(2.146+.109*i,.225,2.419,.063,.248,.045,[cream,coral,teal,gold][i%4])
// Exterior sandwich sign, lamps and promenade
box(-3.36,.757,6.79,1.18,1.39,.111,wood).rotation.x=-.13
board(-3.36,.778,6.877,1.037,1.236,[['TIDE',.184,.186],['~  OPEN  ~',.403,.111,'#ffcf71'],['每日手作',.62,.111],['COFFEE',.841,.157]]).rotation.x=-.13
for(let i of [-1,1])box(-3.36+i*.447,.706,6.65,.093,1.47,.071,brown).rotation.x=.237
block(-3.36,6.76,1.26,.6)
for(let i of [-1,1]){
 for(let k of [5.78,9.14]){
  let x=i*k
  if(k>8){
    cyl(x,2.09,7.33,.088,4.18,ink);ball(x,4.33,7.33,.259,.309,.259,lamp);block(x,7.33,.37,.37)
  }
  pot(x,0,5.77,1.16);block(x,5.77,.81,.81)
 }
 for(let j of [-6,-1.6,3.1,9.7,14]){
  let x=i*(11.32+rnd()*2),g=group(x,0,j)
  cyl(0,1.43,0,.19,2.88,brown,g,.12)
  for(let m=0;m<9;m++)ball(rnd()*2-1,3.11+rnd()*1.42,rnd()*2-1,1.12,1.29,1.02,[0x548349,0x799c50,0x487857][m%3],g)
 }
}
for(let x=-16;x<=16;x+=2)box(x,.47,14.96,.115,.99,.14,ink)
for(let y of [.39,.94])box(0,y,14.96,32,.08,.09,ink)
for(let j=0;j<20;j++){
 let a=PI*2*j/20,r=48+rnd()*25
 ball(r*cos(a),-1.5,r*sin(a),12,3+rnd()*6,10,0x58959c)
}
let seaMat=new T.MeshBasicMaterial({color:0x58baca})
box(0,-.87,0,220,.4,220,seaMat)
for(let j=0;j<500;j++){
 let x=rnd()*100-50,z=rnd()*100-50
 if(Math.abs(x)>18||Math.abs(z)>15)box(x,-.646,z,.5+rnd()*2,.025,.068,0xc4efe4)
}
for(let j=0;j<18;j++){
 let a=rnd()*PI*2,r=rnd()*23+34,y=7+rnd()*10
 for(let i=0;i<5;i++)ball(r*cos(a)+rnd()*7,y+rnd()*2,r*sin(a),3,1.45,2.32,white)
}
for(let x of [-4.7,0,4.7])bulb(x,2.78,-1.9)
bulb(0,3.12,3.97)
const skyU={hi:{value:new T.Color()},lo:{value:new T.Color()}}
const sky=new T.Mesh(new T.SphereGeometry(106,32,24),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec3 hi;uniform vec3 lo;void main(){gl_FragColor=vec4(mix(lo,hi,smoothstep(0.,.6,normalize(p).y)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}))
scene.add(sky)
function lighting(n){
 const pal=[[0x4aafe8,0xfff6d9,0xafdbe2,1.7,2.08,3,0x55b9ce],[0x836cb1,0xffbb78,0xf6b08a,1.2,1.85,8,0x5b8db1],[0x071934,0x315174,0x173354,.51,.26,14,0x143e61]][n]
 skyU.hi.value.set(pal[0]);skyU.lo.value.set(pal[1]);scene.fog.color.set(pal[2]);hemi.intensity=pal[3];sun.intensity=pal[4]
 sun.color.set([0xffefd4,0xffb268,0x98c7ff][n]);seaMat.color.set(pal[6])
 sun.position.set(n===1?-10:10,n===1?7:16,11);gl.shadowMap.needsUpdate=true;lights.forEach(l=>l.intensity=pal[5])
}
lighting(0)
// Bake stationary opaque objects into one vertex-colour batch.
function bake(){
 world.updateMatrixWorld(true)
 let vertices=[],normals=[],colors=[],remove=[]
 world.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(o.matrixWorld)
  const pos=g.attributes.position,norm=g.attributes.normal,co=o.material.color
  for(let i=0;i<pos.count;i++){vertices.push(pos.getX(i),pos.getY(i),pos.getZ(i));normals.push(norm.getX(i),norm.getY(i),norm.getZ(i));colors.push(co.r,co.g,co.b)}
  remove.push(o);g.dispose()
 })
 for(let m of remove)m.removeFromParent()
 let geo=new T.BufferGeometry()
 for(let [k,a] of [['position',vertices],['normal',normals],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3))
 mesh(geo,0,0,0,fixed,world)
}
bake()
const player=person(0,10.8),barista=person(-.72,-3.97,true)
barista.root.position.y=.18
const shade=mesh(new T.CircleGeometry(.42,24),0,.015,0,new T.MeshBasicMaterial({color:0x211825,transparent:true,opacity:.28,depthWrite:false}),scene)
shade.rotation.x=-PI/2;shade.castShadow=false

