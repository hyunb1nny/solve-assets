export const choices = {
  effect: {none:'없음',stars:'반짝임',hearts:'하트',bubbles:'비눗방울'},
  wand: {oak:'오크',star:'별',crystal:'수정',orbit:'궤도',heart:'하트',sun:'태양'},
  glasses: {none:'없음',gold:'골드',silver:'실버',black:'블랙'},
  clasp: {none:'기본',star:'별',crystal:'수정',heart:'하트'}
}
export const defaults = {accent:'#2367ff',coat:'#1e3053',eyes:'#2367ff',wand:'oak',glasses:'none',clasp:'none',view:'full',effect:'none'}
export function normalize(raw={}) {
  const p={...defaults}
  for (const k of ['accent','coat','eyes']) if(typeof raw?.[k]==='string' && /^#[0-9a-f]{6}$/i.test(raw[k])) p[k]=raw[k].toLowerCase()
  for (const [k,options] of Object.entries(choices)) if(typeof raw?.[k]==='string'&&Object.hasOwn(options,raw[k]))p[k]=raw[k]
  if(raw?.view==='bust')p.view='bust'
  return p
}
export const profileKey=(uid)=>'solve:video:v1:'+encodeURIComponent(uid)
