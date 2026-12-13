import * as T from './three.module.min.js'
import {RoomEnvironment} from './studio.js'
import {makeCar} from './cars.js'
import {paints} from './data.js'
let renderer,env,soft,gl
function texture(draw,size=128){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function init(){
 if(gl!=null)return
 const canvas=document.createElement('canvas')
 gl=!!canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:true})
 if(!gl)return
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 env=pm.fromScene(room,.035).texture;room.dispose();pm.dispose()
 soft=texture((ctx,w)=>{
  const g=ctx.createRadialGradient(w/2,w/2,w*.18,w/2,w/2,w*.5)
  g.addColorStop(0,'#000e');g.addColorStop(.59,'#000a');g.addColorStop(1,'#0000')
  ctx.fillStyle=g;ctx.fillRect(0,0,w,w)
 })
}
function shadow(car){
 const sh=new T.Mesh(new T.PlaneGeometry(3.38,6.5),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 sh.position.y=.028;sh.rotation.x=-Math.PI/2;car.add(sh)
}
function operatorShadow(car){
 const mask=texture((ctx,w)=>{
   ctx.scale(w/3.5,w/6.4)
   ctx.translate(1.75,3.2)
   function patch(x,y,rx,ry,color){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
    const g=ctx.createRadialGradient(0,0,.16,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,'#0000')
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   patch(0,0,1.62,3.1,'#000e')
   for(const z of [-1.56,0,1.33])patch(0,z,1.32,1.49,'#000e')
   for(const x of [-.72,.72])for(const z of [-1.66,1.28])patch(x,z,.36,.46,'#000f')
 },192)
 const sh=new T.Mesh(new T.PlaneGeometry(3.5,6.4),new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 sh.position.y=.014;sh.rotation.x=-Math.PI/2;car.add(sh)
 return sh
}
function release(node){
 const mats=new Set()
 node.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)})
 for(const mat of mats){
  for(const key of ['map','normalMap','metalnessMap','roughnessMap'])if(mat[key]&&mat[key]!==soft)mat[key].dispose()
  mat.dispose()
 }
}
async function prepare(id,color,key,q,race){
 const car=id===256?await (await import('./special.js?v=530')).specialCar(T,key,q,race?.course.time):makeCar(T,id,color)
 if(id!==256)shadow(car)
 else if(race)car.userData.ground=operatorShadow(car)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.085,600)
 scene.environment=env;scene.add(car)
 const canvas=renderer.domElement
 let W,H,scale=1
 function size(){
   const w=canvas.clientWidth||1,h=canvas.clientHeight||1
   if(w===W&&h===H)return
   W=w;H=h;cam.aspect=w/h
   const preview=id===256&&!race
   const ratio=Math.min(preview?[1,1.65,2.25][q]:[.95,1.45,2][q],Math.max(preview?[1,1.35,1.75][q]:1,window.devicePixelRatio||1),Math.sqrt([680000,1480000,3300000][q]/(w*h)))
   renderer.setSize(Math.round(w*ratio*scale),Math.round(h*ratio*scale),false)
 }
 function reduce(){if(scale>.65){scale*=.84;W=0}}
 return {car,scene,cam,canvas,size,reduce}
}
export async function view(host,id,color,key,q,race){
 init()
 if(!gl){
   const {compatPreview,compatRace}=await import('./compat.js?v=510')
   const canvas=document.createElement('canvas')
   if(id===256&&race)throw Error('運営車には WebGL 2 対応ブラウザが必要です。')
   host.replaceChildren(canvas)
   const v=race?compatRace(canvas,race,id,color):compatPreview(canvas,id,color)
   v.render();return v
 }
 const world=race?await import('./world.js?v=530'):null
 const studio=!race&&id===256?await import('./special-studio.js?v=530'):null
 const {car,scene,cam,canvas,size,reduce}=await prepare(id,color,key,q,race)
 const draw=()=>{
   cam.updateProjectionMatrix()
   renderer.render(scene,cam)
 }
 if(!host.isConnected){release(scene);return {dispose(){}}}
 host.replaceChildren(canvas)
 if(!race){
   renderer.toneMapping=T.ACESFilmicToneMapping
   const sun=new T.DirectionalLight(0xfff3dc,2.4),rim=new T.DirectionalLight(0xaccfff,3.4)
   sun.position.set(3,6,-3);rim.position.set(-2,3,4)
   scene.add(sun,rim,new T.HemisphereLight(0xccddff,0x475262,1))
   if(studio){
     sun.position.set(-4,5,-3);sun.intensity=1.78
     rim.position.set(2,3,4);rim.intensity=2.8
     scene.environmentIntensity=.81
     return studio.photoStudio(T,scene,car,cam,renderer,canvas,host,q,size,draw,release)
   }
   let yaw=-.88,drag=0,x=0
   function render(){
     size()
     cam.fov=30
     const d=Math.max(5.12,10.55/cam.aspect)
     cam.position.set(Math.sin(yaw)*d,d*.215+.64,-Math.cos(yaw)*d);cam.lookAt(0,.64,0)
     draw()
   }
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=1;x=e.clientX}
   canvas.onpointermove=e=>{if(drag){yaw+=(e.clientX-x)*.012;x=e.clientX;render()}}
   canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=0
   const resize=new ResizeObserver(render);resize.observe(host)
   render()
   return {render,dispose(){resize.disconnect();canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;release(scene);canvas.remove()}}
 }
 renderer.toneMapping=T.NoToneMapping
 scene.environmentIntensity=race.course.time==='night'?.38:.7
 const landscape=world.createWorld(T,scene,race.course,race.at,q)
 const rivals=race.ai.map((a,i)=>{
   const model=makeCar(T,a.id,paints[a.color]||[paints[1],paints[2],'#ffc336'][i],true)
   shadow(model);scene.add(model);return model
 })
 const tokens=[]
 if(race.course.bonus){
   const coin=texture((ctx,w)=>{
     ctx.fillStyle='#db8502';ctx.beginPath();ctx.arc(64,64,62,0,Math.PI*2);ctx.fill()
     ctx.lineWidth=6;ctx.strokeStyle='#fff090';ctx.stroke();ctx.fillStyle='#ffdc16';ctx.beginPath();ctx.arc(64,64,50,0,Math.PI*2);ctx.fill()
     ctx.font='italic 900 79px sans-serif';ctx.fillStyle='#693e00';ctx.fillText('Z',34,92)
   })
   const mat=new T.SpriteMaterial({map:coin,depthWrite:false})
   for(const item of race.coins){
     const obj=new T.Sprite(mat);obj.scale.setScalar(1.36)
     const a=race.at(item.p)
     obj.position.set(a.x+Math.cos(a.yaw)*item.x,a.y+1.04,a.z+Math.sin(a.yaw)*item.x)
     scene.add(obj);tokens.push(obj)
   }
 }
 let last=0,slow=0,count=0,zoom=0
 function place(obj,p,x){
    const a=race.at(p)
    obj.position.set(a.x+Math.cos(a.yaw)*x,a.y+.045,a.z+Math.sin(a.yaw)*x)
    obj.rotation.set(Math.atan(a.slope),-a.yaw,0,'YXZ')
    return a
 }
 function render(brake=false){
   const r=race,dt=r.t-last
   if(dt>0&&dt<.2){
     slow+=dt
     if(++count>65){if(slow/count>.039&&q!==2)reduce();count=0;slow=0}
   }
   last=r.t;size()
   const a=place(car,r.p,r.x)
   car.rotation.y-=r.lateral*.017
   car.rotation.z=-r.wheel*(id===256?.016:.032)
   if(id===256){
     car.position.y-=.023
     car.userData.ground.rotation.y=car.rotation.z
     car.userData.animate(r.p,r.wheel,brake)
     landscape.setOperatorLights(brake?r.braking:0)
   }
   if(car.userData.brakes)car.userData.brakes.emissiveIntensity=brake?2.6:.62
   for(const wheel of car.userData.wheels||[])wheel.rotation.x=-r.p/.31
   for(let i=0;i<r.ai.length;i++){
     const other=r.ai[i]
     rivals[i].visible=other.p>r.p-11&&other.p<r.p+245
     if(rivals[i].visible)place(rivals[i],other.p,other.x)
   }
   tokens.forEach((obj,i)=>{const item=r.coins[i];obj.visible=!item.got&&item.p>r.p-6&&item.p<r.p+220})
   landscape.update(r.p,r.t,r.x,r.ai)
   zoom+=((r.boosting?1:0)-zoom)*Math.min(1,dt*5)
   const narrow=Math.max(0,1.35-cam.aspect)
   cam.fov=49+Math.min(8,r.speed*.105)+zoom*7+narrow*14
   const d=6.95+narrow*1.65,off=r.x*.93,shake=r.crash*.091*Math.sin(r.t*133)
   cam.position.set(a.x-Math.sin(a.yaw)*d+Math.cos(a.yaw)*off+shake,a.y+2.34+narrow*1.02-a.slope*d+shake,a.z+Math.cos(a.yaw)*d+Math.sin(a.yaw)*off)
   const t=r.at(r.p+8)
   cam.lookAt(t.x+Math.cos(t.yaw)*r.x*.72,t.y+.48+narrow*.37,t.z+Math.sin(t.yaw)*r.x*.72)
   draw()
 }
 render()
 return {render,dispose(){landscape.dispose();release(scene);canvas.remove()}}
}
