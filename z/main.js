import {cars,carAt,courses,paints,paintNames,times,stats,fresh,cost,tune,ascend,upgrades,attributes,courseMap} from './data.js'
import {Race,clock} from './race.js?v=520'
import {controllers} from './controller.js?v=520'
import {cockpit,mountDial} from './instruments.js?v=510'
import {Sound,tracks} from './audio.js?v=510'
import {icon} from './icons.js'
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s)
const menu=$('#menu'),pages=$('#pages'),track=$('#track'),pop=$('#pop'),toast=$('#toast'),sound=new Sound()
const num=n=>n.toLocaleString('en-US'), pad=(n,d=2)=>String(n).padStart(d,'0')
const safe=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const KEY='omoji.z.v5',SPECIAL='omoji.z.local'
let profile={name:'DRIVER 01',z:50000,xp:0,car:0,course:0,garage:{0:fresh()},records:{},races:0,wins:0,earn:0,network:0,
 opt:{bgm:0,engine:0,music:.36,fx:.55,quality:1,mute:false,manual:false,sensitivity:100}},key
try{
 const saved=JSON.parse(localStorage.getItem(KEY))
 if(saved)profile={...profile,...saved,opt:{...profile.opt,...saved.opt}}
 key=localStorage.getItem(SPECIAL)
}catch{}
const P=profile,O=P.opt
delete O.auto // Retire the automatic throttle flag from older profiles.
if(!key){delete P.garage[256];if(P.car===256)P.car=0}
else P.garage[256]??=fresh()
const build=(id=P.car)=>P.garage[id]||fresh()
const getCar=()=>carAt(P.car)
let sync,timer,layer='',display=null,serial=0,playing=false,online=null,match=null,lobby=null
let selected=0,filter=0,skip=0,cat=0,bonus=false
const meter=n=>`<span class="meter"><i style="width:${Math.min(100,n)}%"></i></span>`
const button=(k,text,style='ghost',disabled=false)=>`<button class="${style}" data-act="${k}" ${disabled?'disabled':''}>${text}</button>`
function say(msg){
 clearTimeout(timer);(pop.open?pop:document.body).append(toast)
 toast.textContent=msg;toast.className='show';timer=setTimeout(()=>toast.className='',2600)
}
function save(){
 sync?.changed()
 try{localStorage.setItem(KEY,JSON.stringify(P))}catch{say('保存できません。ブラウザの保存設定を確認してください。')}
 $$('[data-money]').forEach(e=>e.textContent=num(P.z))
}
function music(){
 sound.set({...O,music:O.mute?0:O.music,fx:O.mute?0:O.fx})
 $('#music').innerHTML=`<span class="eq"><i></i><i></i><i></i><i></i></span>${tracks[O.bgm]}${icon('next')}`
 $('#sound').innerHTML=icon(O.mute?'muted':'speaker')
 $('#sound').setAttribute('aria-label',O.mute?'消音解除':'消音')
 menu.classList.toggle('playing',!O.mute&&!!O.music&&!!sound.awake)
}
const historyMap=new Map()
function route(c,dot=false){
 if(!historyMap.has(c.id))historyMap.set(c.id,courseMap(c))
 const pts=historyMap.get(c.id),first=pts[0],last=pts.at(-1)
 return `<svg class="route" aria-hidden="true" viewBox="0 0 160 74"><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${first[0]}" cy="${first[1]}" r="5" fill="white" stroke="#162131" stroke-width="2"/><circle cx="${last[0]}" cy="${last[1]}" r="5" fill="#ffd10b" stroke="#162131" stroke-width="2"/>${dot?'<circle r="6" id="mapCar" stroke="#050912" stroke-width="2" fill="white"/>':''}</svg>`
}
const distance=c=>(c.length/1000).toFixed(2)+' km'
const weather=c=>icon(c.wet?'cloud':c.time==='night'?'moon':'sun')+times[c.time]
const number=c=>(c.bonus?'BONUS ':'COURSE ')+pad(c.num,3)
const rank=()=>Math.floor(P.xp/1000)+1
function paintHome(){
 const c=courses[P.course]
 $('#current').innerHTML=route(c)+`<span><small>${number(c)}　/　コース選択</small><strong>${c.name}</strong><span class="sub">${distance(c)}　${weather(c)}</span></span>${icon('next')}`
 $('#driver').innerHTML=`<span class="helmet">${icon('helmet')}</span><span><b>${safe(P.name)}</b><em>LV. ${pad(rank())}</em>${meter(P.xp%1000/10)}</span>`
 $('header [data-money]').textContent=num(P.z)
 music()
}
function closePop(){
 if($('#photoScene'))display?.mount?.()
 document.body.append(toast);pop.close();pop.replaceChildren()
}
function modal(head,content,closable=true){
 toast.className=""
 if(pop.contains(toast))document.body.append(toast)
 pop.innerHTML=`<div class="bet"><h2>${head}</h2>${closable?button('close',icon('close'),'square" aria-label="閉じる'):''}</div>`+content
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
}
function clearView(){serial++;display?.dispose();display=null}
function home(){
 toast.className=''
 closePop();clearView();endNet();stopRace()
 layer='';pages.hidden=track.hidden=true;menu.hidden=false
 pages.replaceChildren();track.replaceChildren();paintHome();sync?.wake()
}
function page(name,title,eng,body){
 toast.className=""
 closePop();clearView();layer=name;menu.hidden=true;pages.hidden=false
 pages.innerHTML=`<div class="bar">${button('home',icon('back'),'square" aria-label="戻る')}<h2>${title}<small>${eng}</small></h2><span class="money"><i class="coin">Z</i><b data-money>${num(P.z)}</b></span></div>`+body
}
function drivingOptions(){
 return `<label class="line">変速方式<select data-set="manual" aria-label="変速方式"><option value="0" ${O.manual?'':'selected'}>AT オートマ</option><option value="1" ${O.manual?'selected':''}>MT マニュアル</option></select></label>
 <label class="line steer-setting"><span>ハンドル感度 <output id="sense">${O.sensitivity}%</output></span><input aria-label="ハンドル感度" type="range" data-set="sensitivity" min="50" max="150" step="5" value="${O.sensitivity}"></label>`
}
function padLink(){
 return button('padSettings',icon('gamepad')+' コントローラー<span></span>','ghost pad-link')
}
function settings(){
 const choice=(k,list)=>`<select data-set="${k}" aria-label="${k}">${list.map((n,i)=>`<option value="${i}" ${+O[k]===i?'selected':''}>${n}</option>`).join('')}</select>`
 const volume=k=>`<input data-set="${k}" type="range" value="${O[k]}" min="0" max="1" step=".01">`
 modal('設定',`${drivingOptions()}
 <label class="line">画質 ${choice('quality',['軽量','標準','高精細','2D 軽量'])}</label>
 <label class="line">BGM ${choice('bgm',tracks)}</label>
 <label class="line">エンジン音 ${choice('engine',['直列6気筒','V8'])}</label>
 <label class="line">音楽 ${volume('music')}</label>
 <label class="line">効果音 ${volume('fx')}</label>
 <p class="sound-note">スマホではメディア音量を上げてください。対応端末ではマナーモード中も再生します。</p>
 ${padLink()}
 <div class="actions">${button('sync','端末連携')}${button('help','遊び方')}${!key?button('admin',icon('lock')+' 運営認証'):''}${button('close','完了','primary')}</div>`)
 controller.tips()
}
function showProfile(){
 modal('ドライバー情報',`<form id="nameForm"><label>表示名（12文字まで）<input name="displayName" maxlength="12" required type="text" value="${safe(P.name)}"></label>
 <div class="line">レベル <b>Lv. ${rank()}　${P.xp%1000} / 1,000 XP</b></div>
 <div class="line">使用中の車 <b>${getCar().name}</b></div>
 <div class="line">所持車両 <b>${Object.keys(P.garage).length} 台</b></div>
 <p>進行状況はこのブラウザに自動保存されます。表示名はオンライン対戦でほかの参加者に見えます。</p>
 <div class="actions"><button class="primary">保存</button></div></form>`)
}
function help(){
 modal('遊び方',`<h3>走行操作</h3><p>GAS ボタン、上キー、W のいずれかを押している間だけ加速します。離すと惰性で減速します。左右キーまたは A / D でハンドル操作、下キーまたは S でブレーキです。</p>
 <p>加速しながら BOOST またはスペースを押すとブーストします。ブーストは走行中に回復します。ソロ走行は Esc または一時停止ボタンで中断できます。</p>
 <h3>コントローラー</h3>
 <p>接続してボタンを押すと、設定で入力を確認できます。標準配置では左スティックか十字キーで操舵、RT / R2 で加速、LT / L2 でブレーキ。右側の4ボタンの下でブースト、上で AT / MT を変更します。RB / R1 でシフトアップ、LB / L1 でシフトダウン、START で一時停止します。</p>
 <p>メニューでは右側の4ボタンの下で決定、右で戻ります。LB / RB で前後の項目に移動できます。音が出ない場合は画面をタップしてください。</p>
 <h3>オートマとマニュアル</h3>
 <p>変速方式は設定か走行中のメーター内の AT / MT、または M キーで変更します。初期設定の AT は自動で変速します。</p>
 <p>MT は6速です。E または ＋ で1段上げ、Q または − で1段下げます。メーターに出る矢印が変速の目安です。回転数が高すぎるときは、減速してからギアを下げてください。</p>
 <p>ハンドル感度は100%が標準です。小さくすると細かな修正、大きくすると素早い切り返しがしやすくなります。ソロでは一時停止中も調整できます。</p>
 <h3>コースと報酬</h3><p>通常レースは4台で順位を競います。コース選択でボーナスに切り替えると、集めたZに応じて報酬が増えます。オンラインでは部屋コードを共有して2〜4人で対戦できます。</p>
 <h3>マシンの育成</h3><p>レースで貯めたZで車を購入・強化できます。全32項目がLv.16になるたびに限界突破が可能です。性能を引き継ぎ、☆5まで成長します。</p><div class="actions">${button('close','閉じる','primary')}</div>`)
}
function openCourses(b=courses[P.course].bonus,n=Math.floor((P.course%128)/8)){
 bonus=b;skip=n
 const list=courses.slice((b?128:0)+8*n,(b?128:0)+8*n+8)
 page('courses','コース選択','SELECT COURSE',`<div class="toolbar">
 <div class="row">${button('normal','通常 128',b?'ghost':'primary')}${button('bonus','ボーナス 64',b?'primary':'ghost')}</div>
 ${pager(n,b?8:16)}</div>
 <p>${b?'路上のZを集めながらゴールを目指そう。1枚につき480 Z 加算。':'CPUとの4台レース。コースを選んでホームに戻ると、すぐに走行できます。'}</p>
 <div class="courses scroll">${list.map(c=>`<button class="card ${P.course===c.id?'chosen':''}" data-act="pick:${c.id}"><span class="bet"><small>${number(c)}</small>${P.course===c.id?icon('check'):'<em>Lv. '+c.level+'</em>'}</span>${route(c)}<strong>${c.name}</strong><span class="bet"><span>${distance(c)}</span><span class="row">${weather(c)} ${c.wet?' / ウェット':''}</span></span><span class="best">BEST　${P.records[c.id]?clock(P.records[c.id]):'--:--.---'}</span></button>`).join('')}</div>`)
}
function pager(n,count){
 return `<div class="row pager">${button('prev',icon('back'),'square" aria-label="前へ',n<=0)}<span>${pad(n+1)} / ${pad(count)}</span>${button('next',icon('next'),'square" aria-label="次へ',n+1>=count)}</div>`
}
function records(){
 const entries=Object.keys(P.records)
 page('records','走行記録','RECORDS',`<div class="scroll history"><div class="summary">${[['完走回数',P.races],['優勝回数',P.wins],['オンライン完走',P.network],['獲得 Z',num(P.earn)]].map(([k,v])=>`<div>${k}<em>${v}</em></div>`).join('')}</div>
 <div class="line"><h3>ベストタイム</h3>${entries.length} / 192</div>
 ${entries.length?entries.map(i=>`<button class="line entry" data-act="pick:${i}"><span><small>${number(courses[i])}</small>${courses[i].name}</span><span class="row">${clock(P.records[i])}${icon('next')}</span></button>`).join(''):'<p>レースを完走すると、ここにコースごとの最速タイムが表示されます。</p>'}</div>`)
}
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
paintHome()

async function makeView(el,id,paint,race){
 const q=O.quality
 if(q===3&&id!==256){
   const m=await import('./compat.js?v=510')
   const canvas=document.createElement('canvas')
   el.replaceChildren(canvas)
   const scene=race?m.compatRace(canvas,race,id,paint):m.compatPreview(canvas,id,paint)
   scene.render();return scene
 }
 const mod=await import('./view.js?v=530')
 return mod.view(el,id,paint,key,q===3?1:q,race)
}
function catalog(){
 if(layer==='garage')return Object.keys(P.garage).map(id=>carAt(id)).filter(Boolean)
 return cars.filter(c=>[true,c.origin==='日本',c.origin!=='日本',c.sports,!P.garage[c.id]][filter])
}
function vehicles(mode,id=P.car,f=0,start=-1){
 layer=mode;filter=f
 const shop=mode==='shop',arr=catalog()
 selected=arr.some(c=>c.id===id)?id:arr[0]?.id
 skip=start===-1?Math.max(0,Math.floor(arr.findIndex(c=>c.id===selected)/8)):start
 if(start>=0)selected=arr[start*8]?.id
 page(mode,shop?'ショップ':'ガレージ',shop?'CAR SHOP':'GARAGE',
 `<div class="toolbar">${shop?`<select aria-label="カテゴリー" id="filter">${['すべて','日本車','外車','スポーツカー','未購入'].map((n,i)=>`<option value="${i}" ${i===f?'selected':''}>${n}　${cars.filter(c=>[true,c.origin==='日本',c.origin!=='日本',c.sports,!P.garage[c.id]][i]).length} 台</option>`).join('')}</select>`:`<span class="row"><strong>所持車両　${arr.length} 台</strong>${button('shop','ショップへ')}</span>`}
 ${pager(skip,Math.max(1,Math.ceil(arr.length/8)))}</div>
 <div class="vehicles"><div class="vehicle-list scroll">${arr.length?arr.slice(skip*8,skip*8+8).map(c=>`<button data-act="inspect:${c.id}"><span class="grade">${c.grade}</span><span>${c.name}<small>${c.origin}　/　${c.body}</small></span><em>${c.id===P.car?'使用中':P.garage[c.id]?'所持':num(c.price)+' Z'}</em></button>`).join(''):'すべての車両を所持しています。'}</div><div class="showroom scroll"></div></div>`)
 if(selected!=null)inspect(selected)
}
async function inspect(id){
 selected=id
 const c=carAt(id),t=build(id),owned=P.garage[id],st=stats(c,t)
 $$('.vehicle-list button').forEach(el=>el.classList.toggle('chosen',el.dataset.act==='inspect:'+id))
 const statsList=[[Math.round(st.top)+' km/h',st.top/4.5],[st.acc.toFixed(1),st.acc*5.2],[st.grip.toFixed(1),st.grip*6.4],[st.boost.toFixed(1)+' s',st.boost*9.5]]
 $('.showroom').innerHTML=`<div class="bet"><div><span class="kicker">${c.code}</span><h2>${c.name} ${t.star?'★'+t.star:''}</h2></div><em class="grade">${c.grade}</em></div>
 <div class="studio"><div class="view">LOADING</div></div>
 <div class="bet"><div class="row paints">${id===256?'専用カラー':paints.map((p,i)=>`<button data-act="paint:${i}" title="${paintNames[i]}" aria-label="${paintNames[i]}" class="${t.color===i?'picked':''}" style="background:${p}" ${owned?'':'disabled'}></button>`).join('')}</div>${id===256?`<button class="photo-expand" data-act="showcase" hidden>${icon('expand')}360° 拡大</button>`:`<p>${owned?paintNames[t.color]:num(c.price)+' Z'}</p>`}</div>
 <div class="spec">${statsList.map(([v,n],i)=>`<div><div class="bet">${attributes[i]}<b>${v}</b></div>${meter(n)}</div>`).join('')}</div>
 <div class="actions">${owned?button('equip',id===P.car?'選択中':'この車に乗る','primary',id===P.car)+button('upgradeCar','チューニング'):button('buy',num(c.price)+' Z で購入','primary',P.z<c.price)}${!owned&&P.z<c.price?'<p>あと '+num(c.price-P.z)+' Z 必要です</p>':''}</div>`
 clearView()
 const i=serial,host=$('.view')
 try{
   const d=await makeView(host,id,paints[t.color])
   if(serial!==i){d.dispose();return}
   display=d
   if(id===256&&d.mount)$('.photo-expand').hidden=false
 }catch(e){host.textContent='表示できません。画質設定や接続をご確認ください。';console.warn(e)}
}
function openStudio(){
 if(selected!==256||!display?.mount||pop.open)return
 const views={hero:'全体',nose:'フロント',profile:'サイド',rear:'リア',lamp:'ライト',wheel:'ホイール'}
 modal(`黒曜 Z <small>360° STUDIO</small>`,`<div id="photoScene" aria-label="黒曜 Z の3Dビュー"></div>
 <div class="photoTools">
 ${Object.entries(views).map(([k,label])=>`<button data-act="shot:${k}" aria-pressed="${k==='hero'}">${label}</button>`).join('')}
 <button data-act="shot:out" aria-label="縮小">−</button><button data-act="shot:in" aria-label="拡大">＋</button>
 </div><p class="photoHint">ドラッグで回転　／　ピンチ・ホイールでズーム</p>`)
 display.mount($('#photoScene'))
}
function tuning(group=0){
 cat=group
 const t=build(),ready=t.lv.every(n=>n===16),finished=t.star===5
 const total=t.lv.reduce((a,b)=>a+b,0)
 page('tuning','チューニング','TUNING',`<div class="scroll tune"><div class="toolbar">
 <div><h3>${getCar().name}　<span class="gold">${'★'.repeat(t.star)+'☆'.repeat(5-t.star)}</span></h3>
 <p>${finished?'限界突破が完了しました。':`32項目すべてを Lv.16 にすると限界突破できます。　${total} / 512`}</p></div>
 ${button('ascend',finished?'☆5 MAX':'☆'+(t.star+1)+' 限界突破','primary',!ready||finished)}</div>
 <div class="row tabs">${attributes.map((s,i)=>button('group:'+i,s,i===cat?'primary':'ghost')).join('')}</div>
 <div class="parts">${upgrades.slice(cat*8,cat*8+8).map((s,j)=>{
 const i=cat*8+j,l=t.lv[i],price=cost(t,i)
 return `<div class="part"><div><div class="bet"><b>${s}</b><em>Lv. ${l} / 16</em></div>${meter(l*6.25)}</div>${button('tune:'+i,l>=16?'MAX':'+1　'+price+' Z','pill',l>=16||price>P.z)}</div>`
 }).join('')}</div><div class="actions">${button('bulk','この8項目を一括強化','primary',finished||t.lv.slice(cat*8,cat*8+8).every(n=>n===16))}${button('garage','ガレージに戻る')}</div></div>`)
}
function bulk(t,state){
 for(let n=1;n<=16;n++)for(let i=cat*8;i<cat*8+8;i++)if(t.lv[i]<n)tune(t,i,state)
}
function confirmBulk(){
 const t=JSON.parse(JSON.stringify(build())),s={z:P.z}
 bulk(t,s)
 if(s.z===P.z)return say('Zが不足しています')
 modal('一括強化',`<p>${getCar().name} の「${attributes[cat]}」8項目を、所持金の範囲で均等に強化します。</p><div class="line">必要なZ<b>${num(P.z-s.z)} Z</b></div>
 <div class="actions">${button('close','キャンセル')}${button('bulkYes','強化する','primary')}</div>`)
}
function refreshTune(){
 const pos=$('.tune').scrollTop
 closePop();save();tuning(cat);$('.tune').scrollTop=pos
}
function endNet(){online?.close();online=null;match=null;lobby=null}
function chooseNetwork(){

 modal('オンライン対戦',`<p>2〜4人で同時に走るゴースト対戦です。車同士の接触はありません。部屋のホストがスタートを操作します。</p>${P.car===256?'<p>専用車は自分の端末で表示され、相手には黒いセダンとして見えます。</p>':''}
 <div class="line"><b>${safe(P.name)}</b>${getCar().name}</div>
 <h3>部屋を作成</h3><select id="hostCourse" aria-label="対戦コース" style="width:100%;margin-top:.55em">${courses.slice(0,128).map(c=>`<option ${c.id===P.course?'selected':''} value="${c.id}">${pad(c.num,3)}　${c.name}　${distance(c)}</option>`).join('')}</select>
 <div class="actions">${button('host','部屋を作る','primary')}</div>
 <h3>コードで参加</h3><form id="joinForm" class="line"><input name="code" maxlength="6" minlength="6" type="text" autocapitalize="characters" autocomplete="off" placeholder="6文字の部屋コード" required style="width:65%;text-transform:uppercase"><button class="pill">参加する</button></form>
 <p>接続には WebRTC と PeerJS の公開接続サービスを使用します。回線によっては接続できません。</p>`)
}
let attempt=0
async function network(code='',course=0){
 const current=++attempt
 modal('オンライン対戦','<p>接続中…</p><div class="actions">'+button('home','キャンセル')+'</div>',false)
 try{
   const {connect}=await import('./online.js?v=501')
   if(current!==attempt||!pop.open)return
   online=connect({code,course,me:{name:P.name,car:P.car===256?160:P.car,color:P.car===256?3:build().color},onEvent:networkEvent})
 }catch{home();say('接続モジュールを読み込めませんでした')}
}
function networkEvent(e){
 if(e.type==='error'){home();say(e.message);return}
 if(e.type==='notice'){say(e.message);return}
 if(e.type==='lobby'){
   lobby=e;match=null;stopRace();clearView();track.hidden=true;menu.hidden=false
   const host=e.self==='0'
   modal('オンライン対戦',`<div class="roomCode"><small>ROOM CODE</small><em>${safe(e.code)}</em>${button('copy','コピー')}</div><div class="line">${courses[e.course].name}<b>${e.players.length} / 4</b></div>
   ${e.players.map(p=>`<div class="line"><b>${safe(p.name)} ${p.id===e.self?'（自分）':''}</b><span>${p.id==='0'?'<small class="gold">HOST　</small>':''}${p.id===e.self?getCar().name:cars[p.car].name}</span></div>`).join('')}
   <p>${host?'部屋コードを参加者に伝えてください。':e.local?'同じブラウザの別タブから参加中です。記録と報酬はホスト側で保存します。':'ホストのスタートを待っています。'}</p><div class="actions">${button('home','退出')+ (host?button('go','レース開始','primary',e.players.length<2):'')}</div>`,false)
   import('./view.js?v=530').catch(()=>{})
 }else if(e.type==='start'){match=e;startRace(e)}
 else if(e.type==='result'){onlineEnd(e.results)}
 else if(active?.online){
   const a=active.ai.find(a=>a.peer===e.id)
   if(!a)return
   if(e.type==='state'){a.target=e.p;a.side=e.x;a.v=e.v;a.seen=performance.now()}
   if(e.type==='cross'||e.type==='left'){a.target=a.p=e.type==='cross'?active.course.length+16:-200;a.v=0;a.seen=0}
 }
}

let frame=0,active=null,paused=false,prev=0,goAt=0,pauseAt=0,counter=null,keys={},touches=new Map()
let renderDial=null
const steerUntil={left:0,right:0}
function turnPulse(k){
 if(k!=='left'&&k!=='right')return
 steerUntil[k]=performance.now()+56
 steerUntil[k==='left'?'right':'left']=0
}
function changeMode(){
 if(!playing||pop.open||!active)return
 O.manual=!O.manual;active.setManual(O.manual);renderDial(active);save()
}
function changeGear(step){
 if(!playing||!active?.manual||paused||pop.open||performance.now()<goAt)return
 if(active.shift(step))renderDial(active)
 else if(step<0&&active.gear>1&&active.shiftTime===0){
   const btn=$('[data-shift="-1"]')
   btn.classList.add('blocked')
   setTimeout(()=>btn.classList.remove('blocked'),320)
 }
}
const mapped={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake',KeyA:'left',KeyD:'right',KeyW:'gas',KeyS:'brake',Space:'boost',ShiftLeft:'boost'}
function resetKeys(){controller.reset();keys={};steerUntil.left=steerUntil.right=0;touches.clear();$$('[data-drive]').forEach(el=>el.classList.remove('pressed'))}
function stopRace(){renderDial=null;playing=false;paused=false;active=null;resetKeys();cancelAnimationFrame(frame);sound.park()}
function stopMenu(){
 if(!playing||!display||paused)return
 if(active.online){
   resetKeys();modal('対戦から退出',`<p>オンライン対戦中は時間が進みます。${match.self==='0'?'ホストが退出すると部屋も終了します。':''}</p><div class="actions">${button('close','戻る')}${button('home','退出する','danger')}</div>`)
   return
 }
 paused=true;pauseAt=performance.now();cancelAnimationFrame(frame);sound.park();resetKeys()
 pauseOptions()
}
function pauseOptions(){
 modal('一時停止',`<p>${active.course.name}　／　${getCar().name}</p>${drivingOptions()}${padLink()}<div class="actions">${button('resume','再開','primary')}${button('race','リトライ')}${button('home','ホームへ')}</div>`,false)
 controller.tips()
}
function resume(){if(!paused)return;closePop();paused=false;prev=performance.now();goAt+=prev-pauseAt;frame=requestAnimationFrame(loop)}
function drive(k,txt){return `<button data-drive="${k}" aria-label="${({left:'左',right:'右',brake:'ブレーキ',gas:'アクセル',boost:'ブースト'})[k]}">${txt}</button>`}
async function startRace(net=null){
 clearView();stopRace();closePop()
 const c=courses[net?net.course:P.course], r=active=new Race(c,stats(getCar(),build()),O)
 if(net){
   r.online=true
   const spot=i=>(i-(net.players.length-1)/2)*2.65
   r.x=spot(net.players.findIndex(p=>p.id===net.self))
   r.ai=net.players.map((p,i)=>({peer:p.id,id:p.car,color:p.color,p:0,x:spot(i),v:0,target:0,side:spot(i)})).filter(a=>a.peer!==net.self)
 }
 layer='race';menu.hidden=pages.hidden=true;track.hidden=false
 track.innerHTML=`<div class="scene"></div>
 <div class="hud">
 <div class="topHud"><div><small>${c.bonus?'COLLECT':'POSITION'}</small><div id="position"></div></div>
 <div class="distance"><div class="bet"><strong>${c.name}</strong><span id="progress"></span></div>${meter(0)}</div>
 <div class="timing"><small>TIME</small><em>00:00.000</em></div>${button('pause',icon(net?'close':'pause'),'square" aria-label="'+(net?'退出':'一時停止'))}</div>
 <div class="trackMap">${route(c,true)}</div>
 ${cockpit()}
 <div id="counter">LOADING</div>
 <div id="launchHint" hidden><span id="padGas"></span><b>GAS</b><span>↑ / W</span> 長押しで加速</div>
 <div class="paddles"><button data-shift="-1" aria-label="シフトダウン">−</button><button data-shift="1" aria-label="シフトアップ">＋</button></div>
 <div class="controls"><div>${drive('left',icon('next'))}${drive('right',icon('next'))}</div>
 <div>${drive('brake','BRAKE')}${drive('gas','GAS')}${drive('boost','BOOST')}</div></div>
 <div class="tip pad-tip"><span id="padTip"></span><br><span class="keyhint" id="padShift"></span></div>
 <div class="tip keyboard-tip">${c.bonus?'路上のZを集めよう　':''}↑ / W 長押しで加速　← → 操作　↓ ブレーキ　SPACE ブースト<br><span class="keyhint">M 変速方式　<span class="mt-keys">Q シフトダウン　E シフトアップ</span></span></div>
 </div>`
 const host=$('.scene'),seq=serial
 controller.tips()
 renderDial=mountDial(track)
 hud(r)
 try{
   const d=await makeView(host,P.car,paints[build().color],r)
   if(serial!==seq||active!==r){d.dispose();return}
   display=d
 }catch(e){
   if(active!==r)return
   console.warn(e);home();say('描画を開始できません。通常車両と「2D 軽量」をお試しください。');return
 }
 playing=true;prev=performance.now();goAt=net?net.startAt:prev+3050;counter=null
 frame=requestAnimationFrame(loop)
}
function hud(r){
 const c=r.course,ratio=Math.min(1,r.p/c.length)
 $('#position').innerHTML=c.bonus?`<em>${r.taken}</em> / ${r.coins.length}`:`<em>${r.rank}</em> / ${r.ai.length+1}`
 $('#progress').textContent=(r.p/1000).toFixed(2)+' / '+distance(c)
 $('.distance i').style.width=ratio*100+'%'
 $('.timing em').textContent=clock(r.t)
 $('#launchHint').hidden=r.t<.6||r.p>0
 renderDial(r)
 const pt=historyMap.get(c.id)[Math.floor(ratio*120)]
 $('#mapCar').setAttribute('cx',pt[0]);$('#mapCar').setAttribute('cy',pt[1])
 track.classList.toggle('boosting',r.boosting)
 track.classList.toggle('hit',r.crash>.31)
}
function loop(now){
 const r=active
 if(!r||!playing||paused)return
 const dt=Math.min(.32,Math.max(0,(now-Math.max(prev,goAt))/1000));prev=now
 const until=(goAt-now)/1000, label=until>0?Math.ceil(until):until>-.6?'GO!':''
 if(label!==counter){
   counter=label;$('#counter').textContent=label
   if(label&&until<=3.99)sound.beep(label==='GO!')
 }
 if(until<=0){
   const held=k=>{
     if(steerUntil[k]>now)return true
     for(const code in keys)if(keys[code]===k)return true
     for(const key of touches.values())if(key===k)return true
     return controller.drive[k]
   }
   const input={left:held('left'),right:held('right'),brake:held('brake'),gas:held('gas'),boost:held('boost')}
   const impact=r.crash,taken=r.taken
   let remaining=dt
   while(remaining>0){const d=Math.min(remaining,1/90);r.step(d,input);remaining-=d}
   if(r.crash>impact)sound.hit()
   if(r.taken!==taken)sound.beep(true)
   if(r.online){
     r.t=-until
     for(const a of r.ai){
       a.p+=(a.target+a.v*Math.max(0,Math.min(.24,(now-(a.seen||now))*.001))-a.p)*Math.min(1,dt*18)
       a.x+=(a.side-a.x)*Math.min(1,dt*18)
     }
     online.update({p:r.p,x:r.x,v:r.speed})
   }
   sound.drive(r.speed*3.6,r.shiftTime?0:r.gas,r.slip,r.boosting,r.rpm)
   hud(r)
   if(r.done){
     display.render(false);playing=false;sound.park();sound.beep(true);resetKeys()
     if(r.online){
       $('#counter').innerHTML='<span class="waiting">FINISH<br>結果を集計中…</span>';online.finish(r.t)
     }else soloEnd(r)
     return
   }
   display.render(!!input.brake)
 }
 frame=requestAnimationFrame(loop)
}
function award(r,prize,win){
 P.races++;P.z+=prize;P.earn+=prize;P.xp+=win?350:180
 if(win)P.wins++
 if(r.online)P.network++
 const best=!P.records[r.course.id]||r.t<P.records[r.course.id]
 if(best)P.records[r.course.id]=r.t
 save();return best
}
function soloEnd(r){
 const c=r.course,best=award(r,r.prize,!c.bonus&&r.rank===1)
 $('#counter').textContent=''
 modal(c.bonus?'ボーナス完走':r.rank+' 位でゴール',`<p>${c.name}　／　${getCar().name}</p>
 <div class="line">タイム ${best?'<small class="gold">NEW BEST</small>':''}<b>${clock(r.t)}</b></div>
 ${c.bonus?'<div class="line">回収した Z<b>'+r.taken+' / '+r.coins.length+'</b></div>':''}
 <div class="line">報酬<b class="gold">+ ${num(r.prize)} Z</b></div>
 <div class="actions">${button('home','ホームへ')}${button('race','リトライ')}${button('further','次のコース','primary')}</div>`,false)
}
function onlineEnd(results){
 if(!active||!match)return
 playing=false;cancelAnimationFrame(frame);sound.park();resetKeys()
 $('#counter').textContent=''
 const me=results.findIndex(p=>p.id===match.self)
 const prize=!match.local&&results[me]?.time!=null?[7000,5000,3700,2600][me]:0
 if(prize){active.t=results[me].time;award(active,prize,me===0)}
 const rows=results.map(({id,time},i)=>`<div class="line"><b class="${i===me?'gold':''}">${i+1}　${safe(match.players.find(p=>p.id===id).name)}</b>${time==null?'未完走':clock(time)}</div>`).join('')
 modal('対戦結果',rows+`<div class="line">報酬<b class="gold">+ ${num(prize)} Z</b></div><div class="actions">${button('home','退出')}${match.self==='0'?button('rematch','部屋に戻る','primary'):'<p>ホストの操作を待っています。</p>'}</div>`,false)
}
// A driver may already be holding a pedal while the car model is loading.
function acceptingInput(){return !!active&&!pop.open&&(playing||!display)}
const controller=controllers({
 modal,say,racing:acceptingInput,
 back:()=>paused?pauseOptions():settings(),
 action(k,code){
   if(k==='resume')resume()
   else if(k==='pause')stopMenu()
   else if(k==='mode')changeMode()
   else if(k==='shiftUp'||k==='shiftDown')changeGear(k==='shiftUp'?1:-1)
   else if(code){keys[code]=k;turnPulse(k)}
 }
})
document.addEventListener('keydown',e=>{
 if(controller.key(e)){e.preventDefault();return}
 if(e.code==='Escape'&&controller.configuring){e.preventDefault();controller.close();return}
 if(e.code==='Escape'&&layer==='race'&&!pop.open){e.preventDefault();stopMenu();return}
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(!e.repeat&&sound.needsGesture)sound.start()
 if(!acceptingInput())return
 if(['KeyM','KeyQ','KeyE'].includes(e.code)){
   e.preventDefault()
   if(e.repeat)return
   if(e.code==='KeyM')changeMode()
   else changeGear(e.code==='KeyE'?1:-1)
 }else if(mapped[e.code]){
   e.preventDefault()
   if(e.repeat)return
   turnPulse(mapped[e.code])
   keys[e.code]=mapped[e.code]
 }
})
document.addEventListener('keyup',e=>{delete keys[e.code]})
document.addEventListener('pointerdown',e=>{
 if(sound.needsGesture&&!e.target.closest('[data-act=mute]')){sound.start();music()}
 const shift=e.target.closest('[data-shift]')
 if(shift){
   e.preventDefault()
   changeGear(+shift.dataset.shift)
   return
 }
 const b=e.target.closest('[data-drive]')
 if(!b||!acceptingInput()||e.button!==0)return
 e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.drive);turnPulse(b.dataset.drive);b.classList.add('pressed')
})
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
 if(ev==='pointerup'&&sound.needsGesture&&!e.target.closest?.('[data-act=mute]'))sound.start()
 const k=touches.get(e.pointerId)
 if(ev==='pointercancel'&&k in steerUntil)steerUntil[k]=0
 touches.delete(e.pointerId)
 if(k&&![...touches.values()].includes(k))track.querySelector('[data-drive="'+k+'"]')?.classList.remove('pressed')
})
window.addEventListener('blur',resetKeys)
window.addEventListener('resize',()=>{
 if(active&&display&&(paused||!playing||performance.now()<goAt))display.render()
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){resetKeys();if(playing&&!active.online)stopMenu();sound.suspend()}
 else if(sound.c){sound.start();music()}
})
pop.addEventListener('cancel',e=>{
 e.preventDefault()
 if(controller.configuring)controller.close()
 else if(paused)resume()
 else if(pop.querySelector('[data-act="close"]'))closePop()
 else if(!playing)home()
})
document.addEventListener('input',e=>{
 const k=e.target.dataset.set
 if(!k)return
 O[k]=k==='manual'?!!+e.target.value:+e.target.value
 if(k==='sensitivity'){
   $('#sense').textContent=O.sensitivity+'%'
   if(active)active.sensitivity=O.sensitivity/100
 }
 if(k==='manual'&&active){active.setManual(O.manual);renderDial(active)}
 if(['fx','music','bgm'].includes(k))O.mute=false
 sound.start();music();save()
})
document.addEventListener('change',e=>{if(e.target.id==='filter')vehicles('shop',0,+e.target.value)})
document.addEventListener('submit',async e=>{
 const form=e.target
 if(!['joinForm','nameForm','unlockForm'].includes(form.id))return
 e.preventDefault()
 if(form.id==='joinForm')return network(form.elements.code.value)
 if(form.id==='nameForm'){
    P.name=form.elements.displayName.value.trim().slice(0,12)||'DRIVER 01';save();home();return
 }
 const pass=form.elements.pass.value;form.elements.pass.value='';form.querySelector('button').disabled=true
 try{
   if(!window.crypto?.subtle)throw Error('HTTPS接続が必要です')
   const {unlock}=await import('./special.js?v=530')
   const secret=await unlock(pass,O.quality!==0)
   if(!form.isConnected)return
   localStorage.setItem(SPECIAL,secret);key=secret;P.garage[256]??=fresh();P.car=256;save()
   closePop();vehicles('garage');say('運営専用車をガレージに追加しました')
 }catch(e){
   if(!form.isConnected)return
   form.querySelector('button').disabled=false
   say(e.name==='OperationError'?'パスワードが違います':'認証に失敗しました。保存設定と通信をご確認ください。')
 }
})
document.addEventListener('click',async e=>{
 if(e.detail===0&&e.target.closest('[data-shift]'))return changeGear(+e.target.closest('[data-shift]').dataset.shift)
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const [op,v]=b.dataset.act.split(':'),n=+v
 if(sound.needsGesture&&op!=='mute'){sound.start();music()}
 if(op!=='mute')sound.click()
 switch(op){
 case 'home':attempt++;home();break
 case 'close':closePop();sync?.wake();break
 case 'profile':showProfile();break
 case 'settings':settings();break
 case 'padSettings':controller.open();break
 case 'padBack':controller.close();break
 case 'help':help();break
 case 'sync':sync?.open();break
 case 'transmission':changeMode();break
 case 'mute':O.mute=!O.mute;music();if(!O.mute){sound.start();music();sound.click()}save();break
 case 'music':O.bgm=(O.bgm+1)%8;O.mute=false;music();sound.start();save();break
 case 'screen':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('この端末では全画面表示を利用できません')}break
 case 'admin':if(!key)modal('運営認証',`<form id="unlockForm"><label>運営パスワード<input type="password" name="pass" required autocomplete="off" maxlength="160"></label><p>認証するとこの端末で専用車が使えます。入力画面は認証後に消えます。</p><div class="actions"><button class="primary">認証する</button></div></form>`);break
 case 'courses':openCourses();break
 case 'normal':openCourses(false,0);break
 case 'bonus':openCourses(true,0);break
 case 'next':case 'prev':{
   const dest=skip+(op==='next'?1:-1)
   if(layer==='courses')openCourses(bonus,dest)
   else vehicles(layer,0,filter,dest)
   break
 }
 case 'pick':P.course=n;save();home();say(courses[n].name+' を選択しました');break
 case 'records':records();break
 case 'shop':vehicles('shop',P.car===256?0:P.car);break
 case 'garage':vehicles('garage');break
 case 'showcase':openStudio();break
 case 'shot':
   if($('#photoScene')){
     display.choose(v)
     if(b.hasAttribute('aria-pressed'))$$('.photoTools [aria-pressed]').forEach(el=>el.setAttribute('aria-pressed',el===b))
   }
   break
 case 'inspect':inspect(n);break
 case 'paint':if(P.garage[selected]&&selected<256){build(selected).color=n;save();inspect(selected)}break
 case 'equip':if(P.garage[selected]){P.car=selected;save();home();say(getCar().name+' に乗り換えました')}break
 case 'buy':modal('購入の確認',`<p>${carAt(selected).name} を購入しますか？</p><div class="line">購入後の所持金<b>${num(P.z-carAt(selected).price)} Z</b></div><div class="actions">${button('close','キャンセル')}${button('purchase','購入して乗る','primary')}</div>`);break
 case 'purchase':{
   const c=cars[selected]
   if(c&&!P.garage[selected]&&P.z>=c.price){P.z-=c.price;P.garage[selected]=fresh();P.car=selected;save();vehicles('garage');say(c.name+' を購入しました')}
   break
 }
 case 'upgradeCar':if(P.garage[selected]){P.car=selected;save();tuning()}break
 case 'tuning':tuning();break
 case 'group':tuning(n);break
 case 'tune':if(tune(build(),n,P))refreshTune();break
 case 'bulk':confirmBulk();break
 case 'bulkYes':bulk(build(),P);refreshTune();break
 case 'ascend':if(ascend(build())){refreshTune();say('限界突破　☆'+build().star+'　性能を引き継ぎました')}break
 case 'race':startRace();break
 case 'further':P.course=P.course===127?0:P.course===191?128:P.course+1;save();startRace();break
 case 'pause':stopMenu();break
 case 'resume':resume();break
 case 'online':chooseNetwork();break
 case 'host':network('',+$('#hostCourse').value);break
 case 'go':online?.start();break
 case 'rematch':online?.lobby();break
 case 'copy':try{await navigator.clipboard.writeText(lobby.code);say('部屋コードをコピーしました')}catch{say('部屋コード　'+lobby.code)}break
 }
})
if(!document.fullscreenEnabled)$('#wide').hidden=true
import('./sync.js?v=501').then(({syncInit})=>{
 sync=syncInit({profile:P,modal,closePop,say,paintHome,canSync:()=>!menu.hidden&&!pop.open&&!online})
}).catch(e=>console.warn('同期機能を読み込めません',e))

