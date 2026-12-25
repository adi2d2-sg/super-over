process.chdir(require("path").join(__dirname,"../dist"))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
function check(v){if(!v)throw Error(state+' '+last)}
el("letsPlay").onclick()
closeHub();gameType="legacy"
begin(1,false)
check(introStart!==null);frame(introStart+1200);frame(introStart+3500);frame(introStart+4100);check(introStart===null);let testPlan=plan,testTarget=target;el("tv").onclick();check(!broadcast&&plan===testPlan&&target===testTarget);el("tv").onclick();check(broadcast);exitOpening()
for(let w of [390,844,1440])for(let result of [0,1,2,3,4,6,'caught','bowled','miss'])for(let tap of [true,false]){
 innerWidth=w;innerHeight=w===390?760:390;resize();begin(1,false);exitOpening();target=40;act()
 state='result';hit=performance.now();caught=result==='caught';contactMade=typeof result==='number'||caught;last=caught||result==='bowled'?'W':result==='miss'?0:result;angle=1.23
 high=caught||result===6;const d=result>=4?boundary(angle):12
 shot=contactMade?{d,x:Math.sin(angle)*d,y:Math.cos(angle)*d,carry:high?60:0,nearest:result>=4?null:field[2]}:null
 balls.push(last);beginReplay()
 for(let t=0;t<.99;t+=.04){
 frame(hit+t*1000*replayLength);replayCam.updateMatrixWorld()
 check(Number.isFinite(ball.position.clone().project(replayCam).x))
 }
 check(!banner.hidden)
 if(tap)skip.onclick({stopPropagation(){}});else {if(last>=4||last==="W"){frame(hit+replayLength*1000+300);check(slowCut)}frame(hit+6100)}
 check(state==='ready'&&balls.length===1&&man.visible&&skip.hidden&&wickets3D.every(o=>o.rotation.x===0))
}
// Batters turn, touch down and stop without a jump, and stand still once the last run is done.
for(const close of [false,true])for(const want of [1,2,3]){
 begin(1,false);exitOpening();runners[0].position.x=.43
 for(let n=0;n<9000;n++){
  angle=n*.37;shot=trace(angle,false,.4+n%60*.012);if(shot.runs!==want||shot.close!==close)continue
  last=want;caught=false;contactMade=true;stroke=null;state='result';hit=0;beginReplay()
  if(tight===close)break
  finishReplay()
 }
 check(tight===close);const diver=runners[want%2?1:0];let old,lowest=0
 for(let q=0;q<replayLength;q+=1/60){
  playReplay(q)
  const v=runners.map(p=>[p.position.z,p.rotation.y,p.arms[0].rotation.x,p.arms[1].rotation.x,p.frontLeg.rotation.x,p.backLeg.rotation.x,p.lean]).flat()
  if(old)v.forEach((n,i)=>{const step=Math.abs(n-old[i]);check(step<.4);if(q>runsDone()+.45)check(step<.002)})
  old=v;lowest=Math.min(lowest,diver.rotation.x)
  // The bat is over the line before the throw arrives.
  if(close&&q>=throwIn&&q<throwIn+.017)check(diver.position.z>-3.3)
 }
 check(close===lowest<-1.4)
 check(replayLength>runsDone()+.5&&runners[0].position.x===-.72)
 const far=want%2===1;check(runners[0].position.z<-10===far&&runners[1].position.z<-10!==far)
 finishReplay();state='ready'
}
// Fielders run at human speed and never jump between frames, whatever is hit.
let fastest=0,worst=0
for(let n=0;n<400;n++){
 begin(1,false);exitOpening();high=n%2===0;angle=n*.37;shot=trace(angle,high,.4+n%7*.11);last=shot.runs;caught=last==='W';contactMade=true;stroke=null;state='result';hit=0;beginReplay()
 const before=new Map()
 for(let q=0;q<replayLength;q+=1/60){playReplay(q);for(const p of fieldPlayers){
  const old=before.get(p);if(old){const speed=Math.hypot(p.position.x-old[0],p.position.z-old[1])*60,turn=Math.abs(Math.atan2(Math.sin(p.rotation.y-old[2]),Math.cos(p.rotation.y-old[2])));fastest=Math.max(fastest,speed);worst=Math.max(worst,turn)}
  before.set(p,[p.position.x,p.position.z,p.rotation.y]);check(Number.isFinite(p.position.x+p.rotation.y))
 }}
 finishReplay();state='ready'
}
console.log('fastest fielder',fastest.toFixed(1),'m/s, sharpest turn',worst.toFixed(2),'rad a frame');check(fastest<9.5&&worst<.45)
begin(1,false);exitOpening();target=40;line=0;height=.4
for(let j=0;j<2;j++){act();line=0;height=.4;resolve(1.32,true);frame(hit+500);finishReplay();finishReplay()}
check(state==='end'&&wickets===2&&balls.length===2)
check(fieldPlayers.length===11);for(let outcome of [6,4,"W"]){last=outcome;officialCut(.58);check(finger.visible===(last==="W"));if(last===6)check(umpire.arms.every(a=>a.rotation.x>3));if(last===4)check(umpire.arms[0].rotation.x>1.4);signal();check(!finger.visible)}
let stopped=0;audio={currentTime:0,createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),createOscillator:()=>({frequency:{},start(){},connect(){},stop(){stopped++}})};runs=1;opponent=2;tied=false;ending();check(endingNotes.length===12);clearEnding();check(stopped===24);muted=true;ending();check(!endingNotes.length);muted=false;runs=3;ending();check(el("confetti").innerHTML.includes("span"));tied=true;ending();check(!el("confetti").innerHTML&&endingNotes.length===3);console.log("signals, win, loss, tie and mute passed")
console.log('54 replay paths and match completion passed')
`)
