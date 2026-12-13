import {raceActions,menuActions,actionNames,Buttons,deviceKey,loadProfile,bind,defaults,keyDefaults,label,sample,neutral,capture} from './pad-input.js?v=520'
import {showPadFocus,clearPadFocus,padMenu} from './pad-menu.js?v=520'

const $=s=>document.querySelector(s)
const pop=$('#pop'),track=$('#track')
const codes={west:'left',east:'right'}
const digital=['pause','mode','shiftDown','shiftUp']
const zero={left:0,right:0,gas:0,brake:0,boost:false}
const setting=()=>$('#padPanel')
const setText=(el,s)=>{if(el&&el.textContent!==s)el.textContent=s}
const isKey=e=>!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&e.code&&e.code!=='Unidentified'
const showLabel=(profile,k,p)=>profile.map[k].map(b=>label(b,p)).join(' ・ ')||'未設定'
const describe=(profile,k,p)=>label(profile.map[k][0],p)
const rows=group=>Object.entries(group).map(([k,title])=>
 '<button class="pad-row" type="button" data-bind="'+k+'"><span>'+title+'</span><b></b></button>').join('')

export function controllers({modal,say,back,racing,action}){
 let devices=[],current=null,signature='',profile,keyboard=loadProfile(null)
 let supported=typeof navigator.getGamepads==='function',denied=false
 let frame=0,timer=0,waiting=null,editingKeys=false
 let drive=zero,lastTest=0,padActive=false,testing=0
 const edges=new Buttons()
 const edited=()=>editingKeys?keyboard:profile
 const selected=()=>editingKeys?null:current
 function reset(){
  drive=zero
  edges.reset()
 }
 function stored(){
  try{localStorage.setItem(deviceKey(selected()),JSON.stringify(edited()))}
  catch{say('この端末に設定を保存できませんでした')}
 }
 function markPad(active){
  if(padActive===active)return
  padActive=active
  track.classList.toggle('pad-driving',active)
  if(!active)clearPadFocus()
 }
 function tips(){
  const btn=$('[data-act=padSettings] span')
  setText(btn,current?'接続中':'設定')
  const gas=$('#padGas')
  if(!gas||!current)return
  const name=k=>describe(profile,k,current)
  setText(gas,name('gas'))
  setText($('#padTip'),name('gas')+' 加速　'+name('brake')+' ブレーキ　'+name('boost')+' ブースト')
  setText($('#padShift'),name('mode')+' 変速方式　'+name('shiftDown')+' −　'+name('shiftUp')+' ＋')
 }
 function switchPad(p,announce=true){
  const had=!!current
  cancel()
  current=p||null;profile=p?loadProfile(p):null
  editingKeys=!p
  reset();markPad(false)
  document.body.classList.toggle('pad-connected',!!p)
  if(p){
   if(!setting()&&!racing()&&!document.activeElement?.matches('input,select')){markPad(true);showPadFocus()}
   if(announce&&!setting())say('コントローラーを接続しました')
  }else if(had&&announce&&!setting())say('コントローラーの接続が切れました')
  if(setting())panel()
  tips()
 }
 function readDevices(){
  let list=[]
  const before=denied
  try{
   if(supported)list=Array.from(navigator.getGamepads()||[]).filter(p=>p&&p.connected!==false&&p.axes&&p.buttons)
   denied=false
  }catch{denied=true}
  const key=list.map(p=>p.index+'/'+p.id+'/'+p.mapping+'/'+p.axes.length+'/'+p.buttons.length).join('|')
  devices=list
  if(signature!==key||before!==denied){
   signature=key
   const same=list.find(p=>p.index===current?.index&&deviceKey(p)===deviceKey(current))
   if(!same)switchPad(list[0])
   else{current=same;if(setting())deviceOptions()}
  }else if(current)current=list.find(p=>p.index===current.index)||null
 }
 function menu(k){padMenu(codes[k]||k)}
 function tick(now){
  frame=0
  if(document.hidden||!focused)return
  readDevices()
  if(current){
   const values=sample(current,profile)
   if(testing){
    if(now>=testing)endTest()
    else{
     const held=Object.keys(values).filter(k=>values[k]>.28).map(k=>actionNames[k])
     setText($('#padRaw'),held.join(' ・ ')||'入力待ち')
     setText($('#padTest'),'テスト終了（'+Math.ceil((testing-now)/1000)+'秒）')
    }
   }else if(waiting&&!editingKeys){
    const value=capture(current,waiting.base)
    if(value!=null)complete(value)
   }else if(!waiting){
    const live=racing(),group=live?raceActions:menuActions
    const presses=edges.update(values,group,now)
    if(live){
     drive={left:values.left,right:values.right,gas:values.gas,brake:values.brake,boost:values.boost>.4}
     if(drive.gas||drive.brake||drive.left||drive.right||drive.boost)markPad(true)
     for(const k of digital)if(presses.includes(k)){markPad(true);action(k);break}
    }else{
     drive=zero
     if(presses.length){
      markPad(true)
      menu(presses[0])
     }else if(values.pause>.55&&$('[data-act=resume]')&&!pauseHeld)action('resume')
    }
    pauseHeld=values.pause>.35
   }
   if(setting()&&!editingKeys&&now-lastTest>=40){lastTest=now;test(values)}
  }
  if(frame)return
  if(current)frame=requestAnimationFrame(tick)
  else if(supported)timer=setTimeout(wake,setting()?300:1200)
 }
 let focused=true,pauseHeld=false
 function wake(){
  clearTimeout(timer)
  if(!frame&&focused&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 function sleep(){
  focused=false
  cancelAnimationFrame(frame);clearTimeout(timer);frame=0
  reset();cancel();endTest()
 }
 function reconnect(){focused=true;wake()}
 window.addEventListener('blur',sleep)
 window.addEventListener('focus',reconnect)
 window.addEventListener('pagehide',sleep)
 window.addEventListener('pageshow',reconnect)
 document.addEventListener('visibilitychange',()=>document.hidden?sleep():reconnect())
 window.addEventListener('gamepadconnected',wake)
 window.addEventListener('gamepaddisconnected',e=>{
  if(current&&current.index===e.gamepad?.index){reset();signature=null;devices=devices.filter(p=>p.index!==current.index);switchPad(null)}
  wake()
 })
 document.addEventListener('pointerdown',()=>markPad(false),true)
 function deviceOptions(){
  const select=$('#padDevice')
  if(!select)return
  select.replaceChildren(...devices.map(p=>new Option((p.index+1)+'　'+(p.id||'ゲームパッド'),p.index)),new Option('キー入力式コントローラー','keys'))
  select.value=editingKeys?'keys':String(current.index)
 }
 function panel(){
  endTest()
  const info=!supported?'このブラウザではゲームパッド機能を利用できません。':denied?'ブラウザでゲームパッドの利用が制限されています。':
    !current?'USB または Bluetooth で端末に接続し、この画面でコントローラーのボタンを押してください。':
    current.mapping==='standard'?'標準配置':'カスタム配置'
  modal('コントローラー',`<section id="padPanel">
   <p id="padState"></p>
   <select id="padDevice" aria-label="使用するコントローラー"></select>
   ${editingKeys?'<p>キーボードとして認識される機器のキーを追加できます。割り当てたキーが標準のキー操作より優先されます。</p>':
   `<div class="pad-test">${['left','right','gas','brake'].map((k,i)=>'<div><small>'+['左','右','アクセル','ブレーキ'][i]+'</small><output id="padVal-'+k+'">0%</output><span><i></i></span></div>').join('')}</div>
    <div class="pad-trial"><button class="ghost" id="padTest">入力テスト</button><output id="padRaw">20秒間、操作を確認できます。</output></div>
    <label class="line pad-zone">ハンドルの遊び <output id="padDZ"></output><input id="padDeadzone" aria-label="ハンドルの遊び" type="range" min="0" max="40" value="${profile.deadzone}"></label>
    <p>方向キーで選択し、決定で操作します。数値は左右で調整できます。ハンドルやペダルは戻した状態で項目を選び、動かす方向を登録してください。</p>`}
   <div id="padStatus" role="status"></div>
   <h3>走行操作</h3><div class="pad-grid">${rows(raceActions)}</div>
   <h3>メニュー操作</h3><div class="pad-grid">${rows(menuActions)}</div>
   <p>項目を選んで入力を変更できます。同じ入力は各グループ内で新しい項目に移動します。設定はこのブラウザに保存されます。</p>
   <div class="actions"><button class="ghost" data-pad-reset>初期設定に戻す</button><button class="primary" data-act="padBack">完了</button></div>
  </section>`,false)
  pop.querySelector('.bet').insertAdjacentHTML('beforeend','<button class="square pad-x" aria-label="閉じる" data-pad-close>×</button>')
  setText($('#padState'),current&&!editingKeys?info+'　'+current.buttons.length+' ボタン / '+current.axes.length+' 軸':editingKeys&&current?'キー割り当て':info)
  deviceOptions();updateRows()
 }
 function endTest(){
  if(!testing)return
  testing=0
  reset()
  setText($('#padRaw'),'20秒間、操作を確認できます。')
  setText($('#padTest'),'入力テスト')
  $('#padTest')?.classList.remove('pad-on')
 }
 function updateRows(){
  if(!setting())return
  const cfg=edited()
  setText($('#padDZ'),cfg.deadzone+'%')
  if(!editingKeys)$('#padDeadzone').value=cfg.deadzone
  for(const k in actionNames)setText($('[data-bind="'+k+'"] b'),showLabel(cfg,k,selected()))
  tips()
 }
 function test(values){
  for(const k of ['left','right','gas','brake']){
   const out=$('#padVal-'+k),text=Math.round(values[k]*100)+'%'
   if(out&&out.textContent!==text){out.textContent=text;out.nextElementSibling.firstChild.style.width=text}
  }
  for(const k in values)$('[data-bind="'+k+'"]')?.classList.toggle('pad-on',values[k]>.28)
 }
 function cancel(){
  if(!waiting)return
  clearTimeout(waiting.timeout)
  waiting.row.classList.remove('listening')
  waiting=null;reset()
  $('#padStatus')?.replaceChildren()
 }
 function listen(row){
  cancel();endTest()
  const k=row.dataset.bind,box=$('#padStatus')
  row.classList.add('listening')
  waiting={k,row,base:editingKeys?null:neutral(current),timeout:setTimeout(cancel,12000)}
  box.innerHTML='<div>'+actionNames[k]+' の入力待ち</div><p>'+(editingKeys?'割り当てたいキーを押してください。':'ボタンを押すか、軸を動かしてください。')+'</p><div class="row"><button class="ghost" data-pad-clear>解除</button><button class="primary" data-pad-cancel>キャンセル</button></div>'
  row.scrollIntoView({block:'center'})
 }
 function complete(value){
  if(!waiting)return
  const {k}=waiting
  cancel()
  const moved=bind(edited(),k,value)
  stored();updateRows()
  const box=$('#padStatus')
  box.textContent=actionNames[k]+'　'+showLabel(edited(),k,selected())+(moved.length?'（'+moved.join('・')+' から移動）':'')
  setTimeout(()=>{if(!waiting&&box.isConnected&&!box.children.length)box.replaceChildren()},2300)
 }
 function open(){
  editingKeys=!current
  panel();wake()
 }
 function close(){
  cancel();endTest();reset();back()
 }
 pop.addEventListener('click',e=>{
  if(!setting())return
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-pad-close'))return close()
  if(b.id==='padTest'){
   if(testing)return endTest()
   cancel();testing=performance.now()+20000;b.classList.add('pad-on');return
  }
  if(b.dataset.bind)listen(b)
  if(b.hasAttribute('data-pad-cancel'))cancel()
  if(b.hasAttribute('data-pad-clear'))complete(null)
  if(b.hasAttribute('data-pad-reset')){
   cancel();endTest()
   if(editingKeys)keyboard=keyDefaults()
   else profile=defaults(current)
   stored();updateRows()
  }
 })
 pop.addEventListener('change',e=>{
  if(e.target.id!=='padDevice')return
  const choice=e.target.value
  cancel()
  if(choice==='keys'){editingKeys=true;panel()}
  else switchPad(devices.find(p=>p.index===Number(choice)),false)
 })
 pop.addEventListener('input',e=>{
  if(e.target.id!=='padDeadzone'||!profile)return
  profile.deadzone=Number(e.target.value);stored();setText($('#padDZ'),profile.deadzone+'%')
 })
 // Devices which emit keystrokes can add bindings without changing the
 // main keyboard layout. Do not intercept typing in forms or shortcuts.
 function key(e){
  if(testing&&e.code==='Escape'){endTest();return true}
  if(waiting){
   if(e.code==='Escape')cancel()
   else if(editingKeys&&isKey(e)&&!e.repeat&&/^[A-Za-z0-9]{1,40}$/.test(e.code))complete(e.code)
   return true
  }
  if(!isKey(e)||e.code==='Escape'||e.target.closest?.('input:not([type=range]),textarea,[contenteditable]'))return false
  markPad(false)
  const live=racing()
  const k=Object.keys(live?raceActions:menuActions).find(k=>keyboard.map[k].includes(e.code))
  if(!k)return false
  if(!live){if(!e.repeat){markPad(true);menu(k)}return true}
  if(!e.repeat)action(k,e.code)
  return true
 }
 wake()
 return {open,close,reset,tips,key,get drive(){return drive},get configuring(){return !!setting()}}
}
