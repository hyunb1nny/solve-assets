import {createAvatar} from './player.js'
import {labels} from './state.js'
import {choices,defaults,normalize} from './profile.js'
const $=s=>document.querySelector(s)
const themes={'코발트':['#2367ff','#1e3053'],'민트':['#0ac7b1','#164150'],'라일락':['#9860ff','#382252'],'로즈':['#ff7095','#56273f']}
import {characters,validCharacter} from './characters.js'
const base=window.solveBase||'./assets/solve/'
const bundle=window.solveBundle
let avatar,serial=0
async function select(id,profile){
  if(!avatar||!validCharacter(id))return
  const request=++serial
  try{
    if(!await avatar.setCharacter(id))return
    if(profile)avatar.update(normalize(profile))
  }catch{
    if(request===serial)$('#status').textContent='캐릭터를 불러올 수 없습니다'
  }
}
for(const [id,[name]] of Object.entries(characters)){
  if(bundle&&!bundle[id])continue
  const button=add('nav','<button data-id="'+id+'"><img alt="">'+name+'</button>')
  button.firstChild.src=bundle?bundle[id]['poster.png']:new URL('../'+id+'/poster.png',new URL(base,document.baseURI))
  button.onclick=()=>select(id)
}
for(const [k,v] of Object.entries(choices.effect))$('#effect').add(new Option(v,k))
$('#effect').onchange=e=>avatar?.update({effect:e.target.value})
$('#tint').oninput=e=>avatar?.update({accent:e.target.value})
function add(where,html){$(where).insertAdjacentHTML('beforeend',html);return $(where).lastElementChild}
for(const [key,title] of Object.entries(labels)){
  add('#clips','<button data-key="'+key+'">'+title+'</button>').onclick=()=>{
    if(!avatar)return
    if(avatar.getState().paused)avatar.toggle(false)
    avatar.play(key)
  }
}
for(const [name,[accent,coat]] of Object.entries(themes)){
  add('#themes','<button><i style="background:'+accent+'"></i>'+name+'</button>').onclick=()=>avatar?.update({accent,coat,eyes:accent})
}
for(const [id,name] of Object.entries({accent:'포인트',coat:'로브',eyes:'눈동자',wand:'지팡이',glasses:'안경',clasp:'브로치'})){
  const options=choices[id]
  const input=options?'<select id="'+id+'">'+Object.entries(options).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>':'<input type="color" id="'+id+'">'
  add(options?'#items':'#colors','<label>'+name+input+'</label>').lastElementChild.oninput=e=>avatar?.update({[id]:e.target.value})
}
function render(s){
  const id=s.characterId,[name,description,tone]=characters[id]
  $('#wizard').hidden=id!=='solve'
  $('#special').hidden=id==='solve'
  $('#roleName').textContent=name
  $('#role').textContent=description
  $('canvas').setAttribute('aria-label',name+' 미리보기')
  $('article').style.background='radial-gradient(ellipse,#fff 18%,'+tone+'19)'
  for(const b of document.querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',b.dataset.id===id)
  if(avatar)$('#tint').value=avatar.profile().accent
  $('#status').textContent=labels[s.clip]+(s.paused?' · 정지':'')
  $('#format').textContent={webm:'WebM · 투명 배경',mp4:'MP4 · 고정 배경',poster:'PNG'}[s.format]
  $('#pause').textContent=s.paused?'재생':'정지'
  for(const b of document.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',b.dataset.key===s.clip)
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===s.view)
  if(avatar)for(const [id,v] of Object.entries(avatar.profile()))if(id!=='view')$('#'+id).value=v
}
function download(name,url){
  const a=document.createElement('a');a.download='Solve.'+name;a.href=url;a.click()
}
async function start(){
  avatar=await createAvatar({canvas:$('canvas'),bundle,base,characterId:validCharacter(location.hash.slice(1))?location.hash.slice(1):undefined,onChange:render})
  window.solve=avatar
  render(avatar.getState())
  for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>avatar.update({view:b.dataset.view})
  $('#pause').onclick=()=>avatar.toggle()
  $('#png').onclick=()=>download('png',avatar.png())
  $('#reset').onclick=()=>{const id=avatar.getState().characterId;avatar.update(id==='solve'?defaults:{...defaults,accent:characters[id][2]})}
  $('#save').onclick=()=>download('json','data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({characterId:avatar.getState().characterId,...avatar.profile()},null,2)))
  $('#load').onclick=()=>$('#file').click()
  $('#file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return
    try{
      if(file.size>16000)throw Error()
      const raw=JSON.parse(await file.text())
      if(!raw||typeof raw.accent!=='string')throw Error()
      if(!validCharacter(raw.characterId??'solve'))throw Error()
      await select(raw.characterId??'solve',raw)
    }catch{alert('Solve 설정 JSON 파일을 확인해 주세요.')}
    e.target.value=''
  }
}
start().catch(e=>{$('#status').textContent='파일을 열 수 없습니다. 영상 폴더와 네트워크를 확인하세요.';console.error(e)})
