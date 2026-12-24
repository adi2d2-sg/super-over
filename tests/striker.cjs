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
global.fetch=url=>Promise.resolve(url==='assets/manifest.json'?{ok:true,json:()=>Promise.resolve({striker:{file:'striker.glb'}})}:
 url==='assets/striker.glb'?{ok:true,arrayBuffer:()=>Promise.resolve(read(url))}:{ok:false})
eval(require('fs').readFileSync('game.js','utf8')+`
const ok=require('assert')
setTimeout(()=>{
 const {bone,mesh,rest}=skinned[0]||{}
 ok(bone,'Striker model attached')
 ok(!man.head.children.some(o=>o.isMesh&&o.visible),'Code-built head hidden')
 ok(mesh.geometry.index.count/3<=8000,'Inside the triangle budget')
 reserve=batter('C',2);partner=batter('B',1)
 for(const hand of [-1,1])for(const foot of [false,true])for(const tall of [false,true])for(const load of [0,.5,1])for(const release of [0,.3,.6,1]){
  striker=batter('A',0,hand===1);setLineup();backFoot=foot;high=tall
  battingPose(500,load,release,1);poseBody(skinned[0]);S.updateMatrixWorld(true)
  const where=[hand,foot,tall,load,release].join(' ')
  for(const [side,s,grip] of [['_l',-1,GRIPS[0]],['_r',1,GRIPS[1]]]){
   const fist=bone['hand'+side].localToWorld(V(-s*GRIP_WRIST.x,-GRIP_WRIST.y,-GRIP_WRIST.z)),handle=bat.localToWorld(V(0,grip,0))
   ok(fist.distanceTo(handle)<.05,'Hand off the bat '+fist.distanceTo(handle)+' at '+where)
   ok(Math.abs(bone['foot'+side].getWorldPosition(V()).y-rest['foot'+side].y)<.04,'Foot off the ground at '+where)
   const wrist=bone['lowerarm'+side].position.distanceTo(bone['hand'+side].position)
   ok(Math.abs(wrist-rest['lowerarm'+side].distanceTo(rest['hand'+side]))<1e-3,'Forearm stretched at '+where)
  }
  for(const b of Object.values(bone))ok(b.quaternion.toArray().every(Number.isFinite)&&Math.abs(b.quaternion.length()-1)<1e-3,'Bad rotation at '+where)
 }
 // The flat face looks down the pitch in the stance, for either hand.
 for(const hand of [-1,1]){striker=batter('A',0,hand===1);setLineup();battingPose(500,0,0,0);S.updateMatrixWorld(true)
  const face=willow.localToWorld(V(0,0,1)).sub(willow.localToWorld(V()))
  ok(face.z<-.8,'Bat face points away from the bowler '+face.z)}
 career.kit=1;applyKit()
 const c=mesh.geometry.attributes.color,has=h=>Array.from({length:c.count},(_,i)=>new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex()).includes(h)
 ok(has(0x009987)&&!has(blue),'Unlocked kit colours the model')
 console.log('striker ok')
},200)
`)
