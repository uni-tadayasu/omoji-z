import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {cars,courses,courseMap,upgrades,paints,stats,fresh,tune,ascend,cost} from '../z/data.js'
import {Race} from '../z/race.js'
import {tracks} from '../z/audio.js'
import * as Three from '../z/three.module.min.js'
import {makeCar} from '../z/cars.js'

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
assert.ok(statSync('z/assets/special.bin').size<1000000)
assert.ok(!html.includes('special.bin'))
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
for(const c of courses){
 const r=new Race(c,stats(cars[0]))
 assert.equal(r.ai.length,c.bonus?0:3)
 while(!r.done&&r.t<240){
   r.step(1/45,{gas:true,left:r.x>2,right:r.x< -2,boost:r.t%13<3})
   assert.ok(Number.isFinite(r.speed)&&Math.abs(r.x)<5.21)
 }
 assert.ok(r.done&&r.prize>0&&r.rank>=1&&r.rank<=4,c.name)
}
console.log('Verified release assets, 256 unique cars at two detail levels, 192 complete runs, economy, 32 × 16 × 5 levels, paint and music.')
