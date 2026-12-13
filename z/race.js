import {createRoad,rand} from './data.js'
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const clock=seconds=>{
 const t=Math.floor(seconds*1000)
 return String(Math.floor(t/60000)).padStart(2,'0')+':'+String(Math.floor(t/1000)%60).padStart(2,'0')+'.'+String(t%1000).padStart(3,'0')
}
// Fractions of the tuned car's top speed at the rev limiter. Sixth has
// enough headroom for full boost. All speeds in the simulation are m/s.
const ratios=[0,.265,.445,.625,.805,.995,1.21]
const idle=850,shiftRPM=7350,limitRPM=8000
// Keyboard and touch send booleans. A gamepad can supply the full 0–1 range.
const pressure=value=>value===true?1:Number.isFinite(value)?clamp(value,0,1):0
function approach(value,target,rate,dt){
 return value+(target-value)*(1-Math.exp(-rate*dt))
}
export class Race {
 constructor(course,spec,options={}){
  const rng=rand(course.id*2309+88)
  this.course=course;this.spec=spec;this.at=createRoad(course)
  this.t=0;this.p=0;this.x=course.bonus?0:-1.65;this.speed=0;this.lateral=0;this.wheel=0
  this.tank=spec.boost;this.boosting=false;this.cool=0;this.crash=0;this.slip=0;this.taken=0
  this.manual=!!options.manual;this.gear=1;this.rpm=idle;this.shiftTime=0
  this.sensitivity=clamp((Number(options.sensitivity)||100)/100,.5,1.5)
  this.caps=ratios.map(f=>f*spec.top/3.6)
  this.gas=0;this.braking=0
  this.ai=course.bonus?[]:[0,1,2].map((i)=>({
   id:Math.floor(rng()*256),p:7.5*(i+1),x:i===1?-1.85:1.85,v:0,lane:i===1?-2.3:2.3,
   pace:47+course.level*4.4+i*2.55+rng()*1.7,phase:rng()*6,acc:6.7+course.level*.43+i*.39
  }))
  this.coins=course.bonus?Array.from({length:Math.floor((course.length-110)/90)},(_,i)=>({p:i*90+95,x:(Math.floor(rng()*3)-1)*3.1,got:false})):[]
 }
 get rank(){return 1+this.ai.filter(a=>a.p>this.p).length}
 get done(){return this.p>=this.course.length}
 get upCue(){return this.gear<6&&this.rpm>=6900&&this.shiftTime===0}
 get downCue(){return this.gear>1&&this.rpm<3400&&this.shiftTime===0}
 setManual(manual){
  this.manual=!!manual
  if(!this.manual){
    let gear=1
    while(gear<6&&this.speed>this.caps[gear]*shiftRPM/limitRPM)gear++
    if(this.gear!==gear){this.gear=gear;this.shiftTime=.115}
  }
 }
 shift(direction){
  if(this.done||this.shiftTime>0||Math.abs(direction)!==1)return false
  const next=this.gear+direction
  if(next<1||next>6||this.speed>this.caps[next]*.99)return false
  this.gear=next;this.shiftTime=.115
  return true
 }
 step(dt,{left,right,gas,brake,boost}){
  if(this.done)return
  const c=this.course, s=this.spec, r=this.at(this.p)
  brake=pressure(brake)
  gas=brake?0:pressure(gas)
  this.t+=dt;this.crash=Math.max(0,this.crash-dt);this.cool=Math.max(0,this.cool-dt)
  const v=this.speed,target=s.top/3.6
  const fast=clamp((v-15)/56,0,1),dir=pressure(right)-pressure(left)
  const rate=dir===0?24:this.wheel*dir<0?20:(14-5*fast)*Math.sqrt(this.sensitivity)
  this.wheel=approach(this.wheel,dir,rate,dt)
  this.shiftTime=Math.max(0,this.shiftTime-dt)
  if(!this.manual&&!this.shiftTime){
    // Separate up/down thresholds prevent hunting near a shift point.
    if(this.gear<6&&!brake&&v>=this.caps[this.gear]*shiftRPM/limitRPM)this.shift(1)
    else if(this.gear>1&&v<this.caps[this.gear-1]*.725)this.shift(-1)
  }
  const cap=this.caps[this.gear], rev=v/cap
  const canBoost=gas>0&&boost&&this.tank>0&&v>3&&this.cool<=0&&rev<.999&&!this.shiftTime
  this.boosting=!!canBoost
  if(canBoost){this.tank=Math.max(0,this.tank-dt);if(!this.tank)this.cool=2}
  else this.tank=Math.min(s.boost,this.tank+dt*(.14+.41*brake+s.recharge))
  this.gas=gas?approach(this.gas,gas,19,dt):0
  this.braking=approach(this.braking,brake,brake?19:30,dt)
  const torque=this.gear===1?1:.26+.74*clamp((rev-.12)/.50,0,1)
  const power=(s.acc+s.launch*Math.max(0,1-v/28))*(1-(.72-s.drag)*(v/target)**2)
  // Clutch slip lets a lightly pressed trigger pull away from rest.
  const coast=(2.5+v*.028+rev*1.2)*(gas?Math.min(1,gas+v/10):1)
  let a=(this.shiftTime?0:this.gas*power*torque)-(1-this.gas)*coast
  a-=this.braking*(18+s.grip*.46+s.brakes)
  if(canBoost)a+=(16+s.jet)*torque*gas
  if(!canBoost&&v>target)a=Math.min(a,-9)
  const grip=c.wet?s.grip*.94+s.wetGrip:s.grip
  const load=r.curve*v*v, over=Math.max(0,Math.abs(load)-1.87*grip)
  a-=r.slope*7+over*.28+Math.abs(this.wheel)*Math.min(2,v*.033)
  this.speed=clamp(v+dt*a,0,Math.min(cap,Math.max(v,target*(canBoost?1.21:1))))
  this.slip=clamp((over*.045+Math.abs(this.wheel)*v*.011+brake*.32)-.28,0,1)
  // Ease into a short tap. Sustained input retains authority through bends.
  const steer=this.wheel*(7+grip*.31+s.agility)*(.99-.13*fast)*(.36+.64*this.sensitivity)
  const drift=-7.8*Math.tanh(load*1.30/(7.8*grip))
  const aim=(steer-this.x*.14)*Math.min(1,v/14)+drift
  const response=dir===0?16:dir*this.lateral<0?14:grip*1.17
  this.lateral=approach(this.lateral,aim,response,dt)
  if(this.speed<.1)this.lateral=0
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
  // Simulated clutch slip at launch, then a fixed relationship to wheel speed.
  const launch=idle+this.gas*1620*Math.max(0,1-this.speed/10)
  const coupled=clamp(this.speed/cap*limitRPM,launch,limitRPM)
  this.rpm=approach(this.rpm,coupled,this.shiftTime?24:32,dt)
  for(const coin of this.coins)if(!coin.got&&Math.abs(coin.p-this.p)<1.85&&Math.abs(coin.x-this.x)<1.85){
    coin.got=true;this.taken++;this.tank=Math.min(s.boost,this.tank+.5)
  }
 }
 get prize(){
   return (this.course.bonus?1200+this.taken*480:[0,6000,4300,3100,2000][this.rank])+this.course.level*450
 }
}
