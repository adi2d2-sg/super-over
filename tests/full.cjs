process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({selectedIndex:0,querySelector(){return element()},setPointerCapture(){},closest(){return null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(k,v){this[k]=v}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
let clock=0;global.performance={now:()=>clock}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
const ok=require('assert')
const click=i=>hub.onclick({target:{closest:()=>({dataset:{do:i}})}})
function releaseAt(fraction){
 const bar=el('bBar')
 ok(!bar.hidden)
 ok(el('bGo').hidden)
 const center=parseFloat(bar.style['--spot']),radius=parseFloat(bar.style['--radius'])
 ok(center>=68&&center<=83&&radius>0)
 frame(clock+45)
 ok(bar.style['--beat']>0)
 const marker=S.children.find(o=>o.geometry?.type==="RingGeometry"&&o.material.color.getHex()===0xff2238&&o.visible)
 ok(marker,"Missing red ring at end of run-up frame")
 const from=marker.position.clone()
 const bottom=from.clone().project(C)
 ok(bottom.y<-.4)
 frame(clock+450)
 ok(marker.position.clone().project(C).y>bottom.y)
 clock+=2200*(center+radius*(2*fraction-1))/100
 frame(clock)
 ok(marker.visible&&marker.position.distanceTo(from)>.1)
 const projected=marker.position.clone().project(C)
 ok(projected.y>bottom.y)
 ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1)
 ok.equal(marker.material.color.getHex(),fraction>=0&&fraction<=1?0xffffff:0xff2238)
 ok.equal(bar.className,fraction>=0&&fraction<=1?'active':'')
}
const press=(y=300)=>({target:el('bGo'),isPrimary:true,pointerId:1,clientY:y,clientX:250})
el('letsPlay').onclick()
ok(!swipe&&el('bMode').selectedIndex===0)
ok(supportsTouch({navigator:{maxTouchPoints:10},matchMedia:()=>({matches:false})}))
ok(!supportsTouch({navigator:{maxTouchPoints:0},matchMedia:()=>({matches:true})}))
ok(supportsTouch({matchMedia:()=>({matches:true})}))
for(let i=0;i<5;i++){
 click(7);ok(hub.innerHTML.includes('Batting · Classic'))
 click(i+3);ok(hub.innerHTML.includes(lessons[i][0]+' · '+lessons[i][1]))
 click(0)
 if(i<2){ok.equal(gameType,'nets');ok.equal(swipe,i===1)}
 else{click(0);click(0);ok.equal(gameType,'drill');ok.equal(el('bMode').selectedIndex,[0,2,1][i-2])}
 mainMenu();ok(!swipe&&el('bMode').selectedIndex===0)
}
click(7);click(1);ok(hub.innerHTML.includes('Batting · Swipe'));click(2)
for(let i=0;i<8;i++)ok(limits(preset(i)).valid,'illegal '+i+' '+limits(preset(i)).label)
// Appeal, review and watch the tracking whenever a ball leads to the umpire.
function answerUmpire(){
 for(let n=0;n<8&&bowling&&(hub.open||!el('hawkEye').hidden)&&!/INNINGS|RESULT/.test(hub.open?hub.innerHTML:'');n++){
  if(hub.open){click(0);frame(clock+=20);continue}
  el('hawkNext').onclick();frame(clock+=20);el('hawkNext').onclick();frame(clock+=20)
 }
}
el('hawkEye').hidden=true
function bowlOver(){
 click(0);click(0);ok(bowling);frame(clock)
 captainBoard();click(0)
 for(let i=0;i<18&&bowling;i++){
  if(i)window.onpointerdown(press())
  el('bMode').selectedIndex=i%3
  frame(clock);ok(!el('bGo').hidden)
  ok(!el('bDrawer').hidden&&el('bSetup').hidden)
  el('bToggle').onclick();ok(!el('bSetup').hidden)
  el('bToggle').onclick();ok(el('bSetup').hidden)
  el('bToggle').onclick()
  window.onpointerdown(press())
  ok(el('bDrawer').hidden&&el('bSetup').hidden)
  ok.equal(el('bGuide').hidden,i%3!==2)
  releaseAt(.5)
  frame(clock)
  if(i%3===0)window.onpointerdown(press())
  if(i%3===2){
   if(i===2&&defence){
    window.onpointerup(press())
    window.onpointerdown({...press(),target:{closest:()=>null}})
   }
   window.onpointermove(press(190))
   ok.equal(el('bPrompt').textContent,'On target')
  }
  window.onpointerup(press(120))
  ok(el('bGuide').hidden)
  ok(el('bBar').hidden)
  frame(clock+300)
 ok(!S.children.some(o=>o.renderOrder===100&&o.visible))
 clock+=3000;frame(clock)
  answerUmpire()
  if(state==='result'){frame(clock+180);frame(clock+1100);finishReplay()}
 }
 ok(!bowling);ok(aiLog.filter(v=>!v.extra).length===6||aiWickets===2||opponent>=defence&&defence)
}
function batOver(){
 exitOpening()
 for(let i=0;i<6&&state==='ready';i++){shift(lane);act();resolve(1);finishReplay()}
}
for(const first of [false,true]){
 closeHub();gameType='full';startRound(1,first)
 if(first){batOver();ok(hub.open);click(0);bowlOver()}
 else{bowlOver();ok(hub.open);click(0);ok.equal(target,opponent+1);batOver()}
 ok(modal.open);console.log(first,runs,opponent,aiBalls)
 mainMenu()
}
launchMode('bowl');bowlOver();ok(hub.open)
mine={...mine,bowlers:styles.map(([name],style)=>({name,style,pace:75,control:75,movement:75}))} // Average ratings.
for(const [profile,low,high] of [[0,80,160],[3,70,130],[4,60,110],[5,60,105]]){
 innerWidth=profile%2?844:390;innerHeight=profile%2?390:844
 launchMode('practice');click(1);click(0);session.pick=profile;click(0);frame(clock)
 const grip=el('bLeather'),pace=el('bSpeed'),meter=el('bBar').style
 ok(!el('bLab').hidden);ok.equal(pace.min,low);ok.equal(pace.max,high)
 ok.equal(meter['--run-ms'],2200)
 const initial=el('bDelivery').textContent
 grip.onpointerdown(press());grip.onpointerup(press())
 const selected=el('bDelivery').textContent
 ok.notEqual(initial,selected)
 grip.onpointerdown(press());grip.onpointermove(press(100));grip.onpointerup(press(100))
 ok.equal(selected,el('bDelivery').textContent);ok.equal(meter['--run-ms'],1850)
 pace.value=high;pace.oninput();ok.equal(meter['--run-ms'],850)
 pace.value=low;pace.oninput();ok.equal(meter['--run-ms'],850)
 el('bMode').selectedIndex=2
 window.onpointerdown(press());ok(el('bLab').hidden)
 clock+=850*parseFloat(meter['--spot'])/100
 window.onpointerup(press(100));clock+=3000;frame(clock)
 ok.equal(aiLog.at(-1).speed,low);ok.equal(aiLog.at(-1).offset,0)
 ok.equal(aiLog.at(-1).variation,selected)
 window.onpointerdown(press());ok(!el('bLab').hidden);ok.equal(pace.value,low)
 mainMenu()
}
innerWidth=1200;innerHeight=800
launchMode('practice');click(1);click(0);click(0);frame(clock)
el('bMode').selectedIndex=2
for(const kind of ['quick','coalesced','second touch']){
 window.onpointerdown(press())
 window.onpointerup(press())
 window.onpointerdown({...press(),target:{closest:()=>null}})
 clock+=100
 if(kind==='coalesced')window.onpointermove({...press(),getCoalescedEvents:()=>[press(230)]})
 if(kind==='second touch'){
  window.onpointermove(press(270))
  window.onpointerdown({...press(),pointerId:2})
 }
 window.onpointerup(press(kind==='quick'?294:300))
 ok.match(el('bTip').textContent,/Early swipe registered/)
 clock+=3000;frame(clock)
 ok.equal(aiLog.at(-1).extra,'')
 ok(aiLog.at(-1).offset>0)
 ok.match(el('bDetails').textContent,/Early swipe registered/)
 window.onpointerdown(press())
}
for(const end of ['late lift','cancel','hold','reverse','delayed']){
 window.onpointerdown(press())
 const begin=clock
 clock+=2200*parseFloat(el('bBar').style['--spot'])/100
 const stamp=clock
 if(end==='delayed')clock=begin+2040
 window.onpointermove({...press(291),timeStamp:stamp})
 ok.equal(el('bPrompt').textContent,'On target')
 clock=begin+2050
 if(end==='cancel')window.onpointercancel(press())
 else if(end!=='hold')window.onpointerup(press(end==='reverse'?301:100))
 frame(clock)
 clock+=2700;frame(clock)
 ok.equal(aiLog.at(-1).offset,0,end)
 ok.equal(aiLog.at(-1).extra,'',end)
 window.onpointerdown(press())
}
for(const timing of ['early','green','late',.919,.9205,.97,null]){
 window.onpointerdown(press())
 const bar=el('bBar'),center=parseFloat(bar.style['--spot'])/100
 const fraction=({early:.25,green:center,late:center+.07})[timing]??timing
 clock+=2200*(fraction??1)
 if(timing!==null)window.onpointerup(press(130))
 clock+=3600;frame(clock)
 ok(el('bGuide').hidden)
 const result=aiLog.at(-1)
 ok.equal(result.extra,timing===null||fraction>=.92?'No-ball':'',String(timing))
 ok.equal(result.offset===0,timing==='green')
 window.onpointerdown(press())
}
mainMenu()
launchMode('practice');click(0);batOver();batOver();ok.equal(practiceBalls,12)
mainMenu();click(3);ok(hub.innerHTML.includes('Pick your team'));click(0);ok(toss.open);toss.close()
gameType='full';startRound(1,false);click(0);el('captain').selectedIndex=1;click(0)
ok.equal(session.cap,1)
function changeField(i){
 captainBoard();el('formation').selectedIndex=i;el('formation').onchange();click(0)
}
changeField(1);ok.equal(session.changes,0)
function send(fraction){
 const e=press()
 window.onpointerdown(e)
 releaseAt(fraction)
 window.onpointerdown(e)
 clock+=3000;frame(clock)
}
el('bMode').selectedIndex=0
send(-.4);ok.equal(opponent,1);ok(freeHit)
window.onpointerdown(press());window.onpointerdown(press())
clock+=2201;frame(clock);clock+=3000;frame(clock)
ok.equal(opponent,2);ok.equal(aiLog[1].extra,'No-ball')
window.onpointerdown(press())
send(1.5);ok(freeHit);ok.equal(opponent,3);ok.equal(aiLog[0].extra,'No-ball')
window.onpointerdown(press());changeField(2);ok.equal(session.changes,1)
changeField(4);ok.equal(session.changes,2)
changeField(3);ok.equal(session.preset,4);closeHub()
send(.85);ok.equal(aiLog.at(-1).offset,0);ok(!freeHit);ok(aiWickets===0||aiLog.at(-1).reason==='Run out');finishReplay()
ok.equal(aiLog.length,4);ok.equal(aiLog.filter(o=>!o.extra).length,1)
for(const control of [0,1,2]){
 el('bMode').selectedIndex=control
 window.onpointerdown(press());window.onpointerdown(press())
 clock+=2300;frame(clock);clock+=3000;frame(clock)
 ok.equal(aiLog.at(-1).extra,'No-ball');ok(freeHit)
}
mainMenu();gameType='full';round=1;runs=opponent=12;wickets=1;aiWickets=1;target=13
popup(true);ok(tied);el('reset').onclick();ok.equal(round,2);ok.equal(target,null);ok.equal(state,'ready')
exitOpening();mainMenu();launchMode('bat');ok.equal(target,opponent+1)
batOver();ok(modal.open)
mainMenu();click(1);el('pickGround').selectedIndex=3;click(0);chooseGround();ok(scenery[3].visible)
console.log('Free hit, Balanced limit, reversed tie, chase and venue passed')
console.log('full over, challenges and practice passed')
`)
