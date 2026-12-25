// The aiming line against the ball that is bowled, which way each delivery moves, and leaving and resuming a match.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({selectedIndex:0,querySelector(){return element()},setPointerCapture(){},closest(){return null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(k,v){this[k]=v}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
let clock=0;global.performance={now:()=>clock}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>''
const ok=require('assert'),click=i=>hub.onclick({target:{closest:()=>({dataset:{do:i}})}})
const e={isPrimary:true,pointerId:1,clientX:250,clientY:300,target:el('bGo')}
const dots=c=>S.children.filter(o=>o.material?.color?.getHex()===c&&o.visible)
el('letsPlay').onclick();el('bMode').selectedIndex=0
// One average bowler of every style.
mine={...mine,bowlers:styles.map(([name],style)=>({name,style,pace:75,control:75,movement:75}))}
// Seen by the bowler, left is +x. Expected movement: -1 to his right, 1 to his left, for a right-arm bowler.
const spin={'Off break':-1,'Leg break':1,'Googly':-1,'Off cutter':-1,'Leg cutter':1,'Orthodox':1,'Wrist spin':-1}
const seen=new Set();let checks=0
for(let profile=0;profile<8;profile++)for(const hand of [1,-1]){
 launchMode('bowl');squad.forEach(p=>p.hand=hand);click(0);session.pick=profile;el('captain').selectedIndex=1;click(0);frame(clock)
 if(profile>3)ok(Math.abs(dots(0xfffce6)[11].position.x)<.15,'A spinner starts on the stumps')
 const left=[1,3,6,7].includes(profile),rhb=hand===-1
 for(let v=0;v<6;v++){
  const name=el('bDelivery').textContent,ends={}
  for(const side of ['Over','Around']){
   if(!el('bSwapName').textContent.startsWith(side))el('bSwap').onclick()
   frame(clock)
   const line=dots(0xfffce6),air=dots(0xbfe3ff);ok.equal(line.length,12);ok.equal(air.length,14)
   const drawn=[...air,...line].map(o=>o.position.clone())
   ok.equal(Math.sign(bowler.position.x),(side==='Over'?1:-1)*(left?-1:1),'Bowler is on the right side')
   window.onpointerdown(e);const goal_=parseFloat(el('bBar').style['--spot'])/100
   clock+=parseFloat(el('bBar').style['--run-ms'])*goal_;frame(clock);window.onpointerdown(e)
   // Follow the ball and measure how far it strays from the drawn line.
   const path=[];for(let i=0;i<320&&aiLog.length===0&&!hub.open;i++){clock+=12;frame(clock);if(ball.visible)path.push(ball.position.clone())}
   for(const p of drawn){const near=Math.min(...path.map(q=>q.distanceTo(p)));ok(near<.34,name+' '+side+' strays '+near.toFixed(2)+' at '+p.z.toFixed(1))}
   const drop=drawn[13],last_=drawn[25],before=drawn[12];ends[side]={turn:(last_.x-before.x)/(last_.z-before.z)-(drop.x-drawn[9].x)/(drop.z-drawn[9].z),end:last_.x,angle:drop.x-drawn[0].x}
   // Start again with the same bowler and delivery.
   launchMode('bowl');squad.forEach(p=>p.hand=hand);click(0);session.pick=profile;click(0);while(el('bDelivery').textContent!==name)el('bLeather').onclick({detail:0});frame(clock);checks++
  }
  // The same delivery breaks the same way from either side. Only the angle of approach changes.
  if(spin[name]){
   const want=spin[name]*(left&&!['Orthodox','Wrist spin'].includes(name)?-1:1)
   for(const side in ends)ok.equal(Math.sign(ends[side].turn),want,name+(left?' left-arm ':' right-arm ')+side+' turned '+ends[side].turn)
   ok(Math.abs(ends.Over.turn-ends.Around.turn)<.03)
  }
  ok(ends.Over.angle*ends.Around.angle<0,'Approach angle flips with the side')
  // Swing is named for the batter: in comes in, out goes away.
  if(name==='Inswing'||name==='Outswing')for(const side in ends)seen.add(name+(rhb?'R':'L')+(left?'l':'r')+Math.sign(ends[side].turn))
  el('bLeather').onclick({detail:0});frame(clock)
 }
}
console.log(checks+' deliveries match their aiming lines')
// Looking at the batters from the bowler screen, then the main menu and back.
launchMode('bowl');const who=squad.map(p=>p.name).join();ok(hub.innerHTML.includes(foe.name+' batters'))
click(0);ok(hub.innerHTML.includes('Choose your bowler'));session.pick=5;click(1)
ok(hub.innerHTML.includes(foe.name+' batters')&&squad.map(p=>p.name).join()===who);click(0);ok(/data-bowler=.5. aria-pressed=.true/.test(hub.innerHTML),'Choice kept')
const need=defence;click(2);ok(hub.innerHTML.includes('Resume match'));click(8);ok(hub.innerHTML.includes('Choose your bowler')&&defence===need&&squad.map(p=>p.name).join()===who)
session.pick=0;click(0);frame(clock);ok(bowling)
// Out and back in the middle of the innings.
opponent=3;const now_=bowling;el('bMenu').onclick();ok(hub.innerHTML.includes('Match paused'));click(1);ok(hub.innerHTML.includes('Resume match')&&bowling===now_)
click(1);click(1);ok(hub.innerHTML.includes('Resume match'),'Still there after another screen');clock+=60000;click(8);ok(!hub.open&&bowling===now_&&opponent===3&&document.body.className==='bowling')
frame(clock);window.onpointerdown(e);ok(el('bGo').hidden,'Plays on')
// Batting: a ball in the air picks up where it was.
mainMenu();ok(!hub.innerHTML.includes('Resume match'));launchMode('bat');exitOpening();act();clock+=1000;frame(clock);const flew=clock-start
el('help').onclick();clock+=30000;el('home').onclick();ok(hub.innerHTML.includes('Resume match'));clock+=30000;click(8);ok.equal(clock-start,flew);ok.equal(state,'flight')
// Another match replaces it.
el('help').onclick();el('home').onclick();click(5);ok(held,'Kept until a team is chosen');click(0);ok(held===null&&gameType==='bowl'&&hub.innerHTML.includes(foe.name+' batters'));mainMenu();ok(!hub.innerHTML.includes('Resume match'))
console.log('aim and menus ok',[...seen].sort().join(' '));process.exit(0)
`)
