import {createRoad,rand} from './data.js'
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const clock=seconds=>{
 const t=Math.floor(seconds*1000)
 return String(Math.floor(t/60000)).padStart(2,'0')+':'+String(Math.floor(t/1000)%60).padStart(2,'0')+'.'+String(t%1000).padStart(3,'0')
}
export class Race {
 constructor(course,spec){
  const rng=rand(course.id*2309+88)
  this.course=course;this.spec=spec;this.at=createRoad(course)
  this.t=0;this.p=0;this.x=course.bonus?0:-1.65;this.speed=0;this.lateral=0;this.wheel=0
  this.tank=spec.boost;this.boosting=false;this.cool=0;this.crash=0;this.slip=0;this.taken=0
  this.ai=course.bonus?[]:[0,1,2].map((i)=>({
   id:Math.floor(rng()*256),p:7.5*(i+1),x:i===1?-1.85:1.85,v:0,lane:i===1?-2.3:2.3,
   pace:47+course.level*4.4+i*2.55+rng()*1.7,phase:rng()*6,acc:6.7+course.level*.43+i*.39
  }))
  this.coins=course.bonus?Array.from({length:Math.floor((course.length-110)/90)},(_,i)=>({p:i*90+95,x:(Math.floor(rng()*3)-1)*3.1,got:false})):[]
 }
 get rank(){return 1+this.ai.filter(a=>a.p>this.p).length}
 get done(){return this.p>=this.course.length}
 step(dt,{left,right,gas,brake,boost}){
  if(this.done)return
  const c=this.course, s=this.spec, r=this.at(this.p)
  this.t+=dt;this.crash=Math.max(0,this.crash-dt);this.cool=Math.max(0,this.cool-dt)
  this.wheel+=((+!!right-Number(!!left))-this.wheel)*Math.min(1,dt*11)
  const canBoost=boost&&!brake&&this.tank>0&&this.speed>3&&this.cool<=0
  this.boosting=!!canBoost
  if(canBoost){this.tank=Math.max(0,this.tank-dt);if(!this.tank)this.cool=2}
  else this.tank=Math.min(s.boost,this.tank+dt*((brake?.55:.14)+s.recharge))
  const throttle=gas||canBoost
  const target=s.top/3.6, v=this.speed
  let a=brake?-19-s.grip*.48-s.brakes:throttle?(s.acc+s.launch*Math.max(0,1-v/28))*(1-(.72-s.drag)*(v/target)**2):-2.85-v*.028
  if(canBoost)a+=16+s.jet
  if(!canBoost&&v>target)a=Math.min(a,-9)
  const grip=c.wet?s.grip*.94+s.wetGrip:s.grip
  const load=r.curve*v*v, over=Math.max(0,Math.abs(load)-1.87*grip)
  a-=r.slope*7+over*.28+Math.abs(this.wheel)*Math.min(2,v*.033)
  this.speed=clamp(v+dt*a,0,Math.max(v,target*(canBoost?1.21:1)))
  this.slip=clamp((over*.045+Math.abs(this.wheel)*v*.011+(brake?.32:0))-.28,0,1)
  const steer=this.wheel*(7+grip*.31+s.agility)*Math.min(1,v/16)
  const drift=-load*1.4/grip
  this.lateral+=(steer+drift-this.lateral-this.x*.15)*Math.min(1,dt*grip*.94)
  this.x+=this.lateral*dt
  if(Math.abs(this.x)>5.12){
    this.x=Math.sign(this.x)*5.11
    this.lateral=-Math.sign(this.x)*2.3
    if(!this.crash&&v>10){this.speed*=.77;this.crash=.52}
  }
  this.p+=this.speed*dt
  for(const a of this.ai){
   if(this.online)continue
   const bend=Math.abs(this.at(a.p+18).curve)
   const targetV=a.p>c.length?35:a.pace*(1-13*bend)+Math.sin(this.t*.93+a.phase)*2
   a.v+=dt*clamp((targetV-a.v)*2,-9,a.acc*(1-.42*(a.v/a.pace)**2))
   a.p+=a.v*dt
   const targetX=a.lane+1.45*Math.sin(a.p*.012+a.phase)+.62*Math.sin(a.p*.022)
   a.x+=clamp(targetX-a.x,-2,2)*dt
   if(Math.abs(this.p-a.p)<4.25&&Math.abs(this.x-a.x)<1.91&&a.p<c.length){
     const dir=this.x>a.x?1:-1
     if(this.crash<=0){this.speed*=.87;this.crash=.38}
     this.x=clamp(this.x+dir*.13,-5.1,5.1);a.x=clamp(a.x-dir*.2,-4.9,4.9)
     this.lateral=dir*3.3
   }
  }
  for(const coin of this.coins)if(!coin.got&&Math.abs(coin.p-this.p)<1.85&&Math.abs(coin.x-this.x)<1.85){
    coin.got=true;this.taken++;this.tank=Math.min(s.boost,this.tank+.5)
  }
 }
 get prize(){
   return (this.course.bonus?1200+this.taken*480:[0,6000,4300,3100,2000][this.rank])+this.course.level*450
 }
}
