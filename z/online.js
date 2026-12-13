// PeerJS signalling is used only in Online. Data channels form a star with the
// host at the centre. Player ids are per-room seats, never WebRTC peer ids.
import {peerOptions,tabLink} from './peer-config.js'
import {courses} from './data.js'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const prefix = 'omojiz-r1-'
const randomId = n => Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>alphabet[b & 31]).join('')
const now = () => performance.now()
const inRange = (n,lo,hi) => Number.isFinite(n) && n>=lo && n<=hi
const validCourse = n => Number.isInteger(n) && inRange(n,0,127)
const validId = s => typeof s==='string' && /^[0-3]$/.test(s)
function driver(id,data) {
  if(!validId(id) || typeof data?.name!=='string' || !Number.isInteger(data.car) || !inRange(data.car,0,255)
    || !Number.isInteger(data.color) || !inRange(data.color,0,3))return null
  const name = [...data.name.slice(0,80).normalize('NFKC').replace(/[<>&"'`\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,'').trim()].slice(0,12).join('')
  return {id,name:name||'DRIVER',car:data.car,color:data.color}
}

export function connect({code='',me,course=0,onEvent}){
  const host=!code, room=host?randomId(6):String(code).trim().toUpperCase()
  const profile=driver('0',me)
  let peer, server, self=host?'0':null, phase='connecting', players=host?[profile]:[]
  let generation=0, startAt=0, cutoff=0, lastSend=-Infinity, done=false
  let bestRTT=Infinity, offset=0, lastHost=now(), lastSignal=0, signalLost=0
  const opening=now(), seats=new Map(), departed=new Set(), finishes=new Map(), pending=new Set()
  let timer,deadline,stopTabs
  const emit = event => {if(phase!=='closed')onEvent(event)}
  const notice = message => emit({type:'notice',message})
  function close(){
    if(phase==='closed')return
    phase='closed';clearInterval(timer);clearTimeout(deadline)
    try {peer?.destroy()} catch {}
    stopTabs?.();stopTabs=null;seats.clear();pending.clear()
  }
  function fail(message){
    if(phase==='closed')return
    const type=phase==='result'?'notice':'error'
    close();onEvent({type,message})
  }
  function send(c,msg){
    if(!c?.open)return
    // Skip stale pose updates on congested links; reliable control messages still go through.
    if(msg.k==='move' && (c.bufferSize>1 || c.dataChannel?.bufferedAmount>10000))return
    try { c.send(msg) } catch { c.close() }
  }
  function broadcast(msg,except){
    for(const [id,s] of seats)if(id!==except)send(s.c,msg)
  }
  function roster(type){
    const event={type,code:room,course,players:players.map(p=>({...p})),self,local:!!server?.local}
    if(type==='start')event.startAt=startAt
    emit(event)
  }
  function lobby(){
    if(!host||!['lobby','result'].includes(phase))return
    phase='lobby';players=players.filter(p=>p.id==='0'||seats.has(p.id))
    for(const [id,s] of seats)send(s.c,{k:'room',self:id,course,players})
    roster('lobby')
  }
  function reset(){
    phase='racing';lastSend=-Infinity;done=false;cutoff=0
    departed.clear();finishes.clear()
    for(const seat of seats.values()){seat.prev=0;seat.lastPose=-Infinity}
  }
  function start(){
    if(!host||!['lobby','result'].includes(phase))return false
    if(!seats.size){notice('参加者が来るまでお待ちください。');return false}
    if(phase==='result')lobby()
    generation++;startAt=now()+6000;reset()
    broadcast({k:'start',g:generation,at:startAt})
    roster('start')
    return true
  }
  function result(){
    if(phase!=='racing'||!host)return
    const results=players.map(({id})=>({id,time:finishes.get(id)??null}))
      .sort((a,b)=>(a.time??Infinity)-(b.time??Infinity))
    phase='result';clearTimeout(deadline)
    broadcast({k:'end',g:generation,results})
    emit({type:'result',results})
  }
  function checkEnd(){
    if(phase==='racing'&&players.every(p=>finishes.has(p.id)||departed.has(p.id)))result()
  }
  function score(id,time){
    if(!host||phase!=='racing'||finishes.has(id)||departed.has(id))return
    const elapsed=(now()-startAt)/1000, minimum=courses[course].length/180
    if(elapsed<minimum-.05||!inRange(time,0,3600))return
    // The host bounds the claimed time to the local receipt clock, allowing for network delay.
    const accepted=Math.max(minimum,Math.min(elapsed,Math.max(time,elapsed-.65)))
    finishes.set(id,Math.round(accepted*1000)/1000)
    if(!cutoff){
      cutoff=now()+25000
      deadline=setTimeout(result,25000)
    }
    const msg={k:'cross',g:generation,id}
    broadcast(msg)
    emit({type:'cross',id})
    checkEnd()
  }
  function finish(time){
    if(phase!=='racing'||done||!Number.isFinite(time)||now()<startAt)return
    done=true
    if(host)score('0',time)
    else send(server,{k:'finish',g:generation,time})
  }
  function validPose(m){
    return inRange(m.p,-32,courses[course].length+36)&&inRange(m.x,-5.2,5.2)&&inRange(m.v,0,180)
  }
  function update(pose){
    const t=now()
    if(phase!=='racing'||done||t<startAt||t-lastSend<54||!validPose(pose))return
    lastSend=t
    const {p,x,v}=pose,msg={k:'move',g:generation,p,x,v}
    if(host)broadcast({...msg,id:'0'})
    else send(server,msg)
  }
  function kick(id){
    const s=seats.get(id)
    if(!s||phase==='closed')return
    seats.delete(id);s.c.close()
    if(phase==='lobby')lobby()
    else if(phase==='racing'){
      departed.add(id)
      if(!finishes.has(id)){
        broadcast({k:'left',id,g:generation})
        emit({type:'left',id})
      }
      checkEnd()
    }
  }
  function reject(c,message){
    send(c,{k:'reject',message})
    setTimeout(()=>c.close(),400)
  }
  function accept(c){
    if(!host||pending.size>6){c.close();return}
    pending.add(c)
    let id
    const timeout=setTimeout(()=>{if(!id){pending.delete(c);c.close()}},12500)
    function lost(){
      clearTimeout(timeout);pending.delete(c)
      if(id&&seats.get(id)?.c===c)kick(id)
    }
    c.on('close',lost);c.on('error',lost)
    c.on('data',m=>{
      if(!m||phase==='closed'||typeof m!=='object')return
      const t=now()
      if(!id){
        if(m.k!=='join'||!pending.delete(c))return
        if(phase!=='lobby')return reject(c,'この部屋はレース中です。')
        const slot=['1','2','3'].find(i=>!seats.has(i))
        if(!slot)return reject(c,'この部屋は満員です。')
        const p=driver(slot,m.me)
        if(!p)return reject(c,'車両を選び直してください。')
        id=slot;clearTimeout(timeout)
        seats.set(id,{c,seen:t,prev:0,lastPose:-Infinity})
        players=[...players,p]
        send(c,{k:'sync',sent:m.sent,at:t});lobby();return
      }
      const s=seats.get(id)
      if(!s||s.c!==c)return
      s.seen=t
      if(m.k==='ping'&&Number.isFinite(m.sent)){send(c,{k:'sync',sent:m.sent,at:t});return}
      if(phase!=='racing'||m.g!==generation||finishes.has(id))return
      if(m.k==='finish'){score(id,m.time);return}
      if(m.k!=='move'||t<startAt-100||t-s.lastPose<26||!validPose(m))return
      if(m.p>s.prev+Math.max(36,(t-s.lastPose)*.19)||m.p<s.prev-32||m.p>(t-startAt)*.18+36)return
      s.prev=m.p;s.lastPose=t
      const {p,x,v}=m
      broadcast({k:'move',g:generation,id,p,x,v},id)
      emit({type:'state',id,p,x,v})
    })
  }
  function receive(m){
    if(!m||phase==='closed'||typeof m!=='object')return
    lastHost=now()
    if(m.k==='reject'&&phase==='connecting')return fail(['この部屋はレース中です。','この部屋は満員です。','車両を選び直してください。'].includes(m.message)?m.message:'参加できませんでした。')
    if(m.k==='sync'&&Number.isFinite(m.sent)&&Number.isFinite(m.at)){
      const rtt=lastHost-m.sent
      if(inRange(rtt,0,10000)&&rtt<bestRTT){offset=m.at-(lastHost+m.sent)/2;bestRTT=rtt}
      return
    }
    if(m.k==='room'&&phase!=='racing'){
      if(!validCourse(m.course)||!Array.isArray(m.players)||!inRange(m.players.length,2,4))return
      const list=m.players.map(p=>driver(p?.id,p))
      if(list.some(p=>!p)||list[0].id!=='0'||!list.some(p=>p.id===m.self&&p.id!=='0')||new Set(list.map(p=>p.id)).size!==list.length)return
      phase='lobby';self=m.self;players=list;course=m.course;roster('lobby');return
    }
    if(m.k==='start'&&phase==='lobby'&&Number.isInteger(m.g)&&m.g>generation&&Number.isFinite(m.at)){
      const go=m.at-offset
      if(!inRange(go,lastHost-5000,lastHost+12000))return fail('スタート時刻を同期できませんでした。再参加してください。')
      generation=m.g;startAt=go;reset();roster('start');return
    }
    if(phase!=='racing'||m.g!==generation)return
    if(m.k==='end'){
      if(!Array.isArray(m.results)||m.results.length!==players.length)return
      const results=m.results.map(r=>({id:r?.id,time:r?.time}))
      if(!players.every(p=>results.some(r=>r.id===p.id&&(r.time===null||inRange(r.time,0,3600)))))return
      phase='result';emit({type:'result',results});return
    }
    const id=m.id
    if(!players.some(p=>p.id===id))return
    if(m.k==='cross'){emit({type:'cross',id});return}
    if(id===self)return
    if(m.k==='left'){departed.add(id);emit({type:'left',id});return}
    if(m.k==='move'&&!departed.has(id)&&validPose(m))emit({type:'state',id,p:m.p,x:m.x,v:m.v})
  }
  function poll(){
    const t=now()
    if(phase==='connecting'&&t-opening>26000)return fail('接続がタイムアウトしました。コードと回線をご確認ください。')
    if(signalLost&&t-signalLost>15000&&phase==='lobby')return fail('部屋の接続を維持できませんでした。作り直してください。')
    if(phase==='racing'&&t-startAt>600000)return host?result():fail('制限時間を過ぎました。')
    if(host){
      for(const [id,s] of seats)if(t-s.seen>16000)kick(id)
    }else if(server?.open){
      if(t-lastHost>16000)return fail('ホストからの応答がありません。')
      if(t-lastSignal>=(bestRTT===Infinity||phase==='lobby'?600:2000)){
        lastSignal=t;send(server,{k:'ping',sent:t})
      }
    }
  }
  function attachGuest(conn){
    if(server||phase!=='connecting'){conn.close();return}
    server=conn
    const join=()=>{lastHost=now();send(server,{k:'join',me:profile,sent:lastHost})}
    server.on('data',receive)
    server.on('close',()=>fail('ホストとの接続が切れました。'))
    server.on('error',()=>fail('部屋に参加できませんでした。回線を確認してください。'))
    if(server.open)join()
    else server.on('open',join)
  }
  queueMicrotask(async()=>{
    if(phase==='closed')return
    if(!/^[A-HJ-NP-Z2-9]{6}$/.test(room))return fail('6文字の部屋コードを入力してください。')
    if(!profile)return fail('オンラインでは通常車両を選択してください。')
    if(host&&!validCourse(course))return fail('通常コースを選んでください。')
    if(!window.RTCPeerConnection)return fail('このブラウザではオンライン対戦を利用できません。')
    timer=setInterval(poll,500)
    try{
      if(!host){
        try{stopTabs=tabLink(room,false,attachGuest)}catch{}
        if(stopTabs){
          await new Promise(resolve=>setTimeout(resolve,320))
          if(phase!=='connecting'||server)return
          stopTabs();stopTabs=null
        }
      }
      peer=new window.Peer(prefix+(host?room:'player-'+randomId(14)),peerOptions())
      peer.on('error',e=>{
        if(phase==='closed')return
        if(e.type==='unavailable-id')return fail('部屋コードが重複しました。もう一度お試しください。')
        if(e.type==='peer-unavailable'&&!host)return fail('部屋が見つかりません。コードを確認してください。')
        if(phase==='connecting')return fail('通信に失敗しました。接続を確認して再試行してください。')
        if(e.type==='network'||host)return
        if(!server?.open)fail('ホストとの接続が切れました。')
      })
      peer.on('connection',accept)
      peer.on('disconnected',()=>{
        if(phase==='closed')return
        if(!signalLost)signalLost=now()
        setTimeout(()=>{if(phase!=='closed'&&!peer.destroyed&&peer.disconnected){try{peer.reconnect()}catch{}}},1800)
      })
      peer.on('open',()=>{
        signalLost=0
        if(phase!=='connecting')return
        if(host){
          phase='lobby'
          try{stopTabs=tabLink(room,true,accept)}catch{}
          lobby();return
        }
        attachGuest(peer.connect(prefix+room,{reliable:true,serialization:'json'}))
      })
    }catch{fail('オンライン機能を開始できませんでした。')}
  })
  return {start,update,finish,close,lobby}
}
