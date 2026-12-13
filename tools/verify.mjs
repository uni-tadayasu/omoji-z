import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {cars,courses,courseMap,upgrades,paints,stats,fresh,tune,ascend,cost} from '../z/data.js'
import {Race} from '../z/race.js'
import {tracks} from '../z/audio.js'
import * as Three from '../z/three.module.min.js'
import {makeCar} from '../z/cars.js'
import {addTrim} from '../z/special-trim.js'
import {addLamps} from '../z/special-lamps.js'
import {addWheels} from '../z/special-wheels.js'

const read=f=>readFileSync(f,'utf8')
const strSet=(arr,n)=>assert.equal(new Set(arr).size,n)
const html=read('index.html')
for(const k of ['尾文字Z','KASAI SOLUTIONS','og:image','twitter:card','rel="canonical"','application/ld+json','data-act="online"','data-act="shop"'])assert.ok(html.includes(k),k)
const info=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
assert.equal(info.url,'https://'+read('CNAME').trim()+'/')
assert.equal(info['@type'],'VideoGame')
assert.ok(read('sitemap.xml').includes(info.url))
assert.ok(!/classic|remaster/i.test(html))
for(const m of html.matchAll(/(?:href|src)="\.\/(.*?)"/g))assert.ok(existsSync(m[1].split('?')[0]),m[1])
for(const file of readdirSync('z').filter(x=>x.endsWith('.js')))execFileSync(process.execPath,['--check','z/'+file])
for(const m of read('z/style.css').matchAll(/url\((.*?)\)/g))assert.ok(existsSync('z/'+m[1]))
for(const m of JSON.parse(read('manifest.webmanifest')).icons)assert.ok(existsSync(m.src))
assert.equal(createHash('sha256').update(readFileSync('z/peer.min.js')).digest('hex'),'7604d8c31bec4f134b0d15c2d80b1d095ea18af005354f439f14291fcd7b4168')
const [lite,hd]=['special.bin','special-hd.bin'].map(name=>{
 assert.ok(!html.includes(name))
 const file='z/assets/'+name
 assert.ok(statSync(file).size<1000000)
 return readFileSync(file)
})
assert.deepEqual(lite.subarray(0,16),hd.subarray(0,16))
assert.notDeepEqual(lite.subarray(16,28),hd.subarray(16,28))
for(let q=0;q<=2;q++){
 const group=new Three.Group(),shell=new Three.BufferGeometry()
 shell.setAttribute('position',new Three.Float32BufferAttribute([],3))
 shell.setIndex(new Three.BufferAttribute(new Uint16Array((q?74094:35094)*3),1))
 addTrim(Three,group,shell,q)
 assert.equal(shell.drawRange.count,shell.index.count-96*3)
 const roll=addWheels(Three,group,shell,q),light=addLamps(Three,group,shell,q)
 const wheels=group.children.find(p=>p.isInstancedMesh)
 assert.equal(wheels.count,4)
 const before=wheels.instanceMatrix.array.slice()
 roll(4.1,.5)
 assert.notDeepEqual(wheels.instanceMatrix.array,before)
 const lamp=group.children.find(p=>p.material.uniforms?.stopLight).material.uniforms
 light(true,true)
 assert.equal(lamp.stopLight.value,1)
 assert.equal(lamp.night.value,1)
 light(false,false)
 assert.equal(lamp.stopLight.value,0)
 assert.equal(lamp.night.value,0)
 let triangles=shell.drawRange.count/3
 for(const obj of group.children){
   const g=obj.geometry
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
   if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
   triangles+=(g.index?.count||g.attributes.position.count)*(obj.count||1)/3
   g.dispose();obj.material.dispose()
 }
 assert.ok(triangles<(q?100000:50000))
 assert.ok(group.children.length<=5)
 console.log('Operator car quality',q,triangles,'triangles in',1+group.children.length,'draws')
}
assert.equal(cars.length,256)
strSet(cars.map(c=>c.name),256)
strSet(tracks,8)
strSet(upgrades,32)
strSet(paints,4)
assert.equal(courses.length,192)
assert.equal(courses.filter(c=>c.bonus).length,64)
strSet(courses.map(c=>c.name),192)
strSet(courses.map(c=>JSON.stringify(courseMap(c))),192)
for(const low of [false,true]){
 const hashes=cars.map((c,i)=>{
   assert.equal(c.id,i)
   assert.ok(c.top>0&&c.acc>0&&c.grip>0)
   assert.ok(c.price>=0&&(i===0||c.price>0))
   const vehicle=makeCar(Three,i,paints[i%4],low),hash=createHash('sha256')
   vehicle.traverse(o=>{
     if(!o.isMesh)return
     const pos=o.geometry.attributes.position
     assert.ok(pos.array.every(Number.isFinite))
     if(o.geometry.index)assert.ok(o.geometry.index.array.every(j=>j<pos.count))
     hash.update(pos.array);o.geometry.dispose();o.material.dispose()
   })
   return hash.digest('hex')
 })
 strSet(hashes,256)
}
const t=fresh(),wallet={z:10000000}
assert.ok(!ascend(t))
assert.ok(!tune(t,0,{z:0}))
for(let star=1;star<=5;star++){
  for(let j=0;j<32;j++){
    for(let level=1;level<=16;level++){
      const before=wallet.z, price=cost(t,j)
      assert.ok(tune(t,j,wallet));assert.equal(t.lv[j],level);assert.equal(wallet.z,before-price)
    }
    assert.ok(!tune(t,j,wallet))
  }
  const before=stats(cars[0],t)
  assert.ok(ascend(t));assert.equal(t.star,star);assert.deepEqual(stats(cars[0],t),before)
}
assert.ok(!ascend(t))
const plain=c=>stats(c), tuned=c=>stats(c,{...fresh(),star:5,lv:Array(32).fill(16)})
function step(r,buttons,n,dt=1/90){
 for(let i=0;i<n;i++) r.step(dt,buttons)
}
// The first 70 m are flat and straight. Isolate controller inputs from AI.
function drive(input,speed=0,ticks=90){
 const r=new Race(courses[0],plain(cars[0]))
 r.ai=[];r.x=0;r.speed=speed
 step(r,input,ticks)
 return r
}
const idle=drive({gas:0,boost:true})
assert.equal(idle.speed,0)
assert.equal(drive({gas:NaN,right:Infinity,left:-1}).wheel,0)
const full=drive({gas:true})
assert.equal(full.speed,drive({gas:1}).speed)
assert.equal(full.speed,drive({gas:2}).speed)
const lock=drive({right:true},14,9)
assert.equal(drive({left:.6,right:.6},14,9).wheel,0)
const stop=drive({brake:true},12,14)
for(const value of [.05,.25,.5,.75]){
 const turn=drive({right:value},14,9)
 assert.ok(Math.abs(turn.wheel-lock.wheel*value)<1e-8)
 assert.equal(turn.x,-drive({left:value},14,9).x)
 const pedal=drive({gas:value})
 assert.ok(pedal.speed>0&&pedal.speed<full.speed)
 assert.ok(pedal.rpm>idle.rpm&&pedal.rpm<full.rpm)
 assert.ok(Math.abs(pedal.gas-value)<1e-6)
 const slow=drive({brake:value,gas:1,boost:true},12,14)
 assert.ok(slow.speed>stop.speed&&slow.speed<12)
 assert.ok(Math.abs(slow.braking-stop.braking*value)<1e-8)
 assert.ok(!slow.boosting&&slow.gas===0)
}
const boosted=drive({gas:.5,boost:true},5,18)
const beforeRelease=boosted.speed
assert.ok(boosted.boosting&&beforeRelease>drive({gas:.5},5,18).speed)
boosted.step(1/90,{gas:0,boost:true})
assert.ok(!boosted.boosting&&boosted.gas===0&&boosted.speed<beforeRelease)
console.log('Verified analog steering, pedals, engine speed, brake priority and trigger release.')
for(const car of cars){
 for(const type of [plain,tuned]){
  const spec=type(car)
  const r=new Race(courses[0],spec,{manual:true,auto:true})
  step(r,{boost:true},180)
  assert.equal(r.speed,0)
  assert.equal(r.p,0)
  assert.equal(r.gear,1)
  step(r,{gas:true},280)
  assert.equal(r.gear,1)
  assert.ok(r.speed>.97*r.caps[1])
  assert.ok(r.rpm>7600)
  assert.equal(r.shift(1),true)
  const old=r.rpm
  step(r,{gas:true},5)
  assert.ok(r.rpm<old-500)
  assert.equal(r.shift(1),false)
  step(r,{gas:true},33)
  assert.equal(r.shift(-1),false)
  const gasSpeed=r.speed
  r.step(1/90,{})
  assert.equal(r.gas,0)
  assert.ok(r.speed<gasSpeed)
  step(r,{boost:true},10)
  assert.ok(r.speed<gasSpeed)
  assert.equal(r.boosting,false)
  step(r,{gas:true,brake:true},300)
  assert.equal(r.speed,0)
  assert.ok(r.gas===0)
  r.setManual(false)
  assert.equal(r.gear,1)
 }
}
console.log('Passed',cars.length,'cars at stock and max, idle, MT, rev drop, shift and brake guards, no acceleration on boost alone.')
for(const manual of [false,true]){
 const times=[],gears=new Set()
 for(const course of courses){
  const r=new Race(course,plain(cars[0]),{manual})
  assert.equal(r.ai.length,course.bonus?0:3)
  const dt=1/90
  while (!r.done&&r.t<220){
   if(manual && r.upCue)r.shift(1)
   if(manual && r.downCue)r.shift(-1)
   gears.add(r.gear)
   r.step(dt,{gas:true,left:r.x>1.3,right:r.x< -1.3,boost:r.t%13<3})
   assert.ok(Number.isFinite(r.speed)&&Math.abs(r.x)<5.21)
   assert.ok(r.rpm<=8001&&r.rpm>=849)
   assert.ok(r.speed>=0&&r.speed<=r.caps[r.gear]+1e-4)
  }
  assert.ok(r.done&&r.prize>0&&r.rank>=1&&r.rank<=4,course.name)
  times.push(r.t)
 }
 console.log('Passed',times.length,'courses',manual?'MT':'AT',Math.min(...times).toFixed(1),'to',Math.max(...times).toFixed(1),'seconds, gears', [...gears].sort())
}

function steeringTap(kmh,sensitivity){
  const r=new Race(courses[0],stats(cars[0]),{sensitivity})
  r.ai=[]
  r.speed=kmh/3.6
  r.setManual(false)
  const start=r.x
  step(r,{right:true},9)
  step(r,{},27)
  assert.ok(r.wheel<.01)
  return r.x-start
}
const normal=steeringTap(125,100)
assert.ok(normal>.3&&normal<.7)
assert.ok(steeringTap(125,50)<normal&&steeringTap(125,150)>normal)
assert.ok(steeringTap(225,100)<steeringTap(60,100))
console.log('Verified release assets, 256 unique cars at two detail levels, steering, economy, 32 × 16 × 5 levels, paint and music.')
