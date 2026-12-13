import assert from 'node:assert/strict'
import {Buttons,defaults,keyDefaults,bind,loadProfile,deviceKey,neutral,capture,sample,raceActions,menuActions} from '../z/pad-input.js'

const pad={id:'standard test',mapping:'standard',buttons:Array(17).fill(0),axes:[0,0,0,0]}
const cfg=defaults(pad)
const state=()=>sample(pad,cfg)
pad.axes[0]=.05
assert.equal(state().right,0)
pad.axes[0]=-.56
assert.ok(Math.abs(state().left-.5)<.001)
assert.equal(state().right,0)
pad.buttons[7]={value:.37,pressed:false}
assert.equal(state().gas,.37)
pad.buttons[6]=.72
assert.equal(state().brake,.72)
pad.buttons[14]=1
assert.equal(state().left,1)
pad.buttons[14]=0
pad.axes[0]=0
pad.buttons[6]=0

// Connect or resume while the accelerator is already down.
const edges=new Buttons()
function tick(group,t){
 const v=state()
 const events=edges.update(v,group,t)
 return {v,events}
}
assert.equal(tick(raceActions,0).v.gas,0)
assert.equal(tick(raceActions,90).v.gas,0)
pad.buttons[7]=0
tick(raceActions,100)
pad.buttons[7]=1
assert.equal(tick(raceActions,115).v.gas,1)
pad.buttons[5]=1
assert.deepEqual(tick(raceActions,130).events,['shiftUp'])
assert.deepEqual(tick(raceActions,900).events,[])
edges.reset()
assert.equal(tick(raceActions,940).v.gas,0)
pad.buttons.fill(0)
tick(menuActions,1020)
pad.buttons[13]=1
assert.deepEqual(tick(menuActions,1030).events,['down'])
assert.deepEqual(tick(menuActions,1170).events,[])
assert.deepEqual(tick(menuActions,1520).events,['down'])

// A nonstandard wheel, inverted pedals, a shared pedal axis and a hat.
const wheel={id:'wheel',mapping:'',axes:[0,1,1,0,3.28],buttons:Array(8).fill(0)}
const profile=defaults(wheel)
function axis(k,i,value){
 const base=neutral(wheel)
 wheel.axes[i]=value
 const input=capture(wheel,base)
 assert.ok(input!=null)
 bind(profile,k,input)
 wheel.axes[i]=base.axes[i]
}
axis('gas',1,-1)
axis('brake',2,-1)
const rest=sample(wheel,profile)
assert.equal(rest.gas+rest.brake+rest.up+rest.down,0)
wheel.axes[1]=0
assert.ok(Math.abs(sample(wheel,profile).gas-.46)<.01)
wheel.axes[1]=1
axis('gas',3,1)
axis('brake',3,-1)
axis('up',4,-1)
axis('down',4,.14)
wheel.axes[3]=1
wheel.axes[4]=.14
const s=sample(wheel,profile)
assert.deepEqual([s.gas,s.brake,s.up,s.down],[1,0,0,1])
bind(profile,'brake',null)
assert.equal(sample(wheel,profile).brake,0)
const keys=keyDefaults()
bind(keys,'gas','KeyG')
assert.deepEqual(bind(keys,'boost','KeyG'),[raceActions.gas])
assert.deepEqual(keys.map.gas,[])
bind(keys,'ok','KeyG')
assert.deepEqual(keys.map.boost,['KeyG'])
assert.notEqual(deviceKey(pad),deviceKey(wheel))
assert.equal(deviceKey(pad),deviceKey({...pad,index:3}))
globalThis.localStorage={getItem:()=>JSON.stringify({map:{gas:[999],left:[null]},deadzone:100})}
assert.deepEqual(loadProfile(pad).map,cfg.map)
assert.equal(loadProfile(pad).deadzone,40)
globalThis.localStorage={getItem:()=>{throw Error('blocked')}}
assert.deepEqual(loadProfile(pad),cfg)
console.log('Verified analog pads, hotplug protection, menu repeat, remapping, pedals, hats, keyboard controllers and local profiles.')
