// Wides, no-balls, free hits and the umpire's signals, in both innings.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({selectedIndex:0,querySelector(){return element()},setPointerCapture(){},closest(){return null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(k,v){this[k]=v}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
let clock=0;global.performance={now:()=>clock}
eval(require('fs').readFileSync('game.js','utf8')+`
const ok=require('assert'),click=i=>hub.onclick({target:{closest:()=>({dataset:{do:i}})}})
// How often the computer's bowler strays.
const seen={Wd:0,Nb:0,'':0};for(let i=0;i<40000;i++)seen[aiExtra()]++
ok(Math.abs(seen.Wd/400-WIDES)<.6&&Math.abs(seen.Nb/400-NO_BALLS)<.6,JSON.stringify(seen))
for(const side of [1,-1]){
 ok(isWide(.95*side,side)&&!isWide(.85*side,side));ok(isWide(-.65*side,side)&&!isWide(-.55*side,side))
}
el('letsPlay').onclick();closeHub();gameType='bat'
let next='';aiExtra=()=>next
const face=(extra,play)=>{next=extra;if(state==='end')begin(1,false);if(introStart!==null)exitOpening();next=extra;ready();shift(Math.max(-2,Math.min(2,lane)));act();play();const before=[...calls];
 for(let q=0;q<9&&state==='result';q+=.05)frame(hit+q*1000)
 return before}
const leave=()=>resolve(1.32,true),middle=(runs)=>{const t=trace;trace=(a)=>({x:5,y:12,d:runs>=4?boundary(a):13,carry:runs===6?70:runs==='W'?40:0,runs,nearest:runs>=4?undefined:field[3]});resolve(1);trace=t}
function fresh(){next='';begin(1,false);exitOpening();target=500}
// A wide left alone: one run, no ball used, nothing against the batter.
fresh()
for(let i=0;i<30;i++){
 const had=runs,left=legalBalls(),faced=innings.length
 const called=face('Wd',()=>{ok(isWide(landing,rigSide()),'Wide lands past the line');ok(Number.isFinite(windowSize)&&!/undefined/.test(plan),plan);leave()})
 ok.deepEqual(called,['Wd']);ok.equal(runs,had+1);ok.equal(legalBalls(),left);ok.equal(innings.length,faced);ok.equal(balls.at(-1),'Wd');ok(state==='ready'&&wickets===0)
}
ok.equal(el('left').textContent,6);ok(!/undefined|NaN/.test(el('dots').innerHTML))
// Reached and hit, it is an ordinary ball.
fresh();{const called=face('Wd',()=>middle(4));ok.deepEqual(called,[4]);ok.equal(runs,4);ok.equal(legalBalls(),1)}
// A no-ball adds one to whatever is hit, and the next ball is free.
fresh();{const called=face('Nb',()=>middle(4));ok.deepEqual(called,['Nb',4,'FH']);ok.equal(runs,5);ok.equal(balls[0],'Nb+4');ok.equal(offBat(balls[0]),4);ok(freeHit);ok.equal(legalBalls(),0);ok(action.textContent==='FREE HIT')}
// The free hit survives a wide, then protects him from being bowled.
face('Wd',leave);ok(freeHit);ok.equal(runs,6)
face('',()=>{line=0;height=.4;leave()});ok.equal(wickets,0);ok(!freeHit);ok.equal(balls.at(-1),0);ok.equal(legalBalls(),1)
face('',()=>{line=0;height=.4;leave()});ok.equal(wickets,1,'Only the free hit is protected')
// Caught or bowled off the no-ball itself.
fresh();face('Nb',()=>{high=true;middle('W')});ok.equal(wickets,0);ok.equal(balls[0],'Nb+1');ok.equal(runs,2)
fresh();face('Nb',()=>{line=0;height=.4;leave()});ok.equal(wickets,0);ok.equal(balls[0],'Nb');ok.equal(runs,1)
// A wide can win the match.
fresh();target=1;face('Wd',leave);ok.equal(state,'end')
// Whole innings with everything left to chance.
aiExtra=()=>{const roll=Math.random()*100;return roll<25?'Wd':roll<40?'Nb':''}
for(let n=0;n<60;n++){
 begin(1,n%2===0);exitOpening();high=n%3===0
 for(let i=0;i<60&&state==='ready';i++){shift(lane);act();resolve(Math.random()<.4?1.32:1,Math.random()<.4);for(let q=0;q<11&&state==='result';q+=.4)frame(hit+q*1000)}
 ok.equal(state,'end');ok(legalBalls()===6||wickets===2||target&&runs>=target);ok(Number.isInteger(runs))
}
aiExtra=()=>''
// Every signal moves the arms as it should.
const at=(call,t=.9)=>{signal(t,call);return umpire.arms.map(a=>[a.rotation.x,a.rotation.z])}
ok(at('Wd').every(([x,z])=>Math.abs(z)>1.5&&x<.05));{const [l,r]=at('Nb');ok(Math.abs(l[1])>1.5&&Math.abs(r[1])<.2)}
ok(finger.visible===false);ok(at('FH')[0][0]>2.8&&finger.visible);ok(Math.abs(at('FH',.6)[0][1]-at('FH',.95)[0][1])>.2,'Free hit circles')
signal();ok(!finger.visible)
// Bowling: extras add one, are bowled again, and the umpire signals.
mainMenu();launchMode('bowl');for(let i=0;i<4&&hub.open;i++)click(0);ok(bowling);frame(clock)
defence=99 // Room to concede without losing.
const calling=[],cut=officialCut;officialCut=(t,call)=>{calling.push(call);cut(t,call)}
const e={isPrimary:true,pointerId:1,clientX:250,clientY:300,target:el('bGo')};el('bMode').selectedIndex=0
window.onpointerdown(e);clock+=2300;frame(clock);clock+=3000;frame(clock)
ok.equal(aiLog[0].extra,'No-ball');ok.equal(opponent,1);ok(freeHit)
for(let i=0;i<60;i++){clock+=50;frame(clock)}
ok.deepEqual([...new Set(calling)],['Nb','FH']);ok(!finger.visible)
// Pressing NEXT during a signal goes straight on.
calling.length=0;window.onpointerdown(e);frame(clock);ok.equal(calling.length,0)
console.log('extras ok');process.exit(0)
`)
