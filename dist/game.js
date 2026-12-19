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
let ads=[label('ONE OVER','#13274a','#fff',9,1.25),label('SIX!','#d5ff35','#122648',9,1.25,96)]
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
function player(x,z,c,bat=false){
let p=group(S,x,0,z)
box(p,0x36632b,.28,.028,.16,.65,.008,.33,orb).material.transparent=true;p.children[0].material.opacity=.4
for(let a of [-1,1]){
box(p,c,a*.165,.53,0,.23,.85,.25).rotation.z=a*.09
box(p,white,a*.21,.09,-.055,.25,.15,.4)
if(bat)box(p,white,a*.21,.38,-.12,.25,.53,.13)
}
box(p,c,0,1.18,0,.58,.68,.34);box(p,navy,0,.9,0,.59,.07,.35)
box(p,skin,0,1.72,0,.205,.24,.205,orb);box(p,bat?navy:c,0,1.84,0,.235,.205,.24,orb);box(p,bat?navy:c,0,1.82,-.18,.44,.045,.36)
if(bat){let num=label('07','#075bcf','white',1.6,.32,110);num.geometry=new T.PlaneGeometry(.55,.35);num.material.map.repeat.x=.34;num.material.map.offset.x=.33;p.add(num);num.position.set(0,1.24,.173)}
let arms=[]
for(let a of [-1,1]){let u=group(p,a*.35,1.43,0);arms.push(u);box(u,c,0,-.1,0,.19,.29,.28);box(u,skin,0,-.36,0,.16,.32,.16);box(u,bat?white:skin,0,-.55,0,.105,.12,.12,orb);u.rotation.x=bat?.67:.14}
p.arms=arms;return p}
let man=player(-.55,0,blue,true),bowler=player(1.25,-21,yellow);bowler.rotation.y=Math.PI
for(let x of [-1,1])for(let [a,b] of [[4,4],[7,-9],[13,-17],[23,-9]])player(x*a,b,yellow).rotation.y=Math.PI
player(.24,3.5,yellow)
let bat=group(man,.44,1.04,-.34)
box(bat,navy,0,0,0,.055,.45,.055);box(bat,0xf5ca86,0,-.57,0,.184,.76,.09);box(bat,0xfc5120,0,-.45,.048,.17,.26,.01)
man.arms[0].rotation.z=1.1;man.arms[1].rotation.z=.18
let ball=box(S,0xe01330,0,0,0,.105,.105,.105,orb);ball.visible=false
function resize(){R.setSize(innerWidth,innerHeight);R.setPixelRatio(Math.min(devicePixelRatio,1.6));C.aspect=innerWidth/innerHeight;C.fov=C.aspect<.72?17:14;C.position.set(0,4.6,-40);C.lookAt(0,innerWidth<=820?.45:-.35,0);C.updateProjectionMatrix()}
onresize=resize;resize()
const el=id=>document.getElementById(id),action=el('action'),modal=el('modal'),track=el('track')
let runs,wickets,balls,state,start,duration,high=false,audio,muted=false,paused,hit,last,dir,contact
let aim=0,spot=.65,windowSize,pace
const directions=Array.from(el('aim').children)
function choose(d){
 if(state!=='ready'&&state!=='flight')return
 aim=d
 directions.forEach((b,i)=>{b.className=i===d+1?'on':'';b.setAttribute('aria-pressed',i===d+1)})
}
directions.forEach((b,i)=>b.onclick=()=>choose(i-1))
function delivery(){
 let next
 do next=.44+Math.random()*.39
 while(Math.abs(next-spot)<.095)
 spot=next
 duration=810+Math.random()*415
 windowSize=(high?.046:.067)*(1-.18*Math.random())
 pace=spot/duration
 track.style.setProperty('--spot',spot*100+'%')
 track.style.setProperty('--radius',windowSize*spot*100+'%')
}
function tone(f,t=.1){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t);o.start();o.stop(audio.currentTime+t)}
el('sound').onclick=()=>{muted=!muted;el('wave').style.display=muted?'none':''}
function select(h){if(state!=='ready')return;high=h;el('ground').className=h?'':'on';el('loft').className=h?'on':''}
el('ground').onclick=()=>select(false);el('loft').onclick=()=>select(true)
function board(){el('score').textContent=runs+'/'+wickets;el('left').textContent=6-balls.length;el('dots').innerHTML=Array.from({length:6},(_,i)=>'<i style="color:'+(balls[i]==='W'?'#ff8181':'#dbff48')+'">'+(balls[i]??'·')+'</i>').join('')}
function ui(a,m,h){action.textContent=a;el('msg').textContent=m;el('hint').textContent=h;el('aim').hidden=state==='result';track.hidden=state!=='flight';document.querySelector('nav').hidden=state!=='ready';action.disabled=state==='result'}
function ready(){state='ready';ball.visible=false;board();ui(balls.length?'NEXT BALL':'PLAY BALL','Chase '+(12-runs)+' run'+(runs===11?'':'s')+' in '+(6-balls.length)+(balls.length===5?' ball':' balls'),'Tap or press Space to start')}
function restart(){modal.close();runs=wickets=0;balls=[];ready();select(false);choose(0)}
function popup(end){paused=performance.now();el('title').textContent=end?(runs>=12?'You win!':runs===11?'Match tied':'Chase lost'):'How to bat';el('info').textContent=end?runs+' runs for '+wickets+' wickets in '+balls.length+' balls. Target 12.':'Score 12 in six balls. Choose Grounded for safer shots up to four runs, or Lofted for a chance at six. Aim with Left, Straight or Right (A/S/D or arrow keys). The green zone and delivery speed change every ball. Tap Swing or press Space when the marker reaches green. A miss or a mistimed loft can cost a wicket. A new batter comes in after each wicket.';el('resume').hidden=end;el('reset').textContent=end?'Play again':'Restart';modal.showModal()}
el('help').onclick=()=>popup(false);el('reset').onclick=restart
function resumeGame(){if(state==='end')return restart();start+=performance.now()-paused;modal.close()}
el('resume').onclick=resumeGame;modal.oncancel=e=>{e.preventDefault();resumeGame()}
function resolve(t){let err=Math.abs(t-1),perfect=err<=windowSize
last=perfect?(high?6:4):err<.125?2:err<.21?(high?'W':1):'W'
if(last==='W')wickets++;else runs+=last
balls.push(last);board();state='result';hit=performance.now();dir=-aim*.85;contact=t
tone(last==='W'?125:540,.18);ui(last==='W'?'WICKET':last===6?'SIX!':last===4?'FOUR!':'+'+last+' RUN'+(last===1?'':'S'),perfect?'Perfect timing':t<1?'Early swing':t>1.29?'Missed it':'Late swing',runs>=12?'Target reached':(12-runs)+' needed from '+(6-balls.length))}
function act(){if(modal.open)return
if(!audio&&window.AudioContext)audio=new AudioContext()
if(state==='ready'){state='flight';start=performance.now();delivery();el('pin').style.left='0';ui('SWING',high?'Lofted shot':'Grounded shot','Swing in the green zone • Tap or Space');tone(320)}
else if(state==='flight')resolve(Math.min(1.32,(performance.now()-start-550)/duration))}
action.onclick=act;R.domElement.onclick=act
onkeydown=e=>{
const keys={KeyA:-1,KeyS:0,KeyD:1,ArrowLeft:-1,ArrowUp:0,ArrowDown:0,ArrowRight:1}
if(!modal.open&&e.code in keys){e.preventDefault();choose(keys[e.code]);return}
if(e.code==='Space'&&!modal.open){e.preventDefault();if(!e.repeat)act()}}
function frame(now){requestAnimationFrame(frame);if(modal.open)return
let live=state==='flight',q=state==='result'?(now-hit)/1000:0,t=live?(now-start-550)/duration:-1
bowler.position.z=live?-20+Math.min(0,t*10):-22
bowler.arms[1].rotation.x=live?Math.max(0,3.14-Math.abs(t)*8):.2
man.rotation.y=state==='result'?aim*.62*Math.min(1,q*5):aim*.14;bat.rotation.z=.62+Math.sin(now*.003)*.05;bat.rotation.x=.1
if(live){
el('pin').style.left=Math.max(0,Math.min(99,t*duration*pace*100))+'%'
ball.visible=t>=0
ball.position.set(1.06*(1-t),t<.75?2.1-2*t-.88*t*t:.105+3*(t-.75)-2*(t-.75)**2,-20+19.55*t)
if(t>=Math.min(1.31,1/spot))resolve(1.31)}
if(state==='result'){
bat.rotation.x=.1+Math.min(1,q*4)*(high?2.9:2.3);bat.rotation.z=.62-Math.min(1,q*5)*1.3
ball.visible=true
if(last==='W')ball.position.set(0,.48,.1+q*4)
else ball.position.set(dir*q*(last*5+9),.7+(high?13*q-7*q*q:Math.abs(Math.sin(q*12))*.42-q*.4),-.5-q*(last*5+9)*Math.sqrt(1-dir*dir))
if(q>1.35){if(runs>=12||balls.length===6){state='end';popup(true)}else ready()}}
R.render(S,C)}
restart();requestAnimationFrame(frame)
