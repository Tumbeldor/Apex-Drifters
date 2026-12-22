'use strict';
const now=()=>performance.now();
const sameServer=()=>location.protocol.replace('http','ws')+'//'+location.host+'/ws';
const configured=window.APEX_SERVER==='same-origin'?sameServer():window.APEX_SERVER;
const peerId=code=>'apexdrifters-v1-'+code;
const peerOptions=()=>({debug:0,...(window.APEX_PEER||{})});
class Network{
  constructor({url,code,profiles,event}){
    this.url=url;this.code=code;this.profiles=profiles;this.event=event;
    this.p2p=code?code.startsWith('P'):!url;
    this.hosting=this.p2p&&!code;
    this.alive=true;this.retry=0;this.generation=0;this.offset=0;this.rtt=null;
    this.heartbeat=setInterval(()=>this.watch(),1000);
  }
  open(){
    if(!this.alive)return;
    const generation=++this.generation;
    const active=()=>this.alive&&generation===this.generation;
    const fail=reason=>{if(active())this.retryLater(reason)};
    this.openedAt=now();this.last=now();this.connected=false;
    const accept=send=>{
      if(!active())return;
      this.channel=send;
      this.send({type:'hello',key:this.key,version:Protocol.VERSION,code:this.code,players:this.profiles});
      this.ping();
    };
    const receive=m=>{if(active()&&m&&typeof m.type==='string')this.onMessage(m)};
    if(!this.p2p){
      if(!this.url)return this.error('Diese Lobby benötigt einen Spielserver. Trage die Serveradresse in den Einstellungen ein.');
      try{
        const s=this.socket=new WebSocket(this.url);
        s.onopen=()=>accept(m=>{if(s.readyState===1&&s.bufferedAmount<65536)s.send(JSON.stringify(m))});
        s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}receive(m)};
        s.onerror=()=>fail('Spielserver nicht erreichbar.');
        s.onclose=()=>fail('Verbindung zum Spielserver verloren.');
      }catch{this.error('Ungültige Serveradresse.')}
      return;
    }
    const hostCode=this.hosting?'P'+Protocol.random(7):this.code;
    let peer;
    try{peer=this.peer=new Peer(this.hosting?peerId(hostCode):peerId(Protocol.random(24)),peerOptions())}
    catch{return this.error('WebRTC ist in diesem Browser nicht verfügbar.')}
    peer.on('error',e=>{
      if(!active())return;
      if(this.hosting&&this.connected){
        if(e.type==='unavailable-id')this.error('Der Lobby-Code ist nicht mehr verfügbar.');
        return;
      }
      if(e.type==='peer-unavailable')fail('Lobby nicht gefunden oder Gastgeber offline.');
      else if(!this.connected)fail('Direktverbindung fehlgeschlagen. Prüfe Internet und Firewall.');
    });
    peer.on('disconnected',()=>{
      if(active()&&!this.connected)fail('Signalisierungsdienst nicht erreichbar.');
    });
    if(this.hosting){
      const referee=this.referee=new Protocol.Referee(now,hostCode);
      peer.on('connection',conn=>{
        if(!active()||!this.connected||referee.links.size>=10||conn.serialization!=='json')return conn.close();
        const link=referee.connect(m=>{if(conn.open)conn.send(m)},()=>conn.close());
        conn.on('data',msg=>{
          if(!msg||JSON.stringify(msg).length>4096||msg.type==='hello'&&msg.code!==hostCode)return link.disconnect();
          link.receive(msg);
        });
        conn.on('close',link.disconnect);conn.on('error',link.disconnect);
      });
      peer.on('open',()=>{
        if(!active()||this.connected)return;
        // A loopback seat uses exactly the same protocol as a remote seat.
        const l=referee.connect(m=>{const copy=structuredClone(m);queueMicrotask(()=>receive(copy))},()=>fail('Gastgeber getrennt.'));
        accept(m=>l.receive(structuredClone(m)));
        this.pump=setInterval(()=>referee.pump(),8);
      });
    }else{
      peer.on('open',()=>{
        if(!active()||this.conn)return;
        const c=this.conn=peer.connect(peerId(this.code),{reliable:true,serialization:'json'});
        if(!c)return fail('Keine Direktverbindung möglich.');
        c.on('open',()=>accept(m=>{if(c.open)c.send(m)}));
        c.on('data',receive);c.on('error',()=>fail('WebRTC-Fehler.'));
        c.on('close',()=>fail('Verbindung zum Gastgeber verloren.'));
      });
    }
  }
  onMessage(m){
    this.last=now();
    if(m.type==='error'){
      if(!this.connected)return this.error(m.message);
      return this.event('notice',m.message);
    }
    if(m.type==='welcome'){
      this.key=m.key;this.code=m.code;this.connected=true;this.retry=0;this.since=0;
      this.offset=m.at-now();this.best=Infinity;this.event('connected',m);
    }
    if(m.type==='pong'){
      const rtt=now()-m.t,offset=m.at+rtt/2-now();
      this.rtt=Math.round(rtt);
      if(rtt<this.best+8||Math.abs(this.offset-offset)>200){
        this.offset=this.best===Infinity?offset:.8*this.offset+.2*offset;this.best=Math.min(this.best,rtt);
      }
      this.best+=.6;this.event('ping',this.rtt);
    }else if(m.type==='state'||m.type==='lobby')this.event(m.type,m);
  }
  ping(){this.send({type:'ping',t:now(),rtt:this.rtt})}
  watch(){
    if(!this.alive||this.timer)return;
    if(this.connected){
      if(this.hosting&&this.peer?.disconnected&&!this.peer.destroyed){
        try{this.peer.reconnect()}catch{}
      }
      if(now()-this.last>4800){this.retryLater('Zeitüberschreitung.');return}
      this.ping();
    }else if(now()-this.openedAt>(this.key?5800:15000))this.retryLater('Verbindung fehlgeschlagen. Prüfe Code und Netzwerk.');
  }
  send(data){if(this.channel)try{this.channel(data)}catch{this.retryLater('Senden fehlgeschlagen.')}}
  retryLater(reason){
    this.clearTransport();
    if(!this.key||this.hosting)return this.error(reason);
    if(!this.since)this.since=now();
    if(now()-this.since>29500)return this.error('Wiederverbindung fehlgeschlagen.');
    this.event('retry',++this.retry);
    this.timer=setTimeout(()=>{this.timer=null;this.open()},Math.min(2400,300*1.6**this.retry));
  }
  error(reason){this.stop();this.event('error',reason)}
  clearTransport(){
    this.generation++;this.connected=false;this.channel=null;
    clearTimeout(this.timer);clearInterval(this.pump);
    this.conn?.close();this.socket?.close();this.peer?.destroy();
    this.conn=this.socket=this.peer=null;
  }
  stop(leave=false){
    if(leave&&this.connected)this.send({type:'leave'});
    this.alive=false;clearInterval(this.heartbeat);this.clearTransport();
  }
  clock(){return now()+this.offset}
}

// Render local seats ahead by the estimated outbound delay. Replay only inputs
// newer than the referee's ACK. Remote seats run on a buffered snapshot timeline.
class Prediction{
  constructor(net,ids,seq=0){
    this.net=net;this.ids=ids;this.seq=seq;this.pending=[];this.frames=[];this.lastMasks='';this.lastSent=-Infinity;
  }
  push(s){
    if(this.latest&&s.race.tick<this.latest.race.tick)return;
    this.latest=s;this.pending=this.pending.filter(m=>m.seq>s.ack);
    if(this.frames.at(-1)?.tick===s.race.tick)this.frames.pop();
    this.frames.push(s.race);
    if(this.frames.length>16)this.frames.shift();
  }
  frame(masks){
    const s=this.latest;if(!s)return null;
    const elapsed=(this.net.clock()-s.start)*Game.HZ/1000;
    const lead=Game.clamp(Math.ceil((this.net.rtt||0)*Game.HZ/2000)+1,1,11);
    const tick=Math.max(1,Math.floor(elapsed)+lead),key=masks.join(',');
    if(this.net.connected&&s.phase==='race'&&elapsed>=-lead&&
       (key!==this.lastMasks||tick-this.lastSent>=5)){
      const packet={type:'input',serial:s.serial,tick,seq:++this.seq,masks};
      this.pending.push(packet);if(this.pending.length>100)this.pending.shift();
      this.net.send(packet);this.lastSent=tick;this.lastMasks=key;
    }
    if(elapsed<0||s.phase==='results')return s.race;
    const result=structuredClone(s.race),inputs=Object.fromEntries(result.cars.map(c=>[c.id,c.mask]));
    let i=0;
    while(result.tick<Math.min(tick,s.race.tick+24)){
      while(i<this.pending.length&&this.pending[i].tick<=result.tick+1){
        const msg=this.pending[i++];this.ids.forEach((id,j)=>inputs[id]=msg.masks[j]);
      }
      Game.step(result,inputs);
    }
    const display=elapsed-lead-4,idx=this.frames.findIndex(r=>r.tick>=display);
    const b=this.frames[idx]||s.race,a=this.frames[idx-1]||b;
    const f=Game.clamp((display-a.tick)/Math.max(1,b.tick-a.tick),0,1);
    result.cars.forEach((c,j)=>{
      if(!this.ids.includes(c.id)){
        const before=a.cars[j],after=b.cars[j];
        Object.assign(c,after);
        for(const k of ['x','y','a','vx','vy'])c[k]=before[k]*(1-f)+after[k]*f;
      }
    });
    return result;
  }
}
