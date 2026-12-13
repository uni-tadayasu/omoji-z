// Device-local saves. A two-component version vector distinguishes a later
// version from edits made independently while both devices were offline.
const KEY='omoji.z.v5', LINK='omoji.z.sync.1', PREFIX='omojiz-save1-'
const enc=new TextEncoder(), dec=new TextDecoder()
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)))
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
function check(valid){if(!valid)throw Error('invalid save')}
function bytes(s,n){
  check(typeof s==='string'&&s.length===n*2&&/^[0-9a-f]+$/.test(s))
  return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))
}
function int(n,max=1e13){check(Number.isSafeInteger(n)&&n>=0&&n<=max);return n}
function vector(v){check(Array.isArray(v)&&v.length===2);return [int(v[0]),int(v[1])]}
function clean(p){
  check(obj(p)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=24&&obj(p.garage)&&obj(p.records))
  const name=[...p.name.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,12).join('')
  const garage={},records={}
  for(const [k,t] of Object.entries(p.garage)){
    if(k==='256')continue
    check(String(int(+k,255))===k&&obj(t)&&Array.isArray(t.lv)&&t.lv.length===32)
    garage[k]={star:int(t.star,5),lv:t.lv.map(n=>int(n,16)),color:int(t.color,3)}
  }
  for(const [k,t] of Object.entries(p.records)){
    check(String(int(+k,191))===k&&Number.isFinite(t)&&t>0&&t<=1e9)
    records[k]=t
  }
  const car=p.car===256?0:int(p.car,255)
  check(name&&garage[0]&&garage[car])
  return {name,z:int(p.z),xp:int(p.xp),car,course:int(p.course,191),garage,records,
    races:int(p.races),wins:int(p.wins),earn:int(p.earn),network:int(p.network)}
}
const button=(id,text,style='ghost')=>'<button type="button" id="sz-'+id+'" class="'+style+'">'+text+'</button>'
const fmt=n=>n.toLocaleString('ja-JP')
const $=id=>document.querySelector('#pop #sz-'+id)
function summary(p){
  const count=Object.values(p.garage).reduce((n,t)=>n+t.lv.reduce((a,b)=>a+b,0)+Math.min(t.star,4)*512,0)
  return 'Lv. '+(1+Math.floor(p.xp/1000))+'　'+fmt(p.z)+' Z　'+Object.keys(p.garage).length+'台<br>完走 '+fmt(p.races)+'回　強化 '+fmt(count)+'回　コース '+(p.course+1)
}
export function syncInit({profile,modal,closePop,say,paintHome,canSync}){
  const pop=document.querySelector('#pop')
  let link,run,retry,pending,snooze=false,status='接続待ち',last=''
  try{
    const prev=JSON.parse(localStorage.getItem(LINK))
    if(prev&&typeof prev.host==='boolean'){
      bytes(prev.secret,32);bytes(prev.room,16);vector(prev.v)
      link=prev;last=prev.last
    }
  }catch{}
  function show(title,body,view='menu'){
    modal(title,'<section id="sz-view" data-scene="'+view+'">'+body+'</section>')
  }
  const scene=()=>pop.open&&$('view')?.dataset.scene
  function state(s){
    status=s
    if($('status'))$('status').textContent=s
  }
  function store(){
    try{localStorage.setItem(LINK,JSON.stringify({...link,last}));return true}
    catch{say('連携情報を保存できません。ブラウザの保存設定を確認してください。');return false}
  }
  function apply(data){
    // Keep device-only options and any local operator entitlement in place.
    const next={...data,garage:{...data.garage}}
    if(profile.garage[256])next.garage[256]=profile.garage[256]
    try{localStorage.setItem(KEY,JSON.stringify({...profile,...next}))}
    catch{say('空き容量が足りないため保存できませんでした。');return false}
    Object.assign(profile,next);last=JSON.stringify(data);paintHome()
    return true
  }
  function changed(){
    if(!link)return
    let json
    try{json=JSON.stringify(clean(profile))}catch{state('セーブデータをご確認ください');return}
    if(json===last)return
    last=json;link.v[link.host?0:1]++;snooze=false
    store();publish()
  }
  function publish(){
    if(link&&run?.ready)run.send({k:'save',v:link.v,p:JSON.parse(last)})
  }
  function exportSave(){
    try{
      const json=JSON.stringify({format:'omoji-z/5',data:clean(profile)})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
      a.download='omoji-z-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
    }catch{say('セーブをファイルに保存できませんでした。')}
  }
  function compare(data,importing,commit){
    show(importing?'セーブを読み込む':'同期するデータを選択',
      '<p>'+(importing?'読み込むと、この端末の進行状況を置き換えます。'+(link?'連携先にも変更が反映されます。':''):'両方の端末に別々の進行状況があります。選んだデータで両方の端末を更新します。')+'</p>'+
      '<h3>この端末　<span id="sz-first"></span></h3><p>'+summary(clean(profile))+'</p>'+
      '<h3>'+(importing?'ファイル':'連携先')+'　<span id="sz-second"></span></h3><p>'+summary(data)+'</p>'+
      '<div class="actions">'+button('local',importing?'キャンセル':'この端末を使う')+button('remote',importing?'読み込む':'連携先を使う','primary')+'</div>'+
      '<div class="actions">'+button('export','現在のセーブを保存')+'</div>',importing?'import':'resolve')
    $('first').textContent=profile.name;$('second').textContent=data.name
    $('local').onclick=()=>commit(false);$('remote').onclick=()=>commit(true);$('export').onclick=exportSave
  }
  async function importSave(file){
    if(!file)return
    const view=$('view')
    try{
      check(file.size<=120000)
      const data=JSON.parse(await file.text())
      check(data?.format==='omoji-z/5')
      const valid=clean(data.data)
      if(view!==$('view')||!pop.open)return
      compare(valid,true,yes=>{
        if(!yes)return open()
        const prior=last
        if(!apply(valid))return
        // Force comparison with the prior linked version.
        if(link){last=prior;changed()}
        closePop();say('セーブを読み込みました。')
      })
    }catch{say('尾文字Zの有効なセーブファイルを選んでください。')}
  }
  function reconcile(){
    if(!link||!pending||(!canSync()&&!['menu','resolve'].includes(scene())))return
    changed()
    const m=pending,v=link.v,w=m.v
    const mine=v.some((n,i)=>n>w[i]),other=w.some((n,i)=>n>v[i])
    const merged=v.map((n,i)=>Math.max(n,w[i]))
    if(last===JSON.stringify(m.p)){
      pending=null;link.v=merged
      if(mine||other){store();if(mine)publish()}
      state('同期済み');if(scene()==='resolve')closePop()
      return
    }
    if(mine&&!other){pending=null;publish();return}
    if(other&&!mine){
      if(!apply(m.p))return
      pending=null;link.v=merged;store();publish();state('同期済み')
      if(scene()==='resolve')closePop()
      say('連携先のセーブを反映しました。');return
    }
    if(!link.host){state('コードを発行した端末でデータを選択してください');return}
    state('同期するデータの選択が必要です')
    if(snooze&&scene()!=='menu')return
    snooze=true
    compare(m.p,false,useRemote=>{
      if(pending!==m||!link||link.v!==v){snooze=false;reconcile();return}
      if(useRemote&&!apply(m.p))return
      pending=null;link.v=[merged[0]+1,merged[1]]
      store();publish();closePop();say('同期するデータを決定しました。')
    })
  }
  function stop(){
    clearTimeout(retry)
    const old=run;run=null
    if(!old)return
    clearInterval(old.timer)
    try{old.peer?.destroy()}catch{}
  }
  function unlink(remote=false){
    try{localStorage.removeItem(LINK)}catch{say('解除に失敗しました。');return}
    if(!remote&&run?.ready)run.send({k:'unlink'})
    link=null;pending=null;last=''
    const old=run;setTimeout(()=>{if(run===old)stop()},500)
    if(scene())closePop()
    say('この端末の連携を解除しました。')
  }
  function open(){
    if(!link)stop()
    const info=link?'<p>連携中です。両方の端末でゲームを開くと自動で同期します。セーブは端末に保存されます。</p><div class="line"><b id="sz-status" role="status"></b></div>'+
      '<div class="actions">'+button('again','今すぐ同期','primary')+button('unlink','連携解除')+'</div>':
      '<p>自分の端末を2台まで連携できます。片方でコードを発行し、もう片方に入力してください。連携後は両方でゲームを開いたときに同期します。</p>'+
      '<div class="actions">'+button('create','コードを発行','primary')+button('join','コードを入力')+'</div>'
    show('端末間の同期',info+'<h3>ファイルで引き継ぐ</h3><p>通信できないときは、保存したJSONファイルを別の端末で読み込めます。運営車両・認証情報・端末設定は対象外です。</p>'+
      '<div class="actions">'+button('export','保存する')+button('import','読み込む')+'</div><input id="sz-file" type="file" accept=".json,application/json" hidden>')
    $('export').onclick=exportSave
    $('import').onclick=()=>$('file').click()
    $('file').onchange=e=>{importSave(e.target.files[0]);e.target.value=''}
    if(link){
      state(status)
      $('again').onclick=()=>{snooze=false;if(run?.ready)publish();else connect();reconcile()}
      $('unlink').onclick=()=>{
        show('連携を解除','<p>進行状況は残ります。相手端末がオフラインの場合は、そちらでも連携を解除してください。</p><div class="actions">'+button('back','戻る')+button('yes','解除する','danger')+'</div>','unlink')
        $('back').onclick=open;$('yes').onclick=()=>unlink()
      }
      if(pending){snooze=false;reconcile()}
    }else{
      $('create').onclick=()=>connect('')
      $('join').onclick=()=>{
        show('コードを入力','<form id="sz-form"><label>連携元に表示された8文字<input id="sz-code" autocomplete="off" autocapitalize="characters" type="text" maxlength="9" required></label><div class="actions">'+button('back','戻る')+'<button class="primary">接続する</button></div></form>','input')
        $('back').onclick=open;$('code').focus()
        $('form').onsubmit=e=>{
          e.preventDefault()
          const room=$('code').value.toUpperCase().replace(/[- ]/g,'')
          if(!/^[A-HJ-NP-Z2-9]{8}$/.test(room))return say('8文字のコードを確認してください。')
          connect(room)
        }
      }
    }
  }

  // The invitation code is only a rendezvous address. Both devices derive a
  // secret locally and compare its short fingerprint before the host accepts.
  // A fresh nonce pair binds encrypted messages to this particular connection.
  async function connect(code){
    stop()
    const pairing=code!==undefined,host=pairing?!code:link?.host
    if(!pairing&&!link)return
    const s=run={pairing,ready:false},active=()=>run===s
    const began=Date.now()
    let room,token,invite,channel,local,remote,key,received=began,ping=0,sent=0,read=0
    let inbound=Promise.resolve(),outbound=Promise.resolve(),chunks='',connected=0
    function fail(message='通信に失敗しました。回線とコードを確認してください。'){
      if(!active())return
      stop()
      if(!link){
        if(scene()==='pair'){open();say(message)}
      }else{
        state('相手の端末を待っています')
        retry=setTimeout(()=>{if(link&&!document.hidden)connect()},14000)
      }
    }
    function pairScreen(body){
      show('端末を連携',body+'<div class="actions">'+button('back','中止')+'</div>','pair')
      $('back').onclick=open
    }
    function ready(){
      s.ready=true;state('同期を確認中…');changed();publish()
    }
    function register(){
      link={host,room:invite.room,secret:invite.secret,v:host?[1,0]:[0,1]}
      last=JSON.stringify(clean(profile))
      if(!store()){link=null;return fail('保存設定を確認してください。')}
      s.pairing=false;state('連携しました')
      if(scene()==='pair')closePop()
      say('端末を連携しました。')
    }
    const aad=(sender,recipient,i)=>enc.encode(sender+':'+recipient+':'+i)
    s.send=message=>{
      const payload=enc.encode(JSON.stringify(message))
      outbound=outbound.then(async()=>{
        if(!active())return
        const i=++sent,iv=crypto.getRandomValues(new Uint8Array(12))
        const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(local,remote,i)},key,payload)
        if(!active()||!channel.open)return
        // PeerJS JSON rejects frames over 16 KiB. A full garage can exceed it.
        const data=hex(new Uint8Array(body))
        for(let offset=0;offset<data.length;offset+=12000){
          channel.send({i,iv:hex(iv),offset,body:data.slice(offset,offset+12000),more:offset+12000<data.length})
        }
      }).catch(()=>fail())
    }
    async function receive(m){
      if(!active())return
      check(obj(m))
      if(!remote){
        bytes(m.nonce,16);remote=m.nonce
        if(pairing){
          const algo={name:'ECDH',namedCurve:'P-256'}
          const pub=await crypto.subtle.importKey('raw',bytes(m.pub,65),algo,false,[])
          const shared=await crypto.subtle.deriveBits({name:'ECDH',public:pub},token.privateKey,256)
          const digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-512',shared)))
          invite={secret:digest.slice(0,64),room:digest.slice(64,96),pin:digest.slice(96,102).toUpperCase()}
        }
        key=await crypto.subtle.importKey('raw',bytes(invite.secret,32),'AES-GCM',false,['encrypt','decrypt'])
        if(!active())return
        if(!pairing){ready();return}
        check(scene()==='pair')
        pairScreen('<p>双方の画面で、次の確認番号が一致することを確認してください。</p><h2 style="color:var(--z);letter-spacing:.18em">'+invite.pin+'</h2>'+
          (host?'<p>自分の端末で番号が一致した場合だけ承認してください。</p><div class="actions">'+button('accept','一致したので承認','primary')+'</div>':'<p>コードを発行した端末で承認してください。</p>'))
        if(host)$('accept').onclick=()=>{
          if(!active())return
          s.approved=true;s.send({k:'accept'});pairScreen('<p>承認しました。接続しています…</p>')
        }
        return
      }
      check(m.i===read+1&&typeof m.body==='string'&&m.body.length<=12000&&m.offset===chunks.length)
      chunks+=m.body;check(chunks.length<=240000)
      if(m.more)return
      const body=bytes(chunks,chunks.length/2);chunks=''
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(m.iv,12),additionalData:aad(remote,local,++read)},key,body)
      if(!active())return
      const msg=JSON.parse(dec.decode(plain))
      received=Date.now()
      if(s.pairing){
        check(scene()==='pair')
        if(host)check(s.approved&&msg.k==='accepted')
        else check(msg.k==='accept')
        register()
        if(!active())return
        if(!host)s.send({k:'accepted'})
        ready();return
      }
      if(!link||!s.ready)return
      if(msg.k==='unlink'){stop();unlink(true);return}
      if(msg.k==='ping')return
      check(msg.k==='save')
      pending={p:clean(msg.p),v:vector(msg.v)}
      reconcile()
    }
    function attach(conn){
      if(!active()||channel||conn.serialization!=='json'){conn.close();return}
      channel=conn;received=connected=Date.now()
      conn.on('open',async()=>{
        try{
          const pub=pairing?hex(new Uint8Array(await crypto.subtle.exportKey('raw',token.publicKey))):undefined
          if(active())conn.send({nonce:local,pub})
        }catch{fail()}
      })
      conn.on('data',data=>{inbound=inbound.then(()=>receive(data)).catch(()=>fail())})
      conn.on('error',()=>fail());conn.on('close',()=>fail('接続が終了しました。'))
    }
    if(pairing)pairScreen('<p>接続を準備しています…</p>')
    else state('接続中…')
    try{
      if(!window.RTCPeerConnection||!globalThis.crypto?.subtle)return fail('安全な接続を利用できません。ファイルで引き継いでください。')
      local=random(16)
      if(pairing){
        room=code||Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
        token=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits'])
      }else{invite=link;room=link.room}
      const {peerOptions}=await import('./peer-config.js')
      if(!active())return
      const peer=s.peer=new window.Peer(PREFIX+(host?room:'client-'+random(14)),peerOptions())
      peer.on('connection',c=>{if(host)attach(c);else c.close()})
      peer.on('open',()=>{
        if(!active())return
        if(pairing&&host)pairScreen('<p>もう一方の端末で「コードを入力」を選択してください。</p><h2 style="color:var(--z);letter-spacing:.14em;user-select:text">'+room.slice(0,4)+' '+room.slice(4)+'</h2><p>有効時間は3分です。コードを第三者に伝えないでください。</p>')
        if(!host)attach(peer.connect(PREFIX+room,{reliable:true,serialization:'json'}))
      })
      peer.on('error',()=>fail())
      peer.on('disconnected',()=>{if(!s.ready)fail()})
      s.timer=setInterval(()=>{
        const now=Date.now()
        if(!active())return
        if(s.pairing){
          if(scene()!=='pair')return stop()
          if(now-began>180000)return fail('コードが失効しました。再発行してください。')
        }else if(!s.ready){
          if((!host||channel)&&now-(connected||began)>25000)fail()
        }else if(now-received>52000)fail()
        else if(now-ping>12000){ping=now;s.send({k:'ping'})}
      },1200)
    }catch{fail()}
  }
  function wake(){
    if(!link)return
    changed()
    if(!run&&!document.hidden)connect()
    reconcile()
  }
  pop.addEventListener('close',()=>{
    if(pop.open)return
    if(run?.pairing)stop()
    else if(pending)reconcile()
  })
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
  window.addEventListener('pagehide',stop)
  window.addEventListener('pageshow',wake)
  window.addEventListener('online',wake)
  wake()
  return {open,changed,wake}
}
