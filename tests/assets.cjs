// Optional glTF models: a listed model dresses its code-built stand-in, sized and centred to match,
// and a missing file leaves the code-built prop in place.
process.chdir(require('path').join(__dirname,'../dist'))
const THREE=global.THREE=require(process.cwd()+'/three.min.js')
require(process.cwd()+'/three-addons.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}

// A two-node GLB built in memory: unit cubes named Bat and Stump with deliberately odd sizes and offsets.
function kit(){
 const corners=[],faces=[0,1,2,2,1,3,4,6,5,5,6,7,0,2,4,4,2,6,1,5,3,3,5,7,0,4,1,1,4,5,2,3,6,6,3,7]
 for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])corners.push(x,y,z)
 const bin=Buffer.concat([Buffer.from(new Float32Array(corners).buffer),Buffer.from(new Uint16Array(faces).buffer)])
 const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0,1]}],
  nodes:[{name:'Bat',mesh:0,scale:[.3,4,.2],translation:[5,6,7]},{name:'Stump',mesh:0,scale:[.5,9,.5],translation:[-3,2,1]}],
  meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],
  accessors:[{bufferView:0,componentType:5126,count:8,type:'VEC3',min:[-.5,-.5,-.5],max:[.5,.5,.5]},{bufferView:1,componentType:5123,count:36,type:'SCALAR'}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:96},{buffer:0,byteOffset:96,byteLength:72}],buffers:[{byteLength:168}]}))
 const text=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const head=Buffer.alloc(12),a=Buffer.alloc(8),b=Buffer.alloc(8)
 head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+bin.length,8)
 a.writeUInt32LE(text.length,0);a.writeUInt32LE(0x4e4f534a,4);b.writeUInt32LE(bin.length,0);b.writeUInt32LE(0x004e4942,4)
 const all=Buffer.concat([head,a,text,b,bin])
 return all.buffer.slice(all.byteOffset,all.byteOffset+all.length)
}
const requests=[]
global.fetch=url=>{
 requests.push(url)
 if(url==='assets/manifest.json')return Promise.resolve({ok:true,json:()=>Promise.resolve({bat:{file:'kit.glb',node:'Bat'},stump:{file:'kit.glb',node:'Stump',fit:'box'},ball:{file:'missing.glb'}})})
 if(url==='assets/kit.glb')return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(kit())})
 return Promise.resolve({ok:false})
}
eval(require('fs').readFileSync('game.js','utf8')+`
aiExtra=()=>'' // Extras have their own test.
const ok=require('assert')
ok(!willow.userData.model,'Models must not block start-up')
setTimeout(()=>{
 const near=(a,b,message)=>ok(Math.abs(a-b)<1e-4,message+' '+a+' vs '+b)
 const extent=o=>{S.updateMatrixWorld(true);return new T.Box3().setFromObject(o.userData.model)}
 ok.equal(requests.filter(u=>u==='assets/kit.glb').length,1,'One download per file')

 // Bat: every blade is dressed, the boxes stop drawing, and the model fills the same space.
 for(const blade of [willow,...runners.map(r=>r.blade.children[0])]){
  ok(blade.userData.model,'Bat model attached')
  ok(blade.children.filter(o=>o.isMesh).every(o=>!o.material.visible),'Code-built bat hidden')
 }
 man.scale.x=1;man.rotation.set(0,0,0);man.position.set(0,0,0);bat.position.set(0,0,0);bat.rotation.set(0,0,0);willow.rotation.set(0,0,0)
 const blade=extent(willow),size=blade.getSize(new T.Vector3),centre=blade.getCenter(new T.Vector3)
 near(size.y,.92,'Bat keeps the stand-in length')
 near(size.x,.92*.3/4,'Bat keeps its own proportions')
 near(centre.y,-.49,'Bat is centred on the stand-in')
 near(centre.x,0,'Bat ignores the offset inside the file')

 // Stumps use the box fit: the model takes the stand-in's exact height, width and depth.
 const posts=wickets3D.slice(0,3)
 ok(posts.every(p=>p.userData.model&&!p.material.visible),'Stump models attached')
 const post=extent(posts[0]).getSize(new T.Vector3)
 near(post.y,.78,'Stump keeps the stand-in height')
 near(post.x,.04,'Box fit fills the stand-in width')
 near(post.z,.04,'Box fit fills the stand-in depth')
 ok(!wickets3D[3].userData.model&&wickets3D[3].material.visible,'Unlisted bail stays code-built')

 // A file that fails to download leaves the code-built ball.
 ok(requests.includes('assets/missing.glb'))
 ok(!ball.userData.model&&ball.material.visible,'Ball stays code-built')
 console.log('assets ok')
},50)
`)
