// The skinned striker: grips the bat, keeps both feet down and stays mirrored for either hand.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=global.THREE=require(process.cwd()+'/three.min.js')
require(process.cwd()+'/three-addons.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}

global.self=global
const read=f=>{const b=require('fs').readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
global.fetch=url=>Promise.resolve(url==='assets/manifest.json'?{ok:true,json:()=>Promise.resolve(Object.fromEntries(['striker','fielder','keeper','umpire'].map(k=>[k,{file:k+'.glb'}])))}:
 /^assets\/(striker|fielder|keeper|umpire)\.glb$/.test(url)?{ok:true,arrayBuffer:()=>Promise.resolve(read(url))}:{ok:false})
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
const ok=require('assert')
setTimeout(()=>{
 const {bone,mesh,rest}=skinned[0]||{}
 ok(bone,'Striker model attached')
 // Before any match starts, everyone has a body and nobody stands with arms out.
 ok(!striker&&skinned.length===15,'Checked before a line-up exists')
 for(const e of skinned){
  ok(e.bone,e.kind+' has a model')
  e.p===man?poseBody(e):poseFigure(e)
  for(const side of ['_l','_r'])ok(e.bone['hand'+side].position.y<e.bone['upperarm'+side].position.y-.2,e.kind+' is in a T-pose')
  ok(e.mesh.geometry.index.count/3<=(e.kind==='striker'?8000:3500),e.kind+' is too heavy')
  ok(!e.p.head.children.some(o=>o.isMesh&&o.material.visible),e.kind+' still draws its code-built head')
 }
 ok(!man.head.children.some(o=>o.isMesh&&o.material.visible),'Code-built head hidden')
 ok(mesh.geometry.index.count/3<=8000,'Inside the triangle budget')
 reserve=batter('C',2);partner=batter('B',1)
 const kinds={Yorker:.23,Full:.48,'Good length':.81,Bouncer:1.55},seen=new Set
 let worst=0
 const inspect=where=>{
  poseBody(skinned[0]);S.updateMatrixWorld(true)
  for(const [side,s,grip] of [['_l',-1,GRIPS[0]],['_r',1,GRIPS[1]]]){
   const fist=bone['hand'+side].localToWorld(V(-s*GRIP_WRIST.x,-GRIP_WRIST.y,-GRIP_WRIST.z)),handle=bat.localToWorld(V(0,grip,0))
   worst=Math.max(worst,fist.distanceTo(handle))
   ok(fist.distanceTo(handle)<.05,'Hand off the bat '+fist.distanceTo(handle)+' at '+where)
   const foot=bone['foot'+side].getWorldPosition(V()).y-rest['foot'+side].y
   ok(foot>-.03&&foot<.13,'Foot off the ground '+foot+' at '+where)
   for(const [a,b] of [['upperarm','lowerarm'],['lowerarm','hand'],['thigh','calf'],['calf','foot']]){
    const now=bone[a+side].position.distanceTo(bone[b+side].position)
    ok(Math.abs(now-rest[a+side].distanceTo(rest[b+side]))<.02,a+' stretched to '+now+' at '+where)
   }
  }
  for(const b of Object.values(bone))ok(b.quaternion.toArray().every(Number.isFinite)&&Math.abs(b.quaternion.length()-1)<1e-3,'Bad rotation at '+where)
 }
 for(const hand of [-1,1]){
  striker=batter('A',0,hand===1);setLineup();landing=0;crease=0;man.position.set(guardX(),0,0)
  for(const load of [0,.3,.7,1]){stroke=null;battingPose(0,load,0);inspect('backlift '+load)}
  for(const kind in kinds)for(const foot of [false,true])for(const tall of [false,true])for(const soft of [false,true])for(let turn=-180;turn<180;turn+=15)for(const off of [-.45,.45]){
   landing=off;height=kinds[kind];high=tall;length=kind;backFoot=foot;angle=turn*deg
   const played=playStroke(kind,foot,soft,soft);seen.add(played.type)
   // Square swipes stay on their own side: off-side swipes never play a leg-side shot.
   const toOff=-Math.sin(angle)*rigSide()
   if(toOff>.98)ok(played.type==='cut','Square off-side swipe played '+played.name)
   if(toOff<-.98)ok(/pull|hook|sweep|slog/.test(played.type),'Square leg-side swipe played '+played.name)
   for(const release of [.001,.08,.15,.22,.3,.44,.58,.8,1]){battingPose(0,1,release);inspect([hand,played.name,kind,off,release].join(' '))}
   // The bat reaches the ball at contact.
   battingPose(0,1,CONTACT);S.updateMatrixWorld(true)
   const middle=bat.localToWorld(V(0,-.645,0)),meet=V(man.position.x+rigSide()*played.ball.x,played.ball.y,played.ball.z)
   ok(middle.distanceTo(meet)<.06,played.name+' misses the ball by '+middle.distanceTo(meet))
  }
 }
 // The rest of the side follows the code-built joints without stretching or leaving the ground.
 const team=(e,where)=>{
  poseFigure(e);e.p.updateMatrixWorld(true)
  for(const side of ['_l','_r'])for(const [a,b] of [['upperarm','lowerarm'],['lowerarm','hand'],['thigh','calf'],['calf','foot']]){
   const now=e.bone[a+side].position.distanceTo(e.bone[b+side].position)
   ok(Math.abs(now-e.rest[a+side].distanceTo(e.rest[b+side]))<.03,e.kind+' '+a+' is '+now+' long '+where)
  }
  for(const b of Object.values(e.bone))ok(b.quaternion.toArray().every(Number.isFinite)&&Math.abs(b.quaternion.length()-1)<1e-3,e.kind+' bad rotation '+where)
  const low=Math.min(e.bone.foot_l.position.y,e.bone.foot_r.position.y)-e.rest.foot_l.y
  ok(Math.abs(low)<.05,e.kind+' floats by '+low+' '+where)
 }
 const quick=skinned.find(e=>e.p===bowler)
 for(let t=-.9;t<1;t+=.04){runUp(t,true,900,1,1);team(quick,'bowling at '+t)
  // The released ball starts in the bowler's hand.
  if(Math.abs(t)<.021){
   const palm=bowler.scale.x>0?quick.bone.hand_r:quick.bone.hand_l,from=bowler.arms[1].fore.localToWorld(V(0,-.31,-.06))
   ok(palm.getWorldPosition(V()).distanceTo(from)<.22,'Ball leaves '+palm.getWorldPosition(V()).distanceTo(from)+' from the hand')
  }}
 for(const e of skinned)if(e.p!==man&&e.p!==bowler){
  for(let i=0;i<40;i++)poseFigure(e)
  team(e,'waiting')
  if(e.p===umpire)for(const [result,t] of [[6,.6],[4,.4],['W',.6]]){last=result;signal(t);team(e,'signalling '+result)}
  else for(let t=0;t<.5;t+=.03){e.p.blade?carryBat(e.p,t*9,8):sprint(e.p,t*9,8);team(e,'running at '+t)}
 }
 stroke=null;ok(seen.size===21,'Shots seen '+[...seen])
 // The flat face looks down the pitch in the stance, for either hand.
 for(const hand of [-1,1]){striker=batter('A',0,hand===1);setLineup();stroke=null;battingPose(500,0,0);S.updateMatrixWorld(true)
  const face=willow.localToWorld(V(0,0,1)).sub(willow.localToWorld(V()))
  ok(face.z<-.8,'Bat face points away from the bowler '+face.z)}
 career.kit=1;applyKit()
 const c=mesh.geometry.attributes.color,has=h=>Array.from({length:c.count},(_,i)=>new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex()).includes(h)
 ok(has(0x009987)&&!has(blue),'Unlocked kit colours the model')
 console.log('striker ok, '+seen.size+' shots, widest grip error '+worst.toFixed(3))
},200)
`)
