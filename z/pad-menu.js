// Navigate actual controls, including scrollable lists, without faking keyboard events.
const pop=document.querySelector('#pop'),pages=document.querySelector('#pages'),menu=document.querySelector('#menu')
const scope=()=>pop.open?pop.querySelector('#pad-keys')||pop:!pages.hidden?pages:!menu.hidden?menu:null
const usable=e=>!e.disabled&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
const controls=root=>root?[...root.querySelectorAll('button,select,input:not([type=file])')].filter(usable):[]
let cursor,edited,watch,active=false
const previous=new WeakMap()
function mark(e){
 if(cursor===e)return
 cursor?.classList.remove('pad-focus','pad-edit')
 cursor=e;edited=false
 if(!e)return
 const root=scope()
 previous.set(root,e)
 e.classList.add('pad-focus')
 if(e.matches('input[type=text],input[type=password]'))document.activeElement?.blur()
 else e.focus({preventScroll:true})
 e.scrollIntoView({block:'nearest',inline:'nearest'})
}
function restore(){
 const root=scope()
 if(cursor&&root?.contains(cursor)&&usable(cursor))return
 const list=controls(root)
 const saved=previous.get(root)
 const pick=s=>list.find(el=>el.matches(s))
 let next=list.includes(saved)?saved:null
 // Tuning, paging and filtering replace their controls on every change.
 if(root===pages&&saved&&!next)next=list.find(e=>e.id&&e.id===saved.id||e.dataset.act&&e.dataset.act===saved.dataset.act)
 const initial=pick('[data-initial]')
 if(!next&&root===pages)next=initial||pick('.chosen,.tabs .primary')||pick('.card,.vehicle-list button,.entry')
 if(root===pop&&saved&&!next)next=list.find(e=>e.id&&e.id===saved.id||e.dataset.bind&&e.dataset.bind===saved.dataset.bind)
 if(!next&&root===pop){
   const help=list.every(e=>e.dataset.act==='close')
   next=initial||pick('[data-act=resume],#sz-back')||pick('[data-act=go]')||(!help&&pick(':not(.square):not(.danger)'))
 }
 mark(next||initial||pick('[data-act=race]')||list[0])
}
export function showPadFocus(){
 if(!active){
   active=true
   watch??=new MutationObserver(restore)
   for(const e of [pop,pages,menu])watch.observe(e,{attributes:true,attributeFilter:['hidden','open'],childList:true})
 }
 restore()
}
export function clearPadFocus(){
 active=false;watch?.disconnect();mark(null)
}
function change(e,sign){
 if(e.matches('select')){
   const index=e.selectedIndex+sign
   if(!e.options[index]||e.options[index].disabled)return
   e.selectedIndex=index
 }else if(sign>0)e.stepUp()
 else e.stepDown()
 e.dispatchEvent(new Event('input',{bubbles:true}))
 e.dispatchEvent(new Event('change',{bubbles:true}))
}
function nearby(list,action){
 const horizontal=action==='left'||action==='right'
 const sign=action==='left'||action==='up'?-1:1
 const rect=e=>(e.closest('.part')||e).getBoundingClientRect()
 const group=e=>e.closest('.scroll,header,nav,footer,.actions,.pager')
 const box=rect(cursor),container=group(cursor)
 let winner,best=Infinity
 for(const e of list){
   if(e===cursor)continue
   const b=rect(e)
   const dx=b.left-box.left+(b.width-box.width)/2,dy=b.top-box.top+(b.height-box.height)/2
   const distance=(horizontal?dx:dy)*sign
   if(distance<4)continue
   const cross=Math.abs(horizontal?dy:dx)
   const gap=Math.max(0,cross-(horizontal?b.height+box.height:b.width+box.width)/2)
   // Favour controls in the same row/column, even across a wide gap.
   if(gap>0&&distance<cross*.48)continue
   const aligned=container&&container===group(e)&&!gap
   const score=(distance+cross*.52+gap*2.6)*(aligned?.48:1)
   if(score<best){best=score;winner=e}
 }
 return winner
}

// Both kinds of invitation use the same alphabet. The keypad never submits a form.
function keypad(field){
 const keys=document.createElement('div')
 keys.id='pad-keys'
 keys.style.cssText='display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin-top:1em'
 const limit=field.id==='sz-code'?8:6
 field.value=field.value.toUpperCase().replace(/[- ]/g,'').slice(0,limit)
 const code=document.createElement('output')
 code.style.cssText='grid-column:1/-1;text-align:center;font-size:1.3em;letter-spacing:.24em;color:var(--z)'
 keys.append(code)
 function update(){code.textContent=field.value.padEnd(limit,'·')}
 update()
 const close=done=>{
   keys.remove()
   mark(done?field.form.querySelector('button:not([type=button])'):field)
 }
 for(const symbol of [...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789','1文字消す','入力終了']){
   const b=document.createElement('button')
   b.type='button';b.className='ghost';b.textContent=symbol
   b.style.cssText='padding:0;min-height:clamp(29px,7dvh,44px)'
   if(symbol.length>1)b.style.gridColumn='span 4'
   b.onclick=()=>{
     if(symbol==='入力終了')return close(field.value.length===limit)
     if(symbol==='1文字消す')field.value=field.value.slice(0,-1)
     else if(field.value.length<limit)field.value+=symbol
     update()
   }
   keys.append(b)
 }
 field.form.after(keys);mark(keys.querySelector('button'))
 keys.scrollIntoView({block:'nearest'})
}

export function padMenu(action){
 if(action==='west')action='left'
 if(action==='east')action='right'
 showPadFocus()
 const root=scope()
 if(!root||!cursor)return
 const list=controls(root)
 if(action==='back'){
   if(edited){cursor.classList.remove('pad-edit');edited=false;return}
   if(root.id==='pad-keys'){root.lastElementChild.click();return}
   if(root===menu)return
   const back=root.querySelector('[data-act=padBack],#sz-back,[data-act=resume],[data-act=close]')||root.querySelector('[data-act=home]')
   back?.click()
 }else if(action==='prev'||action==='next'){
   mark(list[(list.indexOf(cursor)+(action==='next'?1:-1)+list.length)%list.length])
 }else if(cursor.matches('select,input[type=range]')&&(edited||['left','right','ok'].includes(action))){
   if(action==='ok')edited=cursor.classList.toggle('pad-edit')
   else change(cursor,action==='left'||action==='up'?-1:1)
 }else if(action==='ok'){
   if(cursor.matches('#joinForm [name=code],#sz-code'))keypad(cursor)
   else if(cursor.matches('input'))cursor.focus()
   else cursor.click()
 }else{
   const next=nearby(list,action)
   // Allow long help text to be read between the header and its close button.
   if(root===pop&&(action==='down'||action==='up')){
     const b=next?.getBoundingClientRect(),box=pop.getBoundingClientRect()
     if(action==='down'&&(!b||b.top>box.bottom)&&pop.scrollTop+pop.clientHeight<pop.scrollHeight-1){pop.scrollTop+=pop.clientHeight*.75;return}
     if(action==='up'&&(!b||b.bottom<box.top)&&pop.scrollTop>1){pop.scrollTop-=pop.clientHeight*.75;return}
   }
   if(next)mark(next)
 }
 restore()
}
