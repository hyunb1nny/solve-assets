import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {choices,defaults,normalize,profileKey} from './profile.js'
const $=id=>document.getElementById(id)
const key=profileKey(window.solveUserId||'local')
let pref=normalize()
try{pref=normalize(JSON.parse(localStorage.getItem(key)))}catch{}
const presets={'코발트':['#2367ff','#1e3053'],'청록':['#009c94','#192540'],'보라':['#9256fb','#382451'],'로즈':['#ff467a','#51263c']}
const events={agent_idle:'Idle',user_message:'Listening',reasoning_started:'Thinking',tool_started:'Working',response_started:'Speaking',task_completed:'Success',task_failed:'Error',agent_sleep:'Sleeping'}
function load(){
 const loader=new GLTFLoader()
 if(!window.file)return loader.loadAsync('./Solve-Master.glb')
 const bin=Uint8Array.from(atob(window.file),c=>c.charCodeAt(0));delete window.file
 return loader.parseAsync(bin.buffer,'')
}
async function start(){
 const model=await load(),canvas=$('art'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,50)
 scene.add(model.scene)
 const uniforms=Object.fromEntries(['accent','coat','eyes'].map(k=>[k,{value:new T.Color()}]))
 const mats=new Set()
 model.scene.traverse(o=>{if(o.isMesh){o.frustumCulled=false;mats.add(o.material)}})
 for(const mat of mats){
  mat.map.anisotropy=4
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.fragmentShader='uniform vec3 accent, coat, eyes;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 c=diffuseColor.rgb;
    vec2 p=vMapUv*1254.;
    float m=max(c.g,c.b), delta=m-c.r;
    float teal=smoothstep(.31,.72,(c.g-c.r)/max(.001,delta))*smoothstep(.12,.54,delta/max(.001,m))*smoothstep(.001,.025,delta);
    float eyeMask=1.-smoothstep(.94,1.11,length(vec2((abs(p.x-609.)-122.)/68.,(p.y-558.)/60.)));
    vec3 hue=mix(accent,eyes,eyeMask);
    vec3 tint=hue/max(.16,max(hue.r,max(hue.g,hue.b)));
    float fabricZone=max(1.-smoothstep(425.,470.,p.y),smoothstep(737.,806.,p.y)*(1.-smoothstep(1080.,1116.,p.y)));
    float cloth=fabricZone*smoothstep(.31,.68,(c.b-c.r)/max(.001,c.b))*smoothstep(.001,.026,c.b-c.g);
    vec3 threads=c*clamp(coat/vec3(.010,.018,.049),vec3(.08),vec3(6.));
    vec3 dye=vec3(c.r*.84)+max(0.,m*1.94-c.r)*tint;
    diffuseColor.rgb=mix(mix(c,threads,cloth),dye,teal);
   `)
  }
 }
 scene.add(new T.HemisphereLight(0xffffff,0xa1b1e8,1.8))
 const sun=new T.DirectionalLight(0xfff5db,2.7);sun.position.set(-3,5,6);scene.add(sun)
 const groups={},geos=new Map(),metals=new Map()
 function material(hex){
  if(!metals.has(hex))metals.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.26,metalness:.25,emissive:hex,emissiveIntensity:.12}))
  return metals.get(hex)
 }
 function shape(k){
  if(geos.has(k))return geos.get(k)
  let g
  if(k==='crystal')g=new T.OctahedronGeometry(.122)
  if(k==='loop')g=new T.TorusGeometry(.236,.009,10,64)
  if(k==='orbit')g=new T.TorusGeometry(.127,.014,12,48)
  if(k==='ball')g=new T.SphereGeometry(.074,32,20)
  if(k==='star'||k==='heart'){
   const path=new T.Shape()
   for(let i=0;i<(k==='star'?10:64);i++){
    const a=i*2*Math.PI/(k==='star'?10:64),r=i%2?.063:.133
    const x=k==='star'?r*Math.sin(a):.124*Math.sin(a)**3
    const y=k==='star'?r*Math.cos(a):.008*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))
    if(i===0)path.moveTo(x,y);else path.lineTo(x,y)
   }
   path.closePath();g=new T.ExtrudeGeometry(path,{depth:.032,bevelSegments:4,bevelSize:.012,bevelThickness:.018});g.center()
  }
  geos.set(k,g);return g
 }
 const gold='#ffbc3c'
 const bones={};model.scene.traverse(b=>{if(b.isBone)bones[b.name]=b})
 function attach(slot,bone,pos){
  const holder=new T.Group();holder.position.set((pos[0]-605)/330,(1234-pos[1])/330,pos[2]/330)
  model.scene.add(holder);bone.attach(holder);groups[slot]=holder
 }
 model.scene.updateMatrixWorld(true)
 attach('wand',bones.HandR||bones['Hand.R'],[280,662,259])
 attach('clasp',bones.Chest,[596,939,200])
 attach('glasses',bones.Head,[608,559,304])
 function decorate(slot,item){
  const holder=groups[slot]
  for(const child of holder.children){if(child.userData.temporary)child.geometry.dispose()}
  holder.clear()
  function add(k,c,x=0,y=0,z=0,scale=1){
   const obj=new T.Mesh(shape(k),material(c));obj.position.set(x,y,z);obj.scale.setScalar(scale);holder.add(obj);return obj
  }
  if(item==='none'||item==='oak')return
  if(slot==='glasses'){
   const c={gold,silver:'#d8e5f7',black:'#231f2d'}[item]
   for(const i of [-1,1])add('loop',c,i*.37)
   const bridge=new T.CatmullRomCurve3([new T.Vector3(-.136,0,0),new T.Vector3(0,.05,0),new T.Vector3(.136,0,0)])
   const obj=new T.Mesh(new T.TubeGeometry(bridge,24,.011,10),material(c));obj.userData.temporary=true;holder.add(obj);return
  }
  const scale=slot==='clasp'?.78:1
  if(item==='orbit'||item==='sun'){
   add('ball',item==='orbit'?'#4d9cff':gold)
   if(item==='orbit')add('orbit',gold).rotation.x=.91
   else for(let j=0;j<8;j++)add('crystal',gold,.12*Math.sin(j*Math.PI/4),.12*Math.cos(j*Math.PI/4),0,.21)
  }else add(item,item==='star'?gold:item==='heart'?'#f54a7e':'#42bdfa',0,0,0,scale)
 }
 const mixer=new T.AnimationMixer(model.scene),acts=Object.fromEntries(model.animations.map(c=>[c.name,mixer.clipAction(c)]))
 let active,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0
 function render(){
  const bust=pref.view==='bust',span=bust?3.235:4.17
  camera.position.set(.05,bust?2.32:1.93,10)
  Object.assign(camera,{left:-span/2,right:span/2,top:span/2,bottom:-span/2})
  camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
 function play(name){
  const k=events[name]||name;if(!Object.hasOwn(acts,k))return
  $('select').value=k;active?.fadeOut(.15);active=acts[k];active.reset().fadeIn(.15).play();mixer.update(paused?.4:.001);render()
 }
 function step(t){requestAnimationFrame(step);if(paused||document.hidden||t-last<32)return;mixer.update(Math.min(.05,(t-last)*.001));last=t;render()}
 function update(patch){
  const old=pref;pref=normalize({...pref,...patch})
  for(const k of Object.keys(uniforms)){uniforms[k].value.set(pref[k]);$(k).value=pref[k]}
  for(const k of Object.keys(choices)){
   if(old[k]!==pref[k]||!groups[k].userData.ready){decorate(k,pref[k]);groups[k].userData.ready=true}
   for(const b of $(k).children)b.setAttribute('aria-pressed',pref[k]===b.dataset.item)
  }
  for(const b of $('presets').children)b.setAttribute('aria-pressed',pref.accent===b.dataset.item&&pref.coat===presets[b.textContent][1]&&pref.eyes===pref.accent)
  for(const k of ['full','bust'])$(k).setAttribute('aria-pressed',pref.view===k)
  try{localStorage.setItem(key,JSON.stringify(pref));$('alert').textContent=''}catch{$('alert').textContent='설정을 파일로 저장해 주세요.'}
  render()
 }
 function button(parent,id,text,fn){
  const b=document.createElement('button');b.textContent=text;b.dataset.item=id;b.onclick=fn;$(parent).append(b);return b
 }
 for(const [name,[accent,coat]] of Object.entries(presets)){
  const b=button('presets',accent,name,()=>update({accent,coat,eyes:accent}))
  const i=document.createElement('i');i.style.background=accent;b.prepend(i)
 }
 for(const k of Object.keys(choices))for(const [id,label] of Object.entries(choices[k]))button(k,id,label,()=>update({[k]:id}))
 for(const k of Object.keys(uniforms))$(k).oninput=e=>update({[k]:e.target.value})
 for(const k of ['full','bust'])$(k).onclick=()=>update({view:k})
 function toggle(){paused=!paused;$('pause').textContent=paused?'재생':'일시정지'}
 $('pause').onclick=toggle;$('pause').textContent=paused?'재생':'일시정지'
 $('select').onchange=e=>{play(e.target.value);if(paused)toggle()}
 $('turn').oninput=e=>{model.scene.rotation.y=Number(e.target.value)*Math.PI/180;render()}
 $('reset').onclick=()=>{$('turn').value=0;model.scene.rotation.y=0;play('Idle');update(defaults)}
 function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
 $('save').onclick=()=>{renderer.setSize(1254,1254,false);render();download(canvas.toDataURL(),'Solve-'+pref.view+'.png');resize()}
 $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(pref,null,2)],{type:'application/json'}));download(url,'solve-profile.json');setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('import').onclick=()=>$('file').click()
 $('file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{
  if(file.size>16384)throw Error()
  const data=JSON.parse(await file.text());if(!data||!Object.keys(defaults).every(k=>Object.hasOwn(data,k)))throw Error()
  update(normalize(data))
 }catch{$('alert').textContent='올바른 Solve 설정 파일을 선택해 주세요.'}finally{e.target.value=''}}
 function resize(){const dim=Math.min(1254,Math.round(canvas.clientWidth*devicePixelRatio));renderer.setSize(dim,dim,false);render()}
 new ResizeObserver(resize).observe(canvas)
 window.solve={play,update,profile:()=>({...pref})}
 resize();update(pref);play('Idle');requestAnimationFrame(step);document.body.classList.remove('busy')
}
start().catch(e=>{console.error(e);$('alert').textContent='모델을 열지 못했습니다. WebGL 2 지원 브라우저에서 확인해 주세요.'})
