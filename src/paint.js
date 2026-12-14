import {defaults} from './profile.js'
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
function recolor(ctx,p,n){
  if(['accent','eyes','coat'].every(k=>p[k]===defaults[k]))return
  const target=[rgb(p.accent),rgb(p.eyes),rgb(p.coat)]
  const changed=[p.accent!==defaults.accent,p.eyes!==defaults.eyes,p.coat!==defaults.coat]
  const pixels=ctx.getImageData(0,0,n,n),a=pixels.data
  for(let i=0,y=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
    let r=a[i],g=a[i+1],b=a[i+2]
    if(!a[i+3]||b<=g||b-r<13||b-g<9)continue
    const iris=y>.422*n&&y<.523*n&&Math.abs(Math.abs(x-.49*n)-.089*n)<.052*n
    const fabric=(y<.39*n||y>.54*n&&y<.88*n)&&b<121&&(b-r)/b<.86
    const zone=iris?1:fabric?2:0
    if(!changed[zone])continue
    const tone=target[zone]
    const mask=Math.min(1,Math.max(0,((b-r)/b-.19)*3.2))
    const luminance=fabric&&!iris?Math.min(2,b/82):b/230
    for(let j=0;j<3;j++)a[i+j]+=mask*(tone[j]*luminance-a[i+j])
  }
  ctx.putImageData(pixels,0,0)
}
function symbol(c,item){
  const gold=c.createLinearGradient(-.04,-.04,.03,.03)
  gold.addColorStop(0,'#fffac9');gold.addColorStop(.55,'#ffcb43');gold.addColorStop(1,'#d98312')
  c.fillStyle=gold;c.lineWidth=.002;c.strokeStyle='#bc771d'
  c.beginPath()
  if(item==='heart'){
    c.moveTo(0,.033);c.bezierCurveTo(-.08,-.02,-.022,-.052,0,-.021)
    c.bezierCurveTo(.022,-.052,.08,-.02,0,.033);c.fillStyle='#ff6488';c.strokeStyle='#bd3057'
  }else if(item==='crystal'){
    c.moveTo(0,-.047);c.lineTo(.029,0);c.lineTo(0,.047);c.lineTo(-.029,0)
    c.fillStyle='#71deff';c.strokeStyle='#247ebb'
  }else if(item==='orbit'){
    c.arc(0,0,.026,0,Math.PI*2);c.fillStyle='#748eff';c.strokeStyle='#3143b2'
  }else{
    const n=item==='sun'?10:5
    for(let i=0;i<2*n;i++){
      const angle=i*Math.PI/n,rad=i%2?.022:.045
      c.lineTo(rad*Math.sin(angle),-rad*Math.cos(angle))
    }
  }
  c.closePath();c.fill();c.stroke()
  if(item==='orbit'){c.beginPath();c.ellipse(0,0,.045,.013,-.43,0,Math.PI*2);c.lineWidth=.006;c.strokeStyle=gold;c.stroke()}
  c.beginPath();c.arc(-.008,-.011,.005,0,Math.PI*2);c.fillStyle='#fff9';c.fill()
}
export function paint(c,source,frame,p,n){
  c.clearRect(0,0,n,n);c.drawImage(source,0,0,n,n)
  recolor(c,p,n)
  if(!frame)return
  for(const [i,id] of [p.glasses,p.wand,p.clasp].entries()){
    if(id==='none'||id==='oak')continue
    const [x,y,angle]=frame[i]
    c.save();c.scale(n,n);c.translate(x,y);c.rotate(angle)
    if(i===0){
      c.lineWidth=.0055;c.strokeStyle={black:'#1b1c29',gold:'#ffcc54',silver:'#dceafa'}[id]
      c.shadowColor='#0007';c.shadowBlur=2;c.shadowOffsetY=1
      for(const side of [-1,1]){c.beginPath();c.arc(.089*side,0,.056,0,Math.PI*2);c.stroke()}
      c.beginPath();c.moveTo(-.033,0);c.quadraticCurveTo(0,-.024,.033,0);c.stroke()
    }else{if(i===2)c.scale(.7,.7);symbol(c,id)}
    c.restore()
  }
}
