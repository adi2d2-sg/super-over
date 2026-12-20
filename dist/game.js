const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(46,1,.05,160),R=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.append(R.domElement)
function group(p,x=0,y=0,z=0){let g=new T.Group;p.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry,orb=new T.SphereGeometry(1,16,12),white=0xfffaf0,navy=0x102348,blue=0x0862dd,yellow=0xffb410,skin=0xae613d
function box(p,c,x,y,z,w,h,d,geo=cube){let o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.85}));o.scale.set(w,h,d);p.add(o);o.position.set(x,y,z);return o}
S.add(new T.HemisphereLight(0xfffffe,0xb7c3df,1.85));let sun=new T.DirectionalLight(0xffefd0,2);sun.position.set(-5,9,4);S.add(sun)
S.fog=new T.FogExp2(0xc9eaff,.009)
for(let j=-12;j<=12;j++)box(S,j%2?0x529c40:0x60ac49,j*5,-.08,0,5,.15,125)
box(S,0xd6ae71,0,0,-10,3.25,.02,24)
const wickets3D=[]
for(let z of [0,-20]){
 for(let a of [-1,1])box(S,white,a*1.35,.015,z,.045,.01,2.9)
 for(let a of [-1,1])box(S,white,0,.018,z+a*.65,3.2,.01,.045)
 for(let x of [-.13,0,.13]){const post=box(S,0xeee1bc,x,.39,z+(z?-.65:.65),.04,.78,.04);if(!z)wickets3D.push(post)}
 const bail=box(S,yellow,0,.79,z+(z?-.65:.65),.32,.04,.04);if(!z)wickets3D.push(bail)}
function label(str,bg,fg,w,h,size=68){let a=document.createElement('canvas');a.width=512;a.height=128;let k=a.getContext('2d');k.fillStyle=bg;k.fillRect(0,0,512,128);k.fillStyle=fg;k.font='italic 1000 '+size+'px Arial';k.textAlign='center';k.fillText(str,256,64+size*.35);let tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))}
let ads=[label('SUPER OVER','#13274a','#fff',9,1.25),label('SIX!','#d5ff35','#122648',9,1.25,96)]
let crowd=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),22000),n=0
for(let j=0;j<32;j++){
let g=group(S,0,0,-10);g.rotation.y=(j+16)*Math.PI/16
for(let l=0;l<2;l++){
let y=l*4
box(g,navy,0,y+1,-50,10.2,2,5)
box(g,white,0,y+1.9,-47.5,9.6,.25,.3)
for(let r=0;r<6;r++)for(let i=0;i<54;i++){
let v=new T.Vector3((i-27)*.178,y+2+r*.43,-48-r*.66).applyAxisAngle(new T.Vector3(0,1,0),g.rotation.y)
crowd.setMatrixAt(n,new T.Matrix4().makeScale(.14,.27,.16).setPosition(v.x,v.y,v.z-10));crowd.setColorAt(n++,new T.Color([white,blue,navy,yellow,0xfa614e,0x55bada][Math.floor(Math.random()*6)]))}
}
box(g,navy,0,9,-50,10.2,.6,9);box(g,white,0,9.3,-50,10.3,.23,9)
let ad=ads[Math.abs(j)%2].clone();g.add(ad);ad.position.set(0,.8,-46)
if(Math.abs(j)%5===3||Math.abs(j)===2&&innerWidth<600){box(g,navy,0,9,-53,.45,19,.5);box(g,navy,0,18,-53,6,3,.4);for(let i=-3;i<=3;i++)for(let r=-1;r<=1;r++)box(g,white,i*.8,18+r*.8,-52.7,.67,.66,.1)}
}
crowd.count=n;S.add(crowd)
const fieldPlayers=[]
// Bake rigid details into one vertex-coloured mesh per moving joint.
const kitMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82})
const facet=new T.SphereGeometry(1,10,7)
let blueCount=0
function rigid(parent,build){
 const positions=[],colors=[]
 function part(c,x,y,z,w,h,d,geo=cube,rz=0,rx=0){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),new T.Vector3(w,h,d))
  const v=new T.Vector3(),color=new T.Color(c)
  for(let i=0;i<(geo.index||geo.attributes.position).count;i++){
   v.fromBufferAttribute(geo.attributes.position,geo.index?geo.index.getX(i):i).applyMatrix4(m)
   positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b)
  }
 }
 function taper(c,x,y,z,top,bottom,h,depth=1){
  part(c,x,y,z,1,h,depth,new T.CylinderGeometry(top,bottom,1,10))
 }
 build(part,taper)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 parent.add(new T.Mesh(g,kitMat))
}
function player(x,z,c,bat=false,official=false){
 const p=group(S,x,0,z),id=bat?blueCount++:fieldPlayers.length
 if(!bat&&!official)fieldPlayers.push(p)
 const keeper=!bat&&id===10,padded=keeper||bat,accent=official?navy:bat?0x46dafa:0x115444
 const toneColor=[0xb56843,0x804129,0xd88a5b,0x9d502f,0x653721][id%5]
 const hair=0x291f24,sole=0x213351,metal=0x8598ae
 const shadow=box(p,0x263729,.09,.028,.08,.38,.008,.24,orb)
 shadow.material.transparent=true;shadow.material.opacity=.32
 rigid(p,(part,taper)=>{
  taper(c,0,1.205,0,.302,.21,.51,.61)
  taper(c,0,.95,0,.21,.236,.16,.66)
  taper(navy,0,.99,0,.223,.225,.045,.67)
  taper(toneColor,0,1.515,0,.093,.103,.16)
  taper(accent,0,1.466,0,.127,.154,.045,.9)
  for(const a of [-1,1]){
   part(accent,a*.115,1.355,-.152,.245,.038,.018,cube,a*.34)
   part(accent,a*.225,1.19,0,.042,.34,.19,cube,-a*.15)
  }
  part(white,-.134,1.404,-.16,.052,.05,.016)
 })
 const number=label(String(bat?(id===2?18:'07'):12+id*3),bat?'#0953be':'#ffb410',bat?'white':'#13274a',.83,.25,104)
 number.geometry=new T.PlaneGeometry(.25,.25)
 number.material.map.repeat.x=.3;number.material.map.offset.x=.35
 number.position.set(0,1.234,.162);number.rotation.x=.105;p.add(number)
 const head=group(p,0,1.704,0);p.head=head;p.number=number
 rigid(head,(part,taper)=>{
  part(toneColor,0,.008,0,.166,.197,.168,facet)
  taper(toneColor,0,-.072,-.012,.16,.114,.16,.96)
  part(hair,0,.043,.072,.172,.161,.133,facet)
  for(const a of [-1,1]){
   part(toneColor,a*.163,-.022,0,.032,.047,.03,facet)
   part(white,a*.064,.003,-.157,.046,.025,.012,facet)
   part(hair,a*.061,.002,-.17,.015,.022,.007,facet)
   part(hair,a*.064,.038,-.16,.066,.013,.014,cube,a*.15)
  }
  part(toneColor,0,-.035,-.171,.027,.034,.028,facet)
  if(id%3===0)taper(hair,0,-.129,-.017,.142,.099,.091,1.05)
  part(id%3===0?0xc1846b:0x743e31,0,-.104,-.151,.061,.009,.009)
  const cap=official?white:bat?navy:c
  part(cap,0,.12,.008,.205,.153,.211,facet)
  taper(cap,0,.095,0,.193,.202,.059,1.04)
  part(cap,0,.074,-.165,.198,.023,.164,facet)
  part(accent,0,.15,-.186,.048,.058,.019,cube,.45)
  if(bat){
   for(const a of [-1,1]){
    part(navy,a*.18,-.004,0,.043,.11,.098,facet)
    part(metal,a*.156,-.078,-.155,.011,.013,.188)
    part(metal,a*.156,-.111,-.245,.012,.09,.012)
   }
   for(const y of [-.077,-.119,-.156])part(metal,0,y,-.245,.322,.01,.012)
  }
 })
 p.arms=[]
 for(const a of [-1,1]){
  const leg=group(p,a*.117,.94,0)
  p[a<0?'frontLeg':'backLeg']=leg
  const knee=leg.knee=group(leg,0,-.418,0)
  rigid(leg,(part,taper)=>{
   taper(official?0x10182a:c,0,-.204,0,.121,.091,.445,1.1)
   part(accent,a*.105,-.208,0,.018,.406,.041,cube,-a*.063)
  })
  rigid(knee,(part,taper)=>{
   taper(official?0x10182a:c,0,-.186,0,.094,.071,.408)
   part(white,0,-.421,-.039,.108,.088,.176,facet)
   part(sole,0,-.483,-.041,.193,.034,.288)
   part(accent,0,-.398,-.15,.133,.029,.048)
   if(padded){
    part(white,0,-.161,-.102,.107,.254,.08,facet)
    for(let i=-1;i<=1;i++)part(0xe1ecf6,.053*i,-.193,-.172,.041,.306,.024)
    part(navy,0,-.012,-.177,.126,.03,.012)
    for(const y of [-.09,-.29])taper(white,0,y,0,.101,.101,.033)
   }
  })
  const arm=group(p,a*.293,1.408,0)
  p.arms.push(arm)
  rigid(arm,(part,taper)=>{
   part(c,0,0,0,.098,.092,.108,facet)
   taper(c,0,-.112,0,.098,.084,.224)
   taper(accent,0,-.207,0,.089,.088,.033)
   taper(toneColor,0,-.263,0,.074,.064,.102)
  })
  const fore=arm.fore=group(arm,0,-.306,0)
  rigid(fore,(part,taper)=>{
   taper(toneColor,0,-.109,0,.071,.047,.257)
   taper(accent,0,-.217,0,.055,.054,.048)
   part(padded?white:toneColor,0,-.293,0,keeper?.112:.072,.084,.075,facet)
   if(padded)for(let j=-1;j<=1;j++)part(0xd9e5f5,j*.038,-.313,-.061,.032,.062,.022)
  })
  arm.rotation.x=keeper?.79:bat?.65:.16
  arm.rotation.z=keeper?-a*.33:a*.09
  fore.rotation.x=keeper?.33:.1
 }
 return p
}
// Solve the two arm segments in the batter's local coordinates.
function gripBat(){
 const down=new T.Vector3(0,-1,0)
 man.arms.forEach((arm,i)=>{
  const hand=new T.Vector3(0,i?-.056:.063,0).applyQuaternion(bat.quaternion).add(bat.position)
  const axis=hand.sub(arm.position),distance=axis.length()
  axis.normalize()
  const pole=new T.Vector3(i?1:-1,-1,0)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const bend=Math.sqrt(Math.max(0,.306**2-(distance*.5)**2))
  const upper=axis.clone().multiplyScalar(distance/2).addScaledVector(pole,bend)
  const lower=axis.multiplyScalar(distance).sub(upper)
  arm.scale.setScalar(upper.length()/.306)
  arm.fore.scale.setScalar(.306/.293)
  arm.quaternion.setFromUnitVectors(down,upper.normalize())
  arm.fore.quaternion.setFromUnitVectors(down,lower.normalize().applyQuaternion(arm.quaternion.clone().invert()))
 })
}
let man=player(-.55,0,blue,true),bowler=player(2.5,-21,yellow);bowler.rotation.y=Math.PI
player(-7,7,yellow)
player(0,0,yellow);player(0,0,yellow)
for(let x of [-1,1])for(let [a,b] of [[4,4],[17,-3],[23,-9]])player(x*a,b,yellow).rotation.y=Math.PI
player(.24,3.5,yellow)
let bat=group(man,.44,1.04,-.34)
box(bat,navy,0,0,0,.055,.45,.055);box(bat,0xf5ca86,0,-.57,0,.184,.76,.09);box(bat,0xfc5120,0,-.45,.048,.17,.26,.01)
let striker,partner,reserve
function batter(name,number,left=Math.random()<.5){
 return {name,number,hand:left?1:-1}
}
function changeEnds(){
 if(last==='W')striker=reserve
 else if(last===1||last===3)[striker,partner]=[partner,striker]
}
// From the bowler end, the unmirrored rig has the blade on screen left (RHB).
function rigSide(){return -striker.hand}
function setLineup(){
 man.scale.x=rigSide()
 man.number.scale.x=rigSide()
 man.number.material=shirts[striker.number]
 runners.forEach((p,i)=>{
  const who=i?partner:striker
  p.number.material=shirts[who.number]
  p.scale.x=who.hand;p.number.scale.x=who.hand
 })
 el('partner').textContent='Non-striker · '+partner.name
 el('striker').textContent=striker.name+' · '+(striker.hand===1?'LHB':'RHB')
}
function guardX(){return -.36*rigSide()-crease*.23}
function battingPose(now,load,release,reach){
 const side=rigSide()
 const turn=-1.29+.47*release+side*aim*.08
 man.rotation.order='YXZ'
 man.rotation.set(-.075,side*turn,0,'YXZ')
 // Keep the helmet looking down the pitch as the shoulders open.
 man.head.rotation.y=-turn-side*.06
 man.head.rotation.x=.045
 const step=backFoot?-.085:.085
 man.frontLeg.rotation.set(.18, .34,-.17-step)
 man.backLeg.rotation.set(.19,-.08,.17-step)
 man.frontLeg.knee.rotation.x=-.33
 man.backLeg.knee.rotation.x=-.34
 man.position.y=-.022
 bat.rotation.set(.035+.11*load,.08,-.02+.22+.67*load+.04*Math.sin(now*.004)-release*(high?3.35:2.6))
 bat.position.set(.025-.10*release,1.033+.105*load+.15*release,-.316-side*.21*reach*load)
 gripBat()
}
let ball=box(S,0xe01330,0,0,0,.105,.105,.105,orb);ball.visible=false
const el=id=>document.getElementById(id),action=el('action'),modal=el('modal'),track=el('track')
let broadcast=true,introStart=null,slowCut=false
try{broadcast=localStorage.getItem('superOverView')!=='arcade'}catch{}
const tvCam=new T.PerspectiveCamera(50,1,.1,210)
function viewMode(){
 document.body.setAttribute('data-view',broadcast?'tv':'arcade')
 el('tv').textContent=broadcast?'Broadcast':'Arcade'
 el('tv').setAttribute('aria-pressed',broadcast)
 el('tv').title=broadcast?'Switch to Arcade':'Switch to Broadcast'
 resize()
}
function opening(){
 if(!broadcast||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 introStart=performance.now()
 document.body.className='opening'
 el('intro').hidden=false
 el('headline').textContent=target?'Chase '+target+' runs':'Set the target'
 el('subline').textContent=(target?'AI '+opponent+'/'+aiWickets+'   •   ':'')+'6 balls   •   2 wickets'
 ring.visible=false
 guides.forEach(g=>g.visible=false)
 pacePose(-approachMs/1000,false)
 for(const f of fieldPlayers)faceStriker(f)
}
function exitOpening(){
 tapStart=performance.now()
 introStart=null;el('intro').hidden=true;document.body.className='waiting'
 ring.visible=true;guides.forEach(g=>g.visible=true)
 fitPitch()
}
function flyover(now){
 const t=Math.max(0,(now-introStart)/1000)
 if(t>=4){exitOpening();return}
 tvCam.aspect=innerWidth/innerHeight
 tvCam.fov=tvCam.aspect<1?64:48
 if(t<2.6){
  const a=.98-t*.32,r=39-t*3
  tvCam.position.set(Math.sin(a)*r,31-t*6,-10-Math.cos(a)*r)
  tvCam.lookAt(0,0,-10)
 }else{
  tvCam.position.set(4.6-(t-2.6)*.84,1.58,-22.7)
  tvCam.lookAt(bowler.position.x,1.32,bowler.position.z)
  el('headline').textContent='Left-arm pace'
  el('subline').textContent='Opening delivery   •   Over '+round
 }
 tvCam.updateProjectionMatrix();R.render(S,tvCam)
}
el('intro').onclick=exitOpening
el('tv').onclick=()=>{
 if(state!=='ready'||introStart!==null)return
 broadcast=!broadcast
 try{localStorage.setItem('superOverView',broadcast?'tv':'arcade')}catch{}
 viewMode()
 if(broadcast&&!balls.length)opening()
}
function highlightCamera(t){
 const cam=replayCam,b=ball.position
 const dx=-Math.sin(angle),dz=-Math.cos(angle)
 if(last==='W'&&!caught){
  cam.position.set(-1.55,1.03,2.1);cam.lookAt(0,.55,.6)
 }else if(caught){
  const p=shot.nearest.obj.position
  cam.position.set(p.x-2.8*dx-1.45*dz,1.25,p.z-2.8*dz+1.45*dx)
  cam.lookAt(p.x,1.36,p.z)
 }else{
  const dist=last===6?7:4
  cam.position.set(b.x-dz*dist-dx*2,Math.max(.65,b.y+1.1-t),b.z+dx*dist-dz*2)
  cam.lookAt(b.x,b.y+.28,b.z)
 }
 cam.updateProjectionMatrix()
}

function resize(){R.setSize(innerWidth,innerHeight);R.setPixelRatio(Math.min(devicePixelRatio,1.6));C.aspect=innerWidth/innerHeight;C.fov=C.aspect<.72?17:14;C.position.set(0,broadcast?5.4:3.65,-40);C.lookAt(0,C.aspect<1?-.24:innerHeight<500?.22:-.14,0);C.updateProjectionMatrix();if(document.body.className==='waiting'||document.body.className==='playing')fitPitch()}
onresize=resize;viewMode()
let runs,wickets,balls,state,start,duration,high=false,audio,muted=false,paused,hit,last,dir,contact
let crease=0,lane=0
const steps=Array.from(el('steps').children)
const guides=Array.from({length:5},(_,i)=>{
 const dot=new T.Mesh(new T.RingGeometry(.048,.085,20),new T.MeshBasicMaterial({color:white,side:T.DoubleSide}))
 dot.position.set(-(i-2)*.23,.055,-.84);dot.rotation.x=-Math.PI/2.65;S.add(dot);return dot
})
function shift(pos){
 if(state!=='ready')return
 crease=Math.min(2,Math.max(-2,pos))
 steps[0].disabled=crease===-2;steps[6].disabled=crease===2
 guides.forEach((dot,i)=>{
 const chosen=crease===i-2,b=steps[i+1]
 b.className=chosen?'active':'';b.textContent=chosen?'●':'○';b.setAttribute('aria-pressed',chosen)
 dot.material.color.setHex(chosen?0xd9ff39:white);dot.scale.setScalar(chosen?1.32:1)
 })
}
steps.forEach((b,i)=>b.onclick=()=>shift(i===0?crease-1:i===6?crease+1:i-3))
const full=el('full')
if(document.fullscreenEnabled){
 full.hidden=false
 full.onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else{
 await document.documentElement.requestFullscreen()
 try{await screen.orientation.lock('landscape')}catch{}
 }
 }catch{full.hidden=true;el('hint').textContent='Fullscreen unavailable here'}
 }
}
let aim=0,spot=.65,windowSize,pace
const directions=Array.from(el('aim').children)
const mapDialog=el('fieldMap')
let mapPause
function toggleMap(){
 stopGesture()
 if(mapDialog.open){
 const elapsed=performance.now()-mapPause
 if(state==='flight')start+=elapsed
 if(state==='result')hit+=elapsed
 mapDialog.close();stadium()
 }else if(!modal.open){
 drawField();mapPause=performance.now();mapDialog.showModal();stadium()
 }
}
el('mapBtn').onclick=el('returnGame').onclick=toggleMap
mapDialog.oncancel=e=>{e.preventDefault();toggleMap()}
mapDialog.onclick=e=>{if(e.target===mapDialog)toggleMap()}
directions.forEach((b,i)=>b.onclick=()=>choose(i-1))
let round,opponent,target,tied,plan,line,length,bounce,height,slow,landing,bag
const ring=new T.Mesh(new T.RingGeometry(.22,.33,48),new T.MeshBasicMaterial({color:0xff3d15,side:T.DoubleSide}))
ring.rotation.x=-Math.PI/2;ring.scale.y=2;S.add(ring)
const types=[['Yorker',1.4,.23],['Full',3.8,.48],['Good length',6,.81],['Bouncer',9,1.55]]
// Keep the entire bounce range inside the measured play area, including safe areas.
function fitPitch(){
 const top=(broadcast?el('tv'):document.querySelector('section')).getBoundingClientRect().bottom+10
 const bottom=Math.min(...[el('track'),el('move'),el('aim'),document.querySelector('nav'),el('msg'),action].filter(o=>{
 const b=o.getBoundingClientRect()
 return !o.hidden&&b.width&&b.left<innerWidth*.61&&b.right>innerWidth*.39
 }).map(o=>o.getBoundingClientRect().top),innerHeight)-14
 C.updateProjectionMatrix()
 C.updateMatrixWorld()
 const y=(h,z)=>(1-new T.Vector3(0,h,z).project(C).y)*innerHeight/2
 const head=y(2.16,0),far=y(0,-9.8)
 const scale=Math.max(.25,Math.min(1,(bottom-top)/(far-head)))
 const offset=Math.max(top-head*scale,Math.min(bottom-far*scale,innerHeight*(1-scale)/2))
 const m=C.projectionMatrix.elements
 m[0]*=scale;m[5]*=scale;m[9]=scale-1+2*offset/innerHeight
 C.projectionMatrixInverse.copy(C.projectionMatrix).invert()
}
let fieldRotation=0,cachedGaps={}
let caught=false,contactMade=false,shot,field=[],angle=0,expert=false,swipe=true,power=1,gesture
const PI=Math.PI
function boundary(a){
 const y=10*Math.cos(a)
 return y+Math.sqrt(43*43-100+y*y)
}
function placeField(){
 // Map axes point right and down, with the striker at the origin.
 const need=target-runs,defend=target&&balls.length>=4&&need<=2
 const spread=target&&balls.length>=4&&need>=5
 const positions=[[-1.25,20]]
 cachedGaps={}
 if(!balls.length)fieldRotation=(Math.random()-.5)*.32
 const rotation=fieldRotation
 for(let j=0;j<9;j++){
  const a=(j+.5)*2*PI/9+rotation
  const deep=(j%2===0&&j!==4)||spread&&j===3
  const d=deep?boundary(a)*(defend?.58:.86):Math.min(boundary(a)*.64,defend?12:18)
  positions.push([d*Math.sin(a),d*Math.cos(a)])
 }
 positions.push([0,-4])
 // Shade a nearby fielder toward the previous boundary.
 if(shot&&last>=4){
  const options=positions.slice(1,10).sort((a,b)=>Math.hypot(a[0]-shot.x,a[1]-shot.y)-Math.hypot(b[0]-shot.x,b[1]-shot.y))
  options[0][0]=shot.x*.81;options[0][1]=shot.y*.81
 }
 field=positions.map(([x,y],i)=>{
  const obj=fieldPlayers[i]
  obj.position.set(-x,0,-y);faceStriker(obj)
  return {x,y,obj}
 })
}
function reachAt(time){return 1.05+Math.max(0,time-.21)*5.5}
function elevation(d,carry,loft){
 const u=d/carry
 return loft&&u<1?.15+4*u*(1-u)*carry*.17:.15
}
// One trajectory solver for both the assisted map and live shots.
function trace(a,loft,strength){
 const dx=Math.sin(a),dy=Math.cos(a),rope=boundary(a)
 const carry=loft?62*strength*strength:0
 const speed=(loft?26:34)*strength
 const range=carry+speed*speed/(2*7.8)*(loft?.22:1)
 let end={x:dx*rope,y:dy*rope,d:rope,carry,runs:carry>rope?6:4}
 for(let d=.5;d<=rope;d+=.5){
  const x=dx*d,y=dy*d
  const h=elevation(d,carry,loft)
  if(h>2.3)continue
  const roll=Math.max(0,d-carry),v=loft?speed*.47:speed
  const time=Math.min(d,carry)/speed+(v-Math.sqrt(Math.max(0,v*v-15.6*roll)))/7.8
  const reach=reachAt(time)
  let nearest=null,dist=Infinity
  for(const f of field){
   const r=(x-f.x)**2+(y-f.y)**2
   if(r<dist){dist=r;nearest=f}
  }
  if(dist<=reach*reach||d>=range){
   const collected=time+Math.max(0,Math.sqrt(dist)-reach)/5.5
   const runs=d<carry?'W':Math.min(3,Math.floor((collected+d/25)/1.45))
   return {x,y,d,carry,runs,nearest}
  }
 }
 return end
}
function pathPoint(a,d=boundary(a)){
 return [100+2.2*d*Math.sin(a),78+2.2*d*Math.cos(a)]
}
function drawField(){
 if(!field.length)return
 const point=(x,y,r,fill,stroke='none')=>'<circle cx="'+(100+x*2.2)+'" cy="'+(78+y*2.2)+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>'
 let gaps='',zones=''
 if(!expert){
  const step=PI/90
  if(cachedGaps[high]!==undefined)gaps=cachedGaps[high]
  else for(let i=0;i<180;i++){
   const a=i*step
   if(trace(a,high,high?Math.sqrt(.83*boundary(a)/62):.95).runs===4)gaps+='M100 78L'+pathPoint(a-step/2)+'L'+pathPoint(a+step/2)+'Z'
  }
  cachedGaps[high]=gaps
  zones=field.map(f=>point(f.x,f.y,2.2*reachAt(Math.hypot(f.x,f.y)/(high?22:31)),'#ffc44345','#ffcd5888')).join('')
 }
 const dots=field.map(f=>point(f.x,f.y,2.85,'#ffbf19','#4f3305')).join('')
 const graphic='<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" fill="#12673e" stroke="#fff"/><circle cx="100" cy="100" r="54" stroke="#d2faca" stroke-dasharray="3 3" fill="#23814c"/><rect x="96" y="76" width="8" height="48" fill="#d7b581"/><path d="'+gaps+'" fill="#c4ff357a" stroke="none"/>'+zones+'<path d="M100 78L'+pathPoint(angle)+'" stroke="white" stroke-dasharray="3 2"/>'+dots+point(0,0,3.4,'#268aff','white')+'</svg>'
 el('mini').innerHTML=graphic;el('largeMap').innerHTML=graphic
 el('expert').textContent=expert?'Expert • On':'Expert • Off'
 el('legend').textContent=expert?'Yellow dots show fielders.':'Lime shows gaps. Amber shows estimated reach.'
 el('flat').className=high?'':'on';el('air').className=high?'on':''
 el('flat').disabled=el('air').disabled=state!=='ready'
}
function pointAim(a){
 angle=a;aim=Math.sin(a)
 directions.forEach((b,i)=>{b.className=Math.cos(a-(i-1)*1.02)>.999?'on':''})
 drawField()
}
function choose(d){if(state==='ready'||state==='flight')pointAim(d*1.02)}
el('flat').onclick=()=>select(false);el('air').onclick=()=>select(true)
el('expert').onclick=()=>{expert=!expert;drawField()}
const diagram=el('largeMap')
function mapAim(e){
 if(state==='result')return
 const r=diagram.getBoundingClientRect()
 pointAim(Math.atan2(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height*.39))
}
diagram.onpointerdown=e=>{diagram.setPointerCapture(e.pointerId);mapAim(e)}
diagram.onpointermove=e=>{if(diagram.hasPointerCapture(e.pointerId))mapAim(e)}
function inputMode(){
 el('pitchInput').hidden=!swipe||state!=='flight'
 el('mode').textContent=swipe?'Swipe mode':'Classic mode'
 el('aim').hidden=swipe||state==='result'
 el('mode').hidden=state!=='ready';el('mode').title=swipe?'Switch to Classic':'Switch to Swipe'
}
el('mode').onclick=()=>{swipe=!swipe;inputMode();fitPitch()}
const trail=el('trail')
function stopGesture(){if(gesture&&state==='flight')action.textContent='SWIPE';gesture=null;trail.hidden=true}
const pitchInput=el('pitchInput')
function eventTime(e){
 const now=performance.now()
 return e.timeStamp>0&&Math.abs(e.timeStamp-now)<1000?e.timeStamp:now
}
function trackSwipe(e){
 if(!gesture||gesture.id!==e.pointerId)return
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
 const d=Math.hypot(dx,dy)
 if(d>=6){
  gesture.dx=dx;gesture.dy=dy
  gesture.speed=Math.max(gesture.speed,d/Math.max(35,eventTime(e)-gesture.time))
  action.textContent='RELEASE'
  trail.hidden=false
  Object.assign(trail.style,{left:gesture.x+'px',top:gesture.y+'px',width:d+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
 }
}
function cancelSwipe(e){
 if(gesture&&gesture.id===e.pointerId){
  stopGesture()
  if(state==='flight')action.textContent='SWIPE'
 }
}
for(const surface of [pitchInput,action]){
 surface.onpointerdown=e=>{
  if(!swipe||state!=='flight'||gesture||e.isPrimary===false||modal.open||mapDialog.open)return
  e.preventDefault?.()
  try{surface.setPointerCapture(e.pointerId)}catch{}
  gesture={x:e.clientX,y:e.clientY,time:eventTime(e),id:e.pointerId,speed:0}
  el('hint').textContent='Drag to aim · Release in green'
 }
 surface.onpointermove=trackSwipe
 surface.onpointercancel=surface.onlostpointercapture=cancelSwipe
 surface.onpointerup=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  trackSwipe(e)
  const g=gesture,now=eventTime(e)
  stopGesture()
  if(state!=='flight'||modal.open||mapDialog.open)return
  if(!g.speed){
   el('hint').textContent='Drag a little farther, then release'
   action.textContent='SWIPE'
   return
  }
  angle=Math.atan2(g.dx,g.dy);aim=Math.sin(angle)
  power=Math.min(1.06,.78+.48*g.speed)
  // Allow a short flick started in green to finish just beyond the band.
  const release=(now-start-approachMs)/duration
  const began=(g.time-start-approachMs)/duration
  const timing=release>1+windowSize&&Math.abs(began-1)<=windowSize&&now-g.time<=210?began:release
  resolve(timing)
  drawField()
 }
}
action.onclick=R.domElement.onclick=()=>{if(state==='ready'||!swipe)act()}
function prepare(){
 placeField();drawField()
 const [kind,side,change]=bag.pop()
 line=side;slow=change
 const [name,meters,h]=types[kind]
 length=name;height=h
 bounce=(20-meters)/19.55
 lane=line===0?0:line*(Math.random()<.5?1:2)
 landing=-lane*.23
 ring.position.set(landing,.04,-meters);ring.visible=true
 plan=['Far left','Left','Middle','Right','Far right'][lane+2]+' · '+name+(slow?' · Slower ball':'')
}
// Player meshes look down local -Z. Aim from world positions, not map coordinates.
function faceStriker(p){
 p.rotation.order='YXZ'
 p.rotation.y=Math.atan2(p.position.x-man.position.x,p.position.z-man.position.z)
}
const approachMs=960
const launch=new T.Vector3(1,2,-20)
function bowlingHand(target){
 return bowler.arms[1].fore.localToWorld(target.set(0,-.31,-.06))
}
function pacePose(seconds,active){
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ramp=(a,b)=>{const t=clamp((seconds-a)/(b-a));return t*t*(3-2*t)}
 const approach=clamp(1+seconds*1000/approachMs)
 const gather=ramp(-.45,-.19),plant=ramp(-.21,0),recover=ramp(.22,.68)
 const bound=Math.sin(PI*clamp((seconds+.37)/.31))
 const follow=ramp(0,.23)-recover
 const step=Math.sin((seconds+approachMs/1000)*15.8)
 const run=(active?1:0)*(1-gather)
 const p=bowler,right=p.arms[0],left=p.arms[1]
 p.position.set(2.5-1.25*approach+.32*follow,.19*bound+.045*run*step*step,-26+6*approach)
 p.rotation.x=-.08*run+.1*bound-.29*follow
 p.rotation.z=.09*bound-.12*follow
 faceStriker(p)
 const legLift=gather-plant
 p.frontLeg.rotation.x=.73*run*step+1.06*legLift+.27*(plant-recover)
 p.backLeg.rotation.x=-.73*run*step-.48*legLift-.87*follow
 p.frontLeg.knee.rotation.x=-.65*run*Math.max(0,-step)-.74*legLift
 p.backLeg.knee.rotation.x=-.65*run*Math.max(0,step)-.88*follow
 right.rotation.x=.18-.62*run*step+2.52*(gather-plant)-.62*follow
 right.fore.rotation.x=.13+.84*run+.5*follow
 left.rotation.x=.18+.62*run*step-1.36*gather-2.06*plant-2.25*ramp(0,.24)-.6131853*recover
 left.rotation.z=.09+.22*legLift-.46*follow
 left.fore.rotation.x=.1*(1-gather)+.82*run+.46*follow+.1*recover
}
function prepareRelease(){
 man.position.x=guardX();man.position.z=backFoot?.13:-.13
 pacePose(0,true)
 bowlingHand(launch)
 pacePose(-approachMs/1000,true)
}

function flight(t){
 let u=t/bounce,v=(t-bounce)/(1-bounce)
 let y=t<bounce?launch.y*(1-u)+.115*u+.8*u*(1-u):.115+(height-.115)*v+.55*(1-bounce)*v*(1-v)
 ball.position.set(t<bounce?launch.x*(1-u)+landing*u:landing,Math.max(.115,y),-20+19.55*t+(launch.z+20)*Math.max(0,1-u))
}
let innings=[],lineup=[],aiBalls=[]
const shotColor={0:'#c5d0dd',1:'#55d7ff',2:'#55d7ff',3:'#55d7ff',4:'#d7ff42',6:'#ffb436',W:'#ff7486'}
function scoreStrip(name,total,out,items){
 return '<div class="strip"><span>'+name+'</span><strong>'+total+'/'+out+'</strong><div>'+Array.from({length:6},(_,i)=>{
  const value=items[i]
  return '<span style="color:'+(shotColor[value]||'#7086a2')+'">'+(value??'–')+'</span>'
 }).join('')+'</div></div>'
}
function scorecard(){
 el('totals').innerHTML=scoreStrip('You',runs,wickets,balls)+scoreStrip('AI',opponent,aiWickets,aiBalls)
 const rows=lineup.map((player,index)=>{
  const faced=innings.filter(d=>d.player===player)
  const sum=faced.reduce((s,d)=>s+(d.result==='W'?0:d.result),0)
  const count=n=>faced.filter(d=>d.result===n).length
  const status=count('W')?(faced.at(-1).point?'Caught':'Bowled'):index===2&&!faced.length&&wickets===0?'Did not bat':'Not out'
  return '<tr><th scope="row">'+player.name+'<span>'+status+'</span></th><td>'+sum+'</td><td>'+faced.length+'</td><td>'+count(4)+'</td><td>'+count(6)+'</td><td>'+(faced.length?(100*sum/faced.length).toFixed(1):'–')+'</td></tr>'
 }).join('')
 el('figures').innerHTML=rows
 el('ballList').innerHTML=innings.map((d,i)=>'<button data-ball="'+i+'">'+(i+1)+' · '+d.player.name+' <span style="color:'+shotColor[d.result]+'">'+d.result+'</span></button>').join('')
 drawWheel(-1);showWheel(false)
}
function drawWheel(selected){
 const lines=innings.map((d,i)=>{
  if(!d.point)return ''
  const x=100+d.point.x*2.15,y=78.5+d.point.y*2.15
  return '<g opacity="'+(selected<0||selected===i?1:.14)+'" stroke="'+shotColor[d.result]+'" stroke-width="2.2"><line x1="100" y1="78.5" x2="'+x+'" y2="'+y+'"/><circle cx="'+x+'" cy="'+y+'" r="2.6" fill="'+shotColor[d.result]+'"/></g>'
 }).join('')
 el('spokes').innerHTML=lines
 const d=innings[selected]
 el('wheelNote').textContent=d?(!d.point?(d.result==='W'?'Bowled':'Missed')+' · No contact':(d.loft?'Lofted':'Grounded')+' · '+(d.result==='W'?'Caught':d.result+' run'+(d.result===1?'':'s'))):lines?'Select a ball to isolate its path.':'No bat contact this over.'
 el('ballList').querySelectorAll?.('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
}
function showWheel(on){
 el('cardTable').hidden=on;el('wheel').hidden=!on
 el('cardTab').className=on?'':'on';el('wheelTab').className=on?'on':''
 el('cardTab').setAttribute('aria-pressed',!on);el('wheelTab').setAttribute('aria-pressed',on)
}
el('wheelTab').onclick=()=>{drawWheel(-1);showWheel(true)}
el('cardTab').onclick=()=>showWheel(false)
el('ballList').onclick=e=>{
 const btn=e.target.closest('button[data-ball]')
 if(btn)drawWheel(btn.getAttribute('aria-pressed')==='true'?-1:Number(btn.dataset.ball))
}

let aiWickets
function simulate(limit=Infinity){
 aiBalls=[];let total=0,out=0
 for(let i=0;i<6&&out<2&&total<limit;i++){
 const r=[0,1,1,1,2,2,2,4,4,6,-1][Math.floor(Math.random()*11)]
 aiBalls.push(r<0?"W":r);if(r<0)out++;else total+=r
 }
 aiWickets=out;return total
}
let backFoot=false
function stance(back){
 if(state!=='ready')return
 backFoot=back
 for(const key of ['front','back']){
 const active=(key==='back')===back
 el(key).className=active?'on':''
 el(key).setAttribute('aria-pressed',active)
 }
}
el('front').onclick=()=>stance(false)
el('back').onclick=()=>stance(true)
function footFactor(){
 if(length==='Good length')return 1
 return backFoot===(length==='Bouncer')?1.2:.68
}
let tapStart=0,lastTap=-1,lastBeat=-1
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')
const dust=Array.from({length:6},()=>{const dot=box(S,0xefcc88,0,0,0,.016,.016,.016);dot.visible=false;return dot})
el('buzzChoice').hidden=!window.navigator?.vibrate
// Decode samples once per page. A missing clip falls back to the procedural kit.
const clips={},channels={},levels={master:80,match:90,crowd:58,music:55}
let ambience=null,releaseSound=false
function volume(){
 if(!channels.master)return
 for(const key in levels){
  const value=key==='master'&&(muted||document.hidden)?0:levels[key]/100
  channels[key].gain.setTargetAtTime(value,audio.currentTime,.02)
 }
}
for(const key in levels){
 const slider=el(key+'Volume')
 try{const saved=localStorage.getItem('mix.'+key);if(saved!==null)levels[key]=Math.min(100,Math.max(0,+saved||0))}catch{}
 slider.value=levels[key]
 slider.oninput=()=>{
  levels[key]=Number(slider.value);volume()
  try{localStorage.setItem('mix.'+key,slider.value)}catch{}
 }
}
function playClip(name,level=1,rate=1,bus='match',loop=false,pan=0){
 if(!clips[name]||!audio)return false
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=clips[name];source.loop=loop
 source.playbackRate.value=rate;gain.gain.value=level
 source.connect(gain)
 if(pan&&audio.createStereoPanner){
  const stereo=audio.createStereoPanner()
  stereo.pan.value=pan;gain.connect(stereo);stereo.connect(channels[bus])
 }else gain.connect(channels[bus])
 source.start()
 return {source,gain}
}
function stadium(){
 if(!ambience&&clips.stands)ambience=playClip('stands',0,1,'crowd',true)
 if(!ambience)return
 const closeFinish=balls.length>=4&&(!target||target-runs<=6*(6-balls.length))
 const value=modal.open||mapDialog.open||state==='end'?.035:
  state==='flight'?.085:state==='result'?.12:closeFinish?.27:.17
 ambience.gain.gain.setTargetAtTime(value,audio.currentTime,.22)
}
function unlock(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 if(!audio){
  audio=new Context()
  for(const bus in levels)channels[bus]=audio.createGain()
  channels.match.connect(channels.master);channels.crowd.connect(channels.master);channels.music.connect(channels.master)
  const limiter=audio.createDynamicsCompressor()
  limiter.threshold.value=-7;limiter.ratio.value=6
  channels.master.connect(limiter);limiter.connect(audio.destination)
  volume()
  for(const name of 'willow1 willow2 bounce1 bounce2 step1 step2 step3 block edge glove tap stumps stands four six applause gasp'.split(' ')){
   fetch('audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>audio.decodeAudioData(data)).then(buffer=>{
    clips[name]=buffer
    if(name==='stands')stadium()
   }).catch(()=>{})
  }
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
document.addEventListener?.('visibilitychange',volume)
function sample(name,level=1,rate=1,bus='match'){
 if(muted)return true
 return !!playClip(name,level,rate*(.965+.07*Math.random()),bus)
}

function thump(freq,level){
 if(muted||!audio)return
 const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(freq*.45,now+.09)
 o.connect(g);g.connect(channels.match||audio.destination)
 g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0001,now+.11)
 o.start();o.stop(now+.12)
}
function idleTap(now){
 if(reduced?.matches)return
 const elapsed=Math.max(0,now-tapStart),phase=elapsed%2600
 const idx=phase<800?0:1,delta=phase-(idx?1050:550)
 const touch=Math.max(0,1-Math.abs(delta)/230)**2
 bat.rotation.z=.49-.37*touch
 const toe=new T.Vector3(0,-.95,0)
 const floor=bat.localToWorld(toe.clone()).y
 bat.position.y+=(.025-floor)*touch
 gripBat()
 const key=Math.floor(elapsed/2600)*2+idx
 if(delta>=0&&delta<165&&lastTap!==key){
  lastTap=key;if(!sample('tap',.22,1.15))thump(390,.11)
 }
 const at=bat.localToWorld(toe)
 dust.forEach((dot,i)=>{
  dot.visible=delta>=0&&delta<170
  if(dot.visible){
   const t=delta/170
   dot.position.set(at.x+Math.cos(i)*t*.13,.025+.32*t*(1-t),at.z+Math.sin(i)*t*.13)
  }
 })
}
function pressureBpm(){
 const remaining=6-balls.length
 if(remaining===1)return 150
 if(remaining===2)return 120
 return (target&&target-runs>remaining*2)||wickets?95:70
}
function pulseMeter(now){
 const phase=Math.max(0,now-start)*pressureBpm()/60000
 const t=phase%1
 const pulse=Math.max(0,1-Math.abs(t-.09)/.09,.74-Math.abs(t-.35)/.12)
 track.style.setProperty('--beat',reduced?.matches?0:pulse)
 const key=Math.floor(phase)*2+(t>=.28?1:0)
 if(key===lastBeat)return
 lastBeat=key
 if(el('beatSound').checked)thump(key%2?105:86,key%2?.1:.17)
 if(el('buzz').checked)window.navigator?.vibrate?.(key%2?9:17)
}
function delivery(){
 stepSound=-1;bounced=false;releaseSound=false
 lastBeat=-1
 dust.forEach(dot=>dot.visible=false)
 let next
 do next=.44+Math.random()*.39
 while(Math.abs(next-spot)<.095)
 spot=next
 power=1;duration=(swipe?125:0)+(slow?1260:840)+Math.random()*150
 windowSize=(swipe?1.35:1)*[1.12,1,.84,.72,.6][Math.abs(lane-crease)]*footFactor()*(high?.046:.067)*(1-.18*Math.random())
 if(swipe)windowSize=Math.max(windowSize,95/duration)
 pace=spot/duration
 track.style.setProperty('--spot',spot*100+'%')
 track.style.setProperty('--radius',windowSize*spot*100+'%')
}
function tone(f,t=.1){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(channels.match||audio.destination);g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t);o.start();o.stop(audio.currentTime+t)}
el('sound').onclick=()=>{muted=!muted;if(!muted)unlock();volume();el('wave').style.display=muted?'none':''}
function select(h){if(state!=='ready')return;high=h;drawField();el('ground').className=h?'':'on';el('loft').className=h?'on':''}
el('ground').onclick=()=>select(false);el('loft').onclick=()=>select(true)
function board(){el('score').textContent=runs+'/'+wickets;el('left').textContent=6-balls.length;el('dots').innerHTML=Array.from({length:6},(_,i)=>'<i style="color:'+(balls[i]==='W'?'#ff8181':'#dbff48')+'">'+(balls[i]??'·')+'</i>').join('')}
function ui(a,m,h){
el('tv').disabled=state!=='ready';stadium()
document.body.className=state==='ready'?'waiting':'playing'
el('move').hidden=state!=='ready'
guides.forEach(g=>g.visible=state==='ready')
action.textContent=a;el('deliveryText').textContent=m;el('hint').textContent=h;inputMode();track.hidden=state!=='flight';document.querySelector('nav').hidden=state!=='ready';action.disabled=state==='result'}
function progress(){return target? (target-runs)+' needed from '+(6-balls.length)+' balls':'Bat first · Set a target'}
function ready(){
 tapStart=performance.now();lastTap=-1
 setLineup();man.position.x=guardX()
 state='ready';ball.visible=false;board();prepare()
 ui(balls.length?'NEXT BALL':'PLAY BALL',plan,progress()+' · '+(2-wickets)+' wickets left');fitPitch()
}
function begin(n,batFirst){
 toss.close()
 document.body.className='waiting'
 clearEnding();signal()
 striker=batter('Vaibav Suryavanshi',0,true)
 partner=batter('Siddarth A',1)
 reserve=batter('Kabir Sen',2)
 innings=[];lineup=[striker,partner,reserve]
 modal.close();round=n;shot=null;last=null;tied=false;runs=wickets=0;balls=[]
 opponent=batFirst?null:simulate();target=opponent===null?null:opponent+1
 el('goal').textContent=target?'AI '+opponent+'/'+aiWickets+' · TARGET':'ROUND';el('target').textContent=target||n
 bag=[0,1,2,3,1,2].map((k,i)=>[k,i%3-1,i===4])
 for(let i=5;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 ready();shift(0);stance(false);select(false);choose(0);opening()
}
const toss=el('toss'),coin=el('coin'),choiceA=el('tossA'),choiceB=el('tossB')
toss.oncancel=e=>e.preventDefault()
function tossOptions(title,detail,a,first,b,second){
 el('tossTitle').textContent=title
 el('tossDetail').textContent=detail
 choiceA.textContent=a;choiceA.onclick=first;choiceA.disabled=!first
 choiceB.hidden=!second;choiceB.textContent=b||'';choiceB.onclick=second||null
 if(toss.open&&first)choiceA.focus()
}
function restart(){
 if(tied)return begin(round+1,!!target)
 clearEnding();modal.close();stopGesture()
 state='toss';document.body.className='tossing'
 const initialFace=Math.random()<.5?'0deg':'180deg'
 coin.className=''
 coin.style.setProperty('--start',initialFace)
 coin.style.setProperty('--land',initialFace)
 const youCall=Math.random()<.5
 const sides=['Heads','Tails']
 function flip(call){
  const result=Math.random()<.5?0:1
  const won=(call===result)===youCall
  const called=(youCall?'You called ':'AI called ')+sides[call]
  tossOptions(called,'The coin is in the air…','Flipping…',null)
  coin.style.setProperty('--land',result?'1620deg':'1440deg')
  if(!reduced?.matches)coin.className='flipping'
  tone(1320,.13)
  setTimeout(()=>{
   coin.className=''
   tone(880,.11)
   const detail=called+' · '+sides[result]+' landed'
   if(won){
    tossOptions('You won the toss',detail+'. Set a target or chase the AI score.',
     'Bat first',()=>begin(1,true),'Bat second',()=>begin(1,false))
   }else{
    const batFirst=Math.random()<.5
    tossOptions('AI won the toss',detail+'. AI chose to bat '+(batFirst?'second.':'first.'),
     batFirst?'Bat first · Set a target':'Bat second · Chase',()=>begin(1,batFirst))
   }
  },reduced?.matches?50:1250)
 }
 if(youCall)tossOptions('Your call','Pick a side. The winner chooses who bats first.','Heads',()=>flip(0),'Tails',()=>flip(1))
 else{
  const call=Math.random()<.5?0:1
  tossOptions('AI calls '+sides[call],'You have '+sides[1-call]+'. The winner chooses who bats first.','Flip coin',()=>flip(call))
 }
 toss.showModal()
}

function popup(end){
 stopGesture()
 paused=performance.now()
 if(end){
 if(!target)opponent=simulate(runs+1)
 tied=runs===opponent
 }
 el('title').textContent=end?(tied?'Scores level':runs>opponent?'You win!':'You lose'):'Super Over'
 el('info').textContent=end?'Super Over '+round+' · You '+runs+'/'+wickets+' in '+balls.length+' balls · AI '+opponent+'/'+aiWickets+'. '+(tied?'Another Super Over. You bat '+(target?'first.':'second.'):''):'Tap Broadcast or Arcade between balls to switch views (V). Beat the simulated AI score. Each innings ends after six balls or two wickets. Ties reverse the batting order for another Super Over. Move along the crease with Q/E or tap a dot before Play Ball. Match the green marker to the red bounce line for full reach. Three or more steps away risks a miss. Open Field (M) and drag to set aim. Tap the mode button to switch. In Swipe mode drag on the pitch or Swipe pad in the shot direction and release in green. Faster swipes add power. Classic uses A/S/D or the map for aim, then tap Swing. Space uses your current aim. Before starting each ball, choose Front foot (F) for full balls and yorkers or Back foot (B) for bouncers to widen the green zone. Either works for good length. Keep yorkers grounded and loft bouncers. Slower balls take longer. Press Space to start, then swing in green.'
 modal.className=end?'results':''
 el('postgame').hidden=!end
 if(end){
  el('info').textContent='Super Over '+round+' · '+(tied?'Level scores. You bat '+(target?'first':'second')+' next.':(runs>opponent?'You':'AI')+' won by '+((runs>opponent)===Boolean(target)?(2-(runs>opponent?wickets:aiWickets))+' wicket'+((runs>opponent?wickets:aiWickets)===1?'':'s'):Math.abs(runs-opponent)+' run'+(Math.abs(runs-opponent)===1?'':'s')))
  scorecard();ending()
 }
 el('mixer').hidden=end;el('beatOptions').hidden=end;el('resume').hidden=end;el('reset').textContent=tied?'Next Super Over':end?'Play again':'Restart';modal.showModal();stadium()
}
el('help').onclick=()=>popup(false);el('reset').onclick=()=>restart()
function resumeGame(){if(state==='end')return restart();start+=performance.now()-paused;modal.close();stadium()}
el('resume').onclick=resumeGame;modal.oncancel=e=>{e.preventDefault();resumeGame()}
const replayCam=new T.PerspectiveCamera(48,1,.04,180)
const rope=new T.Mesh(new T.RingGeometry(42.83,43.08,128),new T.MeshBasicMaterial({color:white,side:T.DoubleSide}))
rope.rotation.x=-PI/2;rope.position.set(0,.024,-10);S.add(rope)
const shade=box(S,0x101722,0,.04,0,.16,.006,.12,orb)
shade.material.transparent=true
const trailDots=Array.from({length:18},(_,i)=>{
 const dot=new T.Mesh(orb,new T.MeshBasicMaterial({color:0xffdf57,transparent:true,opacity:.9-i*.045}))
 dot.scale.setScalar(.065-i*.002);dot.visible=false;S.add(dot);return dot
})
const runners=[-1,1].map(side=>{
 const p=player(side*.72,0,blue,true)
 p.visible=false
 const blade=bat.clone();p.add(blade);blade.position.set(.35,.95,-.25);blade.rotation.x=.9
 p.arms[1].rotation.x=.55;p.blade=blade
 return p
})
const shirts=[man.number.material,runners[1].number.material,label('31','#0953be','white',.83,.25,104).material]
shirts[2].map.repeat.x=.3;shirts[2].map.offset.x=.35
const banner=el('announcement'),skip=el('skip')
let replayLength,announced,actors=[],sounds=[],recent=[],stamp=0
function effects(now){
 shade.visible=ball.visible
 if(!ball.visible){recent=[]}
 else{
  const h=ball.position.y
  shade.position.set(ball.position.x,.036,ball.position.z)
  shade.material.opacity=.52/(1+h*.36)
  if(now-stamp>26){
   if(!recent.length||recent[0].distanceTo(ball.position)>.13)recent.unshift(ball.position.clone())
   else recent.pop()
   recent.length=Math.min(18,recent.length);stamp=now
  }
 }
 trailDots.forEach((dot,i)=>{
  dot.visible=!!recent[i]&&(state==='result'||i<5)
  if(dot.visible)dot.position.copy(recent[i])
 })
}
function noise(seconds,frequency,volume,attack,delay=0,bus="match"){
 if(!audio||muted)return
 const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*seconds),audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.8+.12*Math.sin(i*.0013)+.08*Math.sin(i*.0027))
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 src.buffer=buffer;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.85
 src.connect(filter);filter.connect(gain);gain.connect(channels[bus]||audio.destination)
 const time=audio.currentTime+delay
 gain.gain.setValueAtTime(.0001,time);gain.gain.linearRampToValueAtTime(volume,time+attack)
 gain.gain.exponentialRampToValueAtTime(.0001,time+seconds)
 src.start(time);sounds.push(src)
}
function announce(){
 announced=true;banner.hidden=false
 if(caught&&!muted&&!playClip('glove',1.05,.85,'match',false,aim*.78)){noise(.12,1100,.95,.006);tone(175,.11)}
 if(last==='W'&&!caught&&!sample('stumps',1.05,1.06)){noise(.19,2400,.72,.003);tone(310,.14)}
 if(last!==0){
  const reaction=last===6?'six':last===4?'four':last==='W'?'gasp':'applause'
  if(sample(reaction,last===6?1:last===4?.78:last==='W'?.9:.38,1,'crowd'))return
  const level=last>=4||last==='W'?.32:.12
  noise(2.1,720,level,.28,.07,'crowd');noise(1.85,1450,level*.56,.34,.1,'crowd')
  for(let j=0;j<12;j++)noise(.13,2200,.09,.004,.15+j*.044,'crowd')
 }
}
// Independent of the eleven players used by the interception model.
const umpire=player(-.87,-22.6,0xe53244,false,true)
umpire.rotation.y=PI-.04
umpire.number.visible=false
rigid(umpire.head,(part,taper)=>{
 taper(white,0,.095,0,.344,.353,.032)
 taper(white,0,.184,0,.17,.215,.156)
 taper(navy,0,.14,0,.215,.22,.045)
})
const finger=box(umpire.arms[0].fore,0xd88a5b,0,-.415,0,.039,.156,.042)
function signal(t=-1){
 const up=Math.min(1,Math.max(0,t/.34)),ease=up*up*(3-2*up)
 finger.visible=t>=0&&last==='W'&&up>.45
 umpire.arms.forEach((arm,i)=>{
  const side=i?1:-1
  arm.rotation.set(.11,0,side*.1,'YXZ')
  arm.fore.rotation.set(.12,0,0)
  if(t<0)return
  if(last===6||last==='W'&&!i){
   arm.rotation.x=.11+ease*(PI-.11)
   arm.rotation.z=side*(.1+.09*ease)
   arm.fore.rotation.x=.12*(1-ease)
  }else if(last===4&&!i){
   arm.rotation.x=.11+ease*(PI/2-.11)
   arm.rotation.y=ease*(.84*Math.cos(Math.max(0,t-.3)*6.6)-.28)
   arm.fore.rotation.x=.14
  }
 })
}
function officialCut(t){
 signal(t)
 ball.visible=false;effects(0)
 el('replayFlag').hidden=true;banner.hidden=false
 replayCam.aspect=innerWidth/innerHeight
 replayCam.fov=replayCam.aspect<1?59:39
 replayCam.position.set(-1.29,1.48,-19.34-.29*t)
 replayCam.lookAt(-.87,1.38,-22.6)
 replayCam.updateProjectionMatrix()
 R.render(S,replayCam)
}
// Follow replay time so a skip never leaves scheduled running sounds behind.
let runStep=-1,fieldImpact=false
function fieldSound(name,level,rate,pan){
 if(!audio||muted)return
 const clip=playClip(name,level,rate,'match',false,pan)
 if(clip)sounds.push(clip.source)
}
function fieldAudio(q,pct,running){
 if(slowCut)return
 if(running&&pct<.9){
  const step=Math.floor(q/.17)
  if(step!==runStep){
   runStep=step
   fieldSound('step'+(step%3+1),.21,1.07+(step%2)*.09,step%2?.32:-.32)
  }
 }
 if(fieldImpact||pct<.73)return
 fieldImpact=true
 if(!contactMade&&last===0)fieldSound('glove',.53,.91,0)
 if(contactMade&&typeof last==='number'&&last<4)
  fieldSound('glove',.45,1.08,aim*.78)
}
function scorePhrase(notes,tempo,list){
 if(!audio||muted||!audio.createOscillator)return
 const at=audio.currentTime+.02
 for(const [beat,midi,len,level] of notes){
  const osc=audio.createOscillator(),gain=audio.createGain(),begin=at+beat*tempo,end=begin+len*tempo
  osc.type=midi<55?'sine':'triangle'
  osc.frequency.value=440*2**((midi-69)/12)
  gain.gain.setValueAtTime(.0001,begin);gain.gain.exponentialRampToValueAtTime(level,begin+.022)
  gain.gain.exponentialRampToValueAtTime(.0001,end)
  osc.connect(gain);gain.connect(channels.music);osc.start(begin);osc.stop(end+.01);list.push(osc)
  if(list===endingNotes)osc.onended=()=>{
   const i=list.indexOf(osc)
   if(i>=0)list.splice(i,1)
   if(!list.length&&list===endingNotes)el('stopTune').hidden=true
  }
 }
}
let endingNotes=[],stepSound=-1,bounced=false
function stopMusic(){
 for(const note of endingNotes)note.stop()
 endingNotes=[]
 el('stopTune').hidden=true
}
function clearEnding(){
 stopMusic()
 el('confetti').innerHTML=''
}
function ending(){
 clearEnding()
 if(tied){
  scorePhrase([[0,60,2,.105],[1,67,2,.09],[2,69,3,.08]],.25,endingNotes)
  el('stopTune').hidden=!endingNotes.length
  return
 }
 if(runs>opponent){
  scorePhrase([[0,48,4,.12],[0,64,1.8,.13],[.75,67,1.7,.11],[1.5,72,2,.13],
   [3,55,2,.1],[3,71,1.6,.1],[4,72,2,.11],[5,48,6,.14],[5,64,5,.09],[5,67,5,.08],[5,76,6,.11]],.255,endingNotes)
  el('stopTune').hidden=!endingNotes.length
  if(!reduced?.matches)el('confetti').innerHTML=Array.from({length:84},(_,i)=>
   '<span style="left:'+Math.random()*100+'%;background:'+['#daff39','#ffb72a','#29caff','#ff5d8a','#ffffff'][i%5]+';animation-duration:'+(1.7+Math.random()*1.8)+'s;animation-delay:'+Math.random()*.9+'s;--drift:'+(Math.random()*24-12)+'vw"></span>').join('')
  return
 }
 if(!audio||muted)return
 // Short original descending minor phrase over a soft bass line.
 scorePhrase([[0,50,2,.055],[0,69,.9,.09],[.75,65,.85,.08],[1.5,64,.65,.075],[2,46,2,.045],[2,62,1.7,.08],[3.5,60,.75,.06],[4,45,1.4,.05],[4,57,1.15,.07],[5,50,2.6,.055],[5,62,2.5,.075],[5,65,2.1,.03]],.58,endingNotes)
 el('stopTune').hidden=!endingNotes.length
}
el('stopTune').onclick=stopMusic
function matchAudio(t){
 if(!audio||muted)return
 if(t>=0&&!releaseSound){releaseSound=true;noise(.18,880,.055,.04)}
 const step=Math.floor((performance.now()-start)/205)
 if(t<0&&step>stepSound){stepSound=step;if(!sample('step'+(step%3+1),.18+.025*step,.95))thump(124,.055)}
 if(t>=bounce&&!bounced){bounced=true;if(!sample(slow?'bounce2':'bounce1',.62,slow?.91:1.06))thump(245,.14)}
}

function beginReplay(){
 slowCut=false;runStep=-1;fieldImpact=false
 if(high&&contactMade&&!muted){
  const swell=playClip('stands',0,1.13,'crowd')
  if(swell){
   const now=audio.currentTime
   swell.gain.gain.linearRampToValueAtTime(.36,now+.85)
   swell.gain.gain.linearRampToValueAtTime(0,now+1.43)
   sounds.push(swell.source)
  }
 }
 el('replayFlag').hidden=true
 replayLength=last===6?2.55:last===4?2.1:caught?2.05:last==='W'?1.5:last===0?1.3:1.85+last*.42
 announced=false;recent=[];banner.hidden=true
 banner.textContent=caught?'CAUGHT!':last==='W'?'BOWLED!':last===6?'SIX!':last===4?'FOUR!':last===0?'DOT BALL':last+(last===1?' RUN':' RUNS')
 skip.hidden=false;document.body.className='replaying'
 actors=[]
 for(const f of fieldPlayers){
  f.traverse(o=>actors.push([o,o.position.clone(),o.rotation.clone(),o.visible]))
 }
 for(const w of wickets3D)actors.push([w,w.position.clone(),w.rotation.clone(),true])
}
function finishReplay(){
 if(state!=='result')return
 signal();el('replayFlag').hidden=true;skip.hidden=true;banner.hidden=true
 for(const [o,p,r,v] of actors){o.position.copy(p);o.rotation.copy(r);o.visible=v}
 for(const src of sounds)src.stop()
 sounds=[];actors=[];recent=[]
 for(const p of runners)p.visible=false
 man.visible=true;ball.visible=false;effects(0)
 document.body.className='playing'
 if(target&&runs>=target||wickets===2||balls.length===6){state='end';popup(true)}
 else {changeEnds();ready()}
}
skip.onclick=e=>{e.stopPropagation();finishReplay()}
function stride(p,t){
 const swing=Math.sin(t*16)*.73
 p.frontLeg.knee.rotation.x=-.75*Math.max(0,Math.cos(t*16))
 p.backLeg.knee.rotation.x=-.75*Math.max(0,-Math.cos(t*16))
 p.arms.forEach(arm=>arm.fore.rotation.x=.58)
 p.frontLeg.rotation.x=swing;p.backLeg.rotation.x=-swing
 p.arms[0].rotation.x=-swing;p.arms[1].rotation.x=.45+.35*swing
}
function playReplay(q){
 const cam=replayCam,clamp=x=>Math.max(0,Math.min(1,x))
 const pct=clamp(q/replayLength),u=clamp(pct/.74)
 const dx=-Math.sin(angle),dz=-Math.cos(angle)
 const running=last>0&&last<4
 fieldAudio(q,pct,running)
 const boundaryHit=last===4||last===6
 const bowled=last==='W'&&!caught
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?64:43
 ball.visible=true
 let d=shot?shot.d:4
 const travel=last===4?u*(2-u):u
 const distance=d*travel
 const b=ball.position
 if(contactMade){
  b.set(landing*(1-travel)+dx*distance,Math.max(.115,height*(1-travel*10),elevation(distance,shot.carry,high)),dz*distance-.45*(1-travel))
 }else b.set(landing,Math.max(.18,height-.18*u),-.45+4*u)
 if(boundaryHit){
  if(last===6){
   b.y=Math.max(b.y,4*u*(1-u)*10+u*5)
   cam.position.set(b.x-6*dx+dz*3,Math.max(1.7,b.y*.72),b.z-6*dz-dx*3)
   cam.lookAt(b.x,b.y-.55,b.z)
  }else{
   const end=clamp((u-.52)/.48)
   const defender=field.reduce((a,f)=>Math.hypot(f.x+dx*d,f.y+dz*d)<Math.hypot(a.x+dx*d,a.y+dz*d)?f:a)
   const p=defender.obj
   const slide=clamp((u-.72)/.28)
   const side=defender.x*dz-defender.y*dx>0?-1:1
   const offset=side*(4-2.5*slide)
   p.position.set(-defender.x*(1-end)+end*(dx*(d-1)+dz*offset),slide*.36,-defender.y*(1-end)+end*(dz*(d-1)-dx*offset))
   p.rotation.order='YXZ';p.rotation.y=Math.atan2(side*dz,-side*dx);p.rotation.x=-1.48*slide
   p.children[0].visible=slide===0
   stride(p,q)
   for(const arm of p.arms){arm.fore.rotation.x=.05;arm.rotation.x=PI*slide}
   cam.position.set(b.x-dx*3+side*dz*4,b.y+1.25,b.z-dz*3-side*dx*4)
   cam.lookAt(b.x,b.y+.48,b.z)
  }
 }else if(shot?.nearest){
  const f=shot.nearest,p=f.obj
  p.position.set(-f.x+(f.x-shot.x)*u,0,-f.y+(f.y-shot.y)*u)
  stride(p,q*(1-.5*u))
  if(caught){
   const grab=clamp((u-.45)/.55)
   p.rotation.y=Math.atan2(dx,dz)
   p.frontLeg.rotation.x=p.backLeg.rotation.x=0
   p.arms.forEach((arm,i)=>{arm.fore.rotation.x=.1;arm.rotation.order='XZY';arm.rotation.x=1.5*grab;arm.rotation.z=(i?-1:1)*.48*grab})
   b.y=b.y*(1-grab)+1.4*grab
   b.x-=dx*.54*grab;b.z-=dz*.54*grab
  }
  cam.position.set(p.position.x-dx*(5-2*pct)+dz*1.2,1.65,p.position.z-dz*(5-2*pct)-dx*1.2)
  cam.lookAt(p.position.x,1.1,p.position.z)
 }else{
  cam.position.set(2.8,1.2,-1+u*2);cam.lookAt(0,.65,bowled?.65:1.6)
  if(bowled){
   const fall=clamp((u-.27)*2)
   wickets3D.forEach((w,i)=>{
    w.rotation.x=fall*(1.45+i*.1)
    w.position.z=.65+fall*(.33+i*.15)
    w.position.y=i===3?.79*(1-fall)+3.5*fall*(1-fall):.39*(1-fall)+.04*fall
   })
  }
 }
 if(running){
  man.visible=false
  const count=Math.min(last-.0001,pct*last/.9)
  runners.forEach((p,i)=>{
   p.visible=true
   const forward=(Math.floor(count)+i)%2===0
   const step=count%1
   p.position.z=-20*(forward?step:1-step)
   p.rotation.y=forward?0:PI
   stride(p,q*last*.95)
   p.blade.position.copy(new T.Vector3(0,-.293,0).applyQuaternion(p.arms[1].fore.quaternion).add(p.arms[1].fore.position).applyQuaternion(p.arms[1].quaternion).add(p.arms[1].position))
   p.blade.rotation.x=1.26+.18*Math.sin(q*12)
  })
  cam.position.set(Math.max(12,12/(cam.aspect*Math.tan(cam.fov*PI/360))),4.8,-10+Math.sin(q)*2)
  cam.lookAt(0,.7,-10)
 }
 if(!announced&&pct>=(bowled?.24:running?.68:.73))announce()
 cam.updateProjectionMatrix()
}

function resolve(t,timeout=false){let err=Math.abs(t-1),perfect=err<=windowSize
ring.visible=false
const poor=high&&length==='Yorker'||!high&&length==='Bouncer'
const gap=Math.abs(lane-crease),missed=timeout||err>(swipe?.265:.21)||gap>=3
const held=!!gesture
stopGesture()
const quality=perfect?1:err<.125?.81:.56
const strength=quality*power*(poor?.74:1)*(gap===2?.69:1)
shot=missed?null:trace(angle,high,strength)
last=missed?(line===0&&height<.8?'W':0):shot.runs
contactMade=!missed;caught=contactMade&&last==='W'
const feedback=missed?(timeout?(held?'Release sooner':'No swing detected'):gap>=3?'Out of reach':t<1?'Swung too early':'Swung too late'):caught?'Caught in the field':last===6?'Cleared the rope':last===4?'Through the gap':poor?'Wrong shot for length':gap===2?'Stretched for it':shot.d>25?'Stopped in the deep':'Fielded inside the ring'
if(last==='W')wickets++;else runs+=last
innings.push({player:striker,result:last,loft:high,point:shot?{x:shot.x,y:shot.y}:null})
balls.push(last);board();state='result';hit=performance.now();dir=-aim*.85;contact=t
if(contactMade){
 const hitSound=gap===2||quality<.65?'edge':perfect&&!poor?(balls.length%2?'willow1':'willow2'):'block'
 if(!sample(hitSound,perfect?1.12:.82,high?1.04:.96)){
  thump(perfect?570:290,perfect?.21:.13)
  noise(.095,perfect?2400:1150,perfect?.42:.25,.002)
 }
}else noise(.18,560,.1,.055)
ui(last==='W'?'WICKET':last===0?'DOT BALL':last===6?'SIX!':last===4?'FOUR!':'+'+last+' RUN'+(last===1?'':'S'),feedback,target&&runs>=target?'Target reached':wickets===2?'Two wickets down':balls.length===6?'Over complete':progress());beginReplay()}
window.addEventListener?.('pointerdown',()=>{
 if(!muted)unlock()
},{once:true})
function act(){if(modal.open||mapDialog.open)return
unlock()
if(state==='ready'){state='flight';start=performance.now();delivery();prepareRelease();el('pin').style.left='0';ui(swipe?'SWIPE':'SWING',plan,swipe?'Swipe and release in green':'Tap or press Space in green');stadium()}
else if(state==='flight')resolve(Math.min(1.32,(performance.now()-start-approachMs)/duration))}

onkeydown=e=>{
if(cover.open||toss.open)return
if(introStart!==null){if(['Space','Enter','Escape'].includes(e.code)){e.preventDefault();exitOpening()}return}
if(e.code==='KeyV'&&!e.repeat&&!modal.open&&!mapDialog.open){el('tv').onclick();return}
if(state==='result'){e.preventDefault();if(!e.repeat&&['Space','Enter','Escape'].includes(e.code))finishReplay();return}
if(e.code==='KeyM'&&!e.repeat){toggleMap();return}
if(mapDialog.open)return
if(!modal.open&&['KeyQ','KeyE'].includes(e.code))shift(crease+(e.code==='KeyQ'?-1:1))

if(!modal.open&&['KeyF','KeyB'].includes(e.code))stance(e.code==='KeyB')
const keys={KeyA:-1,KeyS:0,KeyD:1,ArrowLeft:-1,ArrowUp:0,ArrowDown:0,ArrowRight:1}
if(!modal.open&&e.code in keys){e.preventDefault();choose(keys[e.code]);return}
if(e.code==='Space'&&!modal.open){e.preventDefault();if(!e.repeat)act()}}
function frame(now){requestAnimationFrame(frame);if(toss.open){R.render(S,C);return}if(introStart!==null){flyover(now);return}if(modal.open||mapDialog.open)return
let live=state==='flight',q=state==='result'?(now-hit)/1000:0,t=live?(now-start-approachMs)/duration:-1
man.position.x+=(guardX()-man.position.x)*.26
if(state!=='result'){
 for(const f of fieldPlayers)if(f!==bowler)faceStriker(f)
 pacePose(live?(now-start-approachMs)/1000:-approachMs/1000,live)
}
const reach=Math.max(-.42,Math.min(.42,landing+crease*.23))
if(state!=='result')battingPose(now,live?Math.min(1,Math.max(0,t*1.8)):0,0,reach)
if(state==='ready')idleTap(now)
if(live){
pulseMeter(now);matchAudio(t)
el('pin').style.left=Math.max(0,Math.min(99,t*duration*pace*100))+'%'
ball.visible=true
if(t<0)bowlingHand(ball.position);else flight(t)
track.className=Math.abs(t-1)<=windowSize?"active":""
if(t>=(swipe?1.32:Math.min(1.31,1/spot)))resolve(1.32,true)}
if(state==='result'){
battingPose(now,1,Math.min(1,q*4),reach)
const highlight=broadcast&&(last===4||last===6||last==='W')&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const signalStart=replayLength+(highlight?1.65:0)
const showSignal=(last===4||last===6||last==='W')&&!reduced?.matches
if(q>=signalStart+(showSignal?1.35:0)){finishReplay();return}
if(q>=signalStart){officialCut(q-signalStart);return}
if(q>=replayLength){
 if(!slowCut){
  scorePhrase(last==='W'?[[0,62,2,.09],[1,55,2,.085]]:[[0,67,2,.08],[1,74,2,.08]],.14,sounds)
  slowCut=true;recent=[];banner.hidden=true;announced=true;el('replayFlag').hidden=false
  for(const [o,p,r,v] of actors){o.position.copy(p);o.rotation.copy(r);o.visible=v}
 }
 const phase=(q-replayLength)/1.65
 const from=last==='W'&&!caught?.1:.49
 playReplay((from+phase*.34)*replayLength)
 highlightCamera(phase)
}else playReplay(Math.max(0,q))
effects(now)
R.render(S,replayCam)
return}
const lean=backFoot?1:-1
man.position.z+=((lean*.13)-man.position.z)*.22
effects(now);R.render(S,C)}
const cover=el('cover')
const themeToggle=el('themeToggle'),themePanel=el('themePanel')
function coverMusic(on){
 if(on&&!cover.open)return
 const player=el('themePlayer')
 if(on){
  const frame=document.createElement('iframe')
  frame.title='IPL all team top players song — Homan stunts on YouTube'
  frame.allow='autoplay; encrypted-media'
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src='https://www.youtube-nocookie.com/embed/EVy2qx8ED5Y?autoplay=1&playsinline=1&rel=0&loop=1&playlist=EVy2qx8ED5Y'
  player.append(frame)
 }else player.innerHTML=''
 themePanel.hidden=!on
 themeToggle.textContent=on?'■ Stop music':'♫ Start music'
 themeToggle.setAttribute('aria-expanded',String(on))
}
themeToggle.onclick=()=>coverMusic(themePanel.hidden)
cover.oncancel=e=>{e.preventDefault();if(!themePanel.hidden)coverMusic(false)}
el('letsPlay').onclick=()=>{
 if(!cover.open)return
 coverMusic(false)
 cover.close()
 restart()
 requestAnimationFrame(frame)
}
cover.showModal()
coverMusic(true)
if(window.ResizeObserver){
 const layoutObserver=new ResizeObserver(()=>{
  if(state==='ready'||state==='flight')fitPitch()
 })
 for(const item of [document.querySelector('section'),document.querySelector('nav'),el('aim'),el('move'),el('msg'),el('track')])layoutObserver.observe(item)
}
