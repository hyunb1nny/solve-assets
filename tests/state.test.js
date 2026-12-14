import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controller,labels,resolve} from '../src/state.js'
import {normalize,profileKey,defaults} from '../src/profile.js'
const ids={v:1,agentId:'solve',sessionId:'s'}
function setup(){
  const log=[], gaps=[]
  const m=controller({...ids,show:(k,t)=>log.push([k,t]),onGap:n=>gaps.push(n)})
  m.resume()
  return {m,gaps,send:(seq,type,taskId='a')=>m.dispatch({...ids,seq,type,taskId}),clip:()=>m.getState().clip,token:()=>log.at(-1)[1]}
}
test('every clip has a track',()=>{
  assert.deepEqual(Object.keys(JSON.parse(readFileSync('assets/solve/tracks.json'))).sort(),Object.keys(labels).sort())
  assert.equal(resolve('IdleYawn'),'idle_yawn')
  assert.equal(resolve('constructor'),null)
})
test('preview yields to agent, duplicate and foreign events ignored',()=>{
  const {m,send,clip}=setup()
  m.play('sleeping')
  assert.ok(!m.dispatch({...ids,agentId:'other',type:'agent_idle',seq:1}))
  assert.ok(send(1,'reasoning_started'))
  assert.equal(clip(),'thinking')
  assert.ok(!send(1,'task_failed'))
  assert.ok(send(2,'task_cancelled'))
  assert.equal(clip(),'idle')
  send(3,'tool_started')
  assert.equal(clip(),'idle')
})
test('error preempts success and ignores stale video end',()=>{
  const {m,send,clip,token}=setup()
  send(1,'response_started');send(2,'tool_started','b');send(3,'reasoning_started','c')
  assert.equal(clip(),'speaking')
  send(4,'task_completed');assert.equal(clip(),'success')
  const old=token()
  send(5,'task_failed','b');m.finish(old);assert.equal(clip(),'error')
  m.finish(token());assert.equal(clip(),'thinking')
})
test('gap blocks events until authoritative sync',()=>{
  const {m,gaps,send,clip}=setup()
  assert.ok(!send(2,'agent_idle'));assert.deepEqual(gaps,[0])
  assert.ok(!send(1,'user_message'))
  assert.ok(m.sync({...ids,seq:2,sleeping:false,tasks:[{taskId:'t',phase:'working',updatedSeq:2}]}))
  assert.equal(clip(),'working')
  assert.ok(!m.sync({...ids,seq:1,sleeping:true,tasks:[]}))
})
test('wake then listen',()=>{
  const {m,send,clip,token}=setup()
  send(1,'agent_sleep');assert.equal(clip(),'sleeping')
  send(2,'user_message');assert.equal(clip(),'waking')
  m.finish(token());assert.equal(clip(),'listening')
})
test('profile validation and user isolation',()=>{
  assert.deepEqual(normalize({accent:'oops',wand:'constructor',view:'bad'}),defaults)
  assert.equal(normalize({wand:'orbit'}).wand,'orbit')
  assert.notEqual(profileKey('a'),profileKey('b'))
})

import {characters,validCharacter,packKey} from '../src/characters.js'
test('character packs have all required assets and isolated preferences',()=>{
  const poses=JSON.parse(readFileSync('tools/poses.json'))
  assert.deepEqual(Object.keys(characters),['solve',...Object.keys(poses)])
  assert.equal(validCharacter('../solve'),false)
  assert.equal(validCharacter('constructor'),false)
  assert.equal(packKey('a','solve'),profileKey('a'))
  assert.notEqual(packKey('a','artist'),packKey('a:artist','solve'))
  for(const id in characters){
    assert.ok(readFileSync('assets/'+id+'/poster.png').length>1000)
    for(const clip of Object.keys(labels))for(const ext of ['webm','mp4']){
      assert.ok(readFileSync('assets/'+id+'/'+clip+'.'+ext).length>1000)
    }
  }
  assert.equal(normalize({effect:'hearts'}).effect,'hearts')
  assert.equal(normalize({effect:'invalid'}).effect,'none')
})
