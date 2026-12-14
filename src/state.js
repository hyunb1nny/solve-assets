export const labels = {
  idle:'대기', idle_look:'둘러보기', idle_yawn:'하품', greeting:'인사',
  listening:'듣기', thinking:'생각', working:'작업', speaking:'말하기',
  success:'성공', error:'오류', sleeping:'수면', waking:'기상'
}
export const events = {
  agent_idle:'idle', user_message:'listening', reasoning_started:'thinking',
  tool_started:'working', response_started:'speaking', task_completed:'success',
  task_failed:'error', task_cancelled:'idle', agent_sleep:'sleeping', agent_wake:'waking'
}
const rank = {listening:1, thinking:2, working:3, speaking:4}
export const loop = k => k === 'idle' || k === 'sleeping' || Object.hasOwn(rank,k)
export function resolve(name) {
  const key = String(name).replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase()
  return Object.hasOwn(events,key) ? events[key] : Object.hasOwn(labels,key) ? key : null
}
export function controller({agentId,sessionId,show,onGap=()=>{}}) {
  const tasks = new Map(), closed = new Set()
  let seq=0, sleep=false, shot=null, token=0, current=null, syncing=false
  const same = e => e?.v===1 && e.agentId===agentId && e.sessionId===sessionId && Number.isSafeInteger(e.seq)
  const idOK = id => typeof id==='string' && id.length>0 && id.length<=256
  function choose(force=false) {
    const top=[...tasks.values()].sort((a,b)=>rank[b.phase]-rank[a.phase]||b.updatedSeq-a.updatedSeq)[0]
    const clip=shot?.clip||top?.phase||(sleep?'sleeping':'idle')
    if(force || current!==clip) { current=clip; show(clip,++token) }
  }
  function sync(e) {
    if(!same(e)||e.seq<seq||typeof e.sleeping!=='boolean'||!Array.isArray(e.tasks))return false
    const next=new Map()
    for(const t of e.tasks) {
      if(!idOK(t?.taskId)||next.has(t.taskId)||!Object.hasOwn(rank,t.phase)||!Number.isSafeInteger(t.updatedSeq)||t.updatedSeq<1||t.updatedSeq>e.seq)return false
      next.set(t.taskId,t)
    }
    tasks.clear();closed.clear()
    next.forEach((v,k)=>tasks.set(k,{...v}))
    seq=e.seq;sleep=!tasks.size&&e.sleeping;shot=null;syncing=false;choose(true);return true
  }
  function dispatch(e) {
    if(!same(e)||e.seq<=seq||!Object.hasOwn(events,e.type))return false
    const id=e.taskId,clip=events[e.type]
    if(!e.type.startsWith('agent_')&&!idOK(id))return false
    if(syncing)return false
    if(e.seq!==seq+1){syncing=true;onGap(seq);return false}
    seq=e.seq
    if(shot?.preview)shot=null
    if(Object.hasOwn(rank,clip)){
      if(closed.has(id)){choose();return true}
      tasks.set(id,{phase:clip,updatedSeq:seq})
      if(e.type==='user_message')shot=sleep?{clip:'waking'}:null
      sleep=false
    }else if(e.type.startsWith('task_')){
      const existed=tasks.delete(id)
      closed.add(id)
      if(closed.size>4096)closed.delete(closed.values().next().value)
      if(existed&&clip!=='idle'&&(!shot||shot.clip!=='error'))shot={clip}
    }else{
      if(e.type==='agent_wake'&&sleep)shot={clip:'waking'}
      sleep=e.type==='agent_sleep'&&!tasks.size
    }
    choose();return true
  }
  return {
    dispatch,sync,
    play(name) {
      const clip=resolve(name)
      if(!clip)return false
      shot={clip,preview:true};choose(true);return true
    },
    finish(t) {if(token===t&&shot&&!loop(shot.clip)){shot=null;choose()}},
    getState:()=>({clip:current,lastSeq:seq,syncing,activeTasks:tasks.size}),
    resume(){shot=null;choose(true)}
  }
}
