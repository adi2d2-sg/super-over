process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={navigator:{maxTouchPoints:5}};global.requestAnimationFrame=()=>{}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
function check(v){if(!v)throw Error(state+' '+last)}
check(swipe&&el('bMode').selectedIndex===2)
el("letsPlay").onclick()
closeHub();gameType="legacy"
begin(1,false)
exitOpening()
const played=[]
const param=()=>({setTargetAtTime(v){this.value=v},linearRampToValueAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}})
const node=()=>({gain:param(),playbackRate:param(),frequency:param(),Q:param(),connect(){},start(){if(this.buffer?.name)played.push(this.buffer.name)},stop(){}})
audio={currentTime:0,sampleRate:44100,createBufferSource:node,createGain:node,createBiquadFilter:node,createBuffer:()=>({getChannelData:()=>new Float32Array(200)})}
for(const k in levels)channels[k]=node()
for(const f of require('fs').readdirSync('audio').filter(n=>n.endsWith('.mp3'))){const name=f.split('.')[0];clips[name]={name}}
for(const silenced of [false,true]){
 muted=silenced
 for(const surface of [action,pitchInput]){
  shift(lane);act()
  const e={pointerId:2,isPrimary:true,clientX:200,clientY:180}
  surface.onpointerdown(e)
  surface.onpointermove({...e,clientX:250})
  check(!trail.hidden&&gesture.speed>0)
  start=performance.now()-approachMs-duration
  surface.onpointerup({...e,clientX:270})
  check(state==='result'&&aim===1&&trail.hidden)
  finishReplay()
  if(state==='end'){begin(1,false);exitOpening()}
 }
}
console.log('passed')
`)
