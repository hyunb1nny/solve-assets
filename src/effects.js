// Decorations outside the face. Coordinates use the uncut square video.
export function decorate(c,n,profile,t){
  const fx=profile.effect
  if(!fx||fx==='none')return
  c.save()
  c.scale(n,n)
  for(let i=0;i<6;i++){
    const u=i*2.4+t*Math.PI*2
    const x=.5+(i%2?1:-1)*(profile.view==="bust"?.31:.358)+.018*Math.cos(u),y=.18+.19*Math.floor(i/2)+.028*Math.sin(u)
    c.save()
    c.translate(x,y);c.rotate(.2*Math.sin(u))
    c.fillStyle=profile.accent
    c.globalAlpha=.75+.25*Math.cos(u)
    const size=.019+.005*Math.sin(u)
    c.scale(size,size)
    c.beginPath()
    if(fx==='bubbles'){
      c.arc(0,0,.85,0,Math.PI*2);c.strokeStyle=profile.accent;c.lineWidth=.18;c.stroke()
      c.beginPath();c.arc(-.28,-.3,.16,0,Math.PI*2)
    }else if(fx==='hearts'){
      c.moveTo(0,1);c.bezierCurveTo(-2,-.45,-.65,-1.6,0,-.55);c.bezierCurveTo(.65,-1.6,2,-.45,0,1)
    }else{
      for(let j=0;j<8;j++){
        const r=j%2?.34:1.3
        c.lineTo(r*Math.sin(j*Math.PI/4),r*Math.cos(j*Math.PI/4))
      }
    }
    c.fill();c.restore()
  }
  c.restore()
}
