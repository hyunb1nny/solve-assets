import {controller,loop,labels} from './state.js'
import {normalize} from './profile.js'
import {characters,validCharacter,characterKey,packKey} from './characters.js'
import {decorate} from './effects.js'
import {paint} from './paint.js'

export async function createAvatar({canvas,agentId='solve',sessionId='demo',userId='local',base='./assets/solve/',characterId, bundle,format='auto',onChange=()=>{},onGap=()=>{}}){
  let active='solve',key,pref,poster,tracks,request=0
  const urls=new Map()
  const media=(file,id=active)=>{
    if(!bundle){
      const root=new URL(base,document.baseURI)
      return new URL(id==='solve'?file:'../'+id+'/'+file,root).href
    }
    const path=id+'/'+file
    if(!urls.has(path)){
      const [info,bytes]=bundle[id][file].split(',')
      urls.set(path,URL.createObjectURL(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:info.split(':')[1].split(';')[0]})))
    }
    return urls.get(path)
  }
  async function prepare(id){
    if(!validCharacter(id)||(bundle&&!Object.hasOwn(bundle,id)))throw new Error('Unknown character')
    const image=new Image()
    image.crossOrigin='anonymous';image.src=media('poster.png',id)
    const [map]=await Promise.all([id!=='solve'?null:bundle?bundle[id].tracks:fetch(media('tracks.json',id)).then(r=>r.json()),image.decode()])
    return {map,image}
  }
  function activate(id,{map,image}){
    active=id;poster=image;tracks=map;key=packKey(userId,id)
    let saved
    try{saved=JSON.parse(localStorage.getItem(key))}catch{}
    pref=normalize(saved||{accent:characters[id][2]})
    if(id==='solve'&&!saved)pref=normalize()
  }
  let initial=characterId
  if(initial===undefined){
    try{initial=localStorage.getItem(characterKey(userId))}catch{}
    if(!validCharacter(initial)||(bundle&&!Object.hasOwn(bundle,initial)))initial=bundle?Object.keys(bundle)[0]:'solve'
  }
  try{activate(initial,await prepare(initial))}catch(e){
    if(characterId!==undefined||initial==='solve')throw e
    activate('solve',await prepare('solve'))
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let paused=reduced.matches,visible=true,dead=false,version=0,live=null,pending=null,raf=0,fade=0,last=-100,variant='poster',timer=0
  let selected='idle',ticket=0
  const n=640,ctx=canvas.getContext('2d')
  canvas.width=canvas.height=n
  const buffer=()=>{
    const el=document.createElement('canvas');el.width=el.height=n
    return el.getContext('2d',{willReadFrequently:true})
  }
  const prev=buffer(),layer=buffer()
  const canRun=()=>!dead&&!paused&&visible&&!document.hidden
  function snapshot(){
    return {...machine.getState(),characterId:active,paused,format:variant,view:pref.view}
  }
  function report(){if(!dead)onChange(snapshot())}
  function draw(time=performance.now()){
    if(dead)return
    const video=live?.video
    const hasFrame=video?.readyState>=2
    const list=tracks?.[hasFrame?live.clip:'idle']
    const idx=hasFrame&&list?Math.min(list.length-1,Math.floor(video.currentTime*24)):0
    const src=hasFrame?video:poster
    if(list)paint(layer,src,list[idx],pref,n)
    else{
      layer.clearRect(0,0,n,n);layer.drawImage(src,0,0,n,n)
      decorate(layer,n,pref,hasFrame?video.currentTime/video.duration:0)
    }
    const mix=fade?Math.min(1,Math.max(0,(time-fade)/145)):1
    ctx.clearRect(0,0,n,n);ctx.globalAlpha=1
    if(mix<1){ctx.globalAlpha=1-mix;ctx.drawImage(prev.canvas,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=mix}
    else fade=0
    const side=pref.view==='bust'?Math.round(n*(active==='solve'?.775:.735)):n
    ctx.drawImage(layer.canvas,(n-side)/2,0,side,side,0,0,n,n)
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  }
  function tick(t){
    raf=0;if(!canRun()||!live)return
    if(t-last>=32){draw(t);last=t}
    raf=requestAnimationFrame(tick)
  }
  function halt(v){if(!v)return;v.onended=v.onerror=null;v.pause();v.removeAttribute('src');v.load()}
  function release(){
    version++;clearTimeout(timer);cancelAnimationFrame(raf);raf=0;fade=0
    pending?.cancel();pending=null;halt(live?.video);live=null
  }
  function open(clip,ext){
    return new Promise((yes,no)=>{
      const v=document.createElement('video')
      v.crossOrigin='anonymous';v.muted=true;v.playsInline=true;v.loop=loop(clip);v.preload='auto'
      const timeout=setTimeout(fail,8000)
      function clear(){clearTimeout(timeout);v.onloadeddata=v.onerror=null;if(pending?.video===v)pending=null}
      function fail(){clear();halt(v);no(new Error('Video unavailable'))}
      v.onerror=fail
      v.onloadeddata=()=>{
        if(ext==='webm'){
          const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
          probe.drawImage(v,0,0,4,4,0,0,4,4)
          if(probe.getImageData(0,0,1,1).data[3]>100){fail();return}
        }
        clear();yes(v)
      }
      pending={video:v,cancel:fail}
      try{v.src=media(clip+'.'+ext);v.load()}catch{fail()}
    })
  }
  async function show(clip,token){
    selected=clip;ticket=token
    const my=++version
    pending?.cancel();clearTimeout(timer)
    report()
    if(!canRun()||format==='static'){
      if(!loop(clip))queueMicrotask(()=>{if(!dead&&ticket===token)machine.finish(token)})
      if(format==='static')draw()
      return
    }
    const files=format==='mp4'?['mp4']:['webm','mp4']
    for(const ext of files){
      let v
      try{
        v=await open(clip,ext)
        if(my!==version||!canRun()){halt(v);return}
        await v.play()
        if(my!==version||!canRun()){halt(v);return}
        prev.clearRect(0,0,n,n);prev.drawImage(canvas,0,0)
        halt(live?.video)
        live={clip,video:v};variant=ext;fade=performance.now()
        v.onended=()=>{if(my===version&&ticket===token)machine.finish(token)}
        v.onerror=()=>{if(my===version)fallback()}
        draw();if(!raf)raf=requestAnimationFrame(tick)
        if(clip==='idle')timer=setTimeout(()=>{if(my===version&&canRun())machine.play(Math.random()<.72?'idle_look':'idle_yawn')},18000+12000*Math.random())
        report();return
      }catch{halt(v);if(my!==version)return}
    }
    fallback()
    function fallback(){
      if(my!==version)return
      release();variant='poster';draw();report()
      if(!loop(clip))machine.finish(token)
    }
  }
  const machine=controller({agentId,sessionId,show,onGap})
  function refresh(){
    if(dead)return
    if(!canRun()){version++;clearTimeout(timer);cancelAnimationFrame(raf);raf=0;pending?.cancel();live?.video.pause();fade=0;report()}
    else show(selected,ticket)
  }
  function toggle(force=!paused){paused=Boolean(force);refresh()}
  function motion(){toggle(reduced.matches)}
  const observer=new IntersectionObserver(([e])=>{if(visible!==e.isIntersecting){visible=e.isIntersecting;refresh()}})
  observer.observe(canvas);document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',motion)
  function update(patch){
    pref=normalize({...pref,...patch})
    try{localStorage.setItem(key,JSON.stringify(pref))}catch{}
    fade=0;draw();report()
  }
  async function setCharacter(id){
    if(dead)return false
    const my=++request
    const data=await prepare(id)
    if(dead||request!==my)return false
    release()
    activate(id,data)
    try{localStorage.setItem(characterKey(userId),id)}catch{}
    variant='poster';draw();show(selected,ticket)
    return true
  }
  function dispose(){
    if(dead)return
    dead=true;release();observer.disconnect()
    document.removeEventListener('visibilitychange',refresh);reduced.removeEventListener('change',motion)
    urls.forEach(u=>URL.revokeObjectURL(u));urls.clear()
  }
  draw();machine.resume()
  return {setCharacter,play:machine.play,dispatch:machine.dispatch,sync:machine.sync,resume:machine.resume,
    getState:snapshot,profile:()=>({...pref}),update,toggle,dispose,
    png(){draw();return canvas.toDataURL('image/png')}}
}
