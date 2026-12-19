const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(46,1,.05,160),R=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.append(R.domElement)
function group(p,x=0,y=0,z=0){let g=new T.Group;p.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry,orb=new T.SphereGeometry(1,16,12),white=0xfffaf0,navy=0x102348,blue=0x0862dd,yellow=0xffb410,skin=0xae613d
function box(p,c,x,y,z,w,h,d,geo=cube){let o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.85}));o.scale.set(w,h,d);p.add(o);o.position.set(x,y,z);return o}
S.add(new T.HemisphereLight(0xfffffe,0xb7c3df,1.85));let sun=new T.DirectionalLight(0xffefd0,2);sun.position.set(-5,9,4);S.add(sun)
S.fog=new T.FogExp2(0xc9eaff,.009)
for(let j=-12;j<=12;j++)box(S,j%2?0x529c40:0x60ac49,j*5,-.08,0,5,.15,125)
box(S,0xd6ae71,0,0,-10,3.25,.02,24)
for(let z of [0,-20]){
 for(let a of [-1,1])box(S,white,a*1.35,.015,z,.045,.01,2.9)
 for(let a of [-1,1])box(S,white,0,.018,z+a*.65,3.2,.01,.045)
 for(let x of [-.13,0,.13])box(S,0xeee1bc,x,.39,z+(z?-.65:.65),.04,.78,.04)
 box(S,yellow,0,.79,z+(z?-.65:.65),.32,.04,.04)}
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
function player(x,z,c,bat=false){
let p=group(S,x,0,z);if(!bat)fieldPlayers.push(p)
box(p,0x36632b,.28,.028,.16,.65,.008,.33,orb).material.transparent=true;p.children[0].material.opacity=.4
for(let a of [-1,1]){
const leg=group(p,a*.14,.94,0)
if(bat)p[a<0?'frontLeg':'backLeg']=leg
box(leg,c,a*.025,-.41,0,.23,.85,.25).rotation.z=a*.09
box(leg,white,a*.07,-.85,-.055,.25,.15,.4)
if(bat)box(leg,white,a*.07,-.56,-.12,.25,.53,.13)
}
box(p,c,0,1.18,0,.58,.68,.34);box(p,navy,0,.9,0,.59,.07,.35)
box(p,skin,0,1.72,0,.205,.24,.205,orb);box(p,bat?navy:c,0,1.84,0,.235,.205,.24,orb);box(p,bat?navy:c,0,1.82,-.18,.44,.045,.36)
if(bat){let num=label('07','#075bcf','white',1.6,.32,110);num.geometry=new T.PlaneGeometry(.55,.35);num.material.map.repeat.x=.34;num.material.map.offset.x=.33;p.add(num);num.position.set(0,1.24,.173)}
let arms=[]
for(let a of [-1,1]){let u=group(p,a*.35,1.43,0);arms.push(u);box(u,c,0,-.1,0,.19,.29,.28);box(u,skin,0,-.36,0,.16,.32,.16);box(u,bat?white:skin,0,-.55,0,.105,.12,.12,orb);u.rotation.x=bat?.67:.14}
p.arms=arms;return p}
let man=player(-.55,0,blue,true),bowler=player(2.5,-21,yellow);bowler.rotation.y=Math.PI
player(-7,7,yellow)
const guards=[player(0,0,yellow),player(0,0,yellow)]
for(let x of [-1,1])for(let [a,b] of [[4,4],[17,-3],[23,-9]])player(x*a,b,yellow).rotation.y=Math.PI
player(.24,3.5,yellow)
let bat=group(man,.44,1.04,-.34)
box(bat,navy,0,0,0,.055,.45,.055);box(bat,0xf5ca86,0,-.57,0,.184,.76,.09);box(bat,0xfc5120,0,-.45,.048,.17,.26,.01)
man.arms[0].rotation.z=1.1;man.arms[1].rotation.z=.18
let ball=box(S,0xe01330,0,0,0,.105,.105,.105,orb);ball.visible=false
function resize(){R.setSize(innerWidth,innerHeight);R.setPixelRatio(Math.min(devicePixelRatio,1.6));C.aspect=innerWidth/innerHeight;C.fov=C.aspect<.72?17:14;C.position.set(0,3.65,-40);C.lookAt(0,C.aspect<1?-.24:innerHeight<500?.22:-.14,0);C.updateProjectionMatrix();if(document.body.className==='waiting'||document.body.className==='playing')fitPitch()}
onresize=resize;resize()
const el=id=>document.getElementById(id),action=el('action'),modal=el('modal'),track=el('track')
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
function drawField(){
 const gap=cover.indexOf('Gap')
 const ends=['12,102','80,149','148,102']
 const dots=fieldPlayers.map(p=>'<circle cx="'+(80-p.position.x*1.72)+'" cy="'+(63-p.position.z*1.72)+'" r="3.7" fill="#ffca38" stroke="#533a0d" stroke-width="1"/>').join('')
 const graphic='<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="77" fill="#17724c" stroke="#bdedd6"/><circle cx="80" cy="80" r="46" fill="#258558" stroke="#abe6be" stroke-dasharray="3 3"/><rect x="75" y="60" width="10" height="41" fill="#dab680"/><path d="M80 63 L'+ends[gap]+'" stroke="#caff34" stroke-width="9" opacity=".75"/><path d="M80 63 L'+ends[aim+1]+'" stroke="white" stroke-dasharray="4 3" stroke-width="2"/>'+dots+'<circle cx="80" cy="63" r="4" fill="#328aff" stroke="white"/></svg>'
 el('mini').innerHTML=graphic
 el('largeMap').innerHTML=graphic
 el('mapRows').innerHTML=cover.map((zone,i)=>'<div class="'+(i===aim+1?'selected':'')+'">'+['Left','Straight','Right'][i]+'<span class="'+(i===gap?'gap':'')+'">'+zone+'</span></div>').join('')
}
let mapPause
function toggleMap(){
 if(mapDialog.open){
 const elapsed=performance.now()-mapPause
 if(state==='flight')start+=elapsed
 if(state==='result')hit+=elapsed
 mapDialog.close()
 }else if(!modal.open){
 drawField();mapPause=performance.now();mapDialog.showModal()
 }
}
el('mapBtn').onclick=el('returnGame').onclick=toggleMap
mapDialog.oncancel=e=>{e.preventDefault();toggleMap()}
mapDialog.onclick=e=>{if(e.target===mapDialog)toggleMap()}
function choose(d){
 if(state!=='ready'&&state!=='flight')return
 aim=d;drawField()
 directions.forEach((b,i)=>{b.className=i===d+1?'on':'';b.setAttribute('aria-pressed',i===d+1)})
}
directions.forEach((b,i)=>b.onclick=()=>choose(i-1))
let round,opponent,target,tied,plan,line,length,bounce,height,slow,landing,bag
const ring=new T.Mesh(new T.RingGeometry(.22,.33,48),new T.MeshBasicMaterial({color:0xff3d15,side:T.DoubleSide}))
ring.rotation.x=-Math.PI/2;ring.scale.y=2;S.add(ring)
const types=[['Yorker',1.4,.23],['Full',3.8,.48],['Good length',6,.81],['Bouncer',9,1.55]]
// Keep the entire bounce range inside the measured play area, including safe areas.
function fitPitch(){
 const top=document.querySelector('section').getBoundingClientRect().bottom+10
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
let cover=[],caught=false,contactMade=false
function placeField(){
 const gap=Math.floor(Math.random()*3),inner=(gap+1+Math.floor(Math.random()*2))%3
 cover=[0,1,2].map(i=>i===gap?'Gap':i===inner?'Infield':'Deep')
 cover.forEach((zone,i)=>{
 directions[i].innerHTML=['Left','Straight','Right'][i]+'<span class="'+(zone==='Gap'?'open':'')+'">'+zone+'</span>'
 if(zone==='Gap')return
 const close=zone==='Infield',guard=guards[close?0:1],distance=close?11:31
 const dx=i===1?.15:(1-i)*.85
 guard.position.set(dx*distance,0,-Math.sqrt(1-dx*dx)*distance)
 guard.rotation.y=Math.atan2(-guard.position.x,-guard.position.z)
 })
}
function scoreShot(zone,loft,quality){
 // Rows run from a weak connection to a clean strike.
 const ground={Gap:[1,2,4],Infield:[0,0,1],Deep:[1,1,2]}
 const aerial={Gap:[1,3,6],Infield:['W',2,6],Deep:[1,'W',6]}
 return (loft?aerial:ground)[zone][quality]
}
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
function flight(t){
 let u=t/bounce,v=(t-bounce)/(1-bounce)
 let y=t<bounce?2.1-1.985*u+.8*u*(1-u):.115+(height-.115)*v+.55*(1-bounce)*v*(1-v)
 ball.position.set(t<bounce?1.06*(1-u)+landing*u:landing,Math.max(.115,y),-20+19.55*t)
}
let aiWickets
function simulate(limit=Infinity){
 let total=0,out=0
 for(let i=0;i<6&&out<2&&total<limit;i++){
 const r=[0,1,1,1,2,2,2,4,4,6,-1][Math.floor(Math.random()*11)]
 if(r<0)out++;else total+=r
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
function delivery(){
 let next
 do next=.44+Math.random()*.39
 while(Math.abs(next-spot)<.095)
 spot=next
 duration=(slow?1260:840)+Math.random()*150
 windowSize=[1.12,1,.84,.72,.6][Math.abs(lane-crease)]*footFactor()*(high?.046:.067)*(1-.18*Math.random())
 pace=spot/duration
 track.style.setProperty('--spot',spot*100+'%')
 track.style.setProperty('--radius',windowSize*spot*100+'%')
}
function tone(f,t=.1){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t);o.start();o.stop(audio.currentTime+t)}
el('sound').onclick=()=>{muted=!muted;el('wave').style.display=muted?'none':''}
function select(h){if(state!=='ready')return;high=h;el('ground').className=h?'':'on';el('loft').className=h?'on':''}
el('ground').onclick=()=>select(false);el('loft').onclick=()=>select(true)
function board(){el('score').textContent=runs+'/'+wickets;el('left').textContent=6-balls.length;el('dots').innerHTML=Array.from({length:6},(_,i)=>'<i style="color:'+(balls[i]==='W'?'#ff8181':'#dbff48')+'">'+(balls[i]??'·')+'</i>').join('')}
function ui(a,m,h){
document.body.className=state==='ready'?'waiting':'playing'
el('move').hidden=state!=='ready'
guides.forEach(g=>g.visible=state==='ready')
action.textContent=a;el('msg').textContent=m;el('hint').textContent=h;el('aim').hidden=state==='result';track.hidden=state!=='flight';document.querySelector('nav').hidden=state!=='ready';action.disabled=state==='result'}
function progress(){return target? (target-runs)+' needed from '+(6-balls.length)+' balls':'Bat first · Set a target'}
function ready(){
 state='ready';ball.visible=false;board();prepare()
 ui(balls.length?'NEXT BALL':'PLAY BALL',plan,progress()+' · '+(2-wickets)+' wickets left');fitPitch()
}
function begin(n){
 modal.close();round=n;tied=false;runs=wickets=0;balls=[]
 opponent=n%2?simulate():null;target=opponent===null?null:opponent+1
 el('goal').textContent=target?'AI '+opponent+'/'+aiWickets+' · TARGET':'ROUND';el('target').textContent=target||n
 bag=[0,1,2,3,1,2].map((k,i)=>[k,i%3-1,i===4])
 for(let i=5;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 ready();shift(0);stance(false);select(false);choose(0)
}
function restart(){begin(1)}
function popup(end){
 paused=performance.now()
 if(end){
 if(!target)opponent=simulate(runs+1)
 tied=runs===opponent
 }
 el('title').textContent=end?(tied?'Scores level':runs>opponent?'You win!':'You lose'):'Super Over'
 el('info').textContent=end?'Super Over '+round+' · You '+runs+'/'+wickets+' in '+balls.length+' balls · AI '+opponent+'/'+aiWickets+'. '+(tied?'Another Super Over. You bat '+(target?'first.':'second.'):''):'Beat the simulated AI score. Each innings ends after six balls or two wickets. Ties reverse the batting order for another Super Over. Move along the crease with Q/E or tap a dot before Play Ball. Match the green marker to the red bounce line for full reach. Three or more steps away risks a miss. Use A/S/D to aim. Drive through a Gap, loft over the Infield, or risk a catch against Deep cover. Perfect lofts can clear the rope. Before starting each ball, choose Front foot (F) for full balls and yorkers or Back foot (B) for bouncers to widen the green zone. Either works for good length. Keep yorkers grounded and loft bouncers. Slower balls take longer. Press Space to start, then swing in green.'
 el('resume').hidden=end;el('reset').textContent=tied?'Next Super Over':end?'Play again':'Restart';modal.showModal()
}
el('help').onclick=()=>popup(false);el('reset').onclick=()=>begin(tied?round+1:1)
function resumeGame(){if(state==='end')return begin(tied?round+1:1);start+=performance.now()-paused;modal.close()}
el('resume').onclick=resumeGame;modal.oncancel=e=>{e.preventDefault();resumeGame()}
function resolve(t){let err=Math.abs(t-1),perfect=err<=windowSize
ring.visible=false
const poor=high&&length==='Yorker'||!high&&length==='Bouncer'
const gap=Math.abs(lane-crease),missed=err>.21||gap>=3
const zone=cover[aim+1]
const quality=Math.max(0,(perfect?2:err<.125?1:0)-(poor?1:0)-(gap===2?1:0))
last=missed?(line===0&&height<.8?'W':0):scoreShot(zone,high,quality)
contactMade=!missed;caught=contactMade&&last==='W'
const feedback=missed?(gap>=3?'Out of reach':'Missed it'):caught?'Caught · '+zone:last===6?'Cleared the rope':last===4?'Through the gap':zone==='Gap'?(poor?'Wrong shot for length':gap===2?'Stretched for it':t<1?'Early swing':'Late swing'):zone==='Deep'?'Stopped in the deep':high?'Over the infield':'Stopped in the ring'
if(last==='W')wickets++;else runs+=last
balls.push(last);board();state='result';hit=performance.now();dir=-aim*.85;contact=t
tone(last==='W'?125:540,.18);ui(last==='W'?'WICKET':last===0?'DOT BALL':last===6?'SIX!':last===4?'FOUR!':'+'+last+' RUN'+(last===1?'':'S'),feedback,target&&runs>=target?'Target reached':wickets===2?'Two wickets down':balls.length===6?'Over complete':progress())}
function act(){if(modal.open||mapDialog.open)return
if(!audio&&window.AudioContext)audio=new AudioContext()
if(state==='ready'){state='flight';start=performance.now();delivery();el('pin').style.left='0';ui('SWING',plan,'Swing in the green zone • Tap or Space');tone(320)}
else if(state==='flight')resolve(Math.min(1.32,(performance.now()-start-550)/duration))}
action.onclick=act;R.domElement.onclick=act
onkeydown=e=>{
if(e.code==='KeyM'&&!e.repeat){toggleMap();return}
if(mapDialog.open)return
if(!modal.open&&['KeyQ','KeyE'].includes(e.code))shift(crease+(e.code==='KeyQ'?-1:1))

if(!modal.open&&['KeyF','KeyB'].includes(e.code))stance(e.code==='KeyB')
const keys={KeyA:-1,KeyS:0,KeyD:1,ArrowLeft:-1,ArrowUp:0,ArrowDown:0,ArrowRight:1}
if(!modal.open&&e.code in keys){e.preventDefault();choose(keys[e.code]);return}
if(e.code==='Space'&&!modal.open){e.preventDefault();if(!e.repeat)act()}}
function frame(now){requestAnimationFrame(frame);if(modal.open||mapDialog.open)return
let live=state==='flight',q=state==='result'?(now-hit)/1000:0,t=live?(now-start-550)/duration:-1
bowler.position.x=live?1.25+Math.min(1.25,Math.max(0,-t*3)):2.5
bowler.position.z=live?-20+Math.min(0,t*10):-22
bowler.arms[1].rotation.x=live?Math.max(0,3.14-Math.abs(t)*8):.2
man.position.x+=(-.55-crease*.23-man.position.x)*.26
const reach=Math.max(-.42,Math.min(.42,landing+crease*.23))
man.rotation.y=state==='result'?aim*.62*Math.min(1,q*5):aim*.14;bat.rotation.z=.62+Math.sin(now*.003)*.05;bat.rotation.x=.1;bat.position.x=.44+(live?reach*Math.max(0,t):0)
if(live){
el('pin').style.left=Math.max(0,Math.min(99,t*duration*pace*100))+'%'
ball.visible=t>=0
flight(Math.max(0,t))
if(t>=Math.min(1.31,1/spot))resolve(1.31)}
if(state==='result'){
bat.position.x= .44+reach;bat.rotation.x=.1+Math.min(1,q*4)*(high?2.9:2.3);bat.rotation.z=.62-Math.min(1,q*5)*1.3
ball.visible=true
if(!contactMade)ball.position.set(landing,Math.max(.12,height-q*.5),-.45+q*5)
else {
 const u=Math.min(1,q/1.15),field=cover[aim+1]
 const intercepted=field!=='Gap'&&last!==6&&!(field==='Infield'&&high&&!caught)
 const guard=guards[field==='Infield'?0:1]
 const distance=last>=4?62:last*9+6
 const x=intercepted?guard.position.x:dir*distance,z=intercepted?guard.position.z:-distance*Math.sqrt(1-dir*dir)
 const arc=high?(caught?4:last===6?12:5):.18
 ball.position.set(landing+(x-landing)*u,height*(1-u)+(caught?1.3:.13)*u+4*arc*u*(1-u),-.45+(z+.45)*u)
}
if(q>1.35){if(target&&runs>=target||wickets===2||balls.length===6){state='end';popup(true)}else ready()}}
const lean=backFoot?1:-1
man.position.z+=((lean*.13)-man.position.z)*.22
man.frontLeg.rotation.x+=((backFoot?.06:.39)-man.frontLeg.rotation.x)*.22
man.backLeg.rotation.x+=((backFoot?-.39:-.06)-man.backLeg.rotation.x)*.22
man.rotation.x+=(lean*.065-man.rotation.x)*.22
man.position.y=-.027
R.render(S,C)}
restart();requestAnimationFrame(frame)
if(window.ResizeObserver){
 const layoutObserver=new ResizeObserver(()=>{
  if(state==='ready'||state==='flight')fitPitch()
 })
 for(const item of [document.querySelector('section'),document.querySelector('nav'),el('aim'),el('move'),el('msg'),el('track')])layoutObserver.observe(item)
}
