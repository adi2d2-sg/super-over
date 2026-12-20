process.chdir(require('path').join(__dirname,'../dist'))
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
exitOpening()
const played=[]
const param=()=>({setTargetAtTime(v){this.value=v},linearRampToValueAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}})
const node=()=>({gain:param(),playbackRate:param(),frequency:param(),Q:param(),connect(){},start(){if(this.buffer?.name)played.push(this.buffer.name)},stop(){}})
audio={currentTime:0,sampleRate:44100,createBufferSource:node,createGain:node,createBiquadFilter:node,createBuffer:()=>({getChannelData:()=>new Float32Array(200)})}
for(const k in levels)channels[k]=node()
for(const f of require('fs').readdirSync('audio').filter(n=>n.endsWith('.mp3'))){const name=f.split('.')[0];clips[name]={name}}
const pans=[]
audio.createStereoPanner=()=>{const p={value:0};pans.push(p);return {pan:p,connect(){}}}
audio.createOscillator=node
muted=false
last=1;contactMade=true;aim=-1
fieldAudio(.15,.12,true);fieldAudio(.16,.13,true)
fieldAudio(.9,.75,true);fieldAudio(.92,.77,true)
check(played.join(',')==='step1,step3,glove'&&pans.at(-1).value<0)
slowCut=true;fieldAudio(.1,.1,true);check(played.length===3)
el('musicVolume').value=31;el('musicVolume').oninput()
check(channels.music.gain.value===.31&&channels.match.gain.value===.9)
tied=false;runs=10;opponent=8
ending();check(endingNotes.length===11)
const confetti=el('confetti').innerHTML
el('stopTune').onclick();check(!endingNotes.length&&el('confetti').innerHTML===confetti)
tied=true;ending();check(endingNotes.length===3)
tied=false;runs=6;ending();check(endingNotes.length===12)
muted=true;ending();check(!endingNotes.length)
muted=false
check(!speak('unsupported'))
let spoken=[],cancelled=0
window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
window.speechSynthesis={getVoices:()=>[{lang:'en-US'},{lang:'en-GB'},{lang:'en-IN'}],speak:u=>spoken.push(u),cancel:()=>cancelled++}
el('voicePreview').onclick()
check(spoken[0].lang==='en-IN')
callPlay(6);check(spoken.at(-1).text.includes('six')&&cancelled===1)
callPlay('Caught behind');check(spoken.at(-1).text.includes('keeper'))
el('voiceToggle').onclick();callPlay(4);check(spoken.length===3&&cancelled===3)
el('voiceToggle').onclick();muted=true;callPlay('Wide');check(spoken.length===3)
muted=false;window.speechSynthesis.getVoices=()=>[{lang:'en-GB'}]
callPlay('No-ball');check(spoken.at(-1).lang==='en-GB'&&spoken.at(-1).text.includes('Free hit'))
console.log('Music, field audio, voice selection, commentary and mute passed')
`)
