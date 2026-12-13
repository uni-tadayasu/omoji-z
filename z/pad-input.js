// Discrete buttons, proportional triggers and directional parts of an axis.
// Keep bindings local to the browser, independent of driver save files.
export const raceActions={
 left:'左に曲がる',right:'右に曲がる',gas:'アクセル',brake:'ブレーキ',boost:'ブースト',
 shiftDown:'シフトダウン',shiftUp:'シフトアップ',mode:'AT / MT',pause:'一時停止・退出'
}
export const menuActions={
 up:'上へ',down:'下へ',west:'左へ',east:'右へ',ok:'決定',back:'戻る',prev:'前の項目',next:'次の項目'
}
export const actionNames={...raceActions,...menuActions}
export const directions=['up','down','west','east','prev','next']
const standardNames=['下ボタン','右ボタン','左ボタン','上ボタン','LB / L1','RB / R1','LT / L2','RT / R2','SELECT','START','L3','R3','十字↑','十字↓','十字←','十字→']
const axis=(n,to,from=0)=>({axis:n,from,to})
const clamp=x=>Math.min(1,Math.max(0,Number(x)||0))
const buttonValue=b=>clamp(typeof b==='number'?b:b?.value||Number(b?.pressed))
const empty=()=>Object.fromEntries(Object.keys(actionNames).map(k=>[k,[]]))

export function defaults(p){
 const filter=items=>items.filter(b=>typeof b==='number'?b<p.buttons.length:b.axis<p.axes.length)
 const steering=[filter([axis(0,-1),14]),filter([axis(0,1),15])]
 const small=p.mapping!=='standard'&&p.buttons.length<8
 const map={left:steering[0],right:steering[1],
   gas:filter(small?[0,12]:[7,2,12]),brake:filter(small?[1,13]:[6,1,13]),
   boost:filter([small?2:0]),mode:filter([3]),shiftUp:filter([5]),shiftDown:filter([4]),
   pause:filter([9]),up:filter([axis(1,-1),12]),down:filter([axis(1,1),13]),
   west:steering[0].slice(),east:steering[1].slice(),
   ok:filter([0]),back:filter([1]),prev:filter([4]),next:filter([5])}
 return {deadzone:12,map}
}
export function keyDefaults(){return {map:empty(),deadzone:0}}
export function deviceKey(p){
 return 'omoji.pad.v1.'+(p?JSON.stringify([p.id,p.mapping,p.buttons.length,p.axes.length]):'keys')
}
function validBinding(b,p){
 if(!p)return typeof b==='string'&&/^[a-zA-Z0-9]{1,40}$/.test(b)
 if(typeof b==='number')return Number.isInteger(b)&&b>=0&&b<p.buttons.length
 return b&&Number.isInteger(b.axis)&&b.axis>=0&&b.axis<p.axes.length&&
   Number.isFinite(b.from)&&Number.isFinite(b.to)&&b.to!==b.from
}
export function loadProfile(p){
 const profile=p?defaults(p):keyDefaults()
 try{
  const saved=JSON.parse(localStorage.getItem(deviceKey(p)))
  if(saved?.map){
   if(p&&Number.isFinite(saved.deadzone))profile.deadzone=Math.min(40,Math.max(0,saved.deadzone))
   for(const k in profile.map){
    const bindings=saved.map[k]
    if(Array.isArray(bindings)&&bindings.length<=4&&bindings.every(b=>validBinding(b,p)))profile.map[k]=bindings
   }
  }
 }catch{}
 return profile
}
export function bind(profile,k,binding){
 const group=Object.hasOwn(raceActions,k)?raceActions:menuActions
 const same=b=>binding!=null&&typeof b==='object'&&typeof binding==='object'?
   b.axis===binding.axis&&Math.abs(b.to-binding.to)<.02:b===binding
 const removed=[]
 for(const other in group){
  if(other===k)continue
  const list=profile.map[other]
  if(list.some(same)){
   profile.map[other]=list.filter(b=>!same(b))
   removed.push(group[other])
  }
 }
 // Some wheels use what would be the stick's Y axis for a pedal.
 // Its released position is an endpoint, which must not scroll the menu.
 if(binding&&Math.abs(binding.from)>.5){
  for(const other in profile.map){
   const list=profile.map[other]
   profile.map[other]=list.filter(b=>b.axis!==binding.axis||b.from!==0)
  }
 }
 profile.map[k]=binding==null?[]:[binding]
 return removed
}
export function label(b,p){
 if(typeof b==='string')return b.replace(/^Key|^Digit/,'')
 const std=p?.mapping==='standard'
 if(typeof b==='number')return (std&&standardNames[b])||'B'+b
 if(!b)return '未設定'
 if(Math.abs(b.from)>1.01)return '軸'+b.axis+' ('+b.to.toFixed(2)+')'
 const direction=b.to>b.from
 if(std&&b.axis<=3)return (b.axis<2?'左':'右')+'スティック'+
   (b.axis%2?(direction?'↓':'↑'):(direction?'→':'←'))
 return '軸'+b.axis+(direction?' ＋':' −')
}
function amount(p,b,dz){
 if(typeof b==='number'){
  const n=buttonValue(p.buttons[b])
  return n>.035?n:0
 }
 const value=p.axes[b.axis]
 if(Math.abs(b.from)>1.01)return Math.abs(value-b.to)<.06?1:0
 const normalized=(value-b.from)/(b.to-b.from)
 return clamp((normalized-dz)/(1-dz))
}
export function sample(p,profile){
 const values={}
 for(const k in profile.map){
  let v=0
  const zone=(k==='left'||k==='right')?profile.deadzone/100:.07
  for(const b of profile.map[k])v=Math.max(v,amount(p,b,zone))
  values[k]=v
 }
 return values
}
export function neutral(p){
 return {buttons:Array.from(p.buttons,buttonValue),axes:Array.from(p.axes)}
}
// Capture a new press, never the press used to open the binding screen.
// Pedals can rest at either end, or share a centred axis.
export function capture(p,base){
 for(let i=0;i<p.buttons.length;i++){
  const now=buttonValue(p.buttons[i])
  if(now<.2)base.buttons[i]=0
  if(now>.52&&base.buttons[i]<.2)return i
 }
 let chosen=null,best=.43
 for(let i=0;i<p.axes.length;i++){
  const start=base.axes[i],v=p.axes[i],movement=Math.abs(v-start)
  if(movement>best&&Number.isFinite(v)){
   best=movement
   if(Math.abs(start)>1.01)chosen=axis(i,v,start)
   else{
    const from=Math.abs(start)<.075?0:start
    chosen=axis(i,v>from?1:-1,from)
   }
  }
 }
 return chosen
}
// One-shot actions use rising edges. Directions repeat only after a delay.
export class Buttons{
 constructor(){this.reset()}
 reset(){this.down={};this.lock=null;this.repeat=0}
 update(values,group,now){
  const actions=[]
  if(!this.lock){
   this.lock=new Set()
   for(const k in values)if(values[k]>.025)this.lock.add(k)
  }
  for(const k in values){
   if(values[k]<=.025)this.lock.delete(k)
   if(this.lock.has(k))values[k]=0
   const held=values[k]>=(this.down[k] ? .32 : .55)
   if(held&&Object.hasOwn(group,k)){
    if(!this.down[k]){actions.push(k);this.repeat=now+395}
    else if(directions.includes(k)&&now>=this.repeat){actions.push(k);this.repeat=now+115}
   }
   this.down[k]=held
  }
  return actions
 }
}
