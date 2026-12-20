process.chdir(require('path').join(__dirname,'../dist'))
const THREE=require(process.cwd()+'/three.min.js')
THREE.WebGLRenderer=class{domElement={};setSize(){}setPixelRatio(){}render(){}}
let els={},element=()=>({append(f){this.child=f},focus(){},getBoundingClientRect(){return {left:0,right:innerWidth,width:innerWidth,top:innerHeight-(innerWidth<innerHeight?310:125),bottom:innerWidth<innerHeight?150:60}},children:Array.from({length:7},()=>({setAttribute(){}})),setAttribute(){},style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true},getContext(){return {fillRect(){},fillText(){}}}})
global.document={body:{setAttribute(){},append(){}},createElement:element,getElementById:id=>els[id]??=element(),querySelector:element}
global.innerHeight=800;global.innerWidth=1200;global.devicePixelRatio=1;global.window={};global.requestAnimationFrame=()=>{}
eval(require('fs').readFileSync('game.js','utf8')+`
function check(v){if(!v)throw Error(state+' '+last)}
check(!themePanel.hidden&&!el('coverTitle').hidden)
const source=el('themePlayer').child.src
check(source.includes('EVy2qx8ED5Y')&&source.includes('autoplay=1')&&source.includes('loop=1'))
themeToggle.onclick();check(themePanel.hidden&&!el('themePlayer').innerHTML)
themeToggle.onclick();check(!themePanel.hidden)
check(cover.open&&!toss.open);el("letsPlay").onclick();check(!cover.open)
check(themePanel.hidden&&!el("themePlayer").innerHTML)
check(toss.open&&state==='toss')
toss.close()
const random=Math.random
let callback
global.setTimeout=fn=>callback=fn
const angles={}
coin.style.setProperty=(key,value)=>angles[key]=parseInt(value)
for(const face of [0,1])for(const player of [true,false])for(const call of [0,1])for(const result of [0,1])for(const first of [true,false]){
 const queue=[face*.6,player?.2:.8,...(player?[]:[call*.6]),result*.6,first?.2:.8]
 Math.random=()=>queue.length?queue.shift():random()
 tied=false;restart()
 check(angles['--start']===face*180&&angles['--land']===face*180)
 check(choiceB.hidden===!player)
 ;(player&&call?choiceB:choiceA).onclick()
 check(choiceA.disabled&&state==='toss')
 check(angles['--land']%360===result*180)
 callback()
 const won=player===(call===result)
 check(choiceB.hidden===!won)
 Math.random=random
 ;(won&&!first?choiceB:choiceA).onclick()
 check(!toss.open&&state==='ready'&&round===1)
 check(first?target===null:target===opponent+1)
 exitOpening();tied=true;restart()
 check(!toss.open&&round===2&&Boolean(target)===first)
 exitOpening()
}
console.log('32 toss and tie paths passed')
`)
