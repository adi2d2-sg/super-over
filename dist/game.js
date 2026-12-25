const PI=Math.PI
const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(46,1,.05,160),R=new T.WebGLRenderer({antialias:true,alpha:true})
document.body.append(R.domElement)
function group(p,x=0,y=0,z=0){let g=new T.Group;p.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry,orb=new T.SphereGeometry(1,16,12),white=0xfffaf0,navy=0x102348,blue=0x0862dd,yellow=0xffb410,skin=0xae613d
function box(p,c,x,y,z,w,h,d,geo=cube){let o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.85}));o.scale.set(w,h,d);p.add(o);o.position.set(x,y,z);return o}
// Optional glTF models. Every code-built prop stays in the scene as the animated stand-in, so
// poses, replays and collisions are unchanged. A model listed in assets/manifest.json is attached
// to its stand-in, sized and centred to match it, and the stand-in's own meshes stop drawing.
// With no manifest entry, no loader or a failed download, the code-built prop remains on screen.
const models={},dressed=[]
function dress(standIn,name){dressed.push([standIn,name]);if(models[name])wear(standIn,name);return standIn}
function wear(standIn,name){
 if(standIn.userData.model)return
 const spec=models[name],space=new T.Box3,shape=new T.Box3
 // Measure the stand-in in its own unscaled frame.
 for(const o of standIn.isMesh?[standIn]:standIn.children.filter(o=>o.isMesh)){
  o.geometry.computeBoundingBox()
  const b=o.geometry.boundingBox.clone()
  if(o===standIn)b.min.multiply(o.scale),b.max.multiply(o.scale)
  else{o.updateMatrix();b.applyMatrix4(o.matrix)}
  space.union(b);o.material.visible=false
 }
 const copy=spec.scene.clone(),pivot=new T.Group,skin=new T.Group
 copy.position.set(0,0,0);copy.rotation.set(...(spec.rotation||[0,0,0]));copy.updateMatrixWorld(true)
 shape.setFromObject(copy)
 const size=space.getSize(new T.Vector3),from=shape.getSize(new T.Vector3)
 // Default: match the longest side and keep the model's proportions. "fit":"box" fills the
 // stand-in on every axis, which keeps the silhouette the game was tuned to read at phone size.
 const fit=new T.Vector3().setScalar(Math.max(size.x,size.y,size.z)/(Math.max(from.x,from.y,from.z)||1))
 if(spec.fit==='box')fit.set(size.x/(from.x||1),size.y/(from.y||1),size.z/(from.z||1))
 pivot.scale.copy(fit.multiplyScalar(spec.scale||1))
 pivot.position.copy(space.getCenter(new T.Vector3)).sub(shape.getCenter(new T.Vector3).multiply(fit)).add(new T.Vector3(...(spec.position||[0,0,0])))
 // A scaled stand-in mesh would stretch its child, so cancel that scale first.
 if(standIn.isMesh)skin.scale.set(1/standIn.scale.x,1/standIn.scale.y,1/standIn.scale.z)
 pivot.add(copy);skin.add(pivot);standIn.add(skin);standIn.userData.model=skin
}
// Skinned players follow the code-built ones. The code-built joints still run every pose, replay
// and test, but no longer draw. Each frame the body reads them, bends its own elbows and knees to
// match, and adds the hips and spine that the simple rig does not have. Bones are flat and unrotated
// at rest, so each one is placed directly in the player's own space.
const skinned=[],GRIP_WRIST=new T.Vector3(.062,.080,.016)
function embody(p,kind,more={}){skinned.push({p,kind,crouch:0,...more});return p}
const unseen=new T.MeshBasicMaterial({visible:false})
function wearBody(entry){
 const {p}=entry,spec=models[entry.kind]
 if(entry.bone||!spec)return
 const copy=T.SkeletonUtils.clone(spec.scene),rest={},bone={}
 let mesh;copy.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
 if(!mesh)return
 for(const b of mesh.skeleton.bones){bone[b.name]=b;rest[b.name]=b.position.clone()}
 // The body never leaves this sphere, so players out of shot are not drawn.
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.2)
 mesh.geometry=mesh.geometry.clone()
 mesh.material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82})
 for(const joint of [p,p.head,...p.arms,...p.arms.map(a=>a.fore),p.frontLeg,p.backLeg,p.frontLeg.knee,p.backLeg.knee])
  for(const o of joint.children)if(o.isMesh&&o.material===kitMat)o.material=unseen
 if(entry.kind==='umpire'){
  const c=mesh.geometry.attributes.color,to=new T.Color(entry.tone)
  for(let i=0;i<c.count;i++)if(new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex()===SKIN)c.setXYZ(i,to.r,to.g,to.b)
 }
 p.add(copy);Object.assign(entry,{bone,rest,mesh})
 if(entry.finger){p.remove(entry.finger);entry.finger.removeFromParent();entry.open=mesh.geometry;entry.pointing=pointingHand(entry)}
 // The model can arrive before the first ball, so give the batter his guard straight away.
 if(p===man&&!p.swing)battingPose(0,0,0)
 if(shownKits!==null){if(p===umpire)dressSides(shownKits);else if(p.look)paint(p,...p.look)}
}
// The model has no finger joints. This copy of its shape closes the left hand but for the index finger.
function pointingHand({mesh,rest}){
 const shape=mesh.geometry.clone(),at=shape.attributes.position,{skinIndex,skinWeight}=shape.attributes
 const joint=mesh.skeleton.bones.findIndex(b=>b.name==='hand_l'),wrist=rest.hand_l,knuckle=.085,curl=.021
 for(let i=0;i<at.count;i++){
  let held=0;for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===joint)held+=skinWeight.getComponent(i,k)
  const along=wrist.x-at.getX(i)-knuckle,z=at.getZ(i)-wrist.z,up=at.getY(i)-wrist.y+.003+.4*along
  if(held<.5||along<=0)continue
  if(z<-.0185)at.setXYZ(i,wrist.x-knuckle-along*1.4,wrist.y-.003+up*1.1,wrist.z-.028+(z+.028)*1.15)
  else{const a=along/curl,far=curl+up;at.setXYZ(i,wrist.x-knuckle-far*Math.sin(a),wrist.y-.003-curl+far*Math.cos(a),at.getZ(i))}
 }
 return shape
}
const SKIN=0xb56843,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// ---- Teams ----
// Ten Test-playing countries. Player names are invented. Batters are name and hand. Bowlers are name,
// style, pace, control and movement, where 75 is average. away is worn when two kits look alike.
const styles=[['Right-arm fast',0,0,0],['Left-arm fast',1,0,0],['Right-arm swing',0,1,0],['Left-arm medium',1,1,0],['Off spin',0,2,0],['Leg spin',0,2,1],['Left-arm orthodox',1,2,0],['Left-arm wrist spin',1,2,1]]
const TONES={south:[0xb56843,0xc47a4e,0x9d502f,0xb56843,0xa85c39],pale:[0xe3a982,0xdb9a72,0xe8b48c,0xcf8a62,0xe3a982],mixed:[0x804129,0xdb9a72,0x653721,0xe3a982,0x9d502f],dark:[0x653721,0x804129,0x54301f,0x9d502f,0x653721]}
const team=(name,code,shirt,trim,helmet,number,away,tones,batters,bowlers)=>({name,code,shirt,trim,helmet,number,away,tones:TONES[tones],
 batters:batters.split(',').map(v=>({name:v.slice(0,-2),left:v.endsWith('L')})),bowlers:bowlers.map(([name,style,pace,control,movement])=>({name,style,pace,control,movement}))})
const teams=[
 team('India','IND',0x0b5fe0,0xff8a1f,0x0a2a6b,'#ffffff',0xff8a1f,'south','Vaibav Suryavanshi L,Siddarth A R,Kabir Sen R,Ishaan Rawat L,Arjun Malhotra R,Dhruv Bhandari R,Neel Kashyap L',
  [['Jasveer Bhatia',0,88,92,86],['Arshan Gill',1,78,80,84],['Harit Pandey',2,74,78,80],['Kartik Yadavan',7,76,82,90],['Akshit Vora',6,80,90,72]]),
 team('Australia','AUS',0xffc61a,0x0b5d3b,0x0b4a30,'#0b4a30',0x0b5d3b,'pale','Travers Haig L,Mitch Marden R,Stefan Smythe R,Marcus Ladd R,Cam Greenway R,Alec Carrow L,Tim Dawlish R',
  [['Paddy Cumber',0,86,88,78],['Mitch Starling',1,94,76,86],['Josh Hazelton',2,80,92,80],['Adam Zanetti',5,78,86,80],['Nate Lyndon',4,76,88,82]]),
 team('England','ENG',0x7cc4f5,0x14285a,0x14285a,'#14285a',0xd2263a,'pale','Ben Duckworth L,Harvey Brooks R,Phil Sallow R,Jos Butterfield R,Joe Rooke R,Jacob Bethune L,Sam Curnow L',
  [['Joffrey Archdale',0,95,80,78],['Reece Topham',1,78,82,82],['Chris Wokeman',2,76,86,88],['Adeel Rashford',5,74,84,88],['Liam Dawes',6,78,84,70]]),
 team('South Africa','RSA',0x0c7a43,0xffd23c,0x07492a,'#ffd23c',0xffd23c,'mixed','Quinton de Klerk L,Aiden Markham R,Temba Bavisa R,Hendrik Klausen R,David Millard L,Ryan Rickard L,Tristan Stubbing R',
  [['Kagiso Rabothata',0,93,84,82],['Marco Jansberg',1,84,76,84],['Lungi Ngidane',2,78,80,82],['Tabrez Shamsudin',7,76,76,88],['Kesh Maharajan',6,78,90,78]]),
 team('New Zealand','NZL',0x15181d,0xc9d1d9,0x15181d,'#ffffff',0x9fb4c4,'pale','Finn Allard R,Devon Conroy L,Kane Willerby R,Daryl Mitchum R,Ravi Rachindra L,Glen Phillipson R,Tim Lathom L',
  [['Lockie Fergus',0,96,74,72],['Trent Boulden',1,80,88,92],['Matt Henley',2,80,88,84],['Ish Sodhani',5,74,76,84],['Mitch Santano',6,76,92,74]]),
 team('Pakistan','PAK',0x2cb673,0x0b4f33,0x0b4f33,'#ffffff',0xd9f2e2,'south','Fakhir Zamani L,Saim Ayoubi L,Babar Azmat R,Rizwan Mahmud R,Salman Aghani R,Iftikar Anwar R,Hasan Nawab R',
  [['Naseem Shahid',0,90,84,84],['Shaheen Afzali',1,88,84,94],['Abbas Faheem',2,72,90,86],['Shadab Khalil',5,78,78,80],['Nauman Alvi',6,74,86,82]]),
 team('Sri Lanka','SRI',0x1c3f94,0xffc72c,0x122a66,'#ffc72c',0xffc72c,'south','Pathum Nissara R,Kusal Mendoza R,Charith Asalan L,Kamindu Mendira L,Dasun Shanara R,Avishka Fonsega R,Kusal Perez L',
  [['Dushman Chamara',0,88,76,78],['Dilshan Madushan',1,78,80,86],['Matheesh Pathira',2,86,74,84],['Wanindu Hasarang',5,82,84,90],['Dunith Wellage',6,76,84,80]]),
 team('West Indies','WI',0x7a1734,0xf2b632,0x4e0d20,'#f2b632',0xf2b632,'dark','Brandon Kingsley R,Evan Lewin L,Shai Hopeton R,Nick Pooranmal L,Shim Hetmore L,Rovman Powers R,Sherfane Rutherson L',
  [['Alzarri Josephs',0,94,76,78],['Obed McCoyle',3,76,80,84],['Jayden Sealey',2,82,82,82],['Akeal Hosten',6,80,88,74],['Hayden Walshe',5,76,74,80]]),
 team('Bangladesh','BAN',0x006a4e,0xe4303c,0x00442f,'#ff5a64',0xe4303c,'south','Tanzid Hasib L,Litton Dasgupta R,Najmul Shantir L,Towhid Hridan R,Mehidy Mirza R,Jaker Alim R,Soumya Sarkhel L',
  [['Taskin Ahmadi',0,86,82,78],['Mustafiz Rahim',3,78,86,94],['Hasan Mahmoodi',2,78,80,82],['Rishad Hosseni',5,78,76,82],['Taijul Islami',6,74,90,84]]),
 team('Zimbabwe','ZIM',0xd8232f,0xffd200,0x8c121b,'#ffd200',0xffd200,'mixed','Brian Bennard R,Craig Ervington L,Sean Willard L,Sikandar Razi R,Ryan Burleigh L,Tadiwa Marumba R,Wessley Madhara R',
  [['Blessing Muzarani',0,86,80,80],['Richie Ngarwe',1,80,78,84],['Trevor Gwanda',2,76,76,78],['Brandon Mavuto',5,76,76,80],['Wellington Masaka',6,74,86,76]])
]
let mine=teams[0],foe=teams[1],kits={},shownKits=null
// Repaint a player from the colours his model was made with, so any kit can follow any other.
const MODEL_KIT={[0x0862dd]:'shirt',[0x46dafa]:'trim',[0xffb410]:'shirt',[0x115444]:'trim',[0x102348]:'helmet'}
function paint(p,kit,tone){
 const key=kit.id+'/'+tone;p.look=[kit,tone]
 const to={};for(const name of ['shirt','trim','helmet'])to[name]=new T.Color(kit[name])
 const skinTone=new T.Color(tone)
 const walk=o=>{
  if(o===p.bat||o===p.blade||o===p.number)return
  const c=o.geometry?.attributes?.color
  if(c&&o.userData.painted!==key){
   o.userData.painted=key
   const base=o.userData.base??=Uint32Array.from({length:c.count},(_,i)=>new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex())
   for(let i=0;i<c.count;i++){
    const part=MODEL_KIT[base[i]],color=part?to[part]:o.isSkinnedMesh&&base[i]===SKIN?skinTone:null
    if(color)c.setXYZ(i,color.r,color.g,color.b)
   }
   c.needsUpdate=true
  }
  o.children.forEach(walk)
 }
 walk(p)
}
const shirtNumbers=new Map
function shirtNumber(text,kit){
 const key=text+kit.number
 if(!shirtNumbers.has(key)){
  const m=label(text,null,kit.number,.83,.25,104).material
  m.map.repeat.x=.3;m.map.offset.x=.35;m.transparent=true;shirtNumbers.set(key,m)
 }
 return shirtNumbers.get(key)
}
const apart=(a,b)=>Math.hypot((a>>16)-(b>>16),(a>>8&255)-(b>>8&255),(a&255)-(b&255))
// Kits for the match. The other side changes if the two would look alike.
function chooseKits(){
 const kit=(side,shirt,trim=side.trim)=>({id:[side.code,shirt,trim].join(),shirt,trim,helmet:side.helmet,number:side.number,tones:side.tones})
 const own=[mine.shirt,0x009987,0x9334e8][career.kit||0]
 kits.mine=kit(mine,own);if(career.kit)kits.mine.number='#ffffff'
 if(apart(own,foe.shirt)>=100)kits.foe=kit(foe,foe.shirt)
 else kits.foe={...kit(foe,apart(own,foe.away)>=100?foe.away:0xf4f1e6,foe.shirt),number:'#13274a'}
 // The umpire avoids both.
 kits.umpire=[0xe53244,0x9ad4f5,0x3a3f4a,0xf0a03c].find(c=>apart(c,own)>=95&&apart(c,kits.foe.shirt)>=95)||0xe53244
}
// Put each side in its own colours: whoever is batting, and whoever is in the field.
function dressSides(youBat){
 chooseKits()
 kits.bat=youBat?kits.mine:kits.foe;kits.field=youBat?kits.foe:kits.mine
 for(const p of [man,...runners])paint(p,kits.bat,kits.bat.tones.includes(p.look?.[1])?p.look[1]:kits.bat.tones[0])
 fieldPlayers.forEach((p,i)=>{paint(p,kits.field,kits.field.tones[i%5]);p.number.material=shirtNumber(String(12+i*3),kits.field)})
 umpire.traverse(o=>{
  const c=o.geometry?.attributes?.color;if(!c||o.userData.painted===kits.umpire)return
  o.userData.painted=kits.umpire
  const base=o.userData.base??=Uint32Array.from({length:c.count},(_,i)=>new T.Color(c.getX(i),c.getY(i),c.getZ(i)).getHex()),to=new T.Color(kits.umpire)
  for(let i=0;i<c.count;i++)if(base[i]===0xe53244)c.setXYZ(i,to.r,to.g,to.b)
  c.needsUpdate=true
 })
 shownKits=youBat
}
// Rotation that takes one direction and its bend direction to another pair.
function turnTo(from,fromBend,to,toBend){
 const frame=(a,b)=>{const x=a.clone().normalize(),z=x.clone().cross(b).normalize();return new T.Matrix4().makeBasis(x,z.clone().cross(x),z)}
 return new T.Quaternion().setFromRotationMatrix(frame(to,toBend).multiply(frame(from,fromBend).transpose()))
}
// Two-bone reach. Returns the middle joint, stopping just short of a locked limb.
function bendTo(root,target,upper,lower,pole){
 const axis=target.clone().sub(root),d=Math.max(.05,Math.min(axis.length(),(upper+lower)*.995));axis.normalize()
 target.copy(root).addScaledVector(axis,d)
 const along=(upper*upper-lower*lower+d*d)/(2*d),side=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize()
 return root.clone().addScaledVector(axis,along).addScaledVector(side,Math.sqrt(Math.max(0,upper*upper-along*along)))
}
function poseBody({p,willow,bone,rest}){
 const k=p.swing
 if(!k)return
 const euler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const put=(name,at,q)=>{bone[name].position.copy(at);bone[name].quaternion.copy(q)}
 const follow=(name,parent)=>bone[parent].position.clone().add(rest[name].clone().sub(rest[parent]).applyQuaternion(bone[parent].quaternion))
 const wristAt=(s,grip)=>V(s*GRIP_WRIST.x,grip+GRIP_WRIST.y,GRIP_WRIST.z).applyQuaternion(willow.quaternion).add(willow.position)
 // Hips sit between the feet and lead the shoulders round. If the bat is out of reach the whole
 // upper body moves towards it.
 const lead=(k.turn+1.29)*.22,hips=k.local(V(k.hip.x,rest.pelvis.y-k.hip.y,k.hip.z)),chest=new T.Quaternion
 for(let pass=0;pass<4;pass++){
  put('pelvis',hips,euler(-k.lean*.45,lead,0))
  ;['spine_01','spine_02','spine_03'].forEach((name,i)=>put(name,follow(name,i?'spine_0'+i:'pelvis'),euler(-k.lean*(.6+.2*i),lead*(.66-.33*i),0)))
  chest.copy(bone.spine_03.quaternion)
  for(const [side,s,grip] of [['_l',-1,GRIPS[0]],['_r',1,GRIPS[1]]]){
   put('clavicle'+side,follow('clavicle'+side,'spine_03'),chest)
   const gap=wristAt(s,grip).sub(follow('upperarm'+side,'clavicle'+side)),length=gap.length()
   const short=length-.11-.98*(rest['upperarm'+side].distanceTo(rest['lowerarm'+side])+rest['lowerarm'+side].distanceTo(rest['hand'+side]))
   if(short>0)hips.addScaledVector(gap,short/length*(pass?1:.8))
  }
 }
 const look=p.head.quaternion
 put('neck_01',follow('neck_01','spine_03'),chest.clone().slerp(look,.5))
 put('Head',follow('Head','neck_01'),look)
 // Feet stay level where the shot puts them. The back heel lifts as the weight goes through.
 for(const [side,s,at] of [['_l',-1,k.front],['_r',1,k.back]]){
  const hip=follow('thigh'+side,'pelvis'),heel=s>0?k.heel:0,face=new T.Vector3(Math.sin(at.y*deg),0,-Math.cos(at.y*deg))
  const ground=k.local(V(at.x,rest['foot'+side].y+.012+.06*heel,at.z).addScaledVector(face,.03*heel))
  const level=k.inverse.clone().multiply(euler(-.5*heel,-at.y*deg,0)),toes=face.applyQuaternion(k.inverse)
  const pole=toes.clone().add(V(s*.18,0,0)),calf='calf'+side,shin=rest[calf].distanceTo(rest['foot'+side]),thigh=rest['thigh'+side].distanceTo(rest[calf])
  const knee=bendTo(hip,ground,thigh,shin,pole),down=V(0,-1,0),front=V(0,0,-1)
  put('thigh'+side,hip,turnTo(down,front,knee.clone().sub(hip),pole))
  put(calf,knee,turnTo(rest['foot'+side].clone().sub(rest[calf]),front,ground.clone().sub(knee),pole))
  put('foot'+side,ground,level);put('ball'+side,follow('ball'+side,'foot'+side),bone['foot'+side].quaternion)
 }
 // Hands close on the handle. Each shoulder slides a little towards a grip that is far away.
 for(const [side,s,grip] of [['_l',-1,GRIPS[0]],['_r',1,GRIPS[1]]]){
  const at=wristAt(s,grip)
  const upper='upperarm'+side,lower='lowerarm'+side,hand='hand'+side
  const shoulder=follow(upper,'clavicle'+side),a=rest[upper].distanceTo(rest[lower]),b=rest[lower].distanceTo(rest[hand])
  const far=at.clone().sub(shoulder),need=far.length()-(a+b)*.98
  shoulder.addScaledVector(far.clone().normalize(),Math.max(0,Math.min(.15,need)))
  // The glove is modelled on the handle, so it turns with the bat and the arm reaches its wrist.
  const wrist=at.clone(),pole=V(s*.55,-1,.35),rest1=V(s,0,0),back=V(0,0,1)
  const elbow=bendTo(shoulder,wrist,a,b,pole)
  put(upper,shoulder,turnTo(rest1,back,elbow.clone().sub(shoulder),pole))
  put(lower,elbow,turnTo(rest1,back,wrist.clone().sub(elbow),pole))
  put(hand,wrist,willow.quaternion)
 }
 // The shirt number rides on the back.
 p.number.position.copy(bone.spine_03.position).add(V(0,-.03,.192).applyQuaternion(chest))
 p.number.quaternion.copy(chest)
}
// Everyone except the striker: runners, bowler, fielders, keeper and umpire.
const turnX=(a,b=0)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,0,'YXZ'))
const HANG={_l:turnTo(V(-1,0,0),V(0,0,1),V(0,-1,0),V(0,0,1)),_r:turnTo(V(1,0,0),V(0,0,1),V(0,-1,0),V(0,0,1))}
function poseFigure(entry){
 const {p,kind,bone,rest}=entry
 const put=(name,at,q)=>{bone[name].position.copy(at);bone[name].quaternion.copy(q)}
 const follow=(name,parent)=>bone[parent].position.clone().add(rest[name].clone().sub(rest[parent]).applyQuaternion(bone[parent].quaternion))
 const legs=[['_l',-1,p.frontLeg],['_r',1,p.backLeg]]
 // A fielder at rest waits in a crouch. Any movement stands him up.
 const busy=legs.reduce((n,[,,leg])=>n+Math.abs(leg.rotation.x)+Math.abs(leg.knee.rotation.x),0)>.03||Math.abs(p.arms[0].rotation.x)>(kind==='keeper'?.85:.4)||p.position.y>.01
 const goal=busy||p.stoop||entry.upright?0:kind==='keeper'?1:kind==='fielder'?.45:0,now=performance.now()
 // Eased by time rather than by frame, so a slower phone stands him up just as quickly.
 entry.crouch+=(goal-entry.crouch)*(entry.placed?1-Math.exp(-Math.max(0,Math.min(100,now-entry.seen))/95):1);entry.placed=true;entry.seen=now
 const stoop=p.stoop||0
 const low=entry.crouch,swing=Math.max(-1,Math.min(1,p.frontLeg.rotation.x-p.backLeg.rotation.x))*(busy?1:0)
 // Feet first: where the code-built legs put them, lowered so the standing foot meets the ground.
 const hips=V(0,rest.pelvis.y,rest.pelvis.z+.16*low),twist=.16*swing,feet=legs.map(([side,s,leg])=>{
  const root=rest['thigh'+side].clone(),shin=leg.quaternion.clone().multiply(leg.knee.quaternion)
  const ankle=root.add(rest['calf'+side].clone().sub(rest['thigh'+side]).applyQuaternion(leg.quaternion)).add(rest['foot'+side].clone().sub(rest['calf'+side]).applyQuaternion(shin))
  ankle.x+=s*.13*(low+stoop)
  return {side,s,ankle,shin,pole:V(s*(.1+.35*low),0,-1).applyQuaternion(leg.quaternion)}
 })
 const drop=Math.max(0,Math.min(.24,Math.min(...feet.map(f=>f.ankle.y))-rest.foot_l.y))
 hips.y-=drop+.34*low+.5*stoop;hips.z+=.12*stoop
 const lean=.62*low+1.15*stoop+(p.lean||0)
 put('pelvis',hips,turnX(-lean*.45,twist))
 ;['spine_01','spine_02','spine_03'].forEach((name,i)=>put(name,follow(name,i?'spine_0'+i:'pelvis'),turnX(-lean*(.6+.2*i),twist*(.4-.6*i))))
 const chest=bone.spine_03.quaternion,look=p.head.quaternion
 put('neck_01',follow('neck_01','spine_03'),chest.clone().slerp(look,.5))
 put('Head',follow('Head','neck_01'),look)
 for(const {side,s,ankle,shin,pole} of feet){
  const calf='calf'+side,foot='foot'+side,hip=follow('thigh'+side,'pelvis'),down=V(0,-1,0),front=V(0,0,-1)
  ankle.y-=drop
  const lift=Math.min(1,Math.max(0,ankle.y-rest[foot].y)/.22)
  const knee=bendTo(hip,ankle,rest['thigh'+side].distanceTo(rest[calf]),rest[calf].distanceTo(rest[foot]),pole)
  put('thigh'+side,hip,turnTo(down,front,knee.clone().sub(hip),pole))
  put(calf,knee,turnTo(rest[foot].clone().sub(rest[calf]),front,ankle.clone().sub(knee),pole))
  put(foot,ankle,turnX(0,-s*(.1+.35*low)).slerp(shin,lift));put('ball'+side,follow('ball'+side,foot),bone[foot].quaternion)
 }
 p.arms.forEach((arm,i)=>{
  const side=i?'_r':'_l',s=i?1:-1,upper='upperarm'+side,lower='lowerarm'+side,hand='hand'+side
  put('clavicle'+side,follow('clavicle'+side,'spine_03'),chest)
  const shoulder=follow(upper,'clavicle'+side),a=rest[upper].distanceTo(rest[lower]),b=rest[lower].distanceTo(rest[hand])
  const swingArm=arm.quaternion.clone().multiply(arm.fore.quaternion),back=V(0,0,1)
  // The wrist goes to the code-built wrist, so a bowled or caught ball stays in the hand.
  const wrist=V(0,-.215,0).applyQuaternion(arm.fore.quaternion).add(arm.fore.position).applyQuaternion(arm.quaternion).add(arm.position)
  const pole=back.clone().applyQuaternion(arm.quaternion)
  const cup=arm.rotation.order==='XZY'?Math.min(1,Math.max(0,arm.rotation.x/1.5)):0
  if(cup)wrist.lerp(V(s*.085,1.24,-.47),cup)
  if(low>.01){
   wrist.lerp(kind==='keeper'?V(s*.1,.62,-.44):V(s*.2,.72,-.36),low/(kind==='keeper'?1:.45));pole.add(V(s*.8*low,0,0))
  }
  // Hands go down to the ball together.
  if(stoop)wrist.lerp(V(s*.07,.2,-.5),stoop)
  const far=wrist.clone().sub(shoulder),need=far.length()-(a+b)*.99
  shoulder.addScaledVector(far.normalize(),Math.max(0,Math.min(.1,need)))
  const elbow=bendTo(shoulder,wrist,a,b,pole),out=V(s,0,0),reach=wrist.clone().sub(elbow)
  put(upper,shoulder,turnTo(out,back,elbow.clone().sub(shoulder),pole))
  put(lower,elbow,turnTo(out,back,reach,pole))
  if(kind==='striker'){
   // Batting gloves are shaped round a handle. The right hand carries the bat, pointing ahead.
   const grip=swingArm.multiply(turnX(i?.45:.3));put(hand,wrist,grip)
   if(i&&p.blade){
    p.blade.quaternion.copy(grip)
    p.blade.position.copy(wrist).sub(V(s*GRIP_WRIST.x,GRIPS[1]+GRIP_WRIST.y,GRIP_WRIST.z).applyQuaternion(grip))
   }
  }else{
   // Palms forward in the crouch, and cupped upwards to take a catch.
   const open=turnTo(out,V(0,-1,0),V(-s*.15,-1,-.35),V(0,-.35,-1)),q=bone[lower].quaternion.clone().slerp(open,Math.min(1,low/(kind==='keeper'?1:.45)))
   if(cup)q.slerp(turnTo(out,V(0,-1,0),V(-s*.25,.25,-1),V(0,1,.2)),cup)
   put(hand,wrist,q)
  }
 })
 p.number.position.copy(bone.spine_03.position).add(V(0,-.03,.192).applyQuaternion(chest))
 p.number.quaternion.copy(chest)
}
const shot3D=new T.Frustum,inShot=new T.Sphere
function show3D(camera){
 camera.updateMatrixWorld()
 shot3D.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse.copy(camera.matrixWorld).invert()))
 for(const entry of skinned)if(entry.bone&&entry.p.visible){
  if(entry.p===man)poseBody(entry)
  else if(shot3D.intersectsSphere(inShot.set(V(0,1,0).add(entry.p.position),2.2)))poseFigure(entry)
 }
 R.render(S,camera)
}
function loadModels(){
 if(typeof fetch!=='function')return
 const get=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r})
 get('assets/manifest.json').then(r=>r.json()).then(list=>{
  const names=Object.keys(list)
  if(!names.length)return
  // The loader is only downloaded when there is something to load.
  const addons=T.GLTFLoader?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='three-addons.js?v=160';s.onload=ok;s.onerror=no;document.head.append(s)})
  return addons.then(()=>{
   const loader=new T.GLTFLoader,files={}
   for(const name of names){
    const spec=list[name]
    files[spec.file]??=get('assets/'+spec.file).then(r=>r.arrayBuffer()).then(data=>new Promise((ok,no)=>loader.parse(data,'assets/',ok,no)))
    files[spec.file].then(gltf=>{
     const scene=spec.node?gltf.scene.getObjectByName(spec.node):gltf.scene
     if(!scene)return
     models[name]={...spec,scene}
     for(const [standIn,wanted] of dressed)if(wanted===name)wear(standIn,name)
     for(const entry of skinned)if(entry.kind===name)wearBody(entry)
    }).catch(()=>{})
   }
  })
 }).catch(()=>{})
}
S.add(new T.HemisphereLight(0xfffffe,0xb7c3df,1.85));let sun=new T.DirectionalLight(0xffefd0,2);sun.position.set(-5,9,4);S.add(sun)
S.fog=new T.FogExp2(0xc9eaff,.009)
for(let j=-12;j<=12;j++)box(S,j%2?0x529c40:0x60ac49,j*5,-.08,0,5,.15,125)
box(S,0xd6ae71,0,0,-10,3.25,.02,24)
const wickets3D=[]
for(let z of [0,-20]){
 for(let a of [-1,1])box(S,white,a*1.35,.015,z,.045,.01,2.9)
 for(let a of [-1,1])box(S,white,a*.9,.016,z,.03,.01,1.3) // Wide guides.
 for(let a of [-1,1])box(S,white,0,.018,z+a*.65,3.2,.01,.045)
 for(let x of [-.13,0,.13]){const post=dress(box(S,0xeee1bc,x,.39,z+(z?-.65:.65),.04,.78,.04),'stump');if(!z)wickets3D.push(post)}
 const bail=dress(box(S,yellow,0,.79,z+(z?-.65:.65),.32,.04,.04),'bail');if(!z)wickets3D.push(bail)}
function label(str,bg,fg,w,h,size=68){let a=document.createElement('canvas');a.width=512;a.height=128;let k=a.getContext('2d');if(bg){k.fillStyle=bg;k.fillRect(0,0,512,128)};k.fillStyle=fg;k.font='italic 1000 '+size+'px Arial';k.textAlign='center';k.fillText(str,256,64+size*.35);let tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))}
let ads=[label('SUPER OVER','#13274a','#fff',9,1.25),label('SIX!','#d5ff35','#122648',9,1.25,96)]
let crowd=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),22000),n=0
const terraces=[]
for(let j=0;j<32;j++){
let g=group(S,0,0,-10);terraces.push(g);g.rotation.y=(j+16)*Math.PI/16
for(let l=0;l<2;l++){
let y=l*4
box(g,navy,0,y+1,-50,10.2,2,5)
box(g,white,0,y+1.9,-47.5,9.6,.25,.3)
for(let r=0;r<6;r++)for(let i=0;i<54;i++){
let v=new T.Vector3((i-27)*.178,y+2+r*.43,-48-r*.66).applyAxisAngle(new T.Vector3(0,1,0),g.rotation.y)
crowd.setMatrixAt(n,new T.Matrix4().makeScale(.14,.27,.16).setPosition(v.x,v.y,v.z-10));crowd.setColorAt(n++,new T.Color([white,blue,navy,yellow,0xfa614e,0x55bada][Math.floor(Math.random()*6)]))}
}
box(g,navy,0,9,-50,10.2,.6,9);box(g,white,0,9.3,-50,10.3,.23,9)
let ad=ads[Math.abs(j)%2].clone();g.add(ad);ad.position.set(0,.8,-46)
if(Math.abs(j)%5===3||Math.abs(j)===2&&innerWidth<600){box(g,navy,0,9,-53,.45,19,.5);box(g,navy,0,18,-53,6,3,.4);for(let i=-3;i<=3;i++)for(let r=-1;r<=1;r++)box(g,white,i*.8,18+r*.8,-52.7,.67,.66,.1)}
}
crowd.count=n;S.add(crowd)
const fieldPlayers=[]
// Bake rigid details into one vertex-coloured mesh per moving joint.
const kitMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82})
const facet=new T.SphereGeometry(1,10,7)
let blueCount=0
function rigid(parent,build){
 const positions=[],colors=[]
 function part(c,x,y,z,w,h,d,geo=cube,rz=0,rx=0){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),new T.Vector3(w,h,d))
  const v=new T.Vector3(),color=new T.Color(c)
  for(let i=0;i<(geo.index||geo.attributes.position).count;i++){
   v.fromBufferAttribute(geo.attributes.position,geo.index?geo.index.getX(i):i).applyMatrix4(m)
   positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b)
  }
 }
 function taper(c,x,y,z,top,bottom,h,depth=1){
  part(c,x,y,z,1,h,depth,new T.CylinderGeometry(top,bottom,1,10))
 }
 build(part,taper)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 parent.add(new T.Mesh(g,kitMat))
}
function player(x,z,c,bat=false,official=false){
 const p=group(S,x,0,z),id=bat?blueCount++:fieldPlayers.length
 if(!bat&&!official)fieldPlayers.push(p)
 const keeper=!bat&&id===10,padded=keeper||bat,accent=official?navy:bat?0x46dafa:0x115444
 const toneColor=[0xb56843,0x804129,0xd88a5b,0x9d502f,0x653721][id%5]
 const hair=0x291f24,sole=0x213351,metal=0x8598ae
 const shadow=box(p,0x263729,.09,.028,.08,.38,.008,.24,orb)
 shadow.material.transparent=true;shadow.material.opacity=.32
 rigid(p,(part,taper)=>{
  taper(c,0,1.205,0,.302,.21,.51,.61)
  taper(c,0,.95,0,.21,.236,.16,.66)
  taper(navy,0,.99,0,.223,.225,.045,.67)
  taper(toneColor,0,1.515,0,.093,.103,.16)
  taper(accent,0,1.466,0,.127,.154,.045,.9)
  for(const a of [-1,1]){
   part(accent,a*.115,1.355,-.152,.245,.038,.018,cube,a*.34)
   part(accent,a*.225,1.19,0,.042,.34,.19,cube,-a*.15)
  }
  part(white,-.134,1.404,-.16,.052,.05,.016)
 })
 const number=label(String(bat?(id===2?18:'07'):12+id*3),bat?'#0953be':'#ffb410',bat?'white':'#13274a',.83,.25,104)
 number.geometry=new T.PlaneGeometry(.25,.25)
 number.material.map.repeat.x=.3;number.material.map.offset.x=.35
 number.position.set(0,1.234,.162);number.rotation.x=.105;p.add(number)
 const head=group(p,0,1.704,0);p.head=head;p.number=number
 rigid(head,(part,taper)=>{
  part(toneColor,0,.008,0,.166,.197,.168,facet)
  taper(toneColor,0,-.072,-.012,.16,.114,.16,.96)
  part(hair,0,.043,.072,.172,.161,.133,facet)
  for(const a of [-1,1]){
   part(toneColor,a*.163,-.022,0,.032,.047,.03,facet)
   part(white,a*.064,.003,-.157,.046,.025,.012,facet)
   part(hair,a*.061,.002,-.17,.015,.022,.007,facet)
   part(hair,a*.064,.038,-.16,.066,.013,.014,cube,a*.15)
  }
  part(toneColor,0,-.035,-.171,.027,.034,.028,facet)
  if(id%3===0)taper(hair,0,-.129,-.017,.142,.099,.091,1.05)
  part(id%3===0?0xc1846b:0x743e31,0,-.104,-.151,.061,.009,.009)
  const cap=official?white:bat?navy:c
  part(cap,0,.12,.008,.205,.153,.211,facet)
  taper(cap,0,.095,0,.193,.202,.059,1.04)
  part(cap,0,.074,-.165,.198,.023,.164,facet)
  part(accent,0,.15,-.186,.048,.058,.019,cube,.45)
  if(bat){
   for(const a of [-1,1]){
    part(navy,a*.18,-.004,0,.043,.11,.098,facet)
    part(metal,a*.156,-.078,-.155,.011,.013,.188)
    part(metal,a*.156,-.111,-.245,.012,.09,.012)
   }
   for(const y of [-.077,-.119,-.156])part(metal,0,y,-.245,.322,.01,.012)
  }
 })
 p.arms=[]
 for(const a of [-1,1]){
  const leg=group(p,a*.117,.94,0)
  p[a<0?'frontLeg':'backLeg']=leg
  const knee=leg.knee=group(leg,0,-.418,0)
  rigid(leg,(part,taper)=>{
   taper(official?0x10182a:c,0,-.204,0,.121,.091,.445,1.1)
   part(accent,a*.105,-.208,0,.018,.406,.041,cube,-a*.063)
  })
  rigid(knee,(part,taper)=>{
   taper(official?0x10182a:c,0,-.186,0,.094,.071,.408)
   part(white,0,-.421,-.039,.108,.088,.176,facet)
   part(sole,0,-.483,-.041,.193,.034,.288)
   part(accent,0,-.398,-.15,.133,.029,.048)
   if(padded){
    part(white,0,-.161,-.102,.107,.254,.08,facet)
    for(let i=-1;i<=1;i++)part(0xe1ecf6,.053*i,-.193,-.172,.041,.306,.024)
    part(navy,0,-.012,-.177,.126,.03,.012)
    for(const y of [-.09,-.29])taper(white,0,y,0,.101,.101,.033)
   }
  })
  const arm=group(p,a*.293,1.408,0)
  p.arms.push(arm)
  rigid(arm,(part,taper)=>{
   part(c,0,0,0,.098,.092,.108,facet)
   taper(c,0,-.112,0,.098,.084,.224)
   taper(accent,0,-.207,0,.089,.088,.033)
   taper(toneColor,0,-.263,0,.074,.064,.102)
  })
  const fore=arm.fore=group(arm,0,-.306,0)
  rigid(fore,(part,taper)=>{
   taper(toneColor,0,-.109,0,.071,.047,.257)
   taper(accent,0,-.217,0,.055,.054,.048)
   part(padded?white:toneColor,0,-.293,0,keeper?.112:.072,.084,.075,facet)
   if(padded)for(let j=-1;j<=1;j++)part(0xd9e5f5,j*.038,-.313,-.061,.032,.062,.022)
  })
  arm.rotation.x=keeper?.79:bat?.65:.16
  arm.rotation.z=keeper?-a*.33:a*.09
  fore.rotation.x=keeper?.33:.1
 }
 return p
}
// Solve the two arm segments in the batter's local coordinates.
// Top and bottom hand along the handle, which runs from -.03 down to the
// blade at -.33. They touch, close to the blade.
const GRIPS=[-.115,-.215]
function gripBat(){
 const down=new T.Vector3(0,-1,0)
 man.arms.forEach((arm,i)=>{
  const hand=new T.Vector3(0,GRIPS[i],0).applyQuaternion(bat.quaternion).add(bat.position)
  const axis=hand.sub(arm.position),distance=axis.length()
  axis.normalize()
  const pole=new T.Vector3(i?1:-1,-1,0)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const bend=Math.sqrt(Math.max(0,.306**2-(distance*.5)**2))
  const upper=axis.clone().multiplyScalar(distance/2).addScaledVector(pole,bend)
  const lower=axis.multiplyScalar(distance).sub(upper)
  arm.scale.setScalar(upper.length()/.306)
  arm.fore.scale.setScalar(.306/.293)
  arm.quaternion.setFromUnitVectors(down,upper.normalize())
  arm.fore.quaternion.setFromUnitVectors(down,lower.normalize().applyQuaternion(arm.quaternion.clone().invert()))
 })
}
let man=player(-.55,0,blue,true),bowler=player(2.5,-21,yellow);bowler.rotation.y=Math.PI
player(-7,7,yellow)
player(0,0,yellow);player(0,0,yellow)
for(let x of [-1,1])for(let [a,b] of [[4,4],[17,-3],[23,-9]])player(x*a,b,yellow).rotation.y=Math.PI
player(.24,3.5,yellow)
let bat=group(man,.44,1.04,-.34);man.bat=bat
// The flat face points down the pitch, along the line of the swing.
const willow=group(bat);willow.rotation.y=-Math.PI/2
box(willow,navy,0,-.185,0,.05,.31,.05);box(willow,0xf5ca86,0,-.64,0,.17,.62,.085);box(willow,0xfc5120,0,-.52,.045,.155,.22,.01)
dress(willow,'bat')
embody(man,'striker',{willow:bat})
let striker,partner,reserve,foeBowler=''
function batter(name,number,left=Math.random()<.5){
 return {name,number,hand:left?1:-1}
}
function changeEnds(){
 // Run out on an odd run, it is the partner who goes. The new batter comes in at the keeper's end.
 if(last==='W'){if(risk&&!risk.safe&&runTotal%2)partner=striker;striker=reserve}
 else if(last===1||last===3)[striker,partner]=[partner,striker]
}
// From the bowler end, the unmirrored rig has the blade on screen left (RHB).
// Models can load on the title screen, before a line-up exists. The opener bats left-handed.
function rigSide(){return -(striker?striker.hand:1)}
function setLineup(){
 man.scale.x=rigSide()
 // Turn the guard round with the batting hand, so introductions never show a stale stance.
 if(man.swing)battingPose(0,0,0)
 man.number.scale.x=rigSide()
 const wear=(p,who)=>{if(!kits.bat)return;p.number.material=shirtNumber(battingNumbers[who.number],kits.bat);paint(p,kits.bat,kits.bat.tones[who.tone||0])}
 wear(man,striker)
 runners.forEach((p,i)=>{
  const who=i?partner:striker
  wear(p,who)
  p.scale.x=who.hand;p.number.scale.x=who.hand
 })
 el('partner').textContent='Non-striker · '+partner.name
 el('striker').textContent=striker.name+' · '+(striker.hand===1?'LHB':'RHB')
}
function guardX(){return -.36*rigSide()-crease*.23}
// ---- Shots ----
// Poses are written for a right-hander in pitch space: x to the off side, y up, -z to the bowler,
// measured from the batter's guard. A left-hander is the mirror image. Every shot shares one
// backlift, then has its own contact, mid-swing and finish. Scoring never reads any of this.
// A swipe below about a quarter of a pixel per millisecond counts as soft.
const SOFT=.9,SWING=.14,DWELL=.95,DWELL_PACE=.4,CONTACT=.3
let stroke=null
const vec=(x,y,z)=>new T.Vector3(x,y,z),unit=(x,y,z)=>vec(x,y,z).normalize(),deg=PI/180
// Bat turned so its toe points one way and its face the other.
function batTurn(toe,face){
 const y=toe.clone().negate(),x=face.clone().negate().addScaledVector(y,face.dot(y)).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
}
// Straight bat: swung in the upright plane of the shot. 0 hangs down, 90 points along the shot.
const straightBat=(o,a)=>{const d=vec(Math.sin(o),0,-Math.cos(o)),c=Math.cos(a*deg),n=Math.sin(a*deg)
 return batTurn(d.clone().multiplyScalar(n).add(vec(0,-c,0)),d.multiplyScalar(c).add(vec(0,n,0)))}
// Cross bat: swung around the body. 0 points at the bowler, 90 to the off, -90 to leg.
const crossBat=(a,rise,roll=0)=>{const c=Math.cos(rise*deg),toe=vec(Math.sin(a*deg)*c,Math.sin(rise*deg),-Math.cos(a*deg)*c)
 return batTurn(toe,vec(-Math.cos(a*deg),roll,-Math.sin(a*deg)))}
const pose=(grip,bat,turn,lean,hip,front,back,look,heel=0)=>({grip:vec(...grip),bat,turn,lean,hip:vec(...hip),front:vec(...front),back:vec(...back),look:vec(...look),heel})
function mixPose(a,b,t){
 const out={bat:a.bat.clone().slerp(b.bat,t)}
 for(const k of ['grip','hip','front','back','look'])out[k]=a[k].clone().lerp(b[k],t)
 for(const k of ['turn','lean','heel'])out[k]=a[k]+(b[k]-a[k])*t
 return out
}
// Feet are x, toe direction (0 bowler, 90 off) and z. Hips are x, drop and z.
const BOWLER=[.1,1.35,-6]
const guardFoot=[.02,82,-.25],anchorFoot=[.02,88,.25]
const backlift=back=>pose([.2,1.1,.2],straightBat(0,-128),-1.38,.4,[-.02,.07,back?.1:-.04],
 back?[.02,75,-.16]:[.05,70,-.36],back?[.05,88,.34]:anchorFoot,BOWLER)
// Swipe to shot. docs/SHOTS.md is written from this function by tools/shot_map.cjs.
// soft is a slow swipe; blocked means a soft shot that earned nothing.
function pickShot(a,loft,kind,back,soft=false,blocked=false){
 // Degrees from the bowler: positive to the off side, negative to leg, for either hand.
 const o=Math.atan2(Math.sin(-a*rigSide()),Math.cos(a)),d=Math.round(o/deg*10)/10
 const short=kind==='Bouncer',full=(kind==='Full'||kind==='Yorker')&&!back,behind=Math.abs(d)>=150
 let type,name
 if(blocked&&!loft&&d<62&&d>=-42)type=back?'backDefence':'defence',name=back?'Back-foot defence':'Forward defence'
 else if(d>=100&&full&&!(behind&&!loft))type=behind?'reverseScoop':'reverse',name=behind?'Reverse scoop':loft?'Switch hit':'Reverse sweep'
 else if(d>=115){
  if(loft)type=short?'upperCut':'reverseScoop',name=short?'Upper cut':'Reverse scoop'
  else type=soft?'dab':'lateCut',name=soft?'Late dab':'Late cut'
 }else if(d>=62)type='cut',name=back||short?'Square cut':'Square drive'
 else if(kind==='Yorker'&&loft&&!back&&d<14&&d>=-72)type='helicopter',name='Helicopter shot'
 else if(d>=(back?-30:-42)){
  type=back?'punch':'drive'
  name=d>38?'Cover drive':d>14?'Off drive':d>-14?'Straight drive':'On drive'
  if(back)name=d>14?'Back-foot punch':'Back-foot drive'
  else if(loft&&d>38)type='insideOut',name='Inside-out drive'
 }else if(back&&d>=-62)type='jab',name='Short-arm jab'
 else if(d>=-125){
  if(short&&(loft||d<-95))type='hook',name='Hook shot'
  else if(back||short)type='pull',name='Pull shot'
  else if(full&&d<-72)type=loft?'slog':'sweep',name=loft?'Slog sweep':'Sweep'
  else if(d>=-80)type='flick',name='Flick'
  else type='pull',name='Pull shot'
 }else if(loft)type=short?'hook':'ramp',name=short?'Hook shot':'Ramp shot'
 else if(full&&!behind)type='paddle',name='Paddle sweep'
 else type='glance',name='Leg glance'
 if(loft&&['drive','punch','cut','flick','pull','jab'].includes(type))name='Lofted '+name[0].toLowerCase()+name.slice(1)
 return {type,name,o,loft,back}
}
// The bat turned over in the hands and swung from leg to off.
const reverseBat=(a,rise,roll=0)=>{const c=Math.cos(rise*deg)
 return batTurn(vec(Math.sin(a*deg)*c,Math.sin(rise*deg),-Math.cos(a*deg)*c),vec(Math.cos(a*deg),roll,Math.sin(a*deg)))}
// Contact, mid-swing and finish for one shot. ball is where bat should meet it.
function shotPoses({type,o,loft},ball){
 const sin=Math.sin(o),cos=Math.cos(o),x=ball.x,along=(k,y,z=0)=>[.16+sin*k,y,z-cos*k]
 const meet=(bat,at)=>{const toe=vec(0,-1,0).applyQuaternion(bat);return [at.x-toe.x*.48,at.y-toe.y*.48,at.z-toe.z*.48]}
 const away=[sin*6,1.2,-cos*6],eye=[ball.x,ball.y,ball.z]
 const stepOut=[Math.max(.02,Math.min(.4,x-.14)),40-20*cos+30*Math.max(0,sin),-.62]
 let c,m,f
 if(type==='drive'||type==='punch'){
  const on=type==='drive',front=on?stepOut:[.06,60,-.1],back=on?[.03,80,.24]:[.14,82,.34],mid=on?-.24:.12
  const hit=straightBat(o,loft?14:4)
  c=pose(meet(hit,ball),hit,-1.2,on?.5:.22,[.02,on?.13:.02,mid],front,back,eye,on?.4:0)
  m=pose(along(.38,1.22,mid),straightBat(o,loft?112:92),-1.0,.28,[.03,on?.09:0,mid-.02],front,back,away,.7)
  f=loft?pose([-.06,1.5,mid-.16],straightBat(o,232),-.62,.06,[.02,.03,mid-.03],front,back,away,1)
   :pose(along(.3,1.36,mid),straightBat(o,152),-.88,.14,[.03,.06,mid-.02],front,back,away,.8)
 }else if(type==='flick'){
  const hit=straightBat(-.35,6)
  c=pose(meet(hit,ball),hit,-1.02,.42,[.02,.1,-.2],[.0,38,-.5],anchorFoot,eye,.3)
  m=pose([.0,1.12,-.5],crossBat(-48,14,.4),-.72,.26,[.02,.07,-.2],[.0,30,-.5],anchorFoot,away,.6)
  f=loft?pose([-.2,1.42,-.3],crossBat(-140,34),-.3,.08,[.0,.03,-.2],[.0,25,-.5],anchorFoot,away,1)
   :pose([-.16,1.24,-.42],crossBat(-88,42),-.5,.14,[.01,.05,-.2],[.0,28,-.5],anchorFoot,away,.7)
 }else if(type==='cut'){
  const hit=crossBat(104,-14),front=[-.02,70,-.12],back=[.1,96,.3]
  c=pose(meet(hit,ball),hit,-1.5,.42,[-.1,.1,.12],front,back,eye)
  m=pose([.42,1.12,-.12],crossBat(42,-4),-1.34,.32,[-.08,.08,.1],front,back,away,.2)
  f=pose([.06,1.3,-.34],crossBat(loft?-70:-48,loft?38:22),-1.05,.18,[-.06,.05,.08],front,back,away,.4)
 }else if(type==='lateCut'){
  const hit=crossBat(128,-36),front=[.0,85,.0],back=[.12,105,.36]
  c=pose(meet(hit,ball),hit,-1.78,.5,[-.04,.13,.2],front,back,eye)
  m=pose([.4,.98,.12],crossBat(104,-42),-1.76,.48,[-.04,.13,.2],front,back,[2,.6,2.5])
  f=pose([.38,1.0,.02],crossBat(80,-34),-1.7,.42,[-.04,.11,.2],front,back,[4,.7,5])
 }else if(type==='upperCut'){
  const hit=crossBat(112,12,.7),front=[.08,80,-.06],back=[.18,95,.34]
  c=pose(meet(hit,ball),hit,-1.5,-.08,[-.08,.0,.14],front,back,eye)
  m=pose([.36,1.42,.02],crossBat(104,48,.7),-1.52,-.14,[-.08,.0,.14],front,back,away)
  f=pose([.24,1.52,-.02],crossBat(96,78,.5),-1.5,-.12,[-.08,.0,.14],front,back,away,.2)
 }else if(type==='pull'||type==='hook'){
  const up=type==='hook'?22:loft?16:-4,front=[-.26,18,-.2],back=[.12,46,.3]
  const hit=crossBat(24,type==='hook'?8:-6)
  c=pose(meet(hit,ball),hit,-.62,type==='hook'?.0:.2,[-.06,.05,.1],front,back,eye,.3)
  m=pose([-.2,1.26+up*.004,-.4],crossBat(-62,up),-.12,.06,[-.08,.03,.08],front,back,away,.6)
  f=pose([-.36,1.42,-.06],crossBat(-158,up+22),.3,.0,[-.1,.01,.06],front,back,away,1)
 }else if(type==='sweep'||type==='slog'){
  const front=[Math.max(.04,Math.min(.34,x-.1)),20,-.6],back=[-.02,50,.36],down=type==='slog'?.3:.4
  const hit=crossBat(30,-26)
  c=pose(meet(hit,ball),hit,-.82,.5,[.03,down,-.16],front,back,eye,1)
  m=pose([-.12,.86,-.6],crossBat(-66,type==='slog'?16:-10),-.4,.36,[.02,down,-.17],front,back,away,1)
  f=pose([-.3,1.08,-.3],crossBat(-156,type==='slog'?44:20),-.02,.18,[.0,down-.03,-.17],front,back,away,1)
 }else if(type==='ramp'){
  const front=[.1,45,-.42],back=[.0,60,.28],hit=batTurn(unit(.25,-.18,-.95),unit(0,.9,-.3))
  c=pose(meet(hit,ball),hit,-.75,.5,[.04,.26,-.08],front,back,eye,.6)
  m=pose([.1,1.02,-.48],batTurn(unit(.1,.55,-.83),unit(0,.83,.55)),-.7,.36,[.04,.24,-.08],front,back,[-1,2,3],.6)
  f=pose([.04,1.2,-.38],batTurn(unit(0,.95,-.3),unit(0,.3,.95)),-.72,.22,[.03,.2,-.08],front,back,[-2,2.4,4],.6)
 }else if(type==='defence'||type==='backDefence'){
  // Bat angled down in front of the pad, and no follow-through.
  const on=type==='defence',front=on?stepOut:[.05,68,-.08],back=on?anchorFoot:[.12,85,.34],mid=on?-.24:.12
  const hit=straightBat(0,-16),at=meet(hit,ball)
  c=pose(at,hit,-1.3,on?.56:.3,[.02,on?.15:.04,mid],front,back,eye,on?.35:0)
  m=pose([at[0],at[1]-.02,at[2]-.05],straightBat(0,-20),-1.28,on?.56:.3,[.02,on?.15:.04,mid],front,back,eye,on?.35:0)
  f=pose([at[0],at[1]-.01,at[2]-.03],straightBat(0,-14),-1.28,on?.5:.26,[.02,on?.14:.04,mid],front,back,eye,on?.3:0)
 }else if(type==='insideOut'){
  // Backs away to leg to free the arms, then lifts over cover.
  const hit=straightBat(o,16),front=[-.1,40,-.52],back=[-.24,70,.2]
  c=pose(meet(hit,ball),hit,-1.12,.36,[-.16,.1,-.18],front,back,eye,.4)
  m=pose([.34,1.22,-.44],straightBat(o,112),-.95,.2,[-.15,.06,-.2],front,back,away,.7)
  f=pose([-.02,1.5,-.38],straightBat(o,226),-.7,.04,[-.14,.02,-.2],front,back,away,1)
 }else if(type==='helicopter'){
  // Digs out the yorker, then whips the bat round above the head.
  const hit=straightBat(-.15,12),front=[-.04,30,-.42],back=[.06,72,.28]
  c=pose(meet(hit,ball),hit,-1.0,.42,[-.02,.16,-.1],front,back,eye,.3)
  m=pose([.0,1.2,-.52],crossBat(-30,38,.4),-.6,.16,[-.03,.07,-.1],front,back,away,.6)
  f=pose([-.04,1.66,-.2],crossBat(-196,34),-.28,-.06,[-.04,.0,-.1],front,back,away,1)
 }else if(type==='jab'){
  const front=[-.16,30,-.16],back=[.12,60,.3],hit=crossBat(14,-34)
  c=pose(meet(hit,ball),hit,-.86,.24,[-.02,.05,.1],front,back,eye,.2)
  m=pose([-.02,1.14,-.42],crossBat(-34,4),-.62,.16,[-.03,.04,.09],front,back,away,.3)
  f=pose([-.1,1.2,-.4],crossBat(-66,30),-.5,.12,[-.03,.03,.08],front,back,away,.4)
 }else if(type==='dab'){
  const hit=crossBat(120,-44),front=[.0,85,.0],back=[.12,105,.36],at=meet(hit,ball)
  c=pose(at,hit,-1.72,.48,[-.04,.12,.2],front,back,eye)
  m=pose([at[0],at[1]-.03,at[2]+.02],crossBat(128,-46),-1.74,.5,[-.04,.13,.2],front,back,[2,.6,2.5])
  f=pose([at[0],at[1]-.02,at[2]+.02],crossBat(126,-44),-1.74,.46,[-.04,.12,.2],front,back,[4,.7,5])
 }else if(type==='paddle'){
  const front=[Math.max(.04,Math.min(.3,x-.1)),20,-.55],back=[-.02,50,.34],hit=crossBat(8,-40)
  c=pose(meet(hit,ball),hit,-.88,.56,[.03,.38,-.14],front,back,eye,1)
  m=pose([.02,.8,-.6],crossBat(-34,-34),-.76,.5,[.02,.38,-.14],front,back,[-2,.5,1.5],1)
  f=pose([-.08,.88,-.52],crossBat(-74,-20),-.6,.42,[.02,.36,-.14],front,back,[-4,.6,4],1)
 }else if(type==='reverse'){
  const front=[.06,45,-.55],back=[-.02,62,.34],hit=reverseBat(-14,-24)
  c=pose(meet(hit,ball),hit,-.95,.5,[.0,.38,-.14],front,back,eye,1)
  m=pose([.3,.86,-.5],reverseBat(66,loft?14:-8),-1.2,.38,[.0,.38,-.14],front,back,away,1)
  f=pose([.38,loft?1.2:1.04,-.2],reverseBat(138,loft?42:18),-1.55,.22,[.0,.34,-.13],front,back,away,1)
 }else if(type==='reverseScoop'){
  const front=[.0,50,-.42],back=[-.06,64,.28],hit=batTurn(unit(-.05,-.2,-.95),unit(.45,.85,-.2))
  c=pose(meet(hit,ball),hit,-.95,.5,[-.02,.26,-.08],front,back,eye,.6)
  m=pose([.24,1.0,-.44],batTurn(unit(.4,.5,-.76),unit(.4,.65,.6)),-1.15,.36,[-.02,.24,-.08],front,back,[2,2,3],.6)
  f=pose([.28,1.16,-.3],batTurn(unit(.62,.76,-.1),unit(.1,.05,1)),-1.3,.24,[-.02,.2,-.08],front,back,[3,2.4,4],.6)
 }else{ // Leg glance
  const front=[.0,45,-.4],hit=batTurn(unit(.04,-1,-.12),unit(-.72,0,-.7))
  c=pose(meet(hit,ball),hit,-1.02,.44,[.03,.1,-.14],front,anchorFoot,eye,.2)
  m=pose([.06,.98,-.42],batTurn(unit(-.35,-.88,-.3),unit(-.9,.3,.2)),-.9,.4,[.03,.09,-.14],front,anchorFoot,[-2,.6,1.5],.3)
  f=pose([.02,1.04,-.4],batTurn(unit(-.72,-.6,-.12),unit(-.55,.7,.4)),-.8,.34,[.02,.08,-.14],front,anchorFoot,[-3,.7,4],.4)
 }
 return [c,m,f]
}
// Where the bat meets the ball, in pitch space: near the real ball, within what the shot allows.
const CONTACT_AT={drive:[.04,.5,.28,.75,-.72],punch:[.04,.46,.5,1.05,-.34],flick:[-.05,.3,.3,.62,-.5],cut:[.62,.95,.55,1.15,.06],
 lateCut:[.55,.8,.4,.8,.42],upperCut:[.52,.75,1.35,1.6,.04],pull:[.05,.4,.75,1.25,-.62],hook:[.02,.3,1.3,1.55,-.55],
 sweep:[.12,.44,.22,.45,-.98],slog:[.12,.44,.25,.6,-.98],ramp:[.1,.36,.45,.9,-.95],glance:[-.02,.26,.3,.62,-.42],
 defence:[.04,.42,.26,.6,-.7],backDefence:[.04,.42,.5,1,-.26],insideOut:[.3,.6,.28,.7,-.66],helicopter:[.0,.36,.2,.42,-.62],
 jab:[.0,.36,.7,1.1,-.5],dab:[.55,.8,.4,.8,.4],paddle:[.08,.38,.22,.45,-.85],reverse:[.12,.42,.22,.45,-.94],reverseScoop:[.18,.44,.4,.85,-.92]}
function contactPoint(type){
 const [x0,x1,y0,y1,z]=CONTACT_AT[type],side=rigSide()
 return vec(Math.max(x0,Math.min(x1,(landing-man.position.x)*side)),Math.max(y0,Math.min(y1,height)),z)
}
function playStroke(kind,back,soft=false,blocked=false){
 stroke=pickShot(angle,high,kind,back,soft,blocked)
 stroke.ball=contactPoint(stroke.type);stroke.poses=shotPoses(stroke,stroke.ball)
 // The ball touches the face of the bat, not its middle.
 stroke.touch=stroke.ball.clone().add(vec(-1,0,0).applyQuaternion(stroke.poses[0].bat).multiplyScalar(.14))
 stroke.from=ball.position.clone()
 return stroke
}
// load raises the bat. release runs from the top of the backlift (0) through contact (.3) to the finish (1).
function battingPose(now,load,release){
 const side=rigSide(),ease=t=>t*t*(3-2*t),lift=backlift(stroke?stroke.back:backFoot)
 let k
 if(release>0){
  const [c,m,f]=(stroke||(stroke=Object.assign(pickShot(angle,high,length,backFoot),{idle:true}),stroke.poses=shotPoses(stroke,contactPoint(stroke.type)),stroke)).poses
  // Shots across the line bring the bat round the off side, not behind the head.
  // Reversed shots bring it down the leg side instead.
  const u=(release/CONTACT)**1.4,flip=/reverse/.test(stroke.type),round=flip||/pull|hook|ramp|jab|paddle/.test(stroke.type)
  const wide=round&&release<CONTACT&&Object.assign(mixPose(lift,c,.55),flip?{grip:vec(.12,1,-.3),bat:reverseBat(-96,4)}:
   {grip:vec(.3,/ramp|paddle/.test(stroke.type)?1:1.2,.02),bat:crossBat(108,stroke.type==='hook'?20:6)})
  k=release<CONTACT?wide?u<.5?mixPose(lift,wide,u*2):mixPose(wide,c,u*2-1):mixPose(lift,c,u):release<.58?mixPose(c,m,(release-CONTACT)/(.58-CONTACT)):mixPose(m,f,Math.sin((release-.58)/.42*PI/2))
 }else{
  if(stroke?.idle)stroke=null
  // The guard: bat down behind the back foot, ready for the tap.
  const frame=new T.Quaternion().setFromEuler(new T.Euler(-.075,-1.29,0,'YXZ'))
  const bat=frame.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.035,.08,.49)))
  const guard=pose([0,0,0],bat,-1.29,.5,[-.05,.085,.02],guardFoot,anchorFoot,BOWLER)
  guard.grip.set(.025,1.033,-.316).applyQuaternion(frame).add(vec(0,-.165,0).applyQuaternion(bat))
  k=mixPose(guard,lift,ease(load))
 }
 const frame=new T.Quaternion().setFromEuler(new T.Euler(-.075,k.turn,0,'YXZ')),inverse=frame.clone().invert()
 const local=v=>v.clone().add(vec(0,.022,0)).applyQuaternion(inverse)
 man.rotation.set(-.075,side*k.turn,0,'YXZ');man.position.y=-.022
 bat.quaternion.copy(inverse).multiply(k.bat)
 bat.position.copy(local(k.grip.clone().add(vec(0,.165,0).applyQuaternion(k.bat))))
 // Eyes follow the ball, as far as the neck allows.
 const eye=k.look.clone().sub(vec(k.hip.x,1.55-k.hip.y,k.hip.z)).applyQuaternion(inverse).normalize()
 man.head.rotation.set(Math.max(-.42,Math.min(.5,Math.asin(eye.y))),Math.max(-1.35,Math.min(1.35,Math.atan2(-eye.x,-eye.z))),0,'YXZ')
 man.swing={...k,frame,local,inverse}
 // The code-built legs only suggest the stride; the skinned body places both feet.
 const reach=Math.max(-.5,Math.min(.5,(k.front.z+.25)*.8))
 man.frontLeg.rotation.set(.18,.34,-.17+reach);man.backLeg.rotation.set(.19,-.08,.17+Math.max(-.2,Math.min(.2,(k.back.z-.25)*.8)))
 man.frontLeg.knee.rotation.x=-.33;man.backLeg.knee.rotation.x=-.34
 gripBat()
}
let ball=dress(box(S,0xe01330,0,0,0,.105,.105,.105,orb),'ball');ball.visible=false
const el=id=>document.getElementById(id),action=el('action'),modal=el('modal'),track=el('track')
let broadcast=true,introStart=null,slowCut=false
try{broadcast=localStorage.getItem('superOverView')!=='arcade'}catch{}
const tvCam=new T.PerspectiveCamera(50,1,.1,210)
function viewMode(){
 document.body.setAttribute('data-view',broadcast?'tv':'arcade')
 el('tv').textContent=broadcast?'Broadcast':'Arcade'
 el('tv').setAttribute('aria-pressed',broadcast)
 el('tv').title=broadcast?'Switch to Arcade':'Switch to Broadcast'
 resize()
}
function opening(){
 if(!broadcast||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 introStart=performance.now()
 document.body.className='opening'
 el('intro').hidden=false
 el('headline').textContent=target?'Chase '+target+' runs':'Set the target'
 el('subline').textContent=mine.name+' v '+foe.name+(target?'   •   '+foe.code+' '+opponent+'/'+aiWickets:'')
 ring.visible=false
 guides.forEach(g=>g.visible=false)
 pacePose(-approachMs/1000,false)
 for(const f of fieldPlayers)faceStriker(f)
}
function exitOpening(){
 tapStart=performance.now()
 introStart=null;el('intro').hidden=true;document.body.className='waiting'
 ring.visible=true;guides.forEach(g=>g.visible=true)
 fitPitch()
}
function flyover(now){
 const t=Math.max(0,(now-introStart)/1000)
 if(t>=4){exitOpening();return}
 tvCam.aspect=innerWidth/innerHeight
 tvCam.fov=tvCam.aspect<1?64:48
 if(t<2.6){
  const a=.98-t*.32,r=39-t*3
  tvCam.position.set(Math.sin(a)*r,31-t*6,-10-Math.cos(a)*r)
  tvCam.lookAt(0,0,-10)
 }else{
  tvCam.position.set(4.6-(t-2.6)*.84,1.58,-22.7)
  tvCam.lookAt(bowler.position.x,1.32,bowler.position.z)
  el('headline').textContent=grounds[currentVenue]
  el('subline').textContent=foeBowler+' to '+striker.name
 }
 tvCam.updateProjectionMatrix();show3D(tvCam)
}
el('intro').onclick=exitOpening
el('tv').onclick=()=>{
 if(state!=='ready'||introStart!==null)return
 broadcast=!broadcast
 try{localStorage.setItem('superOverView',broadcast?'tv':'arcade')}catch{}
 viewMode()
 if(broadcast&&!balls.length)opening()
}
function highlightCamera(t){
 const cam=replayCam,b=ball.position
 const dx=-Math.sin(angle),dz=-Math.cos(angle)
 if(last==='W'&&(!caught||!shot?.nearest)){
  cam.position.set(-1.55,1.03,2.1);cam.lookAt(0,.55,.6)
 }else if(caught&&shot?.nearest){
  const p=shot.nearest.obj.position
  cam.position.set(p.x-2.8*dx-1.45*dz,1.25,p.z-2.8*dz+1.45*dx)
  cam.lookAt(p.x,1.36,p.z)
 }else{
  const dist=last===6?7:4
  cam.position.set(b.x-dz*dist-dx*2,Math.max(.65,b.y+1.1-t),b.z+dx*dist-dz*2)
  cam.lookAt(b.x,b.y+.28,b.z)
 }
 cam.updateProjectionMatrix()
}

function resize(){R.setSize(innerWidth,innerHeight);R.setPixelRatio(Math.min(devicePixelRatio,1.6));C.aspect=innerWidth/innerHeight;C.fov=C.aspect<.72?17:14;C.position.set(0,broadcast?5.4:3.65,-40);C.lookAt(0,C.aspect<1?-.24:innerHeight<500?.22:-.14,0);C.updateProjectionMatrix();if(document.body.className==='waiting'||document.body.className==='playing')fitPitch()}
onresize=resize;viewMode()
let runs,wickets,balls,state,start,duration,high=false,audio,muted=false,paused,hit,last,dir,contact
let crease=0,lane=0
const steps=Array.from(el('steps').children)
const guides=Array.from({length:5},(_,i)=>{
 const dot=new T.Mesh(new T.RingGeometry(.048,.085,20),new T.MeshBasicMaterial({color:white,side:T.DoubleSide}))
 dot.position.set(-(i-2)*.23,.055,-.84);dot.rotation.x=-Math.PI/2.65;S.add(dot);return dot
})
function shift(pos){
 if(state!=='ready')return
 crease=Math.min(2,Math.max(-2,pos))
 steps[0].disabled=crease===-2;steps[6].disabled=crease===2
 guides.forEach((dot,i)=>{
 const chosen=crease===i-2,b=steps[i+1]
 b.className=chosen?'active':'';b.textContent=chosen?'●':'○';b.setAttribute('aria-pressed',chosen)
 dot.material.color.setHex(chosen?0xd9ff39:white);dot.scale.setScalar(chosen?1.32:1)
 })
}
steps.forEach((b,i)=>b.onclick=()=>shift(i===0?crease-1:i===6?crease+1:i-3))
const full=el('full')
if(document.fullscreenEnabled){
 full.hidden=false
 full.onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else{
 await document.documentElement.requestFullscreen()
 try{await screen.orientation.lock('landscape')}catch{}
 }
 }catch{full.hidden=true;el('hint').textContent='Fullscreen unavailable here'}
 }
}
let aim=0,spot=.65,windowSize,pace
const directions=Array.from(el('aim').children)
const mapDialog=el('fieldMap')
let mapPause
function toggleMap(){
 stopGesture()
 if(mapDialog.open){
 const elapsed=performance.now()-mapPause
 if(state==='flight')start+=elapsed
 if(state==='result')hit+=elapsed
 mapDialog.close();stadium()
 }else if(!modal.open){
 drawField();mapPause=performance.now();mapDialog.showModal();stadium()
 }
}
el('mapBtn').onclick=el('returnGame').onclick=toggleMap
mapDialog.oncancel=e=>{e.preventDefault();toggleMap()}
mapDialog.onclick=e=>{if(e.target===mapDialog)toggleMap()}
directions.forEach((b,i)=>b.onclick=()=>choose(i-1))
let round,opponent,target,tied,plan,line,length,bounce,height,slow,landing,bag
const ring=new T.Mesh(new T.RingGeometry(.22,.33,48),new T.MeshBasicMaterial({color:0xff3d15,side:T.DoubleSide}))
ring.rotation.x=-Math.PI/2;ring.scale.y=2;S.add(ring)
const types=[['Yorker',1.4,.23],['Full',3.8,.48],['Good length',6,.81],['Bouncer',9,1.55]]
// Keep the entire bounce range inside the measured play area, including safe areas.
function fitPitch(){
 const top=(broadcast?el('tv'):document.querySelector('section')).getBoundingClientRect().bottom+10
 const bottom=Math.min(...[el('track'),el('move'),el('aim'),document.querySelector('nav'),el('msg'),action].filter(o=>{
 const b=o.getBoundingClientRect()
 return !o.hidden&&b.width&&b.left<innerWidth*.61&&b.right>innerWidth*.39
 }).map(o=>o.getBoundingClientRect().top),innerHeight)-14
 C.updateProjectionMatrix()
 C.updateMatrixWorld()
 const y=(h,z)=>(1-new T.Vector3(0,h,z).project(C).y)*innerHeight/2
 const head=y(2.16,0),far=y(0,-9.8)
 const scale=Math.max(.25,Math.min(1,(bottom-top)/(far-head)))
 const offset=Math.max(top-head*scale,Math.min(bottom-far*scale,innerHeight*(1-scale)/2))
 const m=C.projectionMatrix.elements
 m[0]*=scale;m[5]*=scale;m[9]=scale-1+2*offset/innerHeight
 C.projectionMatrixInverse.copy(C.projectionMatrix).invert()
}
let fieldRotation=0,cachedGaps={}
function supportsTouch(device){
 const points=device.navigator?.maxTouchPoints
 return typeof points==='number'?points>0:!!device.matchMedia?.('(any-pointer: coarse)')?.matches
}
const touchDefault=supportsTouch(window)
el('bMode').selectedIndex=touchDefault?2:0
let caught=false,contactMade=false,shot,field=[],angle=0,expert=false,swipe=touchDefault,power=1,gesture
function boundary(a){
 const y=10*Math.cos(a)
 return y+Math.sqrt(43*43-100+y*y)
}
function placeField(){
 // Map axes point right and down, with the striker at the origin.
 const need=target-runs,defend=target&&legalBalls()>=4&&need<=2
 const spread=target&&legalBalls()>=4&&need>=5
 const positions=[[-1.25,20]]
 cachedGaps={}
 if(!balls.length)fieldRotation=(Math.random()-.5)*.32
 const rotation=fieldRotation
 for(let j=0;j<9;j++){
  const a=(j+.5)*2*PI/9+rotation
  const deep=(j%2===0&&j!==4)||spread&&j===3
  const d=deep?boundary(a)*(defend?.58:.86):Math.min(boundary(a)*.64,defend?12:18)
  positions.push([d*Math.sin(a),d*Math.cos(a)])
 }
 positions.push([0,-4])
 // Shade a nearby fielder toward the previous boundary.
 if(shot&&last>=4){
  const options=positions.slice(1,10).sort((a,b)=>Math.hypot(a[0]-shot.x,a[1]-shot.y)-Math.hypot(b[0]-shot.x,b[1]-shot.y))
  options[0][0]=shot.x*.81;options[0][1]=shot.y*.81
 }
 field=positions.map(([x,y],i)=>{
  const obj=fieldPlayers[i]
  obj.position.set(-x,0,-y);faceStriker(obj)
  return {x,y,obj}
 })
}
function reachAt(time){return 1.05+Math.max(0,time-.21)*5.5}
function elevation(d,carry,loft){
 const u=d/carry
 return loft&&u<1?.15+4*u*(1-u)*carry*.17:.15
}
// One trajectory solver for both the assisted map and live shots.
const CLOSE=.06
function trace(a,loft,strength){
 const dx=Math.sin(a),dy=Math.cos(a),rope=boundary(a)
 const carry=loft?62*strength*strength:0
 const speed=(loft?26:34)*strength
 const range=carry+speed*speed/(2*7.8)*(loft?.22:1)
 let end={x:dx*rope,y:dy*rope,d:rope,carry,runs:carry>rope?6:4}
 for(let d=.5;d<=rope;d+=.5){
  const x=dx*d,y=dy*d
  const h=elevation(d,carry,loft)
  if(h>2.3)continue
  const roll=Math.max(0,d-carry),v=loft?speed*.47:speed
  const time=Math.min(d,carry)/speed+(v-Math.sqrt(Math.max(0,v*v-15.6*roll)))/7.8
  const reach=reachAt(time)
  let nearest=null,dist=Infinity
  for(const f of field){
   const r=(x-f.x)**2+(y-f.y)**2
   if(r<dist){dist=r;nearest=f}
  }
  if(dist<=reach*reach||d>=range){
   const collected=time+Math.max(0,Math.sqrt(dist)-reach)/5.5
   // The time the fielding side needs, counted in runs. A small remainder means they only just made it.
   const worth=(collected+d/25)/1.45,runs=d<carry?'W':Math.min(3,Math.floor(worth))
   return {x,y,d,carry,runs,nearest,worth,close:runs>0&&worth-runs<CLOSE}
  }
 }
 return end
}
function pathPoint(a,d=boundary(a)){
 return [100+2.2*d*Math.sin(a),78+2.2*d*Math.cos(a)]
}
function drawField(){
 if(!field.length)return
 const point=(x,y,r,fill,stroke='none')=>'<circle cx="'+(100+x*2.2)+'" cy="'+(78+y*2.2)+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>'
 let gaps='',zones=''
 if(!expert){
  const step=PI/90
  if(cachedGaps[high]!==undefined)gaps=cachedGaps[high]
  else for(let i=0;i<180;i++){
   const a=i*step
   if(trace(a,high,high?Math.sqrt(.83*boundary(a)/62):.95).runs===4)gaps+='M100 78L'+pathPoint(a-step/2)+'L'+pathPoint(a+step/2)+'Z'
  }
  cachedGaps[high]=gaps
  zones=field.map(f=>point(f.x,f.y,2.2*reachAt(Math.hypot(f.x,f.y)/(high?22:31)),'#ffc44345','#ffcd5888')).join('')
 }
 const dots=field.map(f=>point(f.x,f.y,2.85,'#ffbf19','#4f3305')).join('')
 const graphic='<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" fill="#12673e" stroke="#fff"/><circle cx="100" cy="100" r="54" stroke="#d2faca" stroke-dasharray="3 3" fill="#23814c"/><rect x="96" y="76" width="8" height="48" fill="#d7b581"/><path d="'+gaps+'" fill="#c4ff357a" stroke="none"/>'+zones+'<path d="M100 78L'+pathPoint(angle)+'" stroke="white" stroke-dasharray="3 2"/>'+dots+point(0,0,3.4,'#268aff','white')+'</svg>'
 el('mini').innerHTML=graphic;el('largeMap').innerHTML=graphic
 el('expert').textContent=expert?'Expert • On':'Expert • Off'
 el('legend').textContent=expert?'Yellow dots show fielders.':'Lime shows gaps. Amber shows estimated reach.'
 el('flat').className=high?'':'on';el('air').className=high?'on':''
 el('flat').disabled=el('air').disabled=state!=='ready'
}
function pointAim(a){
 angle=a;aim=Math.sin(a)
 directions.forEach((b,i)=>{b.className=Math.cos(a-(i-1)*1.02)>.999?'on':''})
 drawField()
}
function choose(d){if(state==='ready'||state==='flight')pointAim(d*1.02)}
el('flat').onclick=()=>select(false);el('air').onclick=()=>select(true)
el('expert').onclick=()=>{expert=!expert;drawField()}
const diagram=el('largeMap')
function mapAim(e){
 if(state==='result')return
 const r=diagram.getBoundingClientRect()
 pointAim(Math.atan2(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height*.39))
}
diagram.onpointerdown=e=>{diagram.setPointerCapture(e.pointerId);mapAim(e)}
diagram.onpointermove=e=>{if(diagram.hasPointerCapture(e.pointerId))mapAim(e)}
function inputMode(){
 el('pitchInput').hidden=!swipe||state!=='flight'
 el('mode').textContent=swipe?'Swipe mode':'Classic mode'
 el('aim').hidden=swipe||state==='result'
 el('mode').hidden=state!=='ready';el('mode').title=swipe?'Switch to Classic':'Switch to Swipe'
}
el('mode').onclick=()=>{swipe=!swipe;inputMode();fitPitch()}
const trail=el('trail')
function stopGesture(){if(gesture&&state==='flight')action.textContent='SWIPE';gesture=null;trail.hidden=true}
const pitchInput=el('pitchInput')
function eventTime(e){
 const now=performance.now()
 return e.timeStamp>0&&Math.abs(e.timeStamp-now)<1000?e.timeStamp:now
}
function trackSwipe(e){
 if(!gesture||gesture.id!==e.pointerId)return
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
 const d=Math.hypot(dx,dy)
 if(d>=6){
  gesture.dx=dx;gesture.dy=dy
  gesture.speed=Math.max(gesture.speed,d/Math.max(35,eventTime(e)-gesture.time))
  action.textContent='RELEASE'
  // Name the shot this swipe is about to play.
  el('hint').textContent=pickShot(Math.atan2(dx,dy),high,length,backFoot).name+' · Release in green'
  trail.hidden=false
  Object.assign(trail.style,{left:gesture.x+'px',top:gesture.y+'px',width:d+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
 }
}
function cancelSwipe(e){
 if(gesture&&gesture.id===e.pointerId){
  stopGesture()
  if(state==='flight')action.textContent='SWIPE'
 }
}
for(const surface of [pitchInput,action]){
 surface.onpointerdown=e=>{
  if(!swipe||state!=='flight'||gesture||e.isPrimary===false||modal.open||mapDialog.open)return
  e.preventDefault?.()
  try{surface.setPointerCapture(e.pointerId)}catch{}
  gesture={x:e.clientX,y:e.clientY,time:eventTime(e),id:e.pointerId,speed:0}
  el('hint').textContent='Drag to aim · Release in green'
 }
 surface.onpointermove=trackSwipe
 surface.onpointercancel=surface.onlostpointercapture=cancelSwipe
 surface.onpointerup=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  trackSwipe(e)
  const g=gesture,now=eventTime(e)
  stopGesture()
  if(state!=='flight'||modal.open||mapDialog.open)return
  if(!g.speed){
   el('hint').textContent='Drag a little farther, then release'
   action.textContent='SWIPE'
   return
  }
  angle=Math.atan2(g.dx,g.dy);aim=Math.sin(angle)
  power=Math.min(1.06,.78+.48*g.speed)
  // Allow a short flick started in green to finish just beyond the band.
  const release=(now-start-approachMs)/duration
  const began=(g.time-start-approachMs)/duration
  const timing=release>1+windowSize&&Math.abs(began-1)<=windowSize&&now-g.time<=210?began:release
  resolve(timing)
  drawField()
 }
}
action.onclick=R.domElement.onclick=()=>{if(!bowling&&(state==='ready'||!swipe))act()}
// Extras. A wide or a no-ball adds a run and is bowled again, so it never counts towards the six.
// balls holds what the scoreboard shows: 0 to 6, W, Wd, Nb, or Nb+4 for a no-ball hit for four.
let ballExtra='',freeSaved=false,calls=[]
const isExtra=v=>typeof v==='string'&&/^(Wd|Nb)/.test(v)
const legalBalls=()=>balls.filter(v=>!isExtra(v)).length
const offBat=v=>isExtra(v)?+v.slice(3)||0:v
// Past the painted line on the off side, or down leg behind the batter. side is +1 for a right-hander.
const WIDE={off:.9,leg:.6}
const isWide=(end,side)=>end*side>WIDE.off||end*side<-WIDE.leg
// How often the computer's bowler strays, out of 100.
const WIDES=6,NO_BALLS=3
function aiExtra(){const roll=Math.random()*100;return roll<WIDES?'Wd':roll<WIDES+NO_BALLS?'Nb':''}
function umpireCalls(result,extra){
 if(extra==='Wd')return ['Wd']
 const hit=result===4||result===6||result==='W'?[result]:[]
 return extra==='Nb'?['Nb',...hit,'FH']:hit
}
function prepare(){
 placeField();drawField()
 ballExtra=gameType==='nets'?'':aiExtra()
 // An extra is bowled again, so it does not use up one of the six planned deliveries.
 let [kind,side,change]=ballExtra?[Math.floor(Math.random()*4),Math.floor(Math.random()*3)-1,false]:bag.pop()
 if(gameType==='nets'&&netLength>=0)kind=netLength
 line=side;slow=change
 const [name,meters,h]=types[kind]
 length=name;height=h
 bounce=(20-meters)/19.55
 lane=line===0?0:line*(Math.random()<.5?1:2)
 landing=-lane*.23
 if(ballExtra==='Wd'){
  const off=Math.random()<.65,end=rigSide()*(off?1.02+Math.random()*.3:-.7-Math.random()*.25)
  landing=end;line=-Math.sign(end);lane=line*(off?4:3)
 }
 ring.position.set(landing,.04,-meters);ring.visible=true
 plan=['Far left','Left','Middle','Right','Far right'][Math.max(-2,Math.min(2,lane))+2]+' · '+name+(slow?' · Slower ball':'')
}
// Player meshes look down local -Z. Aim from world positions, not map coordinates.
function faceStriker(p){
 p.rotation.order='YXZ'
 p.rotation.y=Math.atan2(p.position.x-man.position.x,p.position.z-man.position.z)
}
const approachMs=960
const launch=new T.Vector3(1,2,-20)
function bowlingHand(target){
 return bowler.arms[1].fore.localToWorld(target.set(0,-.31,-.06))
}
// One run-up and delivery action for both innings. direction mirrors the approach side;
// lean carries the bowling-arm mirror into the sideways tilt.
function runUp(seconds,active,approachMs,direction,lean){
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ramp=(a,b)=>{const t=clamp((seconds-a)/(b-a));return t*t*(3-2*t)}
 const approach=clamp(1+seconds*1000/approachMs)
 const gather=ramp(-.45,-.19),plant=ramp(-.21,0),recover=ramp(.22,.68)
 const bound=Math.sin(PI*clamp((seconds+.37)/.31))
 const follow=ramp(0,.23)-recover
 const step=Math.sin((seconds+approachMs/1000)*15.8)
 const run=(active?1:0)*(1-gather)
 const p=bowler,guideArm=p.arms[0],deliveryArm=p.arms[1]
 p.position.set(direction*(2.5-1.25*approach+.32*follow),.19*bound+.045*run*step*step,-26+6*approach)
 p.rotation.x=-.08*run+.1*bound-.29*follow
 p.rotation.z=lean*(.09*bound-.12*follow)
 faceStriker(p)
 const legLift=gather-plant
 p.frontLeg.rotation.x=.73*run*step+1.06*legLift+.27*(plant-recover)
 p.backLeg.rotation.x=-.73*run*step-.48*legLift-.87*follow
 p.frontLeg.knee.rotation.x=-.65*run*Math.max(0,-step)-.74*legLift
 p.backLeg.knee.rotation.x=-.65*run*Math.max(0,step)-.88*follow
 guideArm.rotation.x=.18-.62*run*step+2.52*(gather-plant)-.62*follow
 guideArm.fore.rotation.x=.13+.84*run+.5*follow
 deliveryArm.rotation.x=.18+.62*run*step-1.36*gather-2.06*plant-2.25*ramp(0,.24)-.6131853*recover
 deliveryArm.rotation.z=.09+.22*legLift-.46*follow
 deliveryArm.fore.rotation.x=.1*(1-gather)+.82*run+.46*follow+.1*recover
}
function pacePose(seconds,active){runUp(seconds,active,approachMs,1,1)}
function prepareRelease(){
 man.position.x=guardX();man.position.z=backFoot?.13:-.13
 pacePose(0,true)
 bowlingHand(launch)
 pacePose(-approachMs/1000,true)
}

function flight(t){
 let u=t/bounce,v=(t-bounce)/(1-bounce)
 let y=t<bounce?launch.y*(1-u)+.115*u+.8*u*(1-u):.115+(height-.115)*v+.55*(1-bounce)*v*(1-v)
 ball.position.set(t<bounce?launch.x*(1-u)+landing*u:landing,Math.max(.115,y),-20+19.55*t+(launch.z+20)*Math.max(0,1-u))
}
let innings=[],lineup=[],aiBalls=[]
const shotColor={0:'#c5d0dd',1:'#55d7ff',2:'#55d7ff',3:'#55d7ff',4:'#d7ff42',6:'#ffb436',W:'#ff7486'}
function scoreStrip(name,total,out,items){
 return '<div class="strip"><span>'+name+'</span><strong>'+total+'/'+out+'</strong><div>'+Array.from({length:Math.max(6,items.length)},(_,i)=>{
  const value=items[i]
  return '<span style="color:'+(shotColor[value]||(/W$/.test(value)?shotColor.W:isExtra(value)?'#ffc46b':'#7086a2'))+'">'+(value??'–')+'</span>'
 }).join('')+'</div></div>'
}
function scorecard(){
 el('totals').innerHTML=scoreStrip(mine.name,runs,wickets,balls)+scoreStrip(foe.name,opponent,aiWickets,aiBalls)
 const rows=lineup.map((player,index)=>{
  const faced=innings.filter(d=>d.player===player)
  const sum=faced.reduce((s,d)=>s+(d.result==='W'?d.ran||0:d.result),0)
  const count=n=>faced.filter(d=>d.result===n).length
  const status=innings.some(d=>d.out===player)?'Run out':faced.some(d=>d.result==='W'&&!d.out)?(faced.at(-1).point?'Caught':'Bowled'):index===2&&!faced.length&&wickets===0?'Did not bat':'Not out'
  return '<tr><th scope="row">'+player.name+'<span>'+status+'</span></th><td>'+sum+'</td><td>'+faced.length+'</td><td>'+count(4)+'</td><td>'+count(6)+'</td><td>'+(faced.length?(100*sum/faced.length).toFixed(1):'–')+'</td></tr>'
 }).join('')
 el('figures').innerHTML=rows
 el('aiTab').hidden=gameType!=='full'
 el('batHead').textContent=mine.name+' batting'
 el('aiTab').className=''
 el('aiTab').onclick=()=>{
  showWheel(false)
  el('cardTab').className='';el('aiTab').className='on'
  el('batHead').textContent=foe.name+' batting'
  el('figures').innerHTML=squad.map(p=>{
   const faced=aiLog.filter(o=>o.batter===p.name)
   const status=faced.find(o=>o.reason)?.reason||(p.faced?'Not out':'Did not face')
   return '<tr><th>'+p.name+'<span>'+status+'</span></th><td>'+p.score+'</td><td>'+p.faced+'</td><td>'+faced.filter(o=>o.result===4).length+'</td><td>'+faced.filter(o=>o.result===6).length+'</td><td>'+(p.faced?(p.score*100/p.faced).toFixed(1):'–')+'</td></tr>'
  }).join('')
 }
 el('cardTab').onclick=()=>{el('figures').innerHTML=rows;el('batHead').textContent=mine.name+' batting';showWheel(false)}
 el('ballList').innerHTML=innings.map((d,i)=>'<button data-ball="'+i+'">'+(i+1)+' · '+d.player.name+' <span style="color:'+shotColor[d.result]+'">'+d.result+'</span></button>').join('')
 drawWheel(-1);showWheel(false)
}
function drawWheel(selected){
 const lines=innings.map((d,i)=>{
  if(!d.point)return ''
  const x=100+d.point.x*2.15,y=78.5+d.point.y*2.15
  return '<g opacity="'+(selected<0||selected===i?1:.14)+'" stroke="'+shotColor[d.result]+'" stroke-width="2.2"><line x1="100" y1="78.5" x2="'+x+'" y2="'+y+'"/><circle cx="'+x+'" cy="'+y+'" r="2.6" fill="'+shotColor[d.result]+'"/></g>'
 }).join('')
 el('spokes').innerHTML=lines
 const d=innings[selected]
 el('wheelNote').textContent=d?(!d.point?(d.result==='W'?'Bowled':'Missed')+' · No contact':(d.loft?'Lofted':'Grounded')+' · '+(d.out?d.out.name+' run out':d.result==='W'?'Caught':d.result+' run'+(d.result===1?'':'s'))):lines?'Select a ball to isolate its path.':'No bat contact this over.'
 el('ballList').querySelectorAll?.('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
}
function showWheel(on){
 el('aiTab').className=''
 el('cardTable').hidden=on;el('wheel').hidden=!on
 el('cardTab').className=on?'':'on';el('wheelTab').className=on?'on':''
 el('cardTab').setAttribute('aria-pressed',!on);el('wheelTab').setAttribute('aria-pressed',on)
}
el('wheelTab').onclick=()=>{drawWheel(-1);showWheel(true)}
el('cardTab').onclick=()=>showWheel(false)
el('ballList').onclick=e=>{
 const btn=e.target.closest('button[data-ball]')
 if(btn)drawWheel(btn.getAttribute('aria-pressed')==='true'?-1:Number(btn.dataset.ball))
}

let aiWickets
function simulate(limit=Infinity){
 aiBalls=[];let total=0,out=0
 for(let i=0;i<6&&out<2&&total<limit;i++){
 const r=[0,1,1,1,2,2,2,4,4,6,-1][Math.floor(Math.random()*11)]
 aiBalls.push(r<0?"W":r);if(r<0)out++;else total+=r
 }
 aiWickets=out;return total
}
let backFoot=false
function stance(back){
 if(state!=='ready')return
 backFoot=back
 for(const key of ['front','back']){
 const active=(key==='back')===back
 el(key).className=active?'on':''
 el(key).setAttribute('aria-pressed',active)
 }
}
el('front').onclick=()=>stance(false)
el('back').onclick=()=>stance(true)
function footFactor(){
 if(length==='Good length')return 1
 return backFoot===(length==='Bouncer')?1.2:.68
}
let tapStart=0,lastTap=-1,lastBeat=-1
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')
const dust=Array.from({length:6},()=>{const dot=box(S,0xefcc88,0,0,0,.016,.016,.016);dot.visible=false;return dot})
el('buzzChoice').hidden=!window.navigator?.vibrate
// Decode samples once per page. A missing clip falls back to the procedural kit.
const clips={},channels={},levels={master:80,match:90,crowd:58,music:55}
let ambience=null,releaseSound=false
function volume(){
 if(!channels.master)return
 for(const key in levels){
  const value=key==='master'&&(muted||document.hidden)?0:levels[key]/100
  channels[key].gain.setTargetAtTime(value,audio.currentTime,.02)
 }
}
for(const key in levels){
 const slider=el(key+'Volume')
 try{const saved=localStorage.getItem('mix.'+key);if(saved!==null)levels[key]=Math.min(100,Math.max(0,+saved||0))}catch{}
 slider.value=levels[key]
 slider.oninput=()=>{
  levels[key]=Number(slider.value);volume()
  try{localStorage.setItem('mix.'+key,slider.value)}catch{}
 }
}
function playClip(name,level=1,rate=1,bus='match',loop=false,pan=0){
 if(!clips[name]||!audio)return false
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=clips[name];source.loop=loop
 source.playbackRate.value=rate;gain.gain.value=level
 source.connect(gain)
 if(pan&&audio.createStereoPanner){
  const stereo=audio.createStereoPanner()
  stereo.pan.value=pan;gain.connect(stereo);stereo.connect(channels[bus])
 }else gain.connect(channels[bus])
 source.start()
 return {source,gain}
}
function stadium(){
 if(!ambience&&clips.stands)ambience=playClip('stands',0,1,'crowd',true)
 if(!ambience)return
 const closeFinish=legalBalls()>=4&&(!target||target-runs<=6*(6-legalBalls()))
 const value=modal.open||mapDialog.open||state==='end'?.035:
  state==='flight'?.085:state==='result'?.12:closeFinish?.27:.17
 ambience.gain.gain.setTargetAtTime(value,audio.currentTime,.22)
}
function unlock(){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return
 if(!audio){
  audio=new Context()
  for(const bus in levels)channels[bus]=audio.createGain()
  channels.match.connect(channels.master);channels.crowd.connect(channels.master);channels.music.connect(channels.master)
  const limiter=audio.createDynamicsCompressor()
  limiter.threshold.value=-7;limiter.ratio.value=6
  channels.master.connect(limiter);limiter.connect(audio.destination)
  volume()
  for(const name of 'willow1 willow2 bounce1 bounce2 step1 step2 step3 block edge glove tap stumps stands four six applause gasp'.split(' ')){
   fetch('audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>audio.decodeAudioData(data)).then(buffer=>{
    clips[name]=buffer
    if(name==='stands')stadium()
   }).catch(()=>{})
  }
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
document.addEventListener?.('visibilitychange',volume)
function sample(name,level=1,rate=1,bus='match'){
 if(muted)return true
 return !!playClip(name,level,rate*(.965+.07*Math.random()),bus)
}

function thump(freq,level){
 if(muted||!audio)return
 const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(freq*.45,now+.09)
 o.connect(g);g.connect(channels.match||audio.destination)
 g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0001,now+.11)
 o.start();o.stop(now+.12)
}
function idleTap(now){
 if(reduced?.matches)return
 const elapsed=Math.max(0,now-tapStart),phase=elapsed%2600
 const idx=phase<800?0:1,delta=phase-(idx?1050:550)
 const touch=Math.max(0,1-Math.abs(delta)/230)**2
 bat.rotation.z=.49-.37*touch
 const toe=new T.Vector3(0,-.95,0)
 const floor=bat.localToWorld(toe.clone()).y
 bat.position.y+=(.025-floor)*touch
 gripBat()
 const key=Math.floor(elapsed/2600)*2+idx
 if(delta>=0&&delta<165&&lastTap!==key){
  lastTap=key;if(!sample('tap',.22,1.15))thump(390,.11)
 }
 const at=bat.localToWorld(toe)
 dust.forEach((dot,i)=>{
  dot.visible=delta>=0&&delta<170
  if(dot.visible){
   const t=delta/170
   dot.position.set(at.x+Math.cos(i)*t*.13,.025+.32*t*(1-t),at.z+Math.sin(i)*t*.13)
  }
 })
}
function pressureBpm(){
 const remaining=6-legalBalls()
 if(remaining===1)return 150
 if(remaining===2)return 120
 return (target&&target-runs>remaining*2)||wickets?95:70
}
function setMeter(meter,center,radius){
 meter.className=''
 meter.style.setProperty('--spot',center*100+'%')
 meter.style.setProperty('--radius',radius*100+'%')
 meter.style.setProperty('--beat',0)
 lastBeat=-1
}
function pulseMeter(now,meter=track,origin=start,bpm=pressureBpm()){
 const phase=Math.max(0,now-origin)*bpm/60000
 const t=phase%1
 const pulse=Math.max(0,1-Math.abs(t-.09)/.09,.74-Math.abs(t-.35)/.12)
 meter.style.setProperty('--beat',reduced?.matches?0:pulse)
 const key=Math.floor(phase)*2+(t>=.28?1:0)
 if(key===lastBeat)return
 lastBeat=key
 if(el('beatSound').checked)thump(key%2?105:86,key%2?.1:.17)
 if(el('buzz').checked)window.navigator?.vibrate?.(key%2?9:17)
}
function delivery(){
 stepSound=-1;bounced=false;releaseSound=false
 dust.forEach(dot=>dot.visible=false)
 let next
 do next=.44+Math.random()*.39
 while(Math.abs(next-spot)<.095)
 spot=next
 power=1;duration=(swipe?125:0)+(slow?1260:840)+Math.random()*150
 windowSize=(swipe?1.35:1)*[1.12,1,.84,.72,.6][Math.min(4,Math.abs(lane-crease))]*footFactor()*(high?.046:.067)*(1-.18*Math.random())
 if(swipe)windowSize=Math.max(windowSize,95/duration)
 pace=spot/duration
 setMeter(track,spot,windowSize*spot)
}
function tone(f,t=.1){if(!audio||muted)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(channels.match||audio.destination);g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+t);o.start();o.stop(audio.currentTime+t)}
el('sound').onclick=()=>{muted=!muted;if(!muted)unlock();volume();el('wave').style.display=muted?'none':''}
function select(h){if(state!=='ready')return;high=h;drawField();el('ground').className=h?'':'on';el('loft').className=h?'on':''}
el('ground').onclick=()=>select(false);el('loft').onclick=()=>select(true)
function board(){
 if(gameType==='nets'){
  el('score').textContent=runs+' runs';el('target').textContent=practiceBalls
  el('goal').textContent='FACED';el('left').textContent='∞'
  el('dots').innerHTML=balls.map(v=>'<i>'+v+'</i>').join('');return
 }
 el('score').textContent=runs+'/'+wickets;el('left').textContent=6-legalBalls()
 el('dots').innerHTML=Array.from({length:Math.max(6,balls.length)},(_,i)=>'<i style="color:'+(/W$/.test(balls[i])?'#ff8181':isExtra(balls[i])?'#ffc46b':'#dbff48')+'">'+(balls[i]??'·')+'</i>').join('')
}
function ui(a,m,h){
el('tv').disabled=state!=='ready';stadium()
document.body.className=state==='ready'?'waiting':'playing'
el('move').hidden=state!=='ready'
guides.forEach(g=>g.visible=state==='ready')
action.textContent=a;el('deliveryText').textContent=m;el('hint').textContent=h;inputMode();track.hidden=state!=='flight';document.querySelector('nav').hidden=state!=='ready';action.disabled=state==='result'}
function progress(){if(gameType==='nets')return 'Practice · '+practiceBalls+' balls';return target? (target-runs)+' needed from '+(6-legalBalls())+' balls':'Bat first · Set a target'}
function ready(){
 tapStart=performance.now();lastTap=-1
 setLineup();man.position.x=guardX()
 state='ready';ball.visible=false;board();prepare()
 ui(freeHit?'FREE HIT':balls.length?'NEXT BALL':'PLAY BALL',plan,(freeHit?'Free hit: only a run out counts · ':'')+progress()+(gameType==='nets'||freeHit?'':' · '+(2-wickets)+' wickets left'));fitPitch()
}
function begin(n,batFirst,actual){
 toss.close()
 document.body.className='waiting'
 clearEnding();signal()
 ;[striker,partner,reserve]=mine.batters.slice(0,3).map((p,i)=>({...batter(p.name,i,p.left),tone:i}))
 foeBowler=foe.bowlers[Math.floor(Math.random()*foe.bowlers.length)].name
 dressSides(true)
 innings=[];lineup=[striker,partner,reserve]
 modal.close();round=n;shot=null;last=null;tied=false;runs=wickets=0;balls=[];freeHit=false
 opponent=batFirst?null:actual??simulate();target=opponent===null?null:opponent+1
 el('goal').textContent=target?foe.code+' '+opponent+'/'+aiWickets+' · TARGET':'ROUND';el('target').textContent=target||n
 bag=[0,1,2,3,1,2].map((k,i)=>[k,i%3-1,i===4])
 for(let i=5;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 ready();shift(0);stance(false);select(false);choose(0);if(gameType!=='nets')opening()
}
const toss=el('toss'),coin=el('coin'),choiceA=el('tossA'),choiceB=el('tossB')
toss.oncancel=e=>e.preventDefault()
function tossOptions(title,detail,a,first,b,second){
 el('tossTitle').textContent=title
 el('tossDetail').textContent=detail
 choiceA.textContent=a;choiceA.onclick=first;choiceA.disabled=!first
 choiceB.hidden=!second;choiceB.textContent=b||'';choiceB.onclick=second||null
 if(toss.open&&first)choiceA.focus()
}
function restart(){
 if(tied&&gameType==='bat')return launchMode('bat')
 if(tied)return startRound(round+1,!!target)
 clearEnding();modal.close();stopGesture()
 state='toss';document.body.className='tossing'
 const initialFace=Math.random()<.5?'0deg':'180deg'
 coin.className=''
 coin.style.setProperty('--start',initialFace)
 coin.style.setProperty('--land',initialFace)
 const youCall=Math.random()<.5
 const sides=['Heads','Tails']
 function flip(call){
  const result=Math.random()<.5?0:1
  const won=(call===result)===youCall
  const called=(youCall?'You called ':foe.name+' called ')+sides[call]
  tossOptions(called,'The coin is in the air…','Flipping…',null)
  coin.style.setProperty('--land',result?'1620deg':'1440deg')
  if(!reduced?.matches)coin.className='flipping'
  tone(1320,.13)
  setTimeout(()=>{
   coin.className=''
   tone(880,.11)
   const detail=called+' · '+sides[result]+' landed'
   if(won){
    tossOptions('You won the toss',detail+'. Set a target or chase theirs.',
     'Bat first',()=>startRound(1,true),'Bat second',()=>startRound(1,false))
   }else{
    const batFirst=Math.random()<.5
    tossOptions(foe.name+' won the toss',detail+'. They chose to bat '+(batFirst?'second.':'first.'),
     batFirst?'Bat first · Set a target':'Bat second · Chase',()=>startRound(1,batFirst))
   }
  },reduced?.matches?50:1250)
 }
 if(youCall)tossOptions('Your call','Pick a side. The winner chooses who bats first.','Heads',()=>flip(0),'Tails',()=>flip(1))
 else{
  const call=Math.random()<.5?0:1
  tossOptions(foe.name+' calls '+sides[call],'You have '+sides[1-call]+'. The winner chooses who bats first.','Flip coin',()=>flip(call))
 }
 toss.showModal()
}

function popup(end){
 stopGesture()
 paused=performance.now()
 if(end){
 if(!target&&gameType!=='full')opponent=simulate(runs+1)
 tied=runs===opponent
 }
 el('title').textContent=end?(tied?'Scores level':runs>opponent?'You win!':'You lose'):'Super Over'
 el('info').textContent=end?'Super Over '+round+' · '+mine.name+' '+runs+'/'+wickets+' in '+legalBalls()+' balls · '+foe.name+' '+opponent+'/'+aiWickets+'. '+(tied?'Another Super Over. You bat '+(target?'first.':'second.'):''):'Tap Broadcast or Arcade between balls to switch views (V). Chase the target or set a score to defend. Each innings ends after six balls or two wickets. Ties reverse the batting order for another Super Over. Move along the crease with Q/E or tap a dot before Play Ball. Match the green marker to the red bounce line for full reach. Three or more steps away risks a miss. Open Field (M) and drag to set aim. Tap the mode button to switch. In Swipe mode drag on the pitch or Swipe pad in the shot direction and release in green. Faster swipes add power. Classic uses A/S/D or the map for aim, then tap Swing. Space uses your current aim. Before starting each ball, choose Front foot (F) for full balls and yorkers or Back foot (B) for bouncers to widen the green zone. Either works for good length. Keep yorkers grounded and loft bouncers. Slower balls take longer. Press Space to start, then swing in green.'
 modal.className=end?'results':''
 el('postgame').hidden=!end
 if(end){
  el('info').textContent='Super Over '+round+' · '+(tied?'Level scores. You bat '+(target?'first':'second')+' next.':(runs>opponent?mine:foe).name+' won by '+((runs>opponent)===Boolean(target)?(2-(runs>opponent?wickets:aiWickets))+' wicket'+((runs>opponent?wickets:aiWickets)===1?'':'s'):Math.abs(runs-opponent)+' run'+(Math.abs(runs-opponent)===1?'':'s')))
  if(tied&&gameType==='bat')el('info').textContent='Scores level · Start another chase'
  scorecard();ending()
  if(!tied)recordMatch()
  if(!tied&&gameType!=='legacy')el('info').textContent+=' · '+awards()
 }
 el('mixer').hidden=end;el('beatOptions').hidden=end;el('resume').hidden=end;el('reset').textContent=tied&&gameType!=='bat'?'Next Super Over':end?'Play again':'Restart';modal.showModal();stadium()
}
el('help').onclick=()=>popup(false);el('reset').onclick=()=>{modal.close();if(tied)restart();else launchMode(gameType)}
function resumeGame(){if(state==='end')return mainMenu();start+=performance.now()-paused;modal.close();stadium()}
el('resume').onclick=resumeGame;modal.oncancel=e=>{e.preventDefault();resumeGame()}
const replayCam=new T.PerspectiveCamera(48,1,.04,180)
const rope=new T.Mesh(new T.RingGeometry(42.83,43.08,128),new T.MeshBasicMaterial({color:white,side:T.DoubleSide}))
rope.rotation.x=-PI/2;rope.position.set(0,.024,-10);S.add(rope)
const shade=box(S,0x101722,0,.04,0,.16,.006,.12,orb)
shade.material.transparent=true
const trailDots=Array.from({length:18},(_,i)=>{
 const dot=new T.Mesh(orb,new T.MeshBasicMaterial({color:0xffdf57,transparent:true,opacity:.9-i*.045}))
 dot.scale.setScalar(.065-i*.002);dot.visible=false;S.add(dot);return dot
})
const runners=[-1,1].map(side=>{
 const p=player(side*.72,0,blue,true)
 p.visible=false
 const blade=bat.clone();dress(blade.children[0],'bat');p.add(blade);blade.position.set(.35,.95,-.25);blade.rotation.x=.9
 p.arms[1].rotation.x=.55;p.blade=blade
 return p
})
const battingNumbers=['07','18','31']
const banner=el('announcement'),skip=el('skip')
let replayLength,announced,actors=[],sounds=[],recent=[],stamp=0
function effects(now){
 shade.visible=ball.visible
 if(!ball.visible){recent=[]}
 else{
  const h=ball.position.y
  shade.position.set(ball.position.x,.036,ball.position.z)
  shade.material.opacity=.52/(1+h*.36)
  if(now-stamp>26){
   if(!recent.length||recent[0].distanceTo(ball.position)>.13)recent.unshift(ball.position.clone())
   else recent.pop()
   recent.length=Math.min(18,recent.length);stamp=now
  }
 }
 trailDots.forEach((dot,i)=>{
  dot.visible=!!recent[i]&&(state==='result'||i<5)
  if(dot.visible)dot.position.copy(recent[i])
 })
}
function noise(seconds,frequency,volume,attack,delay=0,bus="match"){
 if(!audio||muted)return
 const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*seconds),audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.8+.12*Math.sin(i*.0013)+.08*Math.sin(i*.0027))
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 src.buffer=buffer;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.85
 src.connect(filter);filter.connect(gain);gain.connect(channels[bus]||audio.destination)
 const time=audio.currentTime+delay
 gain.gain.setValueAtTime(.0001,time);gain.gain.linearRampToValueAtTime(volume,time+attack)
 gain.gain.exponentialRampToValueAtTime(.0001,time+seconds)
 src.start(time);sounds.push(src)
}
function announce(){
 announced=true;banner.hidden=false
 if(risk)board()
 if(caught&&!muted&&!playClip('glove',1.05,.85,'match',false,aim*.78)){noise(.12,1100,.95,.006);tone(175,.11)}
 if(last==='W'&&!caught&&(!specialOut||risk)&&!sample('stumps',1.05,1.06)){noise(.19,2400,.72,.003);tone(310,.14)}
 if(last!==0){
  const reaction=bowling?(last==='W'?'six':last>=4?'gasp':'applause'):last===6?'six':last===4?'four':last==='W'?'gasp':'applause'
  if(sample(reaction,last===6?1:last===4?.78:last==='W'?.9:.38,1,'crowd'))return
  const level=last>=4||last==='W'?.32:.12
  noise(2.1,720,level,.28,.07,'crowd');noise(1.85,1450,level*.56,.34,.1,'crowd')
  for(let j=0;j<12;j++)noise(.13,2200,.09,.004,.15+j*.044,'crowd')
 }
}
// Independent of the eleven players used by the interception model.
const umpire=player(-.87,-22.6,0xe53244,false,true)
umpire.rotation.y=PI-.04
umpire.number.visible=false
rigid(umpire.head,(part,taper)=>{
 taper(white,0,.095,0,.344,.353,.032)
 taper(white,0,.184,0,.17,.215,.156)
 taper(navy,0,.14,0,.215,.22,.045)
})
const finger=box(umpire.arms[0].fore,0xd88a5b,0,-.415,0,.039,.156,.042)
for(const p of runners)embody(p,'striker')
fieldPlayers.forEach((p,i)=>embody(p,i===10?'keeper':'fielder',{upright:p===bowler,tone:[0xb56843,0x804129,0xd88a5b,0x9d502f,0x653721][i%5]}))
embody(umpire,'umpire',{upright:true,tone:0xd88a5b,finger})
const umpireBody=skinned.find(e=>e.p===umpire)
const CALL_TIME=1.35
// What the umpire signals: W out, 4, 6, Wd wide, Nb no-ball, FH free hit.
function signal(t=-1,call=last){
 const up=Math.min(1,Math.max(0,t/.34)),ease=up*up*(3-2*up),points=t>=0&&(call==='W'||call==='FH')
 finger.visible=points&&up>.45
 if(umpireBody.pointing)umpireBody.mesh.geometry=points&&t>.05?umpireBody.pointing:umpireBody.open
 umpire.arms.forEach((arm,i)=>{
  const side=i?1:-1
  arm.rotation.set(.11,0,side*.1,'YXZ')
  arm.fore.rotation.set(.12,0,0)
  if(t<0)return
  if(call===6||call==='W'&&!i){
   arm.rotation.x=.11+ease*(PI-.11)
   arm.rotation.z=side*(.1+.09*ease)
   arm.fore.rotation.x=.12*(1-ease)
  }else if(call===4&&!i){
   arm.rotation.x=.11+ease*(PI/2-.11)
   arm.rotation.y=ease*(.84*Math.cos(Math.max(0,t-.3)*6.6)-.28)
   arm.fore.rotation.x=.14
  }else if(call==='Wd'||call==='Nb'&&!i){
   // Both arms straight out for a wide, one for a no-ball.
   arm.rotation.x=.11*(1-ease);arm.rotation.z=side*(.1+1.45*ease);arm.fore.rotation.x=.12*(1-ease)
  }else if(call==='FH'&&!i){
   // The raised finger draws circles overhead.
   const turn=Math.max(0,t-.3)*8.5
   arm.rotation.x=.11+ease*(PI-.11)+ease*.26*Math.sin(turn)
   arm.rotation.z=side*(.1+ease*(.05+.26*Math.cos(turn)))
   arm.fore.rotation.x=.12*(1-ease)
  }
 })
}
const callText={Wd:'WIDE',Nb:'NO BALL',FH:'FREE HIT'}
function officialCut(t,call=last){
 signal(t,call)
 banner.textContent=callText[call]||(calls.length>1?{4:'FOUR!',6:'SIX!'}[call]:resultText)||''
 ball.visible=false;effects(0)
 el('replayFlag').hidden=true;banner.hidden=false
 replayCam.aspect=innerWidth/innerHeight
 replayCam.fov=replayCam.aspect<1?59:39
 // Step back for outstretched arms on a narrow screen.
 replayCam.position.set(-1.29,1.48,-19.34-.29*t+(replayCam.aspect<1&&(call==='Wd'||call==='Nb')?1:0))
 replayCam.lookAt(-.87,1.38,-22.6)
 replayCam.updateProjectionMatrix()
 show3D(replayCam)
}
// Follow replay time so a skip never leaves scheduled running sounds behind.
let runStep=-1,fieldImpact=false
function fieldSound(name,level,rate,pan){
 if(!audio||muted)return
 const clip=playClip(name,level,rate,'match',false,pan)
 if(clip)sounds.push(clip.source)
}
function fieldAudio(q,A,running){
 if(slowCut)return
 if(running&&q<runsDone()){
  const step=Math.floor(q/.17)
  if(step!==runStep){
   runStep=step
   fieldSound('step'+(step%3+1),.21,1.07+(step%2)*.09,step%2?.32:-.32)
  }
 }
 if(fieldImpact||q<A-.02)return
 fieldImpact=true
 if(!contactMade&&last!=='W')fieldSound('glove',.53,.91,0)
 if(contactMade&&typeof last==='number'&&last<4)
  fieldSound('glove',.45,1.08,aim*.78)
}
function scorePhrase(notes,tempo,list){
 if(!audio||muted||!audio.createOscillator)return
 const at=audio.currentTime+.02
 for(const [beat,midi,len,level] of notes){
  const osc=audio.createOscillator(),gain=audio.createGain(),begin=at+beat*tempo,end=begin+len*tempo
  osc.type=midi<55?'sine':'triangle'
  osc.frequency.value=440*2**((midi-69)/12)
  gain.gain.setValueAtTime(.0001,begin);gain.gain.exponentialRampToValueAtTime(level,begin+.022)
  gain.gain.exponentialRampToValueAtTime(.0001,end)
  osc.connect(gain);gain.connect(channels.music);osc.start(begin);osc.stop(end+.01);list.push(osc)
  if(list===endingNotes)osc.onended=()=>{
   const i=list.indexOf(osc)
   if(i>=0)list.splice(i,1)
   if(!list.length&&list===endingNotes)el('stopTune').hidden=true
  }
 }
}
let endingNotes=[],stepSound=-1,bounced=false
function stopMusic(){
 for(const note of endingNotes)note.stop()
 endingNotes=[]
 el('stopTune').hidden=true
}
function clearEnding(){
 stopMusic()
 el('confetti').innerHTML=''
}
function ending(){
 clearEnding()
 if(tied){
  scorePhrase([[0,60,2,.105],[1,67,2,.09],[2,69,3,.08]],.25,endingNotes)
  el('stopTune').hidden=!endingNotes.length
  return
 }
 if(runs>opponent){
  scorePhrase([[0,48,4,.12],[0,64,1.8,.13],[.75,67,1.7,.11],[1.5,72,2,.13],
   [3,55,2,.1],[3,71,1.6,.1],[4,72,2,.11],[5,48,6,.14],[5,64,5,.09],[5,67,5,.08],[5,76,6,.11]],.255,endingNotes)
  el('stopTune').hidden=!endingNotes.length
  if(!reduced?.matches)el('confetti').innerHTML=Array.from({length:84},(_,i)=>
   '<span style="left:'+Math.random()*100+'%;background:'+['#daff39','#ffb72a','#29caff','#ff5d8a','#ffffff'][i%5]+';animation-duration:'+(1.7+Math.random()*1.8)+'s;animation-delay:'+Math.random()*.9+'s;--drift:'+(Math.random()*24-12)+'vw"></span>').join('')
  return
 }
 if(!audio||muted)return
 // Short original descending minor phrase over a soft bass line.
 scorePhrase([[0,50,2,.055],[0,69,.9,.09],[.75,65,.85,.08],[1.5,64,.65,.075],[2,46,2,.045],[2,62,1.7,.08],[3.5,60,.75,.06],[4,45,1.4,.05],[4,57,1.15,.07],[5,50,2.6,.055],[5,62,2.5,.075],[5,65,2.1,.03]],.58,endingNotes)
 el('stopTune').hidden=!endingNotes.length
}
el('stopTune').onclick=stopMusic
function matchAudio(t){
 if(!audio||muted)return
 if(t>=0&&!releaseSound){releaseSound=true;noise(.18,880,.055,.04)}
 const step=Math.floor((performance.now()-start)/205)
 if(t<0&&step>stepSound){stepSound=step;if(!sample('step'+(step%3+1),.18+.025*step,.95))thump(124,.055)}
 if(t>=bounce&&!bounced){bounced=true;if(!sample(slow?'bounce2':'bounce1',.62,slow?.91:1.06))thump(245,.14)}
}

// The camera stays on the batter while the shot is played, then the ball is followed. The replay
// clock runs slowly during that time so ball and fielders carry on without a jump.
let impact=null
const dwelling=()=>contactMade&&!!stroke
function replayClock(raw){
 if(!dwelling())return raw
 const t=raw-SWING
 return t<=0?0:t<DWELL?t*DWELL_PACE:t-DWELL*(1-DWELL_PACE)
}
const showTime=q=>dwelling()?q+SWING+DWELL*(1-DWELL_PACE):q
function strokeCamera(raw){
 const side=rigSide(),t=Math.min(1,raw/(SWING+DWELL)),cam=replayCam,tall=innerWidth<innerHeight
 cam.aspect=innerWidth/innerHeight;cam.fov=tall?44:36
 cam.position.set(man.position.x+side*(2.05-.25*t),1.32,-4.55+.35*t);cam.lookAt(man.position.x+side*.14,1.0,-.12)
 cam.updateProjectionMatrix()
 // The ball reaches the bat first, then leaves along the path the score used.
 const at=stroke.touch.clone();at.x=man.position.x+side*at.x
 if(raw<SWING)ball.position.copy(stroke.from).lerp(at,raw/SWING)
 else{const d=Math.hypot(ball.position.x-landing,ball.position.z+.45);ball.position.add(at.sub(vec(landing,height,-.45)).multiplyScalar(Math.max(0,1-d/7)))}
 ball.visible=true;man.visible=true
 for(const p of runners)p.visible=false
}
// When the ball is stopped, and when the batters finish running. The rest of the replay is the throw.
let stopAt=0,throwIn=0,tight=false
const tightRun=()=>tight
const collectAt=()=>stopAt
// Runs being run in this replay, when the first one starts, and when each is finished.
let runTotal=0,runStart=0
const RUN_ENDS=[0,2.04,3.5,4.9]
const runsDone=()=>runStart+RUN_ENDS[runTotal]
// ---- Calling a run ----
// The safe runs are taken anyway. Whenever a shot is fielded, a button offers one more, however slim the
// chance. Tap it and the batters go. Leave it and they stay.
let offer=null,risk=null
// How likely the extra run is. worth is the time the fielding side needs, counted in runs.
const runChance=shot=>.08+.84*Math.max(0,Math.min(1,shot.worth-shot.runs))
function offerRun(){
 offer=risk=null;el('runCall').hidden=true
 if(bowling||!contactMade||freeSaved||!shot?.nearest||!(shot.worth>=0)||![0,1,2].includes(last)||shot.runs!==last)return
 if(target&&runs>=target)return
 // A fielder too far off to get the throw in makes the run certain.
 const sure=last>0&&stopAt+1.1>RUN_ENDS[last+1]
 offer={sure,chance:sure?1:runChance(shot),until:last?runsDone()-.7:.9}
}
function showOffer(raw,q){
 const button=el('runCall')
 if(!offer)return
 if(q>=offer.until)return stay()
 if(raw<SWING+.08)return
 if(offer.opened===undefined){
  const level=offer.chance>.68?0:offer.chance>.42?1:2
  offer.opened=q;button.className=['good','risky','long'][level]
  button.innerHTML='<small>'+['Quick single?','Second run?','Third run?'][last]+'</small><b>RUN</b><span>'+['Good chance','Risky','Long shot'][level]+'</span><i></i>'
  button.hidden=false;el('skipHint').hidden=true;tone(660,.07)
 }
 button.style.setProperty('--left',1-(q-offer.opened)/(offer.until-offer.opened))
}
function stay(){offer=null;el('runCall').hidden=true;el('skipHint').hidden=false}
function takeRun(){
 if(state!=='result'||offer?.opened===undefined)return
 const q=Math.max(0,replayClock((performance.now()-hit)/1000)),{chance,opened,until,sure}=offer
 if(q>=until)return stay()
 // A quick call helps a little.
 const safe=sure||Math.random()<Math.min(.97,chance+.08-.12*Math.min(1,(q-opened)/(until-opened))),before=last,entry=innings.at(-1)
 stay();risk={safe,before}
 runTotal=before+1;if(!before)runStart=Math.max(q,stopAt-.94) // Wait a moment if the fielder has far to go.
 // Either way it is close unless the chance was good. Out: the throw wins. Safe: he is just in.
 tight=!safe||chance<.68
 throwIn=safe?runsDone()+(tight?.1:.4):Math.max(runsDone()-.35,stopAt+.75);if(safe)throwIn=Math.max(throwIn,stopAt+.75);replayLength=Math.max(throwIn,runsDone())+.8
 const extra=ballExtra==='Nb'?'Nb+':''
 if(safe){runs++;last=before+1;entry.result=last;balls[balls.length-1]=extra?extra+last:last}
 else{
  wickets++;last='W';specialOut='Run out'
  // The batter running to the keeper's end is out: the partner on an odd run, the striker on an even one.
  Object.assign(entry,{result:'W',ran:before,out:runTotal%2?partner:striker})
  balls[balls.length-1]=extra+(before||'')+'W'
 }
 banner.textContent=(extra?'NO BALL · ':'')+(safe?(tight?'SAFE! · ':'')+last+(last===1?' RUN':' RUNS'):'RUN OUT!')
 resultText=banner.textContent;calls=umpireCalls(last,ballExtra);announced=false;banner.hidden=true
 if(!muted)unlock()
}
let resultText=''
function beginReplay(){
 el('shotName').hidden=!stroke||!contactMade;el('shotName').textContent=stroke?stroke.name:''
 slowCut=false;runStep=-1;fieldImpact=false
 if(high&&contactMade&&!muted){
  const swell=playClip('stands',0,1.13,'crowd')
  if(swell){
   const now=audio.currentTime
   swell.gain.gain.linearRampToValueAtTime(.36,now+.85)
   swell.gain.gain.linearRampToValueAtTime(0,now+1.43)
   sounds.push(swell.source)
  }
 }
 el('replayFlag').hidden=true
 runStart=0;runTotal=last>0&&last<4?last:0
 replayLength=last===6?2.55:last===4?2.1:caught?2.05:last==='W'||last==='Wd'?1.5:last===0?contactMade?1.85:1.3:runsDone()+.55
 tight=false
 stopAt=last===0&&contactMade?.96:last>0&&last<4?runsDone()-.36:.74*replayLength
 if(shot?.nearest&&contactMade){
  // Give him time to get there. He is timed from where he stands, as the bowler has followed through.
  const at=shot.nearest.obj.position,need=Math.hypot(at.x+shot.x,at.z+shot.y)/9+.75,late=Math.max(0,need-stopAt)
  // On a tight run the throw comes in just behind the diving batter.
  tight=!!shot.close&&last>0&&last<4&&need<runsDone()-.5
  stopAt=tight?Math.max(need,runsDone()-.86):stopAt+late;replayLength+=late
 }
 throwIn=replayLength-.04
 if(tight){
  throwIn=Math.max(runsDone()+.1,stopAt+.82);replayLength=throwIn+.75
 }
 announced=false;recent=[];banner.hidden=true
 banner.textContent=caught?'CAUGHT!':last==='W'?'BOWLED!':last===6?'SIX!':last===4?'FOUR!':last===0?'DOT BALL':last+(last===1?' RUN':' RUNS')
 if(last==='Wd')banner.textContent='WIDE!'
 else if(tightRun())banner.textContent='SAFE! · '+banner.textContent
 else if(freeSaved)banner.textContent='NOT OUT · '+(ballExtra==='Nb'?'NO BALL':'FREE HIT')
 else if(ballExtra==='Nb')banner.textContent='NO BALL · '+banner.textContent
 calls=umpireCalls(last,ballExtra);resultText=banner.textContent
 offerRun()
 skip.hidden=false;document.body.className='replaying'
 actors=[]
 for(const f of fieldPlayers){
  f.traverse(o=>actors.push([o,o.position.clone(),o.rotation.clone(),o.visible]))
 }
 for(const w of wickets3D)actors.push([w,w.position.clone(),w.rotation.clone(),true])
}
function finishReplay(){
 if(state!=='result')return
 stay()
 stroke=null;impact=null;el('shotName').hidden=true
 signal();el('replayFlag').hidden=true;skip.hidden=true;banner.hidden=true
 for(const p of [...fieldPlayers,...runners])p.lean=p.stoop=0
 for(const p of runners){p.rotation.x=0;p.children[0].visible=true}
 for(const [o,p,r,v] of actors){o.position.copy(p);o.rotation.copy(r);o.visible=v}
 for(const src of sounds)src.stop()
 sounds=[];actors=[];recent=[]
 for(const p of runners)p.visible=false
 man.visible=true;ball.visible=false;effects(0)
 document.body.className='playing'
 if(bowling){bowling.after();return}
 if(gameType==='nets'){
  practiceBalls++
  if(last==='W')wickets=0
  if(!bag.length){bag=[0,1,2,3,1,2].map((k,i)=>[k,i%3-1,i===4]).sort(()=>Math.random()-.5);balls=[];innings=[]}
  ready();return
 }
 if(target&&runs>=target||wickets===2||legalBalls()===6){
  state='end'
  if(gameType==='full'&&!target)interval('You',runs,wickets,balls,()=>startBowling(runs+1))
  else popup(true)
 }
 else {changeEnds();ready()}
}
el('runCall').onclick=e=>{e.stopPropagation();takeRun()}
// While a run is on offer, a tap anywhere else means no.
const skipOrStay=()=>{if(!offer)finishReplay();else if(offer.opened!==undefined)stay()}
skip.onclick=e=>{e.stopPropagation();skipOrStay()}
// Fielding. Every pose comes from the replay clock, so it can be skipped, slowed or shown again.
const RUN_SPEED=7.6,REACT=.15,RAMP=.3
const smooth=(v,a=0,b=1)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const mixAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
// Speed up, hold, slow down. He runs faster than usual only when the ball would beat him.
function runPlan(d,by=Infinity,top=RUN_SPEED){
 const v=Math.max(.01,Math.min(top,d/RAMP),d/Math.max(RAMP,by-REACT-RAMP))
 return {d,v,time:d/v+RAMP,delay:0}
}
function runAt(plan,q){
 const {d,v,time}=plan,t=Math.max(0,Math.min(time,q-REACT-plan.delay)),left=time-t
 return t<RAMP?[v*t*t/(2*RAMP),v*t/RAMP]:left<RAMP?[d-v*left*left/(2*RAMP),v*left/RAMP]:[v*(t-RAMP/2),v]
}
// One full stride covers 3.4 metres, so the feet follow the ground instead of a clock.
function sprint(p,distance,speed){
 const k=Math.min(1,speed/6),phase=distance*2*PI/3.4,swing=Math.sin(phase),lift=Math.cos(phase)
 p.frontLeg.rotation.x=k*(.1+.8*swing);p.backLeg.rotation.x=k*(.1-.8*swing)
 p.frontLeg.knee.rotation.x=-k*(.22+1.35*Math.max(0,lift));p.backLeg.knee.rotation.x=-k*(.22+1.35*Math.max(0,-lift))
 p.arms.forEach((arm,i)=>{
  const side=i?1:-1
  arm.rotation.set(.11+k*(side*.8*swing),0,side*.1,'YXZ');arm.fore.rotation.set(.12+1.3*k,0,0)
 })
 p.position.y=.07*k*Math.max(0,Math.abs(swing)-.55)/.45
 p.lean=.2*k;p.stoop=0
}
const homeOf=p=>actors.find(a=>a[0]===p)[1]
// Run from his fielding position to a spot: turn, go, then square up to the ball.
function fielderRun(p,x,z,q,plan,face){
 const from=homeOf(p),dx=x-from.x,dz=z-from.z,[done,speed]=runAt(plan,q),k=plan.d?done/plan.d:0
 const start=REACT+plan.delay,end=start+plan.time
 sprint(p,done,speed)
 p.position.x=from.x+dx*k;p.position.z=from.z+dz*k
 // Turn from the batter to the way he runs, then to the ball. Each turn takes the short way round.
 const watch=Math.atan2(from.x-man.position.x,from.z-man.position.z),way=Math.atan2(-dx,-dz)
 const y=plan.d>1.2?watch+mixAngle(0,way-watch,1)*smooth(q,start-.1,start+.18)+mixAngle(0,face-way,1)*smooth(q,end-.32,end):mixAngle(watch,face,smooth(q,0,.35))
 p.rotation.set(0,y,0,'YXZ')
}
// Down to the ball at time A, then up and through the throw. Returns the moment it leaves his hand.
function gatherAndThrow(p,q,A){
 const release=A+.36,wind=smooth(q,A+.1,A+.28),letGo=smooth(q,A+.28,release+.06),after=smooth(q,release+.1,release+.5)
 const down=smooth(q,A-.26,A-.02)*(1-smooth(q,A+.05,A+.26))
 if(down||wind){
  p.stoop=down;p.position.y=0
  const [left,right]=p.arms
  right.rotation.x=.11+2.45*wind-1.9*letGo-.5*after;right.fore.rotation.x=.12+1.5*wind-1.4*letGo
  left.rotation.x=.11+1.35*wind*(1-letGo);left.fore.rotation.x=.12
  p.lean=(.42*letGo-.14*wind)*(1-after)
  p.frontLeg.rotation.x=.42*wind*(1-after);p.backLeg.rotation.x=-.4*wind*(1-after);p.backLeg.knee.rotation.x=-.35*letGo*(1-after)
 }
 return release
}
// Everyone else watches the ball. Those in the deep move to back up, and the keeper comes to the stumps.
function supportPlay(q,A,x,z,busy,throwAt){
 for(const f of fieldPlayers){
  if(f===busy||f===bowler)continue
  const from=homeOf(f),keeper=f===fieldPlayers[10],gap=Math.hypot(x-from.x,z-from.z)
  if(keeper){
   fielderRun(f,0,1.3,q,runPlan(Math.hypot(from.x,1.3-from.z),A,5),Math.atan2(-x,1.3-z))
   if(throwAt&&q>throwAt-.4)cupHands(f,smooth(q,throwAt-.4,throwAt-.08))
  }else{
   const share=Math.hypot(from.x,from.z)>14&&gap>9?Math.min(7,gap*.35)/gap:0
   fielderRun(f,from.x+(x-from.x)*share,from.z+(z-from.z)*share,q,runPlan(gap*share,Infinity,5),Math.atan2(from.x-x,from.z-z))
  }
 }
}
function cupHands(p,k){
 p.arms.forEach((arm,i)=>{arm.fore.rotation.x=.12-.02*k;arm.rotation.order='XZY';arm.rotation.x=1.5*k;arm.rotation.z=(i?-1:1)*.48*k})
}
// Between the wickets. A batter speeds up, slows to touch down, turns and goes again. After the last
// run he carries on past the stumps and comes to a stand.
const PITCH_RUN=17.6,NEAR=-1.2,OVERRUN=2
function carryBat(p,distance,speed){
 const k=Math.min(1,speed/6),swing=Math.sin(distance*2*PI/4),lift=Math.cos(distance*2*PI/4)
 p.frontLeg.rotation.x=k*(.08+.8*swing);p.backLeg.rotation.x=k*(.08-.8*swing)
 p.frontLeg.knee.rotation.x=-k*(.2+1.25*Math.max(0,lift));p.backLeg.knee.rotation.x=-k*(.2+1.25*Math.max(0,-lift))
 p.arms[0].rotation.x=.11-k*.75*swing;p.arms[1].rotation.x=.45+k*.35*swing
 p.arms[0].fore.rotation.x=.12+1.1*k;p.arms[1].fore.rotation.x=.3+.4*k
 p.position.y=.06*k*Math.max(0,Math.abs(swing)-.55)/.45
 p.lean=.2*k
 p.blade.position.copy(new T.Vector3(0,-.293,0).applyQuaternion(p.arms[1].fore.quaternion).add(p.arms[1].fore.position).applyQuaternion(p.arms[1].quaternion).add(p.arms[1].position))
 p.blade.rotation.x=1.26+.18*swing*k
}
// Flat out along the ground with the bat stretched ahead. k goes from running to fully down.
function dive(p,k){
 if(!k)return
 p.rotation.order='YXZ';p.rotation.x=-1.46*k
 p.position.y=p.position.y*(1-k)+.34*k+.28*Math.sin(k*PI)
 p.lean*=1-k
 for(const leg of [p.frontLeg,p.backLeg]){leg.rotation.x*=1-k;leg.knee.rotation.x=leg.knee.rotation.x*(1-k)-.25*k}
 p.arms.forEach((arm,i)=>{arm.rotation.x+=((i?2.75:2.3)-arm.rotation.x)*k;arm.fore.rotation.x*=1-k})
 p.children[0].visible=k<.5
}
function batterRun(p,q,far){
 // Every run but the last is timed the same way whatever follows, so taking one more never jumps.
 const since=Math.max(0,q-runStart),n=[2,1,0].find(k=>k<runTotal&&since>=RUN_ENDS[k]),each=RUN_ENDS[n+1]-RUN_ENDS[n],t=since-RUN_ENDS[n],final=n===runTotal-1,up=.35,down=.25
 const top=PITCH_RUN/(each-(up+down)/2),stop=2*OVERRUN/top,reach=each-down/2
 let done,speed
 if(t<up){done=top*t*t/(2*up);speed=top*t/up}
 else if(!final&&t>each-down){const left=each-t;done=PITCH_RUN-top*left*left/(2*down);speed=top*left/down}
 else if(t<=reach||!final){done=top*(t-up/2);speed=top}
 else{const over=Math.min(stop,t-reach);done=PITCH_RUN+top*over*(1-over/(2*stop));speed=top*(1-over/stop)}
 const away=(n+far)%2===0
 // The batter running to the keeper's end dives. He lands full length, so his feet stop short.
 let fall=0
 if(final&&!away&&tightRun()){
  const slide=.55,short=PITCH_RUN-(risk&&!risk.safe?2.1:.6),from=short/top+up/2-slide/2,left=Math.max(0,from+slide-t)
  if(t>from){done=short-top*left*left/(2*slide);speed=top*left/slide}
  fall=smooth(t,from-.16,from+.16)
 }
 p.rotation.x=0;p.children[0].visible=true
 p.position.x=far?.72:-.72
 p.position.z=away?NEAR-done:NEAR-PITCH_RUN+done
 // He turns through the touchdown: half before it, half after.
 let turned=n
 if(n&&t<.2)turned=n-.5+.5*Math.sin(t/.2*PI/2)
 if(!final&&t>each-.2)turned=n+.5-.5*Math.sin((each-t)/.2*PI/2)
 p.rotation.y=(far+turned)*PI
 carryBat(p,n*PITCH_RUN+done,speed);dive(p,fall)
}
function playReplay(q){
 const cam=replayCam,clamp=x=>Math.max(0,Math.min(1,x))
 const pct=clamp(q/replayLength),A=collectAt(),u=clamp(q/A)
 const dx=-Math.sin(angle),dz=-Math.cos(angle)
 const running=runTotal>0
 fieldAudio(q,A,running)
 const boundaryHit=last===4||last===6
 const bowled=last==='W'&&!caught&&!specialOut
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?64:43
 ball.visible=true
 let d=shot?shot.d:4
 const travel=last===4?u*(2-u):u
 const distance=d*travel
 const b=ball.position
 if(contactMade){
  b.set(landing*(1-travel)+dx*distance,Math.max(.115,height*(1-travel*10),elevation(distance,shot.carry,high)),dz*distance-.45*(1-travel))
  // A chance taken on a free hit is not a catch, so the ball comes down to him.
  if(!caught&&!boundaryHit)b.y=Math.max(.115,b.y*(1-smooth(u,.7,1)))
 }else b.set(landing,Math.max(.18,height-.18*u),-.45+4*u)
 if(boundaryHit){
  if(last===6){
   supportPlay(q,A,dx*d,dz*d)
   b.y=Math.max(b.y,4*u*(1-u)*10+u*5)
   cam.position.set(b.x-6*dx+dz*3,Math.max(1.7,b.y*.72),b.z-6*dz-dx*3)
   cam.lookAt(b.x,b.y-.55,b.z)
  }else{
   const defender=field.reduce((a,f)=>Math.hypot(f.x+dx*d,f.y+dz*d)<Math.hypot(a.x+dx*d,a.y+dz*d)?f:a)
   const p=defender.obj
   const side=defender.x*dz-defender.y*dx>0?-1:1,from=homeOf(p)
   // He sprints for the rope and dives only if he can get there. Otherwise he chases it all the way.
   const x=dx*(d-1)+dz*side*1.5,z=dz*(d-1)-dx*side*1.5,far=Math.hypot(x-from.x,z-from.z),plan=runPlan(far,Infinity,8.4)
   const spare=A-REACT-plan.time
   if(spare>0)plan.delay=Math.min(spare,.5)
   const reach=REACT+plan.delay+plan.time,slide=reach<A+.2?smooth(q,reach-.5,reach-.12):0,across=Math.atan2(side*dz,-side*dx)
   fielderRun(p,x,z,q,plan,across)
   if(slide){
    p.position.y=slide*.36;p.lean*=1-slide
    p.rotation.y=mixAngle(Math.atan2(from.x-x,from.z-z),across,slide);p.rotation.x=-1.48*slide
    for(const arm of p.arms){arm.fore.rotation.x*=1-slide;arm.rotation.x+=(PI-arm.rotation.x)*slide}
   }
   p.children[0].visible=slide===0
   supportPlay(q,A,dx*d,dz*d,p)
   cam.position.set(b.x-dx*3+side*dz*4,b.y+1.25,b.z-dz*3-side*dx*4)
   cam.lookAt(b.x,b.y+.48,b.z)
  }
 }else if(shot?.nearest){
  const f=shot.nearest,p=f.obj
  // The ball is taken half a metre in front of him, so he stops just behind its line.
  const back=caught?0:.5,x=-shot.x+dx*back,z=-shot.y+dz*back,from=homeOf(p),throws=!caught&&(!specialOut||risk)
  fielderRun(p,x,z,q,runPlan(Math.hypot(x-from.x,z-from.z),A-(caught?.2:.12)),caught?Math.atan2(dx,dz):Math.atan2(x,z-.3))
  if(caught){
   const grab=clamp((u-.45)/.55),reach=smooth(q,A-.5,A-.06)
   if(reach){cupHands(p,reach);p.stoop=.22*smooth(q,A-.06,A+.08)*(1-smooth(q,A+.12,A+.4))}
   b.y=b.y*(1-grab)+1.4*grab
   b.x-=dx*.54*grab;b.z-=dz*.54*grab
  }else if(throws){
   const release=gatherAndThrow(p,q,A),hand=smooth(q,A+.04,A+.24),fly=clamp((q-release)/(throwIn-release))
   if(hand)b.lerp(p.arms[1].fore.localToWorld(new T.Vector3(0,-.31,-.05)),hand)
   if(fly){
    const away=Math.hypot(x,z-.8)
    b.set(x*(1-fly),2+(1-2)*fly+Math.min(4,away*.09)*4*fly*(1-fly),z+(.8-z)*fly)
   }
   supportPlay(q,A,-shot.x,-shot.y,p,throwIn)
  }
  if(caught)supportPlay(q,A,-shot.x,-shot.y,p)
  cam.position.set(p.position.x-dx*(5-2*pct)+dz*1.2,1.65,p.position.z-dz*(5-2*pct)-dx*1.2)
  cam.lookAt(p.position.x,1.1,p.position.z)
 }else{
  cam.position.set(2.8,1.2,-1+u*2);cam.lookAt(0,.65,bowled?.65:1.6)
  if(!bowled&&!specialOut&&!contactMade){
   // Watch a wide one from its own side, so it passes in front of the batter.
   if(Math.abs(landing)>.55){cam.position.set(Math.sign(landing)*(cam.aspect<1?2.7:3.1),1.45,-3.4+u);cam.lookAt(landing*.7,.85,2.6)}
   // The keeper moves across and takes it.
   const keeper=fieldPlayers[10],from=homeOf(keeper),take=smooth(q,A-.4,A-.05)
   fielderRun(keeper,landing,from.z,q,runPlan(Math.abs(landing-from.x),A-.1,6),0)
   if(take){cupHands(keeper,take);b.y=b.y*(1-take)+1.24*take}
   b.z=Math.min(b.z,from.z-.45)
  }
  if(bowled){
   const fall=clamp((u-.27)*2)
   wickets3D.forEach((w,i)=>{
    w.rotation.x=fall*(1.45+i*.1)
    w.position.z=.65+fall*(.33+i*.15)
    w.position.y=i===3?.79*(1-fall)+3.5*fall*(1-fall):.39*(1-fall)+.04*fall
   })
  }
 }
 if(specialOut==='Stumped'||specialOut==='Caught behind'){
  const keeper=fieldPlayers[10]
  sprint(keeper,2.55*smooth(u),specialOut==='Stumped'?6*u*(1-u)*2:0);keeper.position.z=3.6-2.55*smooth(u);keeper.position.y=0
  keeper.arms.forEach(arm=>arm.rotation.x=1.3*u)
  if(specialOut==='Stumped'){
   man.position.z=-1.12
   wickets3D[3].position.y=.79-.7*clamp((u-.8)*5)
  }
  b.z=Math.min(b.z,keeper.position.z-.25)
  cam.position.set(3,1.4,1.8);cam.lookAt(0,.67,.45)
 }
 if(specialOut==='Run out'&&!risk&&pct>.52){
  const dash=clamp((pct-.52)/.38)
  const runner=runners[0];runner.visible=true;runner.position.set(.72,0,-12.4+dash*8.4);runner.rotation.set(0,PI,0,'YXZ');carryBat(runner,dash*8.4,8*(1-smooth(dash,.9,1)));dive(runner,smooth(dash,.66,.9))
  b.x*=1-dash;b.z=b.z*(1-dash)+.65*dash;b.y=.36+dash*(1-dash)*3
  wickets3D[3].position.y=.79-.7*clamp((dash-.92)*13)
  cam.position.set(4,1.25,2);cam.lookAt(0,.6,0)
 }
 if(running){
  man.visible=false
  runners.forEach((p,i)=>{p.visible=true;batterRun(p,q,i)})
  cam.position.set(Math.max(12,12/(cam.aspect*Math.tan(cam.fov*PI/360))),4.8,-10+Math.sin(q)*2)
  cam.lookAt(0,.7,-10)
  if(tightRun()){
   // Cut to the crease for the finish. The bails come off a moment too late.
   const side=runTotal%2?1:-1
   if(q>runsDone()-.7){const tall=cam.aspect<1;cam.position.set(side*(tall?5.2:4.4),tall?1.7:1.15,tall?3.4:1.7);cam.lookAt(side*.3,.5,tall?-.5:-1.3)}
   const off=smooth(q,throwIn,throwIn+.35)
   wickets3D[3].position.y=.79+.5*Math.sin(off*PI)*.6-.72*off;wickets3D[3].position.z=.65+.35*off
  }
 }
 if(!announced&&q>=(bowled?.24*replayLength:risk?throwIn+.05:running?Math.max(.92*A,runsDone()-.68):.985*A))announce()
 cam.updateProjectionMatrix()
}

function resolve(t,timeout=false){specialOut='';let err=Math.abs(t-1),perfect=err<=windowSize
ring.visible=false
const poor=high&&length==='Yorker'||!high&&length==='Bouncer'
const gap=Math.abs(lane-crease),missed=timeout||err>(swipe?.265:.21)||gap>=3
const held=!!gesture
stopGesture()
const quality=perfect?1:err<.125?.81:.56
const strength=quality*power*(poor?.74:1)*(gap===2?.69:1)
shot=missed?null:trace(angle,high,strength)
last=missed?(line===0&&height<.8?'W':0):shot.runs
contactMade=!missed;caught=contactMade&&last==='W'
// A ball he reaches is not a wide. On a no-ball or a free hit he cannot be bowled or caught.
if(ballExtra==='Wd'){if(missed)last='Wd';else ballExtra=''}
freeSaved=last==='W'&&(freeHit||ballExtra==='Nb')
if(freeSaved){last=caught?1:0;caught=false}
if(!timeout||held)playStroke(length,backFoot,power<SOFT,power<SOFT&&(missed||last===0));else stroke=null
const feedback=last==='Wd'?'One extra · Bowled again':freeSaved?(contactMade?'Caught, but it is a free hit':'Hit the stumps, but not out'):missed?(timeout?(held?'Release sooner':'No swing detected'):gap>=3?'Out of reach':t<1?'Swung too early':'Swung too late'):caught?'Caught in the field':last===6?'Cleared the rope':last===4?'Through the gap':poor?'Wrong shot for length':gap===2?'Stretched for it':shot.d>25?'Stopped in the deep':'Fielded inside the ring'
if(last==='W')wickets++;else runs+=(last==='Wd'?1:last)+(ballExtra==='Nb'?1:0)
if(last!=='Wd')innings.push({player:striker,result:last,loft:high,point:shot?{x:shot.x,y:shot.y}:null})
balls.push(ballExtra==='Nb'?last?'Nb+'+last:'Nb':last)
// The free hit follows a no-ball, and carries over if the next one is a wide.
freeHit=ballExtra==='Nb'||freeHit&&ballExtra==='Wd'
board();state='result';hit=performance.now();dir=-aim*.85;contact=t
if(contactMade){
 impact=()=>{
 const hitSound=gap===2||quality<.65?'edge':perfect&&!poor?(balls.length%2?'willow1':'willow2'):'block'
 if(!sample(hitSound,perfect?1.12:.82,high?1.04:.96)){
  thump(perfect?570:290,perfect?.21:.13)
  noise(.095,perfect?2400:1150,perfect?.42:.25,.002)
 }
 }
}else noise(.18,560,.1,.055)
ui(last==='Wd'?'WIDE +1':ballExtra==='Nb'?'NO BALL +'+(1+last):last==='W'?'WICKET':last===0?'DOT BALL':last===6?'SIX!':last===4?'FOUR!':'+'+last+' RUN'+(last===1?'':'S'),feedback,target&&runs>=target?'Target reached':wickets===2?'Two wickets down':legalBalls()===6?'Over complete':progress());beginReplay()}
window.addEventListener?.('pointerdown',()=>{
 if(!muted)unlock()
},{once:true})
function act(){if(modal.open||mapDialog.open)return
unlock()
if(state==='ready'){state='flight';start=performance.now();delivery();prepareRelease();el('pin').style.left='0';ui(swipe?'SWIPE':'SWING',plan,swipe?'Swipe and release in green':'Tap or press Space in green');stadium()}
else if(state==='flight')resolve(Math.min(1.32,(performance.now()-start-approachMs)/duration))}

onkeydown=e=>{
if(cover.open||toss.open||hub.open||bowling)return
if(introStart!==null){if(['Space','Enter','Escape'].includes(e.code)){e.preventDefault();exitOpening()}return}
if(e.code==='KeyV'&&!e.repeat&&!modal.open&&!mapDialog.open){el('tv').onclick();return}
if(state==='result'){e.preventDefault();if(e.repeat)return;if(['KeyR','ArrowUp'].includes(e.code))takeRun();else if(['Space','Enter','Escape'].includes(e.code))skipOrStay();return}
if(e.code==='KeyM'&&!e.repeat){toggleMap();return}
if(mapDialog.open)return
if(!modal.open&&['KeyQ','KeyE'].includes(e.code))shift(crease+(e.code==='KeyQ'?-1:1))

if(!modal.open&&['KeyF','KeyB'].includes(e.code))stance(e.code==='KeyB')
const keys={KeyA:-1,KeyS:0,KeyD:1,ArrowLeft:-1,ArrowUp:0,ArrowDown:0,ArrowRight:1}
if(!modal.open&&e.code in keys){e.preventDefault();choose(keys[e.code]);return}
if(e.code==='Space'&&!modal.open){e.preventDefault();if(!e.repeat)act()}}
function frame(now){requestAnimationFrame(frame);
 if(hub.open||cover.open)return
 driftSky(now)
 if(bowling&&state!=='result'){bowling.tick(now);return}
 if(toss.open){show3D(C);return}if(introStart!==null){flyover(now);return}if(modal.open||mapDialog.open)return
let live=state==='flight',raw=state==='result'?(now-hit)/1000:0,q=replayClock(raw),t=live?(now-start-approachMs)/duration:-1
man.position.x+=(guardX()-man.position.x)*.26
if(state!=='result'){
 for(const f of fieldPlayers)if(f!==bowler)faceStriker(f)
 pacePose(live?(now-start-approachMs)/1000:-approachMs/1000,live)
}
if(state!=='result')battingPose(now,live?Math.min(1,Math.max(0,t*1.8)):0,0)
if(state==='ready')idleTap(now)
if(live){
pulseMeter(now);matchAudio(t)
if(ballExtra==='Nb'&&t>=0){
 signal(t*duration/1000,'Nb')
 if(el('deliveryText').textContent!=='NO BALL'){el('deliveryText').textContent='NO BALL';el('hint').textContent='Swing freely. You cannot be bowled or caught.';tone(880,.16)}
}
el('pin').style.left=Math.max(0,Math.min(99,t*duration*pace*100))+'%'
ball.visible=true
if(t<0)bowlingHand(ball.position);else flight(t)
track.className=Math.abs(t-1)<=windowSize?"active":""
if(t>=(swipe?1.32:Math.min(1.31,1/spot)))resolve(1.32,true)}
if(state==='result'){
showOffer(raw,q)
if(impact&&raw>=SWING){impact();impact=null}
if(stroke){const s=raw/SWING;battingPose(now,1,s<1?CONTACT*Math.max(.001,s):CONTACT+(1-CONTACT)*Math.min(1,(raw-SWING)/.52))}
else battingPose(now,1,0)
const highlight=broadcast&&(last===4||last===6||last==='W')&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const signalStart=replayLength+(highlight?1.65:0)
const signalTime=reduced?.matches?0:CALL_TIME*calls.length
if(q>=signalStart+signalTime){finishReplay();return}
if(q>=signalStart){const n=Math.floor((q-signalStart)/CALL_TIME);officialCut(q-signalStart-n*CALL_TIME,calls[n]);return}
if(highlight&&q>=replayLength){
 if(!slowCut){
  scorePhrase(last==='W'?[[0,62,2,.09],[1,55,2,.085]]:[[0,67,2,.08],[1,74,2,.08]],.14,sounds)
  slowCut=true;recent=[];banner.hidden=true;announced=true;el('replayFlag').hidden=false
  for(const [o,p,r,v] of actors){o.position.copy(p);o.rotation.copy(r);o.visible=v}
  for(const p of fieldPlayers)p.lean=p.stoop=0
 }
 const phase=(q-replayLength)/1.65
 const from=risk?Math.max(0,throwIn/replayLength-.22):last==='W'&&!caught?.1:.49
 playReplay((from+phase*.34)*replayLength)
 highlightCamera(phase)
}else playReplay(Math.max(0,q))
if(dwelling()&&raw<SWING+DWELL)strokeCamera(raw);else el('shotName').hidden=true
effects(now)
show3D(replayCam)
return}
const lean=backFoot?1:-1
man.position.z+=((lean*.13)-man.position.z)*.22
effects(now);show3D(C)}
const cover=el('cover')
const themeToggle=el('themeToggle'),openingTrack=el('openingTrack')
function syncCoverSound(){
 themeToggle.textContent=openingTrack.paused?'♫ Play music':'Ⅱ Pause music'
}
function coverMusic(on){
 if(on&&cover.open){
  openingTrack.volume=levels.master*levels.music/10000
  openingTrack.play().catch(syncCoverSound)
 }else openingTrack.pause()
 syncCoverSound()
}
openingTrack.onplay=openingTrack.onpause=syncCoverSound
themeToggle.onclick=()=>coverMusic(openingTrack.paused)
cover.onclick=e=>{
 if(e.target.closest('button,a'))return
 if(openingTrack.paused)coverMusic(true)
}
cover.oncancel=e=>{e.preventDefault();coverMusic(false)}
el('letsPlay').onclick=()=>{
 if(!cover.open)return
 coverMusic(false)
 openingTrack.currentTime=0
 cover.close()
 mainMenu()
 requestAnimationFrame(frame)
}
cover.showModal()
coverMusic(true)
if(window.ResizeObserver){
 const layoutObserver=new ResizeObserver(()=>{
  if(state==='ready'||state==='flight')fitPitch()
 })
 for(const item of [document.querySelector('section'),document.querySelector('nav'),el('aim'),el('move'),el('msg'),el('track')])layoutObserver.observe(item)
}
// Match flow. The batting score always belongs to the human team.
const hub=el('hub')
let gameType='legacy',bowling=null,specialOut='',practiceBalls=0,netLength=-1,freeHit=false
let squad=[],defence,session,aiLog=[],career={faced:0,conceded:0,bowled:0,sixes:0,fours:0,dots:0,games:0,wins:0,runs:0,wickets:0,best:0,xp:0,streak:0,badges:[]}
try{Object.assign(career,JSON.parse(localStorage.getItem('superOverCareer')||'{}'))}catch{}
function panel(kicker,title,html,buttons){
 hub.innerHTML='<small>SUPER OVER &nbsp; / &nbsp; '+kicker+'</small><h2>'+title+'</h2>'+html+'<div class="actions">'+buttons.map(([name,,primary],i)=>'<button data-do="'+i+'" class="'+(primary?'primary':'')+'">'+name+'</button>').join('')+'</div>'
 hub.onclick=e=>{
  const btn=e.target.closest('[data-do]')
  if(btn)buttons[+btn.dataset.do][1]()
 }
 if(!hub.open)hub.showModal()
 hub.scrollTop=0
}
hub.oncancel=e=>e.preventDefault()
function closeHub(){hub.close()}
function selectBox(id,title,items,pick=0){
 return '<label>'+title+'<select id="'+id+'">'+items.map((v,i)=>'<option '+(pick===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
const lessons=[
 ['Batting','Classic','Choose Left, Straight or Right. A, S and D do the same on a keyboard.','Click Play Ball or press Space. When the marker reaches green, click Swing or press Space again.','Try a straight grounded shot first.'],
 ['Batting','Swipe','Tap Play Ball. Start a drag anywhere on the pitch or on the Swipe pad.','Drag toward a gap and lift in green. With a mouse, hold the left button, drag and release.','Swipe faster for more power. A tap alone won’t swing.'],
 ['Bowling','Classic','Click Bowl to start the run-up. Watch the red ring approach the target.','Click once on the field when the rings meet and the marker is in green.','Use the mouse for both clicks. Missing green costs a no-ball.'],
 ['Bowling','Swipe','Tap Bowl, then swipe up anywhere on the field as the marker enters green. You can also drag up from Bowl.','Watch for “On target”. Once timing locks, lift your finger. Mouse users can drag upward with the left button held.','Early or late strokes miss the target. Reach the red end zone without a swipe and it’s a no-ball.'],
 ['Bowling','Precision','Press and keep holding Hold with your finger or left mouse button. The run-up starts immediately.','Release when the red ring meets the target and the timing marker is in green.','Use one continuous press. Releasing outside green costs a no-ball.']
]
let trainingDefaults=null
function tutorial(i=touchDefault?1:0){
 const [sport,modeName,startStep,finishStep,tip]=lessons[i],bat=i<2
 const setup=bat?'Move along the crease with the arrows or Q / E. Use Front foot (F) for full balls or Back foot (B) for short ones. Choose Grounded or Lofted.':'Tap the ball to change seam, drag it up or down for spin, then set speed. Aim on the pitch. Extreme speed or spin makes the marker move faster.'
 const controls=bat?'Switch with the mode button between balls.':'Switch under Setup before bowling.'
 panel('HOW TO PLAY · '+(i+1)+' / 5',sport+' · '+modeName,
 '<div class="lessons">'+lessons.map(([s,m],n)=>'<button aria-pressed="'+(n===i)+'" data-do="'+(n+3)+'">'+(s==='Batting'?'Bat':'Bowl')+' · '+m+'</button>').join('')+'</div>'+
 '<ol class="steps"><li>'+setup+'</li><li>'+startStep+'</li><li>'+finishStep+'</li></ol><div class="timingDemo" aria-hidden="true"><i></i></div><p><b>'+tip+'</b></p><p>'+controls+'</p>',[
 ['Practice '+modeName,()=>{
  dropMatch()
  trainingDefaults={swipe,bowl:el('bMode').selectedIndex}
  launchMode('practice')
  if(bat){swipe=i===1;netLength=-1;practiceBalls=0;gameType='nets';closeHub();begin(1,true)}
  else{el('bMode').selectedIndex=[0,2,1][i-2];gameType='drill';closeHub();startBowling(null)}
 },true],['Next lesson',()=>tutorial((i+1)%lessons.length)],['Menu',mainMenu]])
 const handle=hub.onclick
 hub.onclick=e=>{
  const b=e.target.closest('[data-do]')
  if(b&&+b.dataset.do>=3)tutorial(+b.dataset.do-3)
  else handle(e)
 }
}
// Leaving for the menu keeps the match. It ends only when another one starts.
let held=null
function leaveMatch(back){
 held={back,body:document.body.className,at:modal.open?paused:performance.now()}
 modal.close();mapDialog.close();stopGesture();mainMenu()
}
function resumeMatch(){
 const {back,body,at}=held,away=performance.now()-at
 held=null;closeHub();document.body.className=body
 start+=away;hit+=away;if(introStart!==null)introStart+=away
 stadium();back?.()
}
function dropMatch(){if(held){held=null;clearMatch()}}
function clearMatch(){
 if(trainingDefaults){
  swipe=trainingDefaults.swipe;el('bMode').selectedIndex=trainingDefaults.bowl;trainingDefaults=null
 }
 modal.close();mapDialog.close();toss.close();clearEnding();stopGesture()
 if(bowling)bowling.destroy()
 introStart=null;el('intro').hidden=true
 state='menu';gameType='menu';tied=false
}
function mainMenu(){
 if(!held)clearMatch()
 document.body.className='menu'
 const choices=[['Full Super Over','Toss, bat and bowl. Play both innings.'],['Batting Challenge','Chase a simulated score in six balls.'],['Bowling Challenge','Defend a score against three of their batters.'],['Practice','Unlimited batting or bowling drills.']]
 panel('PLAY',held?'Match paused':'Choose your match',(held?'<button class="primary resume" data-do="8">Resume match</button><p>Starting another match ends this one.</p>':'')+'<div class="cards">'+choices.map(([name,desc],i)=>'<button data-do="'+(i+3)+'" class="'+(!i&&!held?'primary':'')+'">'+name+'<span>'+desc+'</span></button>').join('')+'</div><button class="howTo" data-do="7">How to play · '+(touchDefault?'Swipe':'Classic')+' by default</button>',[
 ['Career · '+career.xp+' XP',showCareer],['Stadium',groundMenu],['Title screen',()=>location.reload()]])
 const choose=hub.onclick
 hub.onclick=e=>{
  const b=e.target.closest('[data-do]')
  if(b&&+b.dataset.do===8)return resumeMatch()
  if(b&&+b.dataset.do===7)return tutorial()
  if(b&&+b.dataset.do===6)launchMode('practice')
  else if(b&&+b.dataset.do>=3)chooseTeams(['full','bat','bowl'][+b.dataset.do-3])
  else choose(e)
 }
}
function showCareer(){
 panel('ON THIS DEVICE','Career','<p class="scoreLine">'+career.wins+' wins · '+career.games+' matches · '+career.xp+' XP</p><p>'+career.runs+' runs · '+career.wickets+' wickets · Best '+career.best+' · Win streak '+career.streak+'</p><p>Strike rate '+(career.faced?100*career.runs/career.faced:0).toFixed(1)+' · '+career.fours+' fours · '+career.sixes+' sixes<br>Economy '+(career.bowled?6*career.conceded/career.bowled:0).toFixed(2)+' · '+career.dots+' dot balls</p><p>'+ (career.badges.join(' · ')||'Win your first match to earn a badge.')+'</p><p>Jersey colours unlock at 100 and 250 XP.</p>'+selectBox('kit','Batting jersey',['Team colours',...(career.xp>=100?['Teal']:[]),...(career.xp>=250?['Violet']:[])],career.kit||0),[['Save & return',()=>{career.kit=el('kit').selectedIndex;saveCareer();applyKit();mainMenu()},true]])
}
// A colour unlocked in the career replaces your shirt, whichever team you pick.
function applyKit(){dressSides(shownKits??true)}
function saveCareer(){try{localStorage.setItem('superOverCareer',JSON.stringify(career))}catch{}}
function recordMatch(){
 const win=runs>opponent
 career.games++;career.wins+=+win;career.streak=win?career.streak+1:0
 if(gameType!=='bowl'){career.runs+=runs;career.best=Math.max(career.best,runs)}
 if(gameType!=='bat'){
  career.wickets+=aiWickets;career.conceded+=opponent
  career.bowled+=aiLog.filter(o=>!o.extra).length;career.dots+=aiLog.filter(o=>o.result===0).length
 }
 if(gameType!=='bowl'){
  career.faced+=legalBalls();career.sixes+=balls.filter(v=>offBat(v)===6).length;career.fours+=balls.filter(v=>offBat(v)===4).length
 }
 career.xp+=win?50:20
 const award=(ok,name)=>{if(ok&&!career.badges.includes(name))career.badges.push(name)}
 award(win,'First win');award(career.streak>=10,'Unstoppable')
 award(gameType!=='bowl'&&runs===36,'Maximum Damage')
 award(aiLog.some((s,i)=>s.result==='W'&&aiLog[i-1]?.result==='W'),'Two in Two')
 award(aiLog.length&&opponent===0,'The Wall')
 award(aiLog.length&&win&&!target&&runs<=5,'Ice Cold')
 award(win&&target&&legalBalls()===6,'Clutch Master')
 award(aiLog.filter(v=>!v.extra&&v.depth>0&&v.depth<2).length===6,'Yorker King')
 saveCareer()
}
function awards(){
 const best=lineup.map(p=>[p.name,innings.filter(v=>v.player===p).reduce((n,v)=>n+(+v.result||v.ran||0),0)])
 const top=best.concat(squad.map(p=>[p.name,p.score])).sort((a,b)=>b[1]-a[1])[0]
 return (top?.[1]?'Top bat '+top.join(' · ')+' · ':'')+'+'+(runs>opponent?50:20)+' XP'
}
el('home').onclick=()=>state==='end'?mainMenu():leaveMatch()
// Which side to play for, asked after a mode is chosen. Play again keeps both teams.
let teamPick={mine:0,foe:-1}
try{const saved=JSON.parse(localStorage.getItem('superOverTeams'));if(teams[saved?.mine]&&(saved.foe===-1||teams[saved.foe]))teamPick={mine:saved.mine,foe:saved.foe}}catch{}
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const jersey=t=>'<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M13 2 L2 8 L6 16 L10 14 V32 H30 V14 L34 16 L38 8 L27 2 Q20 8 13 2Z" style="fill:'+hex(t.shirt)+';stroke:#ffffff66;stroke-width:.8"/><path d="M13 2 Q20 8 27 2 L25 1 Q20 5 15 1Z M2 8 L6 16 L8 15 L4.4 6.8Z M38 8 L34 16 L32 15 L35.6 6.8Z" style="fill:'+hex(t.trim)+';stroke:none"/></svg>'
function chooseTeams(type){
 const show=()=>chooseTeams(type)
 panel('TEAMS','Pick your team','<div class="teams">'+teams.map((t,i)=>'<button data-team="'+i+'" aria-pressed="'+(i===teamPick.mine)+'">'+jersey(t)+'<span>'+t.name+'</span></button>').join('')+'</div>'+
  selectBox('foeTeam','Opposition',['Surprise me',...teams.filter((_,i)=>i!==teamPick.mine).map(t=>t.name)],teamPick.foe<0?0:1+teamPick.foe-(teamPick.foe>teamPick.mine?1:0)),[['Continue',()=>{
   keep()
   try{localStorage.setItem('superOverTeams',JSON.stringify(teamPick))}catch{}
   dropMatch()
   mine=teams[teamPick.mine]
   const others=teams.filter(t=>t!==mine)
   foe=teams[teamPick.foe]||others[Math.floor(Math.random()*others.length)]
   launchMode(type)
  },true],['Back',()=>{keep();mainMenu()}]])
 // The list leaves out your own team, so its positions shift by one after it.
 function keep(){const n=el('foeTeam').selectedIndex-1;teamPick.foe=n<0?-1:n+(n>=teamPick.mine?1:0)}
 const press=hub.onclick
 hub.onclick=e=>{
  const card=e.target.closest('[data-team]')?.dataset.team
  if(card===undefined)return press(e)
  keep();teamPick.mine=+card
  if(teamPick.foe===teamPick.mine)teamPick.foe=-1
  const y=hub.scrollTop;show();hub.scrollTop=y
 }
}
function launchMode(type){
 dropMatch()
 if(bowling)bowling.destroy()
 closeHub();clearEnding();chooseGround();gameType=type;round=1;tied=false;aiLog=[];squad=[];specialOut=''
 if(type==='full'||type==='legacy')return restart()
 if(type==='bat')return begin(1,false)
 if(type==='nets'||type==='drill')return launchMode('practice')
 if(type==='practice'){
  panel('PRACTICE','Choose a drill','<p>Train without a target or a wicket limit. Use Menu to finish.</p>'+selectBox('netLength','Batting delivery',['Mixed lengths','Yorker','Full','Good length','Bouncer']),[
   ['Batting',()=>{netLength=el('netLength').selectedIndex-1;practiceBalls=0;gameType='nets';closeHub();begin(1,true)},true],
   ['Bowling',()=>{gameType='drill';closeHub();startBowling(null)}],['Menu',mainMenu]])
  return
 }
 runs=simulate();balls=aiBalls.slice();wickets=aiWickets;innings=[];lineup=[]
 startBowling(runs+1)
}
function startRound(n,first){
 round=n;tied=false;clearEnding();modal.close();toss.close();aiLog=[];squad=[];specialOut=''
 if(gameType!=='full'||first)return begin(n,first)
 runs=wickets=0;balls=[];innings=[];lineup=[]
 startBowling(null)
}
function interval(who,total,out,seq,next){
 state='interval'
 panel('INNINGS BREAK',(who==='You'?mine:foe).name+' · '+total+'/'+out,'<div class="series">'+seq.map(v=>'<b>'+v+'</b>').join('')+'</div><p class="scoreLine">'+(who==='You'?'Defend '+total+' runs':'Chase '+(total+1)+' runs')+'</p><p>Six legal deliveries · Two wickets</p>',[[who==='You'?'Choose bowler':'Start chase',()=>{closeHub();next()},true],['Menu',()=>leaveMatch(()=>interval(who,total,out,seq,next))]])
}
const roles=['Power hitter','Finisher','Technician','Spin specialist','Pace specialist','Unorthodox','Stroke maker']
// The other side picks three of its seven batters. India's openers always play.
function roster(){
 const k=teams.indexOf(foe)*5,pool=foe.batters.map((p,n)=>{const i=n+k;return {...batter(p.name,0,p.left),tone:n%5,role:roles[i%7],power:70+i*11%25,pace:i%7===4?96:64+i*13%29,spin:i%7===3?96:62+i*7%31,form:Math.floor(Math.random()*3)-1,zone:[-1,1,.25,-1.6,1.4,2.3,-.55][i%7],score:0,faced:0,confidence:0}})
 const order=foe.code==='IND'?[0,1,2+Math.floor(Math.random()*5)]:pool.map((_,n)=>[Math.random(),n]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(v=>v[1]).sort((a,b)=>a-b)
 return order.map((n,i)=>({...pool[n],number:i}))
}
function scouting(p){
 return '<p><b>'+p.name+'</b> '+(p.hand===1?'LHB':'RHB')+' · '+p.role+' · '+['Cold','Steady','In form'][p.form+1]+'<br>Power '+p.power+' · Pace '+p.pace+' · Spin '+p.spin+' · Favors '+(Math.abs(p.zone)<.5?'straight':p.zone>0?'leg side':'off side')+'<br>Try '+(p.spin<p.pace?'spin and changes of flight':'pace and wide yorkers')+'.</p>'
}
function scoutWheel(player){
 const a=player.zone*rigSide(),p=(t,r)=>[50+r*Math.sin(t),40+r*Math.cos(t)].join(' ')
 const paths=aiLog.filter(o=>o.point&&o.batter===player.name).map(o=>'<path stroke="#fff" stroke-width="1.3" d="M50 40 L'+(50+o.point.x)+' '+(40+o.point.y)+'"/>').join('')
 return '<svg style="max-height:25vh" viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" fill="#147044" stroke="#ddd"/><path fill="#dafe4190" d="M50 40 L'+p(a-.32,boundary(a-.32))+' A43 43 0 0 0 '+p(a+.32,boundary(a+.32))+'Z"/>'+paths+'<circle cx="50" cy="40" r="2" fill="#fff"/></svg><p>Lime · preferred zone &nbsp; White · shots played</p>'
}
function startBowling(chase){
 document.body.className='menu';state='selection';freeHit=false;opponent=aiWickets=0;aiBalls=[];aiLog=[]
 defence=chase;target=null;specialOut=''
 squad=roster();striker=squad[0];partner=squad[1];reserve=squad[2];dressSides(false)
 session={arm:0,kind:0,cap:0,pick:null,bowler:null,preset:0,changes:0,custom:null,spin:0}
 showLineup()
}
// The other side's batters. Reopened by Back from the bowler screen.
function showLineup(){
 const drill=gameType==='drill',chase=defence
 panel(el('venueName').textContent+' · '+(drill?'PRACTICE':chase?'DEFEND '+(chase-1):'FIRST INNINGS'),drill?'Target practice':foe.name+' batters',drill?'<p>Hit the stumps. Test a new release or switch bowlers at any time.</p>':squad.map(scouting).join(''),[['Choose bowler',chooseBowler,true],['Menu',()=>leaveMatch(showLineup)]])
}
// How each bowler suits the three batters named, from the same numbers the match uses: how well each
// batter plays that kind of bowling, then the bowler's own speed, control and movement.
function rateBowlers(list,batters){
 const weights=[1,1,.6],scores=list.map(b=>{
  const kind=styles[b.style][2],weak=batters.reduce((n,p,i)=>n+weights[i]*(100-(kind===2?p.spin:p.pace)),0)/2.6
  return weak*.51+(b.pace-75)*.08+(b.control-75)*.12+(b.movement-75)*.08
 })
 const best=Math.max(...scores),spread=Math.max(4,best-Math.min(...scores))
 return scores.map(v=>Math.max(1,Math.round(5-4*(best-v)/spread)))
}
const speeds=b=>{const kind=styles[b.style][2]+styles[b.style][3],shift=Math.round((b.pace-75)*.3);return [[130,145],[100,120],[75,90],[70,85]][kind].map(v=>v+shift)}
function bowlerCard(b,i,stars){
 const kind=styles[b.style][2],targets=stars?squad.filter(p=>(kind===2?p.spin-p.pace:p.pace-p.spin)<=-6).map(p=>p.name.split(' ').at(-1)):[]
 return '<button data-bowler="'+i+'" aria-pressed="'+(session.pick===i)+'"><b>'+b.name+(stars?'<i aria-label="'+stars+' out of 5 stars">'+'★'.repeat(stars)+'<u>'+'★'.repeat(5-stars)+'</u></i>':'')+'</b><span>'+styles[b.style][0]+' · '+speeds(b).join('–')+' km/h</span><span>Control '+b.control+' · Movement '+b.movement+' · Econ '+(10.4-(b.control+b.movement)/48).toFixed(1)+' · '+(18+(b.control*3+b.movement*5)%67)+' wkts</span>'+(targets.length?'<em>Suits '+targets.join(' and ')+'</em>':'')+'</button>'
}
function chooseBowler(){
 const drill=gameType==='drill',list=mine.bowlers,stars=drill?[]:rateBowlers(list,squad)
 // Start on the best match for these batters.
 session.pick??=drill?0:stars.indexOf(Math.max(...stars))
 panel(mine.name.toUpperCase(),'Choose your bowler',(drill?'':'<p>Facing '+squad.map(p=>p.name+' ('+(p.hand===1?'L':'R')+')').join(', ')+'. Stars show who suits them best.</p>')+
 '<div class="bowlers">'+list.map((b,i)=>bowlerCard(b,i,stars[i])).join('')+'<button data-bowler="'+list.length+'" aria-pressed="'+(session.pick===list.length)+'"><b>Custom bowler</b><span>Choose the arm and style yourself. Average ratings.</span></button></div>'+
 '<div class="cards" id="customKit">'+selectBox('customArm','Bowling arm',['Right','Left'],session.arm)+selectBox('customStyle','Style',['Fast','Medium','Finger spin','Wrist spin'],session.kind+session.spin)+'</div>'+
 (drill?'':selectBox('captain','Captaincy',['Aggressive · Adapt every ball','Balanced · Two field changes','Advanced · Manual field'],session.cap)+'<p>Initial placement and mirroring for a new hand are free.</p>'),[['Continue',()=>{
 keep()
 const b=list[session.pick]||null
 session.bowler=b
 if(b){const [,arm,kind,spin]=styles[b.style];Object.assign(session,{arm,kind,spin})}
 if(drill)session.cap=2
 session.preset=session.cap===0?1:0
 closeHub();bowling=makeBowling();bowling.start()
 },true],['Back',()=>{keep();showLineup()}],['Menu',()=>{keep();leaveMatch(chooseBowler)}]])
 // Choices survive a look at the batters.
 function keep(){
  if(!drill)session.cap=el('captain').selectedIndex
  if(session.pick===list.length){const k=el('customStyle').selectedIndex;session.arm=el('customArm').selectedIndex;session.kind=Math.min(k,2);session.spin=+(k===3)}
 }
 el('customKit').hidden=session.pick!==list.length
 const press=hub.onclick
 hub.onclick=e=>{
  const card=e.target.closest('[data-bowler]')?.dataset.bowler
  if(card===undefined)return press(e)
  keep();session.pick=+card
  const y=hub.scrollTop;chooseBowler();hub.scrollTop=y
 }
}
function endBowling(){
 bowling.destroy();specialOut='';state='end'
 if(!defence)return interval('AI',opponent,aiWickets,aiBalls,()=>begin(round,false,opponent))
 if(gameType==='bowl'){
  tied=runs===opponent
  if(!tied)recordMatch()
  ending()
  panel('BOWLING CHALLENGE',tied?'Scores level':runs>opponent?'You win!':'You lose','<p class="scoreLine">'+mine.name+' '+runs+'/'+wickets+' · '+foe.name+' '+opponent+'/'+aiWickets+'</p><div class="series">'+aiBalls.map(v=>'<b>'+v+'</b>').join('')+'</div><p>'+(tied?'Level scores':awards())+'</p>'+squad.map(p=>'<p>'+p.name+' · '+p.score+' ('+p.faced+')</p>').join(''),[['Play again',()=>launchMode('bowl'),true],['Menu',mainMenu]])
 }else popup(true)
}
// Captain board in metres from the striker. Mirror only at the display boundary.
const presetNames=['Balanced','Aggressive','Boundary defence','Yorker defence','Short-ball trap','Off-side heavy','Leg-side heavy','Restrict singles']
const slots=[[-33,-5],[-36,15],[-21,42],[16,46],[36,16],[30,-13],[-10,-24],[11,-24],[-4,-5],[-15,-2],[-16,9],[-13,21],[-6,17],[7,19],[15,13],[16,2],[10,-6],[0,46],[-22,4],[22,11]]
const presetSlots=[[0,2,3,4,9,10,13,15,16],[8,9,10,12,13,15,2,4,5],[0,1,2,3,4,9,10,15,16],[1,2,17,3,4,9,10,14,16],[0,1,4,5,7,9,10,12,14],[0,1,2,6,3,9,10,14,15],[2,3,4,5,7,9,10,11,14],[0,4,9,10,11,12,13,14,15]]
const preset=i=>presetSlots[i].map(k=>slots[k].slice())
const deep=([x,y])=>Math.hypot(x,Math.max(0,-y,y-20))>27.432
function limits(points){
 const out=points.filter(deep).length,leg=points.filter(([x])=>x>0).length,behind=points.filter(([x,y])=>x>0&&y<=1.22).length
 const clash=points.some(([x,y],i)=>Math.hypot(x,y-10)>42||Math.abs(x)<1.6&&y>-5&&y<22||points.slice(i+1).some(([a,b])=>Math.hypot(a-x,b-y)<2))
 return {valid:out<=5&&leg<=5&&behind<=2&&!clash,label:'Outside '+out+'/5 · Leg '+leg+'/5 · Behind '+behind+'/2'+(clash?' · Move clear of pitch, rope and other fielders':'')}
}
function installField(){
 const pts=session.custom||preset(session.preset)
 field=[[-1,20],...pts.map(([x,y])=>[x*rigSide(),y]),[0,-4]].map(([x,y],i)=>{
  const obj=fieldPlayers[i]
  if(i){obj.position.set(-x,0,-y);faceStriker(obj)}
  return {x,y,obj}
 })
}
function captainBoard(){
 const advanced=session.cap===2,locked=session.cap===1&&session.changes>=2
 let points=(session.custom||preset(session.preset)).map(p=>p.slice()),picked=session.preset,id=null,drag=null
 const before=JSON.stringify(points),history=[],redo=[]
 panel('CAPTAIN · '+(striker.hand===1?'LEFT':'RIGHT')+' HAND',locked?'Field locked':'Set your field','<div class="boardGrid"><svg id="captainMap" viewBox="-45 -35 90 90"></svg><div>'+selectBox('formation','Preset',presetNames,picked)+'<p id="restriction"></p><p>'+(advanced?'Drag a number or tap it and then tap grass.':session.cap===1?(2-session.changes)+' changes left. Initial setup is free.':'Adapts before each delivery. Override any suggestion.')+'</p>'+(advanced?'<div class="actions"><button id="undoF">Undo</button><button id="redoF">Redo</button><button id="saveF">Save</button><button id="loadF">Load</button></div>':'')+'</div></div>',[['Apply field',()=>{
 if(locked||!limits(points).valid)return
 if(aiLog.length&&before!==JSON.stringify(points))session.changes++
 session.preset=picked;session.custom=points;installField();closeHub()
 },true],['Back',closeHub]])
 const svg=el('captainMap'),sel=el('formation'),apply=hub.querySelector('[data-do="0"]')
 sel.disabled=locked
 function draw(){
  const l=limits(points)
  apply.disabled=locked||!l.valid
  el('restriction').textContent=l.label;el('restriction').className=l.valid?'':'invalid'
  svg.innerHTML='<circle cy="10" r="43" fill="#176a47" stroke="white" stroke-width=".6"/><rect x="-27.432" y="-27.432" width="54.864" height="74.864" rx="27.432" fill="#ffffff0e" stroke="#fffd" stroke-dasharray="1 1" stroke-width=".5"/><path d="M0 0V20" stroke="#deb47a" stroke-width="3"/><circle r="1.7" fill="#56baff"/><circle cy="-4" r="1.2" fill="white"/><circle cy="20" r="1.2" fill="white"/>'+points.map(([x,y],i)=>'<g transform="translate('+x*rigSide()+' '+y+')"><circle r="3.2" fill="'+(id===i?'#fff':deep([x,y])?'#dfff34':'#ffba42')+'"/><text y="1.3" text-anchor="middle" font-size="3.6" fill="#061632">'+(i+1)+'</text></g>').join('')
 }
 sel.onchange=()=>{history.push(points);redo.length=0;picked=sel.selectedIndex;points=preset(picked);draw()}
 if(advanced){
  function pos(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x*rigSide(),p.y]}
  function move(e){points[id]=pos(e);draw()}
  svg.onpointerdown=e=>{
   const [x,y]=pos(e),k=points.findIndex(([a,b])=>Math.hypot(x-a,y-b)<4)
   if(k!==-1)id=k
   if(id===null)return
   history.push(points.map(p=>p.slice()));redo.length=0;drag=e.pointerId;svg.setPointerCapture(drag)
   if(k===-1)move(e);else draw()
  }
  svg.onpointermove=e=>{if(e.pointerId===drag)move(e)}
  svg.onpointerup=svg.onpointercancel=()=>drag=null
  el('saveF').onclick=()=>{
   if(!limits(points).valid)return
   try{localStorage.setItem('captainPreset',JSON.stringify(points));el('saveF').textContent='Saved'}catch{el('saveF').textContent='Storage off'}
  }
  el('loadF').onclick=()=>{
   try{
    const saved=JSON.parse(localStorage.getItem('captainPreset'))
    if(saved?.length!==9||!saved.every(pair=>pair.length===2&&pair.every(Number.isFinite))||!limits(saved).valid)throw Error()
    history.push(points);redo.length=0;points=saved;draw()
   }catch{el('loadF').textContent='No save'}
  }
  el('undoF').onclick=()=>{if(history.length){redo.push(points);points=history.pop();draw()}}
  el('redoF').onclick=()=>{if(redo.length){history.push(points);points=redo.pop();draw()}}
 }
 draw()
}
// ---- Leg before wicket and ball tracking ----
// One path serves the live ball and the tracker. u runs from release (0) to the stumps (1).
function ballAt(o,u){
 const {depth,lateral,end,h,bend,launch}=o,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
 const f=clamp(1-depth/20.65,.1,1),s=Math.min(1,u/f),r=clamp((u-f)/(1-f||1))
 const px=launch.x+(lateral-launch.x)*s-bend*s*(1-s)+(end-lateral)*r
 const py=launch.y*(1-s)+(depth<=0?h:.09)*s+.86*s*(1-s)+r*(h-.09)+depth*.035*r*(1-r)
 return new T.Vector3(px,Math.max(.09,py),launch.z+(.65-launch.z)*u)
}
// Half the ball on the stumps is a clear hit. Less than that is umpire's call. The outer limits are
// the ones that already decide whether a ball bowls the batter.
const STUMPS={clear:.13,clip:.19,clearTop:.72,top:.84,impactClip:.21}
// Everything the review shows. side is +1 for a right-hander, whose off side is +x.
function trackBall(o,side,pad){
 const at=(pad.z-o.launch.z)/(.65-o.launch.z),bounce=o.depth>0?1-o.depth/20.65:2
 const hit=ballAt(o,at),pitch=o.lateral*side,line=hit.x*side,wide=Math.abs(o.end),off=o.end*side
 const pitching=bounce>=at?['Full, no bounce','ok']:pitch<-STUMPS.clip?['Outside leg','no']:pitch>STUMPS.clip?['Outside off','ok']:['In line','ok']
 const impact=line<-STUMPS.impactClip?['Outside leg','no']:line>STUMPS.impactClip?pad.noShot?['Outside off, no shot','ok']:['Outside off','no']:
  Math.abs(line)>STUMPS.clear&&!(pad.noShot&&line>0)?["Umpire's call",'call']:['In line','ok']
 const wickets=wide<STUMPS.clear&&o.h<STUMPS.clearTop?['Hitting','ok']:wide<STUMPS.clip&&o.h<STUMPS.top?["Umpire's call",'call']:
  [o.h>=STUMPS.top?'Missing, over the top':off>0?'Missing off stump':'Missing leg stump','no']
 const edge=pad.edge?['Bat first','no']:['No bat','ok'],marks=[edge,pitching,impact,wickets].map(v=>v[1])
 return {at,bounce,hit,edge,pitching,impact,wickets,verdict:marks.includes('no')?'not':marks.includes('call')?'call':'out'}
}
// Did a missed ball strike the pad, and how was the batter playing it?
function padStrike(o,side){
 if(!o.launch||o.extra)return null
 const back=o.depth>=7,pad={z:back?-.08-Math.random()*.16:-.3-Math.random()*.42,edge:false,noShot:false}
 const hit=ballAt(o,(pad.z-o.launch.z)/(.65-o.launch.z)),off=hit.x*side
 if(off<-.34||off>.5||hit.y>.78||Math.random()>(o.hit?.5:.6))return null
 // Batters leave balls they judge to be wide of off stump, and get thin edges on ones they play.
 pad.noShot=Math.random()<(off>.1?.34:.07)
 pad.edge=!pad.noShot&&Math.random()<.17
 pad.track=trackBall(o,side,pad)
 return pad
}
// Roll 0 to 100. Below UMPIRE_RIGHT the umpire gets it right, otherwise he gets it wrong. Umpire's
// call has no wrong answer, because either decision would stand, so that one is a coin toss.
const UMPIRE_RIGHT=90
function umpireCall(pad){
 const {verdict}=pad.track,roll=Math.random()*100
 if(verdict==='call')return roll<50
 return roll<UMPIRE_RIGHT?verdict==='out':verdict!=='out'
}
const reviewOutcome=(pad,given)=>pad.track.verdict==='call'?given:pad.track.verdict==='out'
// The batter knows if he hit it, and has a fair idea of the rest.
function batterReviews(pad){return Math.random()<(pad.edge?.95:{out:.16,call:.5,not:.72}[pad.track.verdict])}
const trackCam=new T.PerspectiveCamera(34,1,.05,300)
function trackingReview(o,pad,given,reviewed,done){
 const side=rigSide(),{track}=pad,parts=group(S),shown=[],tubes=[],clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>v*v*(3-2*v)
 const flat=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1})
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parts.add(o);return o}
 // Clear the ground so only the pitch, stumps, batter and ball remain.
 const hidden=[umpire,...fieldPlayers,...runners].map(p=>[p,p.visible]);for(const [p] of hidden)p.visible=false
 const was=[man.visible,man.position.clone()]
 man.visible=true
 // The pad goes where the ball struck it. A leave lifts the bat out of the way.
 const x=(track.hit.x-man.position.x)*side,back=pad.z>-.26
 const meet=vec(Math.max(.1,x+(pad.edge?.1:.24)),Math.max(.35,Math.min(.8,track.hit.y+.05)),pad.z-man.position.z-.16)
 stroke=pickShot(0,false,'Full',back,true,true);stroke.poses=shotPoses(stroke,meet)
 for(const k of stroke.poses){
  k.front.set(x,pad.noShot?55:42,pad.z-man.position.z+.15);k.back.set(back?x+.06:.04,82,Math.max(.24,pad.z+.55));k.hip.x=x*.55-.06;k.hip.z=(k.front.z+k.back.z)/2;k.hip.y=.12
  if(pad.noShot){k.grip.set(.06,1.34,k.hip.z-.18);k.bat=straightBat(.2,168);k.lean=.2;k.look.set(x,.5,-1)}
 }
 battingPose(0,1,CONTACT)
 add(new T.BoxGeometry(.3,.004,20),flat(0x3b8cff,.36),0,.05,-9.35)
 const curve=(from,to,color)=>{
  if(to-from<.0005)return
  const points=Array.from({length:25},(_,i)=>ballAt(o,from+(to-from)*i/24)),g=new T.TubeGeometry(new T.CatmullRomCurve3(points),60,.05,8)
  const mesh=add(g,flat(color,1),0,0,0);tubes.push({mesh,from,to,total:g.index.count})
 }
 const {at,bounce}=track,cut=v=>v.sort((a,b)=>a-b)
 const real=cut([0,...(bounce<at?[bounce]:[]),at]),ahead=cut([at,...(bounce>at&&bounce<1?[bounce]:[]),1])
 for(let i=1;i<real.length;i++)curve(real[i-1],real[i],0xff4b41)
 for(let i=1;i<ahead.length;i++)curve(ahead[i-1],ahead[i],0xffd23c)
 const lead=add(orb,flat(0xe01330,1),0,0,0);lead.scale.setScalar(.075)
 const spot=add(new T.RingGeometry(.12,.17,32),flat(0xffffff,1),o.lateral,.058,.65-o.depth);spot.rotation.x=-PI/2
 const struck=add(orb,flat(0xffffff,.5),track.hit.x,track.hit.y,track.hit.z);struck.scale.setScalar(.1)
 const glow=add(new T.BoxGeometry(.36,.84,.1),flat(0xff2f2f,.42),0,.42,.65)
 const box=el('hawkEye'),rows=el('hawkRows'),next=el('hawkNext')
 const names=[['Bat',track.edge],['Pitching',track.pitching],['Impact',track.impact],['Wickets',track.wickets]]
 const color={ok:'hit',call:'call',no:'miss'},wave=k=>'<svg viewBox="0 0 120 26"><path d="M0 13'+Array.from({length:40},(_,i)=>{const near=Math.exp(-(((i-24)/1.5)**2))*(pad.edge?11:0);return ' L'+(i+1)*3+' '+(i/40<k?13+(i%2?1:-1)*(.7+near):13)}).join('')+'"/></svg>'
 const draw=(n,k)=>{rows.innerHTML=names.map(([name,[value,mark]],i)=>'<div class="'+(i<n?color[mark]:'')+'"><span>'+name+'</span>'+(i?'':wave(k))+'<b>'+(i<n?value:'')+'</b></div>').join('')}
 el('hawkTitle').textContent=(reviewed?reviewed+' REVIEW':'BALL TRACKING')+(pad.noShot?' · NO SHOT OFFERED':'')
 el('hawkResult').textContent='';el('hawkResult').className='';box.hidden=false;next.textContent='Skip'
 const out=reviewed?reviewOutcome(pad,given):given
 // An edge ends the review: a batter cannot be lbw after hitting it.
 const T1=2.6,T2=pad.edge?T1+.5:T1+2.2,END=T2+.8
 let start=null,count=-1,over=false,offset=0
 const finish=()=>{
  if(over)return
  over=true;box.hidden=true;stroke=null
  for(const [p,v] of hidden)p.visible=v
  man.visible=was[0];man.position.copy(was[1]);ball.visible=false
  S.remove(parts);for(const m of parts.children){if(m.geometry!==orb)m.geometry.dispose();m.material.dispose()}
  battingPose(0,0,0);done(out)
 }
 next.onclick=()=>{if(next.textContent==='Skip')offset=END;else finish()}
 return {finish,tick(now){
  start??=now
  const t=(now-start)/1000+offset
  const u=t<T1?at*Math.pow(clamp(t/T1),.92):pad.edge?at:at+(1-at)*clamp((t-T1-.7)/(T2-T1-.9))
  for(const {mesh,from,to,total} of tubes){const k=clamp((u-from)/(to-from));mesh.visible=k>0;mesh.geometry.setDrawRange(0,Math.floor(total*k/48)*48)}
  lead.position.copy(ballAt(o,u));ball.visible=false
  spot.visible=bounce<at&&u>=bounce;struck.visible=t>=T1
  man.visible=t<T1+.75||pad.edge
  glow.visible=!pad.edge&&t>=T2&&track.wickets[1]!=='no';glow.material.color.setHex(track.wickets[1]==='call'?0xffa52e:0xff2f2f)
  // Follow the ball down the pitch, then settle in front of the stumps.
  const k=ease(clamp(t/T1)),near=ease(clamp((t-T1)/1.1)),tall=innerWidth<innerHeight
  trackCam.aspect=innerWidth/innerHeight;trackCam.fov=tall?46:34
  trackCam.position.set(.5*side*(1-k)+.55*side*near,2.5-.95*k-.25*near,-25.5+19.6*k+1.9*near)
  trackCam.lookAt(0,.75-.1*k-.12*near,-9+8.9*k+.6*near);trackCam.updateProjectionMatrix()
  const n=t>=T2?4:t>=T1+.35?3:bounce<at&&u>=bounce+(at-bounce)*.35||t>=T1?2:0
  const seen=pad.edge?t>=T1?1:0:t<T1?0:n
  const key=seen+(t<T1+.2?Math.floor(t*12)/1000:0)
  if(key!==count){
   // Pitching can be called before the ball reaches the bat, so rows fill from their own cue.
   count=key;draw(seen,clamp(t/T1))
  }
  if(t>=END&&!el('hawkResult').textContent){
   const call=track.verdict==='call'
   el('hawkResult').textContent=(out?'OUT':'NOT OUT')+(reviewed?call?" · Umpire's call":out===given?' · Decision stands':' · Decision overturned':'')
   el('hawkResult').className=out?'out':'safe';next.textContent='Continue'
   if(out)sample('six',.9,1,'crowd');else sample('gasp',.7,1,'crowd')
  }
  if(t>END+7)return finish()
  effects(now);show3D(trackCam)
 }}
}
function aiResponse(o,k){
 const p=striker,remaining=6-aiLog.filter(v=>!v.extra).length
 const needed=defence?defence-opponent:remaining*2.4
 const previous=aiLog.slice(-2)
 const anticipated=previous.length===2&&Math.abs(previous[0].depth-previous[1].depth)<1.6
 const bonus=anticipated?(Math.abs(previous[1].depth-o.depth)<1.5?.09:-.09):0
 const ability=(k===2?p.spin:p.pace)/100+(p.role==='Finisher'&&remaining<=2?.045:0)
 const tough=Math.max(0,o.speed-[141,119,88][k])*.004+(o.depth<2&&o.depth>0?.14:0)+Math.abs(o.end)*.12+Math.abs(o.bend)*.09
 const timing=.44+ability*.51+p.form*.045+bonus+p.confidence*.03-tough+(Math.random()-.5)*.54
 const risk=freeHit||remaining===1&&needed>=4||Math.random()<Math.min(.92,.18+needed/remaining*.12+(p.role==='Power hitter'?.14:0)-(aiWickets?.09:0))
 let best=-Infinity
 for(let i=0;i<24;i++){
  const a=(i-12)*PI/12
  const gap=Math.min(...field.slice(1,10).map(f=>Math.abs(Math.sin((Math.atan2(f.x,f.y)-a)/2))))
  const rating=gap*2.6+Math.cos(a-p.zone*rigSide())*.21+Math.cos(a+o.end*1.6)*.3+Math.random()*.37
  if(rating>best){best=rating;angle=a}
 }
 aim=Math.sin(angle);high=risk
 const miss=timing<.49||Math.random()<(o.hit?.16:.045)
 const contact=!miss&&Math.abs(o.end)<1
 let path=contact?trace(angle,high,Math.max(.29,Math.min(1.18,timing*(.54+p.power/190)))):null
 let result=contact?path.runs:o.hit?'W':0,reason=''
 if(result==='W')reason=contact?(path.nearest?.obj===bowler?'Caught & bowled':'Caught'):'Bowled'
 const pad=!contact&&!freeHit?padStrike(o,rigSide()):null
 if(pad){reason='LBW';result='W'}
 if(!pad&&!contact&&!o.hit&&k===2&&Math.random()<.28){reason='Stumped';result='W'}
 if(!contact&&result===0&&Math.abs(o.end)<.55&&Math.random()<.19){reason='Caught behind';result='W'}
 if(result===1&&path.d<18&&Math.random()<.12){reason='Run out';result='W'}
 if(freeHit&&result==='W'&&reason!=='Run out'){result=0;reason=''}
 return {result,path,reason,pad}
}
function bowlReplay(o,outcome){
 const {result,path,reason}=outcome
 ballExtra='';freeSaved=false
 last=result;shot=path;contactMade=!!path;caught=result==='W'&&reason.startsWith('Caught')
 specialOut=reason&&reason!=='Bowled'?reason:''
 landing=o.end;height=o.h;hit=performance.now();state='result'
 const deep=o.depth>=7||o.depth<=0&&o.h>1
 if(path||!reason||reason==='Bowled')playStroke(o.depth>=9?'Bouncer':o.depth>=4?'Good length':o.depth>2?'Full':'Yorker',deep,false,!!path&&path.runs===0&&path.d<16);else stroke=null
 if(path)impact=()=>sample(high?'willow1':'willow2',.96)
 else if(!reason)sample('glove',.65)
 beginReplay()
 banner.textContent=reason?reason.toUpperCase()+'!':banner.textContent
 el('score').textContent=opponent+'/'+aiWickets
 el('left').textContent=6-aiLog.filter(s=>!s.extra).length
 el('target').textContent=defence||'–';el('goal').textContent=foe.code+(defence?' TARGET':' BATTING')
 el('dots').innerHTML=aiLog.slice(-6).map(v=>'<i>'+v.result+'</i>').join('')
}
function makeBowling(){
const $=id=>el('b'+id[0].toUpperCase()+id.slice(1)),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const drill=gameType==='drill',kind={selectedIndex:session.kind},arm={selectedIndex:session.arm}
let bouncedAt=false,swings=0,runBpm=70
let shown=[],shownAt=0
let replay=null,bowlReviews=1,batReviews=1
let approachMs=1450
const launch=new T.Vector3(1,2,-20)
function bowlingHand(target){
 return bowler.arms[1].fore.localToWorld(target.set(0,-.31,-.06))
}
function pacePose(seconds,active){runUp(seconds,active,approachMs,direction,bowler.scale.x)}

const marks=[0xddff39,0xff5341].map(color=>{
 const m=new T.Mesh(new T.RingGeometry(.32,.43,48),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 m.rotation.x=-PI/2;S.add(m);return m
})
const trail=Array.from({length:12},(_,i)=>box(S,0xffdddd,0,0,0,.05-i*.003,.05-i*.003,.05-i*.003,orb))
// The aiming line: 14 small dots from the hand to the bounce, then 12 larger ones on to the stumps.
const AIR=14
const guide=Array.from({length:AIR+12},(_,i)=>box(S,i<AIR?0xbfe3ff:0xfffce6,0,0,0,...Array(3).fill(i<AIR?.075:.055),orb))
function predict(){
 const previous=shot
 shot=calculate(goal??0,0,0)
 const land=1-Math.max(0,d)/20.65
 guide.forEach((dot,i)=>dot.position.copy(position(i<AIR?land*(i+.6)/AIR:land+(1-land)*(i-AIR+1)/12)))
 shot=previous
}
const mode=$('mode'),side=$('side'),variation={selectedIndex:0,get value(){return choices[style()][this.selectedIndex]}},go=$('go')
let direction=1,phase='aim',x=0,d=5,log=[],startTime,goal,width,gesture,aimID,shot,releaseTime,progress=0
const style=()=>kind.selectedIndex
// Towards the batter's legs. Target practice has no batter, so it assumes a right-hander.
const inward=()=>drill?-1:-rigSide()
// Min, natural low/high, max for speed and revolutions.
const profiles=[[80,130,145,160,400,800,1200,1800],[70,100,120,130,400,900,1400,2000],
 [60,75,90,110,800,1600,2200,2800],[60,70,85,105,800,1800,2500,3200]]
// The chosen bowler's own speed, control and movement. 75 is average.
const skill=session.bowler||{pace:75,control:75,movement:75},quick=Math.round((skill.pace-75)*.3)
const steady=1+(skill.control-75)*.007,lively=1+(skill.movement-75)*.009
const [min,lo,hi,max,minR,loR,hiR,maxR]=profiles[style()+session.spin].map((v,i)=>i&&i<4?v+quick:v)
const slider=$('speed'),leather=$('leather')
let rpm=(loR+hiR)/2,runMs=2200,drag=null
const risk=(n,a,b,c,d)=>Math.max(0,(b-n)/(b-a),(n-c)/(d-c))
function refreshGrip(){
 const v=variation.selectedIndex
 // The seam leans the way the ball will move, as the bowler sees it.
 const swings=style()<2&&(v===1||v===2),mirror=swings?-inward():session.arm?-1:1
 const angle=[[0,22,-22,45,90,-65],[0,22,-22,45,55,-55],[35,-35,0,-62,90,15]][style()][v]*mirror
 $('spin').style.transform='rotate('+angle+'deg)'
 $('thread').style.animationDuration=1200/rpm+'s'
 $('thread').style.animationDirection=angle<0?'reverse':'normal'
 $('delivery').textContent=variation.value
 $('rpm').textContent=rpm.toLocaleString('en-US')
 $('kph').textContent=slider.value
 runMs=Math.round(2200-1000*risk(+slider.value,min,lo,hi,max)-350*risk(rpm,minR,loR,hiR,maxR))
 $('range').textContent='Natural '+lo+'–'+hi+' · '+(runMs/1000).toFixed(2)+'s'
 $('bar').style.setProperty('--run-ms',runMs)
 target()
}
function cycle(){
 variation.selectedIndex=(variation.selectedIndex+1)%choices[style()].length
 refreshGrip()
}
function adjust(value){
 rpm=clamp(Math.round(value/50)*50,minR,maxR)
 refreshGrip()
}
slider.oninput=refreshGrip
leather.onpointerdown=e=>{
 if(phase!=='aim'||e.isPrimary===false)return
 try{leather.setPointerCapture(e.pointerId)}catch{}
 drag={id:e.pointerId,y:e.clientY,rpm}
}
leather.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const delta=drag.y-e.clientY
 if(Math.abs(delta)>6)drag.moved=true
 if(drag.moved)adjust(drag.rpm+delta*(maxR-minR)/180)
}
leather.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 leather.onpointermove(e)
 if(!drag.moved)cycle()
 drag=null
}
leather.onpointercancel=()=>drag=null
leather.onclick=e=>{if(e.detail===0&&phase==='aim')cycle()}
leather.onkeydown=e=>{
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();adjust(rpm+(e.key==='ArrowUp'?50:-50))}
}
const names=[['Upright','Inswing','Outswing','Slower ball','Cross seam','Knuckleball'],['Upright','Inswing','Outswing','Slower ball','Off cutter','Leg cutter'],['Off break','Leg break','Arm ball','Googly','Top spin','Faster one']]
// Left-arm spin has its own names.
const choices=session.arm?[names[0],names[1],['Orthodox','Wrist spin','Arm ball','Googly','Top spin','Faster one']]:names
function options(){
 slider.min=min;slider.max=max;slider.value=Math.round((lo+hi)/2)
 $('low').textContent=min;$('high').textContent=max
 const pct=n=>100*(n-min)/(max-min)+'%'
 slider.style.background='linear-gradient(90deg,#ff4652,#ffcc31 '+pct(lo-5)+',#62fa76 '+pct(lo)+',#62fa76 '+pct(hi)+',#ffcc31 '+pct(hi+5)+',#ff4652)'
 $('thread').innerHTML=[-14,-10,-6,6,10,14].map(x=>'<path transform="translate('+x+' 0)" d="M100 0Q69 100 100 200"/>').join('')
 variation.selectedIndex=session.kind===2?session.spin:0
 prepare()
 // Turn carries a spinner's middle-stump ball down leg, so his first aim allows for it.
 if(session.kind===2){for(let i=0;i<4;i++)x=clamp(x-calculate(goal,0,0).end*.7,-1.6,1.6);refreshGrip()}
}
function lengthName(v){return v<=0?'Full toss':v<2?'Yorker':v<4?'Full':v<7?'Good length':v<9?'Short':'Bouncer'}
function target(){
 predict()
 marks[0].position.set(x,.042,.65-d)
 $('aim').textContent=lengthName(d)
 $('striker').textContent=$('who').textContent
 $('line').textContent=lengthName(d)+' · '+(Math.abs(x)<.09?'Middle':x>0?'Left':'Right')
 $('details').textContent=['Right','Left'][session.arm]+' arm '+['fast','medium','spin'][session.kind]+' · '+d.toFixed(1)+' m from stumps · '+(Math.abs(x)<.09?'Middle':Math.abs(x).toFixed(2)+' m '+(x>0?'left':'right'))
}

function stats(){
 const count=log.filter(v=>!v.extra).length
 $('score').innerHTML=drill?log.length+' deliveries · '+log.filter(v=>v.hit).length+' hits':
  '<b>'+foe.code+' '+opponent+'/'+aiWickets+'</b> · '+(6-count)+' left'+(defence?' · Need '+Math.max(0,defence-opponent):' · Setting target')+(freeHit?' · FREE HIT':'')
 return count
}
function lineupForBall(){
 setLineup();man.position.set(guardX(),0,0);man.visible=!drill
 if(!drill){installField();field[0].x=-direction*1.25}
 else fieldPlayers.slice(1).forEach(p=>p.visible=false)
}
function prepare(){
 if(shown.length){shown=[];signal();banner.hidden=true}
 $('guide').hidden=true
 phase='aim';gesture=null;aimID=null;goal=.75;width=.06
 direction=(arm.selectedIndex?-1:1)*(side.selectedIndex?-1:1)
 // The unmirrored delivery arm is on the right when seen from behind.
 bowler.scale.x=arm.selectedIndex?-1:1
 bowler.number.scale.x=bowler.scale.x
 lineupForBall()
 pacePose(0,true);bowlingHand(launch)
 document.body.className='bowling';state='bowl';marks[0].visible=true;ball.visible=true
 $('field').hidden=$('intel').hidden=drill
 $('swapName').textContent=side.selectedIndex?'Around the wicket':'Over the wicket'
 $('field').textContent='Field · '+(session.cap===1?2-session.changes+' left':session.cap===0?'Auto':'Manual')
 $('intel').textContent='Batter info'
 $('menu').textContent=drill?'☰ Drills':'☰ Menu'
 $('sound').textContent=muted?'Unmute':'Sound'
 $('who').textContent=drill?'TARGET PRACTICE':striker.name+' · '+(striker.hand===1?'LHB':'RHB')

 $('drawer').hidden=false;$('lab').hidden=false
 $('bar').hidden=true
 $('read').hidden=false;marks[1].visible=false
 wickets3D.forEach(w=>w.rotation.x=0)
 go.hidden=false
 go.textContent=mode.selectedIndex===1?'HOLD':'BOWL'
 $('tip').textContent=isSwipe()?'Swipe up in green · Start your stroke before red':'Drag to aim · Miss green = no-ball. '+['Tap Bowl, then tap anywhere in green.','Hold until green, then lift.','Tap Bowl, then swipe up and lift in green. Curve for swing.'][mode.selectedIndex]
 refreshGrip();stats()
}
function aim(e){
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),C)
 const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.04),new T.Vector3())
 if(!p)return
 x=clamp(p.x,-1.6,1.6);d=clamp(.65-p.z,.35,11);target()
}
// Keep the camera-facing timing cue independent of the pitch's bounce decal.
const cue=new T.Mesh(new T.RingGeometry(.69,1,48),new T.MeshBasicMaterial({
 color:0xff2238,transparent:true,depthTest:false,depthWrite:false,fog:false
}))
cue.visible=false;cue.renderOrder=100;S.add(cue)
const swipeCutoff=.92
const isSwipe=()=>mode.selectedIndex===2
const isNoBall=t=>isSwipe()?t>=swipeCutoff:!inGreen(t)
let pendingRelease=null
function inGreen(t){return Math.abs(t-goal)<=width+1e-9}
let footerTop
function runMarker(t){
 const ring=cue,locked=inGreen(t)&&!pendingRelease
 const delta=pendingRelease?.t??t
 // Interpolate in screen space so the broadcast camera cannot reverse the approach.
 const target=marks[0].position.clone().project(C)
 const bottom=1-2*(footerTop-clamp(innerHeight*.03,12,24)-10)/innerHeight
 const approach=clamp(delta/(goal-width))
 target.y=bottom+(target.y-bottom)*approach**1.4+.15*clamp((delta-goal-width)/(1-goal-width))
 ring.visible=true
 ring.position.copy(target.unproject(C))
 ring.quaternion.copy(C.quaternion)
 const depth=-ring.position.clone().applyMatrix4(C.matrixWorldInverse).z
 const radius=clamp(innerHeight*.03,12,24)*(locked?.8:1)
 ring.scale.setScalar(2*radius*depth/(innerHeight*C.projectionMatrix.elements[5]))
 ring.material.color.setHex(locked?0xffffff:0xff2238)
 $('bar').className=locked?'active':''
}
function beginRun(now){
 pendingRelease=null
 unlock();bouncedAt=false;swings=-1;phase='run';aimID=null;startTime=now;goal=.68+Math.random()*.15
 approachMs=goal*runMs
 width=mode.selectedIndex===1?.07-(goal-.68)*.19:.065
 width*=steady
 showSetup(false)
 drag=null;$('lab').hidden=true
 $('drawer').hidden=$('read').hidden=true;$('bar').hidden=false
 setMeter($('bar'),goal,width)
 $('bar').style.setProperty('--cutoff',swipeCutoff*100+'%')
 $('bar').setAttribute('data-mode',isSwipe()?'swipe':'standard')
 $('guide').hidden=!isSwipe()
 $('prompt').textContent='Swipe up'
 const left=6-log.filter(o=>!o.extra).length
 runBpm=drill?70:left===1?150:left===2?120:aiWickets||(defence&&defence-opponent<=left*2)?95:70
 $('pin').style.left='0%'
 go.hidden=true
 $('tip').textContent=['Tap anywhere when the red ring meets the target','Let go when the red ring meets the target','Swipe up anywhere in green · Red = no-ball'][mode.selectedIndex]
 footerTop=el('bBottom').getBoundingClientRect().top
 runMarker(0)
}
function calculate(t,drift,curve){
 const k=style(),v=variation.selectedIndex,hand=arm.selectedIndex?-1:1
 const err=clamp((t-goal)/width,-6,6)
 const speed=+slider.value
 const rev=rpm/((loR+hiR)/2)
 // Seen from the bowler, +x is to the left: the off side for a right-hander. Swing is named for the
 // batter, so an inswinger always comes in to him. Spin and cutters are named for the bowling arm:
 // a right-armer's off break turns left to right. A left-armer is the mirror image.
 const into=inward()
 const bend=((k===2?[.1,-.1,0,-.14,0,0][v]*hand:v===1?.36*into:v===2?-.36*into:[0,0,0,-.08,0,.06][v]*hand)+curve*.46)*Math.sqrt(rev)*lively
 const turn=(k===2?[-.13,.13,0,-.115,0,0]:k===1?[0,0,0,0,-.085,.085]:[0,0,0,0,-.055,.04])[v]*hand*rev*lively
 const timed=inGreen(t)
 const miss=isSwipe()&&!isNoBall(t)&&!timed
 const error=miss?Math.sign(err)*Math.min(1.8,.4+.32*(Math.abs(err)-1)):err
 const depth=timed?d:clamp(d+error*.92,-3,14)
 const lateral=timed?x:x+drift*(miss?.25:1)+error*.105*direction
 const end=lateral+Math.max(0,depth)*(turn+(lateral-launch.x+bend)/(20.65-depth))
 const h=depth>0?.023+depth*(k===2?.21:.164)-depth*depth*(k===2?.011:.003)+(k===2&&v===4?.12*rev:0):.08-depth*.38
 const extra=isNoBall(t)?'No-ball':isWide(end,rigSide())?'Wide':''
 const hit=!extra&&Math.abs(end)<.19&&h<.84
 return {speed,rpm,bend,depth,lateral,end,h,extra,hit,err,timed,variation:variation.value,offset:Math.hypot(depth-d,lateral-x)}
}
function release(now,drift=0,curve=0,strokeTime=now){
 if(phase!=='run'||pendingRelease)return
 $('guide').hidden=true
 const t=(strokeTime-startTime)/runMs
 // Keep the original swipe timing while the bowler finishes the run-up.
 if(isNoBall(t)||(!inGreen(t)&&t<goal)){
  gesture=null
  const due=isNoBall(t)?1:goal
  pendingRelease={t,drift,curve,due}
  $('tip').textContent=isNoBall(t)?'No-ball · Missed timing window':'Early swipe registered · Off target'
  return
 }
 deliver(now,t,drift,curve)
}
function deliver(now,t,drift=0,curve=0){

 pacePose(0,true);bowlingHand(launch)
 shot=calculate(t,drift,curve);shot.launch=launch.clone()
 cue.visible=false
 phase='flight';releaseTime=now;gesture=null
 $('bar').hidden=true;$('tip').textContent=shot.speed+' km/h · '+(shot.extra||((shot.timed?variation.value:shot.err<0?'Early':'Late')+' · '+lengthName(shot.depth)))
}
function position(u){return ballAt({...shot,launch},u)}

function finish(){
 phase='review'
 const o=shot
 // Now and then the batter reaches for a wide one. If he hits it, it is not a wide.
 let chased=null
 if(!drill&&o.extra==='Wide'&&Math.abs(o.end)<1&&Math.random()<.35){
  const reply=aiResponse(o,style())
  if(reply.path){chased=reply;o.extra=''}
 }
 if(drill||o.extra){
  if(!drill){
   o.result=o.extra==='Wide'?'Wd':'Nb';opponent++;aiBalls.push(o.result)
   if(o.extra==='No-ball')freeHit=true
  }
  log.push(o);stats()
  if(!drill&&defence&&opponent>=defence)return endBowling()
  review(o.extra||(o.hit?'Bowled!':'Outside the stumps'))
  if(!drill)showCalls(umpireCalls(0,o.result))
  if(o.hit)sample('stumps')
  return
 }
 const outcome=chased||aiResponse(o,style())
 if(['LBW','Caught behind'].includes(outcome.reason)){
  phase='appeal'
  let done=false
  const decide=appeal=>{
   if(done)return
   done=true;clearTimeout(timer);closeHub()
   if(!appeal){outcome.result=0;outcome.reason=''}
   if(outcome.pad)appeal?umpireDecides(o,outcome):closeAppeal(o,outcome,false)
   else settle(o,outcome)
  }
  const timer=setTimeout(()=>decide(false),3500)
  panel('UMPIRE','Appeal?','<p>'+ (outcome.reason==='LBW'?'Struck on the pad.':'A sound as the ball passed the bat.')+' Appeal within 3.5 seconds.</p>',[['Howzat!',()=>decide(true),true],['Leave it',()=>decide(false)]])
 }else settle(o,outcome)
}
// Ask once, and fall back to the default answer when time runs out.
function ask(kicker,title,html,choices,seconds,fallback){
 let done=false
 const pick=action=>()=>{if(done)return;done=true;clearTimeout(timer);closeHub();action()}
 const timer=setTimeout(pick(fallback),seconds*1000)
 panel(kicker,title,html,choices.map(([name,action,primary])=>[name,pick(action),primary]))
}
function umpireDecides(o,outcome){
 const {pad}=outcome,given=umpireCall(pad),who=striker.name
 const view=(reviewed,after)=>{phase='hawk';el('defend').hidden=true;replay=trackingReview(o,pad,given,reviewed,out=>{replay=null;after(out)})}
 const look=['Ball tracking',()=>view('',()=>closeAppeal(o,outcome,given))]
 const settleIt=()=>closeAppeal(o,outcome,given)
 if(given){
  if(batReviews&&batterReviews(pad))return ask('UMPIRE','OUT!','<p>'+who+' wants a review.</p>',[['Watch the review',()=>view('BATTER',out=>{
   // A review is kept when it succeeds or comes back as umpire's call.
   if(out&&pad.track.verdict!=='call')batReviews--
   closeAppeal(o,outcome,out)
  }),true]],5,()=>view('BATTER',out=>{if(out&&pad.track.verdict!=='call')batReviews--;closeAppeal(o,outcome,out)}))
  return ask('UMPIRE','OUT!','<p>'+who+' is given leg before wicket.</p>',[['Continue',settleIt,true],look],7,settleIt)
 }
 if(!bowlReviews)return ask('UMPIRE','Not out','<p>You have no reviews left.</p>',[['Continue',settleIt,true],look],7,settleIt)
 const watch=()=>view('BOWLER',out=>{if(!out&&pad.track.verdict!=='call')bowlReviews--;closeAppeal(o,outcome,out)})
 ask('UMPIRE','Not out','<p>'+(pad.noShot?'The batter offered no shot. ':'')+'Reviews left: <b>'+bowlReviews+'</b>. You keep it if the decision is overturned or is umpire\'s call.</p>',[['Review',watch,true],['Accept',settleIt]],12,settleIt)
}
function closeAppeal(o,outcome,out){
 outcome.result=out?'W':0;outcome.reason=out?'LBW':''
 last=outcome.result;specialOut=''
 settle(o,outcome,true)
}
function settle(o,outcome,tracked=false){
 o.result=outcome.result;o.reason=outcome.reason;o.batter=striker.name;o.point=outcome.path?{x:outcome.path.x,y:outcome.path.y}:null
 log.push(o);aiBalls.push(o.result);freeHit=false
 striker.faced++
 if(o.result==='W')aiWickets++
 else{opponent+=o.result;striker.score+=o.result}
 striker.confidence=clamp(striker.confidence+(o.result>=4?1:-.35),-2,2)
 for(const obj of [...marks,...guide,...trail])obj.visible=false
 if(tracked){after();if(phase==='review'&&o.result==='W')showCalls(['W']);return}
 phase='replay'
 el('defend').hidden=true
 bowlReplay(o,outcome)
}
// The umpire's signal plays behind the result. NEXT skips it.
function showCalls(list){shown=reduced?.matches?[]:list;shownAt=performance.now()}
function review(title){
 phase='review';state='bowl';document.body.className='bowling';el('defend').hidden=false
 $('read').hidden=false;$('aim').textContent=title
 const timing=shot.timed?'On time':shot.err<0?'Early':'Late'
 const feedback=isSwipe()?(shot.extra==='No-ball'?'No swipe before red':timing+' swipe registered'):timing
 $('details').textContent=feedback+' · '+shot.speed+' km/h · '+lengthName(shot.depth)+' · '+shot.offset.toFixed(2)+' m off target'
 $('tip').textContent=(shot.extra?(drill?'Try again':shot.extra==='No-ball'?'+1 · Free hit next':'+1 · Re-bowl'):'Lime = aim · Coral = bounce')+' · '+variation.value
 go.hidden=false;go.textContent='NEXT';marks[0].visible=true;stats()
}
function after(){
 const o=shot
 if(stats()===6||aiWickets===2||defence&&opponent>=defence)return endBowling()
 changeEnds()
 if(session.cap===0){
  session.custom=null
  session.preset=o.result==='W'?1:o.result>=4?2:defence&&defence-opponent<=2?7:[1,3,4,5][log.length%4]
 }
 review(o.reason|| (o.result?o.result+' runs':'Dot ball'))
}
function showSetup(open){
 $('setup').hidden=!open
 $('toggle').setAttribute('aria-expanded',String(open))
}
showSetup(false)
$('toggle').onclick=()=>showSetup($('setup').hidden)
$('drawer').onkeydown=e=>{
 if(e.key==='Escape'){showSetup(false);$('toggle').focus()}
}

for(const item of [side,mode])item.onchange=prepare
$('swap').onclick=()=>{if(phase!=='aim')return;side.selectedIndex=side.selectedIndex?0:1;prepare()}
function startSwipe(e,now){
 if(gesture?.stroke)return
 e.preventDefault?.()
 try{R.domElement.setPointerCapture(e.pointerId)}catch{}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,at:now,path:[]}
}
window.onpointerdown=e=>{
 if(state!=='bowl'||hub.open||e.isPrimary===false||e.target.closest('select,#bLab,#bMenu,#bField,#bIntel,#bSound'))return
 const now=performance.now()
 if(phase==='aim'){
  if(e.target===go){
   if(mode.selectedIndex===1)try{R.domElement.setPointerCapture(e.pointerId)}catch{}
   beginRun(now)
   if(mode.selectedIndex===2)startSwipe(e,now)
   if(mode.selectedIndex===1)gesture={id:e.pointerId}
  }else if(e.target===R.domElement){showSetup(false);aimID=e.pointerId;aim(e)}
 }else if(phase==='run'&&!pendingRelease){
  if(mode.selectedIndex===0)release(now)
  if(mode.selectedIndex===2)startSwipe(e,now)
 }else if(phase==='review'&&e.target===go){
  prepare()
 }
}
window.onpointermove=e=>{
 if(hub.open)return
 if(aimID===e.pointerId)aim(e)
 if(gesture?.id===e.pointerId&&gesture.path){
  // A quick flick can rise and return between two rendered frames.
  for(const point of e.getCoalescedEvents?.()??[])trackBowlingSwipe(gesture,point)
  trackBowlingSwipe(gesture,e)
 }
}
function trackBowlingSwipe(g,e){
 const now=Math.max(startTime,eventTime(e)),t=(now-startTime)/runMs
 const dy=g.y-e.clientY,dx=e.clientX-g.x
 if(t>=swipeCutoff||!Number.isFinite(dy+dx)||dy<5)return
 g.path.push([e.clientX,e.clientY])
 // Remember the strongest upward motion even if the finger doubles back.
 if(!g.stroke||dy>g.stroke.dy){
  g.stroke={dy,dx,now,count:g.path.length}
  if(inGreen(t))g.green=now
 }
 const label=g.green!=null?'On target':'Swipe detected'
 if($('prompt').textContent!==label){
  $('prompt').textContent=label
  $('tip').textContent=g.green!=null?'Timing locked · Lift to bowl':'Swipe detected · Lift in green'
 }
}
window.onpointerup=e=>{
 if(e.pointerId===aimID)aimID=null
 if(phase!=='run'||gesture?.id!==e.pointerId)return
 const g=gesture
 if(!g.path)return release(performance.now())
 trackBowlingSwipe(g,e)
 finishSwipe(g,eventTime(e))
}
function finishSwipe(g,lift){
 gesture=null
 if(!g.stroke){$('prompt').textContent='Swipe up';$('tip').textContent='Swipe up anywhere before red';return}
 const {dy,dx,now,count}=g.stroke
 const timing=g.green??(inGreen((lift-startTime)/runMs)?lift:now)
 g.path.length=count
 let curve=0
 for(const [px,py] of g.path){
  const delta=(px-g.x-dx*(g.y-py)/dy)/dy
  if(Math.abs(delta)>Math.abs(curve))curve=delta
 }
 release(performance.now(),-clamp(dx/dy,-1,1)*.75,clamp(curve*4,-1,1),timing)
}
window.onpointercancel=e=>{
 if(gesture?.id===e.pointerId&&gesture.stroke)return finishSwipe(gesture)
 if(gesture?.id===e.pointerId){gesture=null;$('prompt').textContent='Swipe up'}
 if(aimID===e.pointerId)aimID=null
}
document.onvisibilitychange=()=>{if(document.hidden&&phase==='run'&&!pendingRelease)prepare()}
function tick(now){
 if(phase==='hawk'){replay?.tick(now);return}
 if(shown.length){
  const n=Math.floor((now-shownAt)/1000/CALL_TIME)
  if(phase==='review'&&n<shown.length){officialCut((now-shownAt)/1000-n*CALL_TIME,shown[n]);return}
  shown=[];signal();banner.hidden=true;ball.visible=true
 }
 const t=(now-startTime)/runMs
 if(phase==='run'){
  pulseMeter(now,$('bar'),startTime,runBpm)
  $('pin').style.left=clamp(pendingRelease?.due===goal?pendingRelease.t:t)*100+'%'
  if(!pendingRelease&&mode.selectedIndex===1)$('tip').textContent='Lift in green · '+slider.value+' km/h'
  if(gesture?.stroke&&t>=swipeCutoff)finishSwipe(gesture)
  if(phase==='run'&&isSwipe()&&!pendingRelease&&t>=swipeCutoff){
   gesture=null
   $('guide').hidden=true
   pendingRelease={t:1,due:1}
   $('tip').textContent='No-ball · Too late'
  }
  if(phase==='run'&&t>=(pendingRelease?.due??1)){
   const input=pendingRelease||{t:1,due:1}
   deliver(startTime+runMs*input.due,input.t,input.drift,input.curve)
  }
 }
 const elapsed=(now-releaseTime)/1000
 const u=shot?clamp(elapsed*shot.speed/156):0
 if(phase==='flight'&&!bouncedAt&&shot.depth>0&&u>=1-shot.depth/20.65){bouncedAt=true;sample('bounce1',.65)}
 if(phase==='run'&&Math.floor(t*10)>swings){swings++;sample('step1',.19)}
 if(phase==='flight'&&u>=1){finish();return}
 if(!drill){
  battingPose(now,phase==='flight'?Math.min(1,u*1.6):0,0)
  for(const f of fieldPlayers)if(f!==bowler)faceStriker(f)
 }
 progress=phase==='aim'?0:phase==='run'?clamp(t/goal):1
 const k=progress*progress*(3-2*progress)
 const follow=phase==='flight'||phase==='review'?u:0
 C.position.set(0,12-7.8*k,-32-5*k+14*follow)
 C.fov=(C.aspect<1?35:30)-k*10
 C.lookAt(0,.3+1.35*k-1.25*follow,-9.5+2.5*k+5*follow)
 C.updateProjectionMatrix();C.updateMatrixWorld()
 cue.visible=phase==='run'
 if(cue.visible)runMarker(t)
 pacePose(phase==='aim'?-2:phase==='run'?Math.min(0,(t-goal)*runMs/1000):elapsed,phase!=='aim')
 for(const dot of guide)dot.visible=phase==='aim'
 const moving=phase==='flight'||phase==='review'
 if(moving)ball.position.copy(position(u));else bowlingHand(ball.position)
 shade.position.set(ball.position.x,.04,ball.position.z);shade.visible=moving
 marks[1].visible=moving&&shot.depth>0&&u>=1-shot.depth/20.65
 if(marks[1].visible)marks[1].position.set(shot.lateral,.05,.65-shot.depth)
 trail.forEach((o,i)=>{o.visible=moving&&u>(i+1)*.013;if(o.visible)o.position.copy(position(u-(i+1)*.013))})
 if(phase==='review'&&drill&&shot.hit)wickets3D.forEach((w,i)=>w.rotation.x=clamp((elapsed-156/shot.speed)*5)*(1.3+i*.09))

 show3D(C)
}

function destroy(){
 el('hawkEye').hidden=true;signal()
 S.remove(cue);cue.geometry.dispose();cue.material.dispose()
 for(const o of [...marks,...guide,...trail]){S.remove(o);o.material.dispose()}
 marks.forEach(m=>m.geometry.dispose())
 ball.visible=shade.visible=false;man.visible=true
 fieldPlayers.forEach(p=>p.visible=true)
 bowler.scale.x=bowler.number.scale.x=1
 wickets3D.forEach(w=>w.rotation.x=0)
 window.onpointerdown=window.onpointerup=window.onpointermove=window.onpointercancel=document.onvisibilitychange=null
 el('defend').hidden=true;document.body.className='waiting'
 bowling=null;resize()
}
function startLab(){
 el('defend').hidden=false;ring.visible=false;guides.forEach(g=>g.visible=false)
 log=aiLog;crease=0;backFoot=false;options()
 $('field').onclick=captainBoard
 $('intel').onclick=()=>panel('SCOUTING','At the crease',scouting(striker)+scoutWheel(striker)+'<p>'+striker.score+' from '+striker.faced+' balls · '+(striker.confidence>0?'Confident':'Settling in')+'</p><p>Non-striker · '+partner.name+'</p><p>Bowler · '+(arm.selectedIndex?'Left':'Right')+' arm '+['fast','medium','spin'][style()]+'</p>',[['Back',closeHub,true]])
 $('sound').onclick=()=>{el('sound').onclick();$('sound').textContent=muted?'Unmute':'Sound'}
 $('menu').onclick=()=>{
  if(phase==='run'||phase==='flight')return
  panel('BOWLING',drill?'Practice':'Match paused','<p>'+log.length+' deliveries · '+(log.length?(log.reduce((n,o)=>n+o.offset,0)/log.length).toFixed(2):0)+' m average error</p>',[['Resume',closeHub,true],...(drill?[['New bowler',()=>{destroy();aiLog=[];document.body.className='menu';state='selection';chooseBowler()}]]:[]),['Menu',()=>leaveMatch()]])
 }
}
return {tick,after,destroy,start:startLab}
}

// Ground, light and weather are held constant across both innings.
const grounds=['Random venue','Metro Arena','Heritage Oval','Coastal Park']
const lights=['Random light','Day','Sunset','Floodlights']
let groundChoice=0,lightChoice=0,currentVenue=1
function groundMenu(){
 panel('VENUES','Match atmosphere',selectBox('pickGround','Stadium',grounds,groundChoice)+selectBox('pickLight','Lighting',lights,lightChoice)+'<p>Clouds vary with each match. Every ground has the same boundary and neutral pitch.</p>',[['Apply',()=>{groundChoice=el('pickGround').selectedIndex;lightChoice=el('pickLight').selectedIndex;mainMenu()},true],['Cancel',mainMenu]])
}
const scenery=[null,group(S),group(S),group(S)]
const skyUniforms={zenith:{value:new T.Color()},horizon:{value:new T.Color()}}
const skyDome=new T.Mesh(new T.SphereGeometry(115,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
 vertexShader:'varying float v; void main(){v=position.y/115.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying float v; uniform vec3 zenith,horizon; void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.04,.41,v)),1.);\n#include <colorspace_fragment>\n}'
}))
skyDome.renderOrder=-10;S.add(skyDome)
const skyClouds=[],cloudShape=new T.DodecahedronGeometry(1,0)
const cloudMat=new T.MeshStandardMaterial({flatShading:true,fog:false})
for(let i=0;i<16;i++){
 const g=group(S)
 skyClouds.push(g)
 for(let j=-2;j<=2;j++){
  const puff=new T.Mesh(cloudShape,cloudMat)
  puff.scale.set(4,1.8+(2-Math.abs(j))*.9,3)
  puff.position.set(j*3,.65*Math.cos(j*3),0)
  g.add(puff)
 }
}
function buildGrounds(){
 const metro=scenery[1],oval=scenery[2],coast=scenery[3]
 rigid(metro,part=>{
  for(let i=-12;i<=12;i++){
   const h=10+Math.random()*16
   part(0x35496b,i*5,h/2,62,4.4,h,5)
   for(let j=10;j<h;j+=2)part(j%4?0xffcd70:0xa2dcff,i*5,j,59.4,3,.4,.2)
  }
 })
 rigid(oval,(part,taper)=>{
  part(0xffe2aa,0,6,44,27,12,8)
  for(let i=-12;i<=12;i+=3){
   part(0x583227,i,7.5,39.9,.32,9,.3)
   part(0x133557,i+1.2,8,39.8,1.4,3,.2)
  }
  part(0x743930,0,11,39.6,28,.4,.4)
  for(const sign of [-1,1])part(0xbd442b,sign*7,14,43,15.6,.65,11,cube,-sign*.32)
  part(white,0,12,39.2,1.55,1.55,.18,orb)
  part(navy,0,12.5,39,.15,1,.08);part(navy,.4,12,39,.9,.14,.08)
  for(const sign of [-1,1])for(let j=0;j<10;j++){
   const x=sign*(16+3*j)
   part(0x23653b,x,9+Math.random()*4,46,5,6,4,cloudShape)
  }
 })
 rigid(coast,part=>{
  part(0x1d9dbb,0,1.1,60,95,.8,24)
  for(let i=-4;i<=4;i++)if(Math.abs(i)>1)part(0x567b91,i*13,2,68,12,12+Math.random()*9,9,cloudShape)
  for(let i of [-21,-14,-8,10,16,23]){
   const h=9+Math.random()*5
   part(0x996c39,i,h/2,42,.55,h,.55)
   for(let j=-2;j<=2;j++)part(0x197744,i+j,h-.4,42,3.3,.65,1.6,cloudShape,-.44*j)
  }
 })
}
buildGrounds()
function chooseGround(){
 const venue=groundChoice||1+Math.floor(Math.random()*3)
 currentVenue=venue
 const lighting=lightChoice||1+Math.floor(Math.random()*3)
 scenery.forEach((g,i)=>{if(g)g.visible=i===venue})
 terraces.forEach((g,i)=>g.scale.y=venue===1?1:Math.min(i,32-i)<=3?.16:.68)
 // Lower the far crowd with the grandstand roof.
 crowd.visible=venue===1
 skyUniforms.zenith.value.set([0,0x2785df,0x6447ac,0x051033][lighting])
 skyUniforms.horizon.value.set([0,0xbce9fb,0xff9760,0x375386][lighting])
 cloudMat.color.set([0,0xf8fcff,0xffb693,0x44548c][lighting])
 S.fog.color.copy(skyUniforms.horizon.value)
 sun.color.set([0,0xfff3df,0xffc595,0xcce2ff][lighting])
 sun.intensity=[0,2,1.8,1.5][lighting]
 for(let i=0;i<skyClouds.length;i++){
  const c=skyClouds[i],a=(i+Math.random())*PI/8
  c.position.set(68*Math.sin(a),10+Math.random()*14,68*Math.cos(a)-10)
  c.userData.origin=c.position.x;c.rotation.y=a;c.scale.setScalar(.6+Math.random()*.85)
 }
 el('venueName').textContent=grounds[venue]+' · '+lights[lighting]
}
function driftSky(now){
 if(!reduced?.matches)for(const c of skyClouds)c.rotation.z=.025*Math.sin(now*.0001+c.id)
 skyClouds.forEach((c,i)=>{if(!reduced?.matches)c.position.x=c.userData.origin+6*Math.sin(now*.00013+i)})
}
chooseGround()
dressSides(true)
loadModels()
