import './peer.min.js'

// Keep PeerJS's STUN and UDP routes. Also try TCP on its TURN endpoints
// for networks where outgoing UDP isn't available.
export function peerOptions(){
  const base=window.peerjs?.util?.defaultConfig
  if(!base?.iceServers)return {secure:true,debug:0}
  const iceServers=base.iceServers.map(server=>{
    const urls=[server.urls].flat()
    const tcp=urls.filter(u=>/^turn:/.test(u)&&!u.includes('?')).map(u=>u+'?transport=tcp')
    return {...server,urls:urls.concat(tcp)}
  })
  return {secure:true,debug:0,config:{...base,iceServers}}
}

// An optional short path for a second tab in the same browser. Never used by
// device sync. A different browser or device still joins via the public room.
export function tabLink(room,host,onLink){
  if(typeof BroadcastChannel==='undefined')return
  const name='omojiz-tabs-'+room
  const bus=new BroadcastChannel(name),links=new Map()
  function channel(id){
    const handlers={}
    const c={
      open:true,local:true,
      on(type,fn){handlers[type]=fn},
      send(data){if(c.open)bus.postMessage({id,host,data})},
      close(notify=true){
        if(!c.open)return
        c.open=false;links.delete(id)
        if(notify)bus.postMessage({id,host,end:true})
        handlers.close?.()
      },
      receive(msg){if(c.open)handlers.data?.(msg)}
    }
    links.set(id,c)
    return c
  }
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
  bus.onmessage=({data:m})=>{
    if(!m||m.host===host||typeof m.id!=='string'||!host&&m.id!==id)return
    if(host&&m.hello&&links.size<8&&!links.has(m.id)){
      onLink(channel(m.id));bus.postMessage({id:m.id,host,ack:true});return
    }
    if(!host&&m.ack&&!links.size){onLink(channel(id));return}
    const c=links.get(m.id)
    if(m.end)c?.close(false)
    else if(m.data)c?.receive(m.data)
  }
  if(!host)bus.postMessage({id,host,hello:true})
  return ()=>{for(const c of links.values())c.close();bus.close()}
}
