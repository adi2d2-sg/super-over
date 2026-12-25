// Teams, kits that follow the innings, line-ups, and how bowlers are rated.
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
const card=(key,i)=>hub.onclick({target:{closest:q=>q==='[data-'+key+']'?{dataset:{[key]:i}}:null}})
el('letsPlay').onclick()
ok.equal(teams.length,10);ok.equal(new Set(teams.flatMap(t=>[...t.batters,...t.bowlers].map(p=>p.name))).size,120,'No shared names')
for(const t of teams){ok.equal(t.batters.length,7);ok.equal(t.bowlers.length,5);ok(new Set(t.bowlers.map(b=>b.style)).size===5,t.name+' has five styles');ok(t.bowlers.every(b=>styles[b.style]&&b.control>50&&b.movement>50))}
// What colour a player's shirt is now.
const shirt=p=>{const found=[];p.traverse(o=>{const c=o.geometry?.attributes?.color,base=o.userData.base;if(c&&base)for(let i=0;i<c.count;i++)if(MODEL_KIT[base[i]]==='shirt'){found.push(new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex());break}});ok(found.length&&new Set(found).size===1,'One shirt colour '+found);return found[0]}
const wearing=youBat=>{
 const bat=youBat?kits.mine.shirt:kits.foe.shirt,out=youBat?kits.foe.shirt:kits.mine.shirt
 for(const p of [man,...runners])ok.equal(shirt(p),bat);for(const p of fieldPlayers)ok.equal(shirt(p),out)
}
// Every pairing is easy to tell apart, and the umpire from both.
for(const a of teams)for(const b of teams)if(a!==b){mine=a;foe=b;dressSides(true);ok(apart(kits.mine.shirt,kits.foe.shirt)>=95,a.name+' and '+b.name);ok.equal(kits.mine.shirt,a.shirt);ok(apart(kits.umpire,a.shirt)>=95&&apart(kits.umpire,kits.foe.shirt)>=95,'Umpire with '+a.name+' and '+b.name)}
// A whole match through the menus: colours swap at the break, whoever bats first.
for(const first of [true,false]){
 mainMenu();click(3);card('team',1);el('foeTeam').selectedIndex=1;click(0)
 ok(mine.name==='Australia'&&foe.name==='India',mine.name+' '+foe.name);toss.close()
 gameType='full';startRound(1,first);if(first){exitOpening();wearing(true)}else wearing(false)
 if(first){begin(1,true);exitOpening();shot=null;runs=9;interval('You',9,0,balls,()=>startBowling(10));click(0);wearing(false)}
 else{interval('AI',9,0,[],()=>begin(1,false,9));click(0);exitOpening();wearing(true)}
}
// India always open with Suryavanshi and Siddarth, for you and against you.
mine=teams[0];foe=teams[2];gameType='bat';begin(1,false);ok.equal(striker.name,'Vaibav Suryavanshi');ok.equal(striker.hand,1);ok.equal(partner.name,'Siddarth A')
foe=teams[0];for(let i=0;i<30;i++){const side=roster();ok.deepEqual(side.slice(0,2).map(p=>p.name),['Vaibav Suryavanshi','Siddarth A']);ok(new Set(side.map(p=>p.name)).size===3&&side.every((p,n)=>p.number===n))}
// Bowlers are chosen by name. The best rated is picked first, and ratings follow the batters.
mine=teams[1];foe=teams[7];launchMode('bowl');click(0);let stars=rateBowlers(mine.bowlers,squad)
ok(stars.every(n=>n>=1&&n<=5)&&stars.includes(5));ok.equal(stars[session.pick],5);ok(mine.bowlers.every(b=>hub.innerHTML.includes(b.name)))
card('bowler',4);ok.equal(session.pick,4);click(0);frame(clock);ok(session.bowler.name==='Nate Lyndon'&&session.kind===2&&session.arm===0&&bowling)
mainMenu()
const hates=k=>[0,1,2].map(()=>({hand:1,spin:k?60:95,pace:k?95:60}));stars=rateBowlers(mine.bowlers,hates(true));ok(stars[3]===5&&stars[0]<=2,'Spinners for batters weak against spin '+stars)
stars=rateBowlers(mine.bowlers,hates(false));ok(stars[0]===5&&stars[4]<=2,'Pace for batters weak against pace '+stars)
console.log('teams ok');process.exit(0)
`)
