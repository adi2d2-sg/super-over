// Leg before wicket: what the tracker reads, how often the umpire is right, and how reviews are spent.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({selectedIndex:0,querySelector(){return element()},setPointerCapture(){},closest(){return null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(k,v){this[k]=v}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
let clock=1000;performance.now=()=>clock
const waiting=[];global.setTimeout=(f,ms)=>{waiting.push(f);return waiting.length};global.clearTimeout=()=>{}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
const ok=require('assert'),click=i=>hub.onclick({target:{closest:()=>({dataset:{do:i}})}}),random=Math.random
muted=true
const from=new T.Vector3(.7,2.1,-20)
const bowled=(depth,lateral,end,h,more={})=>({depth,lateral,end,h,bend:0,launch:from,extra:'',speed:135,hit:Math.abs(end)<.19&&h<.84,...more})
const pad=(more={})=>({z:-.4,edge:false,noShot:false,...more})
const read=(o,p=pad(),side=1)=>{const t=trackBall(o,side,p);return [t.edge[0],t.pitching[0],t.impact[0],t.wickets[0],t.verdict]}

// One situation of each kind. The off side is +x for a right-hander.
ok.deepEqual(read(bowled(6,0,0,.6)),['No bat','In line','In line','Hitting','out'])
ok.equal(read(bowled(6,0,0,.6),pad({edge:true}))[4],'not','A bat first is never out')
ok.deepEqual(read(bowled(6,-.4,0,.6)).slice(1),['Outside leg','In line','Hitting','not'])
ok.equal(read(bowled(6,.4,.0,.6))[1],'Outside off');ok.equal(read(bowled(6,.4,0,.6))[4],'out','Outside off can still be out')
const wide=bowled(3,.62,.1,.6),stretch=more=>pad({z:-.7,...more})
ok.equal(read(wide,stretch())[2],'Outside off');ok.equal(read(wide,stretch())[4],'not')
ok.equal(read(wide,stretch({noShot:true}))[2],'Outside off, no shot');ok.equal(read(wide,stretch({noShot:true}))[4],'out','No shot removes the outside-off protection')
ok.deepEqual(read(bowled(6,.15,.16,.6)).slice(3),["Umpire's call",'call'])
ok.equal(read(bowled(6,0,0,.8))[3],"Umpire's call");ok.equal(read(bowled(6,0,0,.95))[3],'Missing, over the top')
ok.equal(read(bowled(6,0,.3,.6))[3],'Missing off stump');ok.equal(read(bowled(6,0,-.3,.6))[3],'Missing leg stump')
ok.equal(read(bowled(.5,0,0,.1))[1],'Full, no bounce')
// A left-hander is the mirror image.
ok.equal(read(bowled(6,.4,0,.6),pad(),-1)[1],'Outside leg');ok.equal(read(bowled(6,0,.3,.6),pad(),-1)[3],'Missing leg stump')

// The tracked path is the path that was bowled.
const o=bowled(6,.1,.05,.6);ok(ballAt(o,0).distanceTo(from)<1e-6);ok(Math.abs(ballAt(o,1).x-.05)<1e-6&&Math.abs(ballAt(o,1).z-.65)<1e-6)

// The umpire: below 90 right, 90 and over wrong.
const rolled=(verdict,roll)=>{Math.random=()=>roll/100;const v=umpireCall({track:{verdict}});Math.random=random;return v}
ok(rolled('out',0)&&rolled('out',89.9)&&!rolled('out',90)&&!rolled('out',99))
ok(!rolled('not',0)&&!rolled('not',89.9)&&rolled('not',90)&&rolled('not',99))
ok(rolled('call',10)&&!rolled('call',80))
for(const verdict of ['out','not']){
 let right=0;for(let i=0;i<20000;i++)if(umpireCall({track:{verdict}})===(verdict==='out'))right++
 ok(Math.abs(right/20000-.9)<.01,'Umpire right '+right/200+'%')
}

// Every situation turns up when pads are struck at random.
const seen={}
striker=batter('A',0,false);partner=batter('B',1);reserve=batter('C',2)
for(let i=0;i<20000;i++){
 const l=(random()-.5)*.9,p=padStrike(bowled(random()*9,l,l+(random()-.5)*.4,.2+random()*.7),1)
 if(!p)continue
 for(const v of [p.track.edge,p.track.pitching,p.track.impact,p.track.wickets])seen[v[0]]=(seen[v[0]]||0)+1
 seen[p.track.verdict]=(seen[p.track.verdict]||0)+1;seen.strikes=(seen.strikes||0)+1
}
for(const k of ['Bat first','No bat','Outside leg','Outside off','In line','Outside off, no shot',"Umpire's call",'Hitting','Missing off stump','Missing leg stump','Missing, over the top','out','call','not'])ok(seen[k]>50,k+' never happens')
console.log(JSON.stringify(seen))

// Play one appeal through the real bowling screen.
function appeal(o,p,umpire,keep){
 mainMenu();launchMode('bowl');for(let i=0;i<4&&hub.open;i++)click(0);ok(bowling);frame(clock)
 const real=[aiResponse,umpireCall,batterReviews]
 aiResponse=(shot)=>{Object.assign(shot,o);p.track=trackBall(shot,rigSide(),p);angle=0;high=false;return {result:'W',path:null,reason:'LBW',pad:p}}
 umpireCall=()=>umpire;batterReviews=()=>keep
 const e={isPrimary:true,pointerId:1,clientX:250,clientY:300,target:el('bGo')}
 el('bMode').selectedIndex=0
 window.onpointerdown(e);frame(clock)
 clock+=parseFloat(el('bBar').style['--run-ms'])*parseFloat(el('bBar').style['--spot'])/100;frame(clock)
 window.onpointerdown(e);clock+=300;frame(clock);clock+=3000;frame(clock)
 ok(hub.open,'Appeal offered');click(0)
 return ()=>{[aiResponse,umpireCall,batterReviews]=real}
}
const watch=()=>{frame(clock);for(let i=0;i<8;i++){clock+=1000;frame(clock)}ok(/OUT/.test(el('hawkResult').textContent),'No decision shown');const text=el('hawkResult').textContent;el('hawkNext').onclick();return text}
el('letsPlay').onclick()
let restore=appeal(bowled(6,0,0,.6),pad(),false,false)
ok(hub.innerHTML.includes('Not out')&&hub.innerHTML.includes('Review'));click(0)
ok.equal(watch(),'OUT · Decision overturned');ok.equal(aiWickets,1);ok.equal(aiLog.at(-1).reason,'LBW');restore()
restore=appeal(bowled(6,0,0,.95),pad(),false,false);click(0)
ok.equal(watch(),'NOT OUT · Decision stands');ok.equal(aiWickets,0);ok.equal(aiLog.at(-1).result,0);restore()
restore=appeal(bowled(6,0,0,.8),pad(),false,false);click(0)
ok.equal(watch(),"NOT OUT · Umpire's call");ok.equal(aiWickets,0);restore()
restore=appeal(bowled(6,0,0,.8),pad(),true,true);ok(hub.innerHTML.includes('wants a review'));click(0)
ok.equal(watch(),"OUT · Umpire's call");ok.equal(aiWickets,1);restore()
restore=appeal(bowled(6,0,0,.6),pad({edge:true}),true,true);click(0)
ok.equal(watch(),'NOT OUT · Decision overturned');ok.equal(aiWickets,0);restore()
restore=appeal(bowled(6,0,0,.6),pad(),true,false);click(0);ok.equal(aiWickets,1,'Given and not reviewed');restore()
ok(umpire.visible&&fieldPlayers.every(p=>p.visible),'Players return after the tracker')

// The bowling side changes with one tap.
mainMenu();launchMode('bowl');for(let i=0;i<4&&hub.open;i++)click(0);ok(bowling);frame(clock)
const before=bowler.position.x;el('bSwap').onclick();frame(clock)
ok(Math.sign(bowler.position.x)!==Math.sign(before),'Bowler changes side');ok.equal(el('bSwapName').textContent,'Around the wicket')
el('bSwap').onclick();ok.equal(el('bSwapName').textContent,'Over the wicket')
console.log('lbw ok');process.exit(0)
`)
