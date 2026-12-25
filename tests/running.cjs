// Calling one more run: when it is offered, what each answer does to the score, and who is out.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({selectedIndex:0,querySelector(){return element()},setPointerCapture(){},closest(){return null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(k,v){this[k]=v}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
let clock=0;global.performance={now:()=>clock}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>''
const ok=require('assert'),chance=Math.random
el('letsPlay').onclick();closeHub();gameType='bat'
const fresh=()=>{if(state==='result')finishReplay();begin(1,true);if(introStart!==null)exitOpening()}
// Hit a ball that is fielded for this many runs and is worth a call. The strength and angle are searched for.
const real=trace
function hitFor(runsWanted){
 if(state==='end'||wickets||legalBalls()>4)fresh()
 for(let n=0;n<6000;n++){
  if(state!=='ready')fresh()
  act();const shot_=real(n*.61,false,.35+n%50*.014)
  if(shot_.runs!==runsWanted){state='ready';bag.push([1,0,false]);continue}
  trace=()=>shot_;resolve(1);trace=real
  if(offer&&!offer.sure&&last===runsWanted)return
  const old=[runs,wickets];finishReplay();fresh()
 }
 ok(false,'No offer found for '+runsWanted)
}
const step=(until,each)=>{for(let q=0;q<12&&state==='result';q+=1/60){clock=hit+q*1000;frame(clock);if(each)each();if(until&&until())return true}return false}
const shown=()=>!el('runCall').hidden
const where=()=>runners.map(p=>[p.position.x,p.position.z,p.rotation.y]).flat()
for(const before of [0,1,2])for(const safe of [true,false])for(const wait of [0,.8]){
 fresh();hitFor(before)
 const had=runs,facing=striker,other=partner,third=reserve,faced=innings.length
 ok(step(shown),'The button appears');ok(/RUN/.test(el('runCall').innerHTML))
 const offered=offer,at=clock;while(wait&&replayClock((clock-hit)/1000)<offered.opened+wait*(offered.until-offered.opened)){clock+=16;frame(clock)}
 const old=where();Math.random=()=>safe?0:.9999;el('runCall').onclick({stopPropagation(){}});Math.random=chance
 ok(!shown()&&!offer);ok.equal(risk.safe,safe)
 // Nobody jumps when the call is made or after it, and the result is not given away early.
 let last_=before&&runners[0].visible?old:null,told=0
 for(let c=clock;state==='result'&&c<hit+9000;c+=1000/60){
  clock=c;frame(c);const q=replayClock((c-hit)/1000);if(q>replayLength)break
  if(runners[0].visible){const now_=where();if(last_)now_.forEach((v,i)=>ok(Math.abs(v-last_[i])<(i%3===2?.45:.4),'Jump of '+Math.abs(v-last_[i]).toFixed(2)+' at '+q.toFixed(2)));last_=now_}else last_=null
  if(!banner.hidden){told=told||q;ok(told>=throwIn,'Told too early')}
 }
 ok(told);const reached=runners[runTotal%2?1:0].position.z
 ok.equal(banner.textContent.includes('RUN OUT'),!safe);ok.deepEqual(calls,safe?[]:['W'])
 step();ok.notEqual(state,'result')
 ok.equal(runs,had+(safe?1:0));ok.equal(wickets,safe?0:1);ok.equal(innings.length,faced);ok.equal(balls.at(-1),safe?before+1:(before||'')+'W')
 const total=before+1
 if(safe)ok.deepEqual([striker,partner],total%2?[other,facing]:[facing,other])
 else{ok.equal(striker,third,'The new batter faces');ok.equal(partner,total%2?facing:other);ok.equal(innings.at(-1).out,total%2?other:facing);ok.equal(innings.at(-1).ran,before);scorecard();ok(/Run out/.test(el('figures').innerHTML))}
}
// Leaving it, or tapping elsewhere, keeps the safe runs. The next tap skips.
fresh();hitFor(1);step(shown);let had=runs;skip.onclick({stopPropagation(){}});ok(!shown()&&state==='result'&&!offer);skip.onclick({stopPropagation(){}});ok(state!=='result'&&runs===had&&wickets===0)
fresh();hitFor(1);had=runs;step();ok(state!=='result'&&runs===had&&!shown())
// Never offered on boundaries, wickets, misses, or once the target is passed.
fresh();target=1;act();trace=()=>({...real(1,false,.5),runs:1,worth:1.8,close:false});resolve(1);trace=real;ok(!offer);finishReplay()
for(const runs_ of [3,4,6,'W']){fresh();act();trace=()=>({x:5,y:20,d:runs_>3?boundary(1):20,carry:runs_==='W'?40:0,runs:runs_,worth:2,nearest:runs_>3?undefined:field[3]});resolve(1);trace=real;ok(!offer,'Offer on '+runs_);finishReplay()}
// A run out counts on a free hit.
fresh();freeHit=true;hitFor(1);freeHit=true;step(shown);Math.random=()=>.9999;takeRun();Math.random=chance;ok.equal(wickets,1);finishReplay()
// Every fielded shot worth up to two gets the button, whatever the chance, and either answer plays out cleanly.
let asked=0,sures=0
for(let n=0;n<900;n++){
 if(state==='end'||n%4===0)fresh();if(state!=='ready')fresh()
 select(chance()<.4);act();power=.6+chance()*.5;trace=(a,h,s)=>real(chance()*6.28,h,s);resolve(1+(chance()-.5)*.3);trace=real
 const due=contactMade&&[0,1,2].includes(last)&&!freeSaved
 ok.equal(!!offer,due,'Offer after '+last+' chance '+(shot&&runChance(shot)))
 if(!due||n%3===0){finishReplay();continue}
 ok(step(shown),'Button shown after '+last);asked++
 const sure=offer.sure,safe=sure||chance()<.5;sures+=sure
 for(let w=chance()*50;w>0&&offer;w--){clock+=16;frame(clock)}
 if(!offer){finishReplay();continue}
 Math.random=()=>safe?0:.9999;takeRun();Math.random=chance;ok.equal(risk.safe,safe)
 let seen=null;const end=runsDone(),diver=runners[runTotal%2?1:0]
 for(let c=clock;c<hit+9000&&state==='result';c+=1000/60){clock=c;const q=replayClock((c-hit)/1000);if(q>=replayLength)break;frame(c)
  if(!runners[0].visible){seen=null;continue}
  const now_=where();if(seen)now_.forEach((v,i)=>ok(Math.abs(v-seen[i])<(i%3===2?.45:.4),'Jump '+Math.abs(v-seen[i]).toFixed(2)));seen=now_
  // Out: short of the line when the throw arrives. Safe: home before it.
  if(q>=throwIn&&q<throwIn+.017)ok(safe?diver.position.z>-3.6:diver.position.z<-3.2,(safe?'Safe':'Out')+' at '+diver.position.z.toFixed(2)+' run '+runTotal)
 }
 finishReplay()
}
console.log(asked+' calls played out, '+sures+' certain')
// How often it comes up, and what it is worth.
const tally={0:[0,0,0],1:[0,0,0],2:[0,0,0]};let fielded=0
for(let n=0;n<3000;n++){if(state==='end'||n%5===0)fresh();if(state!=='ready')fresh();act();angle=chance()*6.28;power=.6+chance()*.5;trace=(a,h,s)=>real(chance()*6.28,h,s);resolve(1+(chance()-.5)*.2);trace=real;if([0,1,2,3].includes(last)&&contactMade){fielded++;if(offer){const t=tally[last];t[0]++;t[1]+=offer.chance;t[2]+=offer.chance>.68}}finishReplay()}
for(const k in tally)console.log('after '+k,(tally[k][0]/fielded*100).toFixed(0)+'% of fielded shots, average chance '+(tally[k][1]/tally[k][0]*100).toFixed(0)+'%, good '+(tally[k][2]/tally[k][0]*100).toFixed(0)+'%')
console.log('running ok');process.exit(0)
`)
