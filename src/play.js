let yaw=0,pitch=.18,radius=3.7,eye=false,day=0,active='',phase=0,choice=0,readyAt=0,drink=0,sit=null,delivered=false,walk=0,jump=0,vertical=0,opened=0,near=null,drag=null,joy=[0,0],collected=0
const labels=['海盐拿铁','山茶抹茶','晚霞可可'],keys=new Set(),clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),pos=()=>player.root.position
let hintTimer
function hint(msg){$('hint').hidden=false;$('hint').textContent=msg;clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('hint').hidden=true,3000)}
function panel(name){
 active=name;keys.clear();drag=null;joy=[0,0]
 $('overlay').hidden=!name
 for(let el of document.querySelectorAll('.sheet'))el.hidden=el.id!==name
}
for(let x of document.querySelectorAll('.exit'))x.onclick=()=>panel('')
$('overlay').onclick=e=>{if(e.target===$('overlay'))panel('')}
$('help').onclick=()=>panel('guide')
let gsMode=0,angle=15,job,grab
const splat=renderer(pack)
function renderCup(small=false){
 let c=$('gs'),n=small?224:410
 c.width=c.height=n
 const g=c.getContext('2d'),im=g.createImageData(n,n),a=splat(n,angle,32,Number($('time').value)/100,gsMode,1.1)
 for(let i=0;i<a.length;i+=4){
  let d=255/Math.max(.00001,a[i+3]);for(let j=0;j<3;j++)im.data[i+j]=a[i+j]*d
  im.data[i+3]=a[i+3]*255
 }
 g.putImageData(im,0,0)
}
function redraw(live=false){
 $('rot').value=angle;$('angle').textContent=Math.round(angle)+'°'
 let t=960+Math.round(Number($('time').value)*2.4)
 $('timeLabel').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 let metric=pack.metrics[['joint_neural','joint_static','joint_linear'][gsMode]]
 $('metric').textContent=metric?'全图 '+metric[0].toFixed(2)+' dB  /  前景 '+metric[1].toFixed(2)+' dB':'仅显示中心，观察点在空间的分布'
 document.querySelectorAll('.tabs button').forEach((x,i)=>x.classList.toggle('on',i===gsMode))
 clearTimeout(job);renderCup(live)
 if(live)job=setTimeout(()=>renderCup(false),170)
}
function openLab(){$('fallback').hidden=true;$('loading').hidden=true;panel('lab');redraw()}
$('labBtn').onclick=openLab
document.querySelectorAll('.tabs button').forEach((x,i)=>x.onclick=()=>{gsMode=i;redraw()})
$('rot').oninput=e=>{angle=+e.target.value;redraw(true)}
$('time').oninput=()=>redraw(true)
$('gs').onpointerdown=e=>{grab=[e.clientX,angle];e.target.setPointerCapture(e.pointerId)}
$('gs').onpointermove=e=>{if(grab){angle=(grab[1]+grab[0]-e.clientX+3600)%360;redraw(true)}}
$('gs').onlostpointercapture=()=>grab=null
if(typeof gl!=='undefined'&&gl){
const avatar=player.root
const served=cup(.44,1.287,-2.594,teal,scene);served.scale.setScalar(1.39)
const hand=cup(.326,.894,-.531,teal,player.body);hand.scale.setScalar(1.21)
const desk=cup(0,1.009,0,teal,scene);desk.scale.setScalar(1.25)
const steam=Array.from({length:6},()=>{let m=ball(0,0,0,.014,.028,.014,new T.MeshBasicMaterial({color:0xfff6de,transparent:true,opacity:.38}),scene);m.castShadow=false;return m})
function vessels(){
 served.visible=phase===2;hand.visible=phase===3&&!sit;desk.visible=phase===3&&!!sit
 for(let item of [hand,served,desk]){
  item.children[1].material=mat([teal,0xa3bd61,coral][choice])
  item.children[2].material=mat([0xad673f,0x829949,0x693022][choice])
 }
}
vessels()
function moveHome(){
 if(sit)stand()
 avatar.position.set(0,0,10.8);yaw=0;pitch=.18;eye=false;radius=3.7;avatar.rotation.y=0;jump=vertical=0
}
function cycle(){day=(day+1)%3;lighting(day);$('day').textContent=['☀ 午后','◒ 黄昏','☾ 夜晚'][day];$('time').value=[15,59,93][day]}
function pov(){eye=!eye}
$('day').onclick=cycle;$('pov').onclick=pov;$('back').onclick=moveHome
function shoot(){
 gl.render(scene,camera)
 let c=document.createElement('canvas');c.width=gl.domElement.width;c.height=gl.domElement.height+Math.round(c.width*.083)
 let g=c.getContext('2d');g.fillStyle='#fff6e4';g.fillRect(0,0,c.width,c.height);g.drawImage(gl.domElement,0,0)
 g.fillStyle='#123932';g.font='bold '+Math.round(c.width*.029)+'px sans-serif';g.fillText('TIDE   /   COFFEE',c.width*.035,c.height-c.width*.029)
 g.textAlign='right';g.font=Math.round(c.width*.022)+'px sans-serif';g.fillText('潮汐咖啡   ·   '+['午后','黄昏','夜晚'][day]+(phase>=2?'   /   '+labels[choice]:''),c.width*.962,c.height-c.width*.029)
 $('save').href=$('print').src=c.toDataURL();panel('post')
}
$('shot').onclick=shoot
let audioCtx,gain,sound=false
function waves(){
 if(!audioCtx){
  audioCtx=new AudioContext();let a=audioCtx.createBuffer(1,audioCtx.sampleRate*5,audioCtx.sampleRate)
  let d=a.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  let src=audioCtx.createBufferSource();src.buffer=a;src.loop=true
  let filter=audioCtx.createBiquadFilter();filter.frequency.value=720
  gain=audioCtx.createGain();gain.gain.value=0
  src.connect(filter).connect(gain).connect(audioCtx.destination);src.start()
 }
 audioCtx.resume();sound=!sound;hint(sound?'潮声唱片 · 轻柔海浪已开启':'潮声唱片已暂停')
}
document.querySelectorAll('.drink').forEach((b,i)=>b.onclick=()=>{
 choice=i;phase=1;readyAt=performance.now()+4600;panel('');hint('已点 '+labels[i]+'，请稍候');vessels()
})
function stand(){
 let {before,oldYaw}=sit;avatar.position.copy(before);yaw=oldYaw;sit=null;player.body.position.y=0;player.legs.forEach(x=>x.rotation.x=0);pitch=.18;if(phase===4)phase=0;vessels()
}
function interact(){
 if(active)return
 if(sit){
  if(phase===3&&!delivered){delivered=true;collected++;hint('享用完毕 · 本次到店第 '+collected+' 杯，拍张照片吧');phase=4;vessels()}
  else stand()
  return
 }
 if(!near){hint('靠近吧台、座椅、唱机或高斯展台再互动');return}
 if(near.type==='lab')openLab()
 if(near.type==='vinyl')waves()
 if(near.type==='bar'){
  if(phase===0)panel('menu')
  else if(phase===1)hint('咖啡师正在制作中')
  else if(phase===2){phase=3;delivered=false;vessels();hint('已取杯，去窗边选个座位')}
  else hint('先去座位享用手里的饮品')
 }
 if(near.type==='seat'){
  sit={...near,before:avatar.position.clone(),oldYaw:yaw};jump=vertical=0
  avatar.position.set(sit.x,0,sit.z);avatar.rotation.y=sit.dir;player.body.position.y=.024
  yaw=-sit.dir+(eye?0:Math.sign(sit.x)*cos(sit.dir)*1.14);pitch=eye?.34:.24;desk.position.set(sit.x+.31,1.01,sit.z-.74*cos(sit.dir));vessels()
 }
}
$('prompt').onclick=interact;$('action').onclick=interact
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Escape'){if(active)panel('');else if(sit)stand();return}
 if(active)return
 if(['Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code))e.preventDefault()
 keys.add(e.code);if(e.repeat)return
 switch(e.code){
 case 'KeyE':interact();break
 case 'KeyR':moveHome();break
 case 'KeyV':pov();break
 case 'KeyT':cycle();break
 case 'KeyP':shoot();break
 case 'KeyH':panel('guide');break
 case 'Space':if(!sit&&jump===0)vertical=3.55;break
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();joy=[0,0];drag=null})
let view=$('view')
view.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{
 if(!drag)return
 yaw=drag[2]+(e.clientX-drag[0])*.005;pitch=clamp(drag[3]+(e.clientY-drag[1])*.004,-.59,.8)
}
view.onlostpointercapture=()=>drag=null
view.onwheel=e=>{radius=clamp(radius+e.deltaY*.002,1.6,5)}
const stick=$('stick')
function joymove(e){if(!stick.hasPointerCapture(e.pointerId))return;let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,k=Math.max(1,Math.hypot(x,y)/34);joy=[x/k/34,-y/k/34];$('knob').style.transform='translate('+x/k+'px,'+y/k+'px)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joymove(e)}
stick.onpointermove=joymove
stick.onlostpointercapture=()=>{joy=[0,0];$('knob').style.transform=''}
function legal(x,z){
 if(x< -9.8||x>9.8||z>13.9||z< -5.45)return false
 if(z<5.35&&(Math.abs(x)>6.56||z< -2.01))return false
 if(Math.abs(z-5)<.4&&(Math.abs(x)>.81||opened<.62))return false
 for(let [l,r,b,f] of obstacles)if(x>l-.28&&x<r+.28&&z>b-.28&&z<f+.28)return false
 return true
}
function move(dt){
 let p=pos(),key=n=>+keys.has(n)
 let door=Math.abs(p.x)<1.95&&Math.abs(p.z-5)<2.57
 opened=clamp(opened+(door?1:-1)*dt*2.75,0,1)
 doors[0].position.x=-(.56+opened*1.107);doors[1].position.x=-doors[0].position.x
 yaw+=(key('ArrowRight')-key('ArrowLeft')-key('KeyQ'))*dt*1.85
 pitch=clamp(pitch+(key('ArrowDown')-key('ArrowUp'))*dt*1.13,-.59,.8)
 let forward=key('KeyW')-key('KeyS')+joy[1],right=key('KeyD')-key('KeyA')+joy[0]
 let dx=cos(yaw)*right+sin(yaw)*forward,dz=sin(yaw)*right-cos(yaw)*forward
 let mag=Math.hypot(dx,dz),stride=dt*(key('ShiftLeft')||key('ShiftRight')?5.25:2.85)/Math.max(1,mag)
 if(!sit){
  if(legal(p.x+dx*stride,p.z))p.x+=dx*stride
  if(legal(p.x,p.z+dz*stride))p.z+=dz*stride
  if(mag>.05){
   let turn=Math.atan2(-dx,-dz)-avatar.rotation.y
   avatar.rotation.y+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*14)
   walk+=stride*3.88
  }
  vertical-=dt*10;jump=Math.max(0,jump+dt*vertical);if(jump===0)vertical=0
  p.y=jump;player.body.position.y=mag>.05?.043*Math.abs(sin(walk)):0
 }
 let swing=mag>.05?.61*sin(walk):0
 for(let j=0;j<2;j++){
   player.legs[j].rotation.x=sit?PI/2.18:jump?.53:j?swing:-swing
   player.arms[j].rotation.x=j&&phase===3&&!sit?1.24:sit?.83:j?-swing:swing
 }
 shade.position.set(p.x,.016,p.z);shade.material.opacity=.27-jump*.21
}
function follow(){
 const p=pos(),dx=-sin(yaw),dz=cos(yaw)
 let len=eye?0:radius,level=sit?1.48:1.64
 if(!eye){
  if(p.z<4.95){
   if(dx>.001)len=Math.min(len,(6.84-p.x)/dx)
   if(dx<-.001)len=Math.min(len,(-6.84-p.x)/dx)
   if(dz<-.001)len=Math.min(len,(-5.78-p.z)/dz)
   if(dz>.001){
    let r=(5-p.z)/dz
    if(Math.abs(p.x+r*dx)>.97||level+r*(.135+pitch)>3.2)len=Math.min(len,Math.max(0,r-.22))
   }
  }else if(dz<-.001)len=Math.min(len,Math.max(0,(p.z-5.28)/-dz))
 }
 if(len<.86)len=0
 camera.position.set(p.x+dx*len,clamp(p.y+level+len*(.145+pitch),.62,4.31),p.z+dz*len)
 camera.rotation.order='YXZ';camera.rotation.y=-yaw;camera.rotation.x=-pitch
 avatar.visible=len>.2;$('dot').hidden=len>.2
 $('pov').textContent=eye?'第一人称':'第三人称'
 camera.updateMatrixWorld()
}
function dist(a){return Math.hypot(pos().x-a.x,pos().z-a.z)}
const bar={x:0,z:-2.34,type:'bar'},ex={x:labX,z:labZ,type:'lab'},vin={x:2.65,z:2.02,type:'vinyl'}
const options=[bar,ex,vin,...seats.map(a=>({...a,type:'seat'}))]
let spot=new T.Vector3()
function ui(now){
 if(phase===1&&now>=readyAt){phase=2;vessels();hint(labels[choice]+' 好了，请到吧台取杯')}
 let nearSeat=options.slice(3).sort((a,b)=>dist(a)-dist(b))[0]
 let p=pos(),out=p.z>=5
 near=options.filter(a=>dist(a)<(a===bar?2.12:a.type==='seat'?1.51:1.62)).sort((a,b)=>dist(a)-dist(b))[0]
 let prompt=sit?(phase===3?'品尝 '+labels[choice]:'起身'):near?({bar:['查看菜单','制作中…','取走 '+labels[choice],'查看订单'][phase],lab:'体验 3DGS',seat:'坐下',vinyl:sound?'暂停海浪声':'播放海浪声'})[near.type]:''
 $('prompt').hidden=!prompt
 if(prompt&&$('prompt').dataset.label!==prompt){$('prompt').innerHTML='<kbd>E</kbd>'+prompt;$('prompt').dataset.label=prompt}
 let idx=phase===0?(out?0:1):phase===1?2:phase===2?3:phase===3?4:5
 $('stage').textContent=['01','02','03','04','05','✓'][idx]
 $('todo').textContent=['走近自动门，进入咖啡厅','到吧台按 E 点单','制作中 · '+Math.max(1,Math.ceil((readyAt-now)/1000))+' 秒','回吧台领取饮品',sit?'按 E 品尝咖啡':'选一把椅子坐下','享用完毕 · 按 E 起身'][idx]
 $('stamp').hidden=phase!==3||!!sit;$('stamp').textContent='已取杯  /  '+labels[choice]
 let target=out?{x:0,z:5}:phase===3?nearSeat:bar
 spot.set(target.x,out?2.46:phase===3?1.45:2.09,target.z).project(camera)
 $('spot').hidden=sit||spot.z>=1||spot.z<0||Math.abs(spot.x)>.94||Math.abs(spot.y)>.86||dist(target)<1.45
 $('spot').style.left=(spot.x+1)*50+'%';$('spot').style.top=(1-spot.y)*50+'%';$('spot').textContent=out?'入口':phase===3?'座位':phase===2?'取杯':'吧台'
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();gl.setSize(innerWidth,innerHeight,false)}
addEventListener('resize',resize);resize()
let prev=performance.now()
function animate(now){
 let dt=clamp((now-prev)/1000,0,.08);prev=now
 if(!active){
  move(dt);follow();ui(now)
  let t=now/1000
  floating.rotation.y=t;floating.position.y=1.36+.068*sin(1.6*t)
  barista.arms[0].rotation.x=phase===1?1.2+.45*sin(9*t):.24+.11*sin(1.3*t)
  barista.arms[1].rotation.x=phase===1?1.15+.35*cos(8*t):.31
  barista.body.position.y=.012*sin(t*2)
  steam.forEach((s,j)=>{s.visible=phase===2||desk.visible;let u=(j/6+t*.58)%1,o=desk.visible?desk:served;s.material.opacity=.42*(1-u);s.position.set(o.position.x+sin(j+t*2)*.053,o.position.y+.252+.45*u,o.position.z)})
  if(gain)gain.gain.value=sound?.16+.083*sin(t*.85)+.028*cos(t*1.7):0
  gl.render(scene,camera)
  $('loading').hidden=true
 }
 requestAnimationFrame(animate)
}
animate(prev)
}

