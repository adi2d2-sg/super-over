process.chdir(require("path").join(__dirname,"../dist"))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
eval(require('fs').readFileSync('game.js','utf8')+`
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
begin(1,false);exitOpening();target=40;line=0;height=.4
for(let j=0;j<2;j++){act();line=0;height=.4;resolve(1.32,true);frame(hit+500);finishReplay();finishReplay()}
check(state==='end'&&wickets===2&&balls.length===2)
check(fieldPlayers.length===11);for(let outcome of [6,4,"W"]){last=outcome;officialCut(.58);check(finger.visible===(last==="W"));if(last===6)check(umpire.arms.every(a=>a.rotation.x>3));if(last===4)check(umpire.arms[0].rotation.x>1.4);signal();check(!finger.visible)}
let stopped=0;audio={currentTime:0,createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),createOscillator:()=>({frequency:{},start(){},connect(){},stop(){stopped++}})};runs=1;opponent=2;tied=false;ending();check(endingNotes.length===12);clearEnding();check(stopped===24);muted=true;ending();check(!endingNotes.length);muted=false;runs=3;ending();check(el("confetti").innerHTML.includes("span"));tied=true;ending();check(!el("confetti").innerHTML&&endingNotes.length===3);console.log("signals, win, loss, tie and mute passed")
console.log('54 replay paths and match completion passed')
`)
