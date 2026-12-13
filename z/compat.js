// Canvas fallback. Positions and bends use the same world metres as WebGL.
import {paints,rand} from './data.js'

function drawing(canvas,id,paint,draw){
  const c=canvas.getContext('2d')
  const rect=(col,...p)=>{c.fillStyle=col;c.fillRect(...p)}
  function poly(col,...p){
    c.fillStyle=col;c.beginPath();c.moveTo(...p.slice(0,2))
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.closePath();c.fill()
  }
  function oval(col,x,y,a,b=a){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
  }
  function grad(from,to,...colors){
    const g=c.createLinearGradient(0,from,0,to)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  const api={c,rect,poly,oval,grad,id,paint}
  let active=true
  const surface={
    render(){
      if(!active)return
      const d=Math.min(devicePixelRatio||1,1.5),w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      if(canvas.width!==Math.round(w*d))canvas.width=Math.round(w*d)
      if(canvas.height!==Math.round(h*d))canvas.height=Math.round(h*d)
      c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.save()
      if(id===256){
        c.textAlign='center';c.fillStyle='#fff';c.font='bold 15px sans-serif'
        c.fillText('この車両の表示には WebGL 2 が必要です',w/2,h/2,w*.92)
      }else draw(api,w,h)
      c.restore()
    },dispose(){active=false;resize?.disconnect()}
  }
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(surface.render):null
  resize?.observe(canvas)
  return surface
}

// Roof centre, roof height, roof width, axle distance and type.
const shapes=[
 [23,131,97,258],[1,149,134,248],[6,145,123,260],[17,124,88,262],
 [4,135,91,256],[14,147,154,272],[13,119,80,234],[3,123,96,267],
 [-9,112,98,270],[19,134,99,277],[8,144,117,272],[36,120,94,273],
 [4,144,139,251],[-18,117,83,269],[23,138,141,277],[-20,108,80,277]
]
const glass=['#a4b3c5','#354657','#0b1720']
export function compatPreview(canvas,id,color){
 return drawing(canvas,id,color,({c,rect,poly,oval,grad,paint},w,h)=>{
  const f=id>>4,[mid,ht,rw,wb]=shapes[f],a=wb/2,b=mid-rw/2,d=mid+rw/2
  const scale=Math.min(w/500,h/208),lip=id%4, nose=-a-69,tail=a+74
  c.translate(w/2,h*.53+scale*57);c.scale(scale,scale)
  oval('#0006',0,-1,226,13);oval('#0009',0,-1,187,8)
  const high=ht>137,Y=high?86:76,back=high?tail-9:Math.min(d+70,tail-10)
  poly(paint,nose, -14,nose+3,-54,nose+32,-Y+11,b-69,-Y,b-8,-ht+5,b+3,-ht,d,-ht,d+19,-ht+5,back,-Y-9,tail,-Y-8,tail-2,-26,tail-14,-15)
  poly(grad(-Y-8,-13,'#fff9','#e5eefa0c','#04101c96','#0004','#0009'),nose,-14,nose+3,-54,nose+32,-Y+11,b-69,-Y,tail,-Y-8,tail-2,-26,tail-14,-15)
  poly(grad(-ht,-Y,...glass),b-53,-Y-3,b-3,-ht+8,b+5,-ht+5,d,-ht+6,d+16,-ht+11,back-15,-Y-13)
  poly('#0b1218',mid+4,-ht+4,mid+12,-ht+4,mid+13,-Y-5,mid,-Y-5)
  poly('#fff2',b-33,-Y-8,b+9,-ht+6,b+39,-ht+6,b+6,-Y-9)
  poly('#0d1319',b-29,-Y,b-30,-Y-13,b-7,-Y-12,b-13,-Y-4)
  poly('#eefaffb8',nose+9,-54,nose+37,-Y+13,tail,-Y-7,nose+39,-Y+17)
  poly('#0005',-a+49,-25,a-45,-39,a-48,-24)
  poly('#17202a',nose+7,-16,tail-8,-19,tail-13,-11,nose-2,-11)
  poly('#08121e',nose+2,-42,nose+27,-39,nose+19,-20,nose,-20)
  poly('#edffff',nose+4,-54,nose+43,-59,nose+31,-49,nose+5,-47)
  poly('#ea071e',tail,-Y-4,tail-37,-Y,tail-24,-Y+13,tail,-Y+12)
  rect('#101a20aa',d-32,-Y+3,18,4)
  if(!high&&(lip||[0,7,15].includes(f))){
    rect('#17202b',tail-21,-106-lip*3,6,29+lip*3)
    poly(paint,tail-45,-110-lip*3,tail+6,-114-lip*3,tail+3,-106,tail-39,-104)
  }
  for(const x of [-a,a]){
    c.save();c.translate(x,-34)
    oval('#06080a',0,0,38);oval('#181a20',0,0,34)
    oval(grad(-29,29,'#fff','#2f3742','#a2abb0'),0,0,28)
    oval('#141a20',0,0,25);oval('#4b515b',0,0,19)
    rect('#ec471b',9,-10,9,18)
    const n=5+id%5
    for(let j=0;j<n;j++){
      c.rotate(2*Math.PI/n)
      poly('#abb3be',-4,0,-2,26,3,26,4,0);rect('#3e4652',0,0,3,25)
    }
    oval('#141b20',0,0,7);oval('#9ca9b9',0,0,4);c.restore()
  }
 })
}
function rear({c,rect,poly,oval,grad},x,y,u,id,paint,boost,tilt=0){
 const f=id>>4,roof=shapes[f][1]
 c.save();c.translate(x,y);c.scale(u/100,u/100)
 oval('#0008',0,-4,119,13);c.transform(1,0,-tilt,1,0,0)
 rect('#0c1016',-93,-42,186,40)
 poly(paint,-98,-20,-96,-74,-83,-84,-62,-roof,62,-roof,83,-84,96,-74,98,-20)
 poly(grad(-roof+4,-87,...glass),-57,-roof+5,57,-roof+5,76,-87,-76,-87)
 poly('#ffffff17',-42,-roof+6,-12,-roof+6,-35,-88,-68,-88)
 rect(grad(-85,-70,'#fff5','#080b1280'),-88,-84,176,14)
 rect('#101623',-89,-71,178,27)
 rect(grad(-44,-19,'#fff7','#28394a45','#0006'),-96,-44,192,25)
 rect('#10141b',-88,-22,176,13)
 if([0,2,7,15].includes(f)||id%4===1){
   rect('#151a20',-69,-97,8,19);rect('#151a20',61,-97,8,19)
   rect(paint,-95,-103,190,8);rect('#151a20',-93,-96,186,4)
 }
 for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   rect('#131723',80,-88,28,9)
   if(f%3===0)for(const t of [50,74]){
     oval('#ff1e22',t,-57,11);oval('#89060b',t,-57,7);oval('#ff6250',t,-57,4)
   }
   else {rect('#fc1624',36,-67,50,14);rect('#ffb099',42,-65,41,3)}
   rect('#fd3d3d28',37,-66,56,24)
   oval('#ff20151f',63,-57,43,19)
   poly('#070d1659',91,-71,96,-73,97,-21,77,-20,89,-29)
   oval('#969fab',67,-15,9);oval('#121314',67,-15,7)
   if(boost)poly(grad(-15,35,'#fff','#4ff8ff','#0066ff00'),60,-16,74,-16,69,30,60,22)
   c.restore()
 }
 rect('#eee',-20,-41,40,17);rect('#1c2428',-12,-35,24,5)
 c.restore()
}

export function compatRace(canvas,race,id,color){
 const r=race,course=r.course,night=course.time==='night',city=['city','industrial'].includes(course.type)
 const sky={day:['#1658ac','#c0e4ff'],dawn:['#484999','#fbd9c1'],dusk:['#172950','#ffae69'],night:['#070825','#254a72']}[course.time]
 const land=course.type==='desert'?'#795747':course.type==='coast'?'#345d80':night?'#102037':'#263f3d'
 return drawing(canvas,id,color,(ctx,w,h)=>{
   const {c,rect,poly,oval,grad}=ctx,ref=r.at(r.p),H=h*.38,m=Math.min(w*.097,h*.127)
   const cy=h*.78,k=(cy-H)/m
   const sx=Math.cos(ref.yaw),sz=Math.sin(ref.yaw)
   function project(p,x=0){
     const pt=r.at(p),u=m*9/(9+p-r.p)
     const dx=(pt.x-ref.x)*sx+(pt.z-ref.z)*sz
     return {x:w/2+u*(dx+x-r.x),y:H+u*(k+ref.y-pt.y+(p-r.p)*ref.slope*.58),u}
   }
   rect(grad(0,H,...sky),0,0,w,h)
   const sun=w*.67-ref.yaw*w*.3,sy=H*.61
   const glow=c.createRadialGradient(sun,sy,0,sun,sy,H*.87)
   glow.addColorStop(0,night?'#ddedff52':'#ffdd80bf');glow.addColorStop(1,'#ffdf7500')
   rect(glow,0,0,w,H*1.5)
   oval(night?'#d1efff':'#fff4c2',sun,sy,h*.043)
   for(let j=0;j<3;j++){
     const rng=rand(course.id+j)
     c.globalAlpha=.28+j*.25
     const ridge=[]
     for(let i=-51;i<101;i++){
       const x=(i*.02-ref.yaw*.35)*w,z=H*(.85+.06*j+.11*Math.sin(i*.27+j*1.7)-.15*rng())
       if(city){
         rect('#131f30',x,z,w*.021,h)
         for(let l=z+5;l<H;l+=7)if(rng()>.4)rect('#ffdb9b',x+2,l,w*.01,2)
       } else ridge.push(x,z)
     }
     if(!city)poly('#10243a',...ridge,w*2,h,-w,h)
   }
   c.globalAlpha=1
   let b=project(2*Math.floor(r.p/2)+200)
   const actors=[...r.ai,...r.coins.filter(o=>!o.got),r].filter(o=>o.p>=r.p-4&&o.p<r.p+195).sort((a,b)=>a.p-b.p)
   for(let p=2*Math.floor(r.p/2)+198;p>=r.p-7;p-=2){
     const a=project(p),alt=p%8<4
     function band(col,l,t,y=0,z=0){
       poly(col,b.x+b.u*l,b.y-b.u*y,b.x+b.u*t,b.y-b.u*z,a.x+a.u*t,a.y-a.u*z+.8,a.x+a.u*l,a.y-a.u*y+.8)
     }
     rect(land,0,b.y+.5,w,Math.max(1,a.y-b.y+1))
     band(night?(alt?'#212836':'#232a38'):(alt?'#38424f':'#394453'),-6.2,6.2)
     if(course.wet)band('#ffffff0d',-2,2)
     if(alt)band('#ffca5e',-.084,.084)
     if(p===2*Math.floor(course.length/2))for(let i=-6;i<6;i++)band(i%2?'#fff':'#111',i,i+1)
     for(const s of [-1,1]){
       band('#d8e2df',s*5.55,s*5.7)
       if(course.wet)band('#a4bfdd17',s*2.2,s*3.4)
       const x=a.x+s*6*a.u
       if(p%10===0){
         if(!city&&!['desert','coast'].includes(course.type)){
           const t=x+s*a.u*3,z=a.y-a.u*(6+Math.sin(p)*2)
           rect('#15202e',t-.24*a.u,z,.48*a.u,a.y-z)
           for(let j=1;j<=3;j++){
             const y=z+(a.y-z)*(.31+j*.19),k=a.u*(1+j*.45)
             poly(night?'#071525':j===1?'#1e3e3d':'#112f32',t-k,y,t,y-(a.y-z)*.5,t+k,y)
           }
         }
         if(p%40===0){
           const t=x+s*a.u*.45,y=a.y-5.8*a.u
           rect('#182131',t,y,.12*a.u,a.u*5.8)
           rect('#182131',t,y,-s*1.45*a.u,a.u*.12)
           oval('#ffb34823',t-s*1.24*a.u,y+.11*a.u,.7*a.u)
           oval('#ffe39c',t-s*1.24*a.u,y+.11*a.u,.37*a.u,.08*a.u)
         }else if(Math.abs(r.at(p).curve)>.004){
           const y=a.y-2.1*a.u,d=Math.sign(r.at(p).curve)*a.u
           rect('#1a2028',x-d*.57,y,d*1.14,1.35*a.u)
           poly('#ffb234',x-d*.4,y,x,y,x+d*.4,y+a.u*.68,x,y+a.u*1.35,x-d*.4,y+a.u*1.35,x,y+a.u*.68)
         }
         rect('#8f9ba8',x,a.y-a.u,.13*a.u,a.u)
         oval('#ffad43',x,a.y-a.u,.12*a.u)
       }
       band(alt?'#8797a4':'#92a2ae',6*s,6*s,.8,.41)
       band('#dbe4eb',6*s,6*s,.81,.73)
     }
     if(p===18||p===2*Math.floor(course.length/2)){
       // Keep the overhead sign above the camera on tall phone screens.
       const gate=Math.max(5.4,k+1.6),y=a.y-gate*a.u
       for(const i of [-6,6])rect('#151c24',a.x+i*a.u,y,.15*a.u,gate*a.u)
       rect('#101923',a.x-6.1*a.u,y,12.2*a.u,1.24*a.u)
       rect('#ffcd14',a.x-6.1*a.u,y+1.24*a.u,12.2*a.u,.07*a.u)
       c.textAlign='center';c.font='italic bold '+a.u+'px sans-serif';c.fillStyle='#fff';c.fillText(p===18?'START':'FINISH',a.x,y+a.u)
     }
     if(p-r.p<55&&p-r.p>=53)rect(grad(H*.65,H*1.45,sky[1]+'00',sky[1]+'39',sky[1]+'00'),0,H*.65,w,H*.8)
     while(actors.length&&actors.at(-1).p>=p){
       const actor=actors.pop(),v=project(actor.p,actor.x)
       if(actor===r)rear(ctx,v.x,v.y,v.u,id,color,r.boosting,r.lateral*.01)
       else if('got' in actor){
         oval('#fff2a0',v.x,v.y-v.u,v.u*.84)
         oval('#ffbf08',v.x,v.y-v.u,v.u*.72)
         c.textAlign='center';c.font='italic bold '+v.u+'px sans-serif';c.fillStyle='#272021';c.fillText('Z',v.x,v.y-.62*v.u)
       }else rear(ctx,v.x,v.y,v.u,actor.id,paints[actor.color??(r.ai.indexOf(actor)+1)])
     }
     b=a
   }
 })
}
