(function(root){
  'use strict';
  const G=typeof module==='undefined'?root.Game:require('./core');
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x%32]).join('');
  const valid=(n,len)=>Number.isInteger(n)&&n>=0&&n<len;
  const settings=s=>s&&valid(s.track,G.tracks.length)&&valid(s.mode,2)&&valid(s.laps-1,9)&&Number.isInteger(s.laps);
  const VERSION=1;
  class Referee{
    constructor(clock=()=>performance.now(),fixedCode=null){
      this.clock=clock;this.rooms=new Map();this.links=new Set();this.fixedCode=fixedCode;
    }
    connect(send,close){
      const now=this.clock(),link={send,close,seen:now,lim:now,count:0,dead:false};
      this.links.add(link);
      return {
        receive:msg=>{
          if(link.dead)return;
          const at=this.clock();
          if(at-link.lim>=1000){link.lim=at;link.count=0}
          if(++link.count>150||!msg||typeof msg.type!=='string')return this.drop(link);
          link.seen=at;
          this.receive(link,msg,at);
        },
        disconnect:()=>this.drop(link)
      };
    }
    drop(link){
      if(link.dead)return;
      link.dead=true;this.links.delete(link);
      const m=link.member;
      if(m&&m.link===link){
        m.link=null;m.lost=this.clock();m.queue=[];m.input={};
        if(!m.room.race)for(const p of m.players)p.ready=false;
        this.info(m.room);
      }
      link.close();
    }
    members(room){return [...room.members.values()]}
    players(room){return this.members(room).flatMap(m=>m.players)}
    remove(m){
      const r=m.room;
      if(r.race){
        for(const c of r.race.cars)if(m.players.some(p=>p.id===c.id)&&!c.finish)c.dnf=true;
        m.gone=true;
      }else r.members.delete(m.key);
      if(r.host===m.key)r.host=this.members(r).find(v=>v!==m&&!v.gone&&v.link)?.key||this.members(r).find(v=>!v.gone)?.key;
      if(!r.host)this.rooms.delete(r.code);
      else this.info(r);
    }
    info(r){
      const members=this.members(r);
      const players=members.flatMap(m=>m.players.map(p=>({...p,online:!!m.link,host:m.key===r.host,ping:m.ping})));
      for(const m of members)m.link?.send({type:'lobby',code:r.code,host:m.key===r.host,players,
        ids:m.players.map(p=>p.id),settings:r.settings,phase:r.phase,serial:r.serial});
    }
    snap(r,now){
      for(const m of this.members(r))m.link?.send({type:'state',at:now,start:r.start,serial:r.serial,race:r.race,ack:m.ack,phase:r.phase});
    }
    start(r,now){
      r.start=now+3500;r.phase='race';r.serial++;
      r.race=G.create(r.settings,this.players(r).filter(p=>this.members(r).some(m=>!m.gone&&m.players.includes(p))));
      for(const m of this.members(r)){m.ack=m.seq=0;m.queue=[];m.input={};for(const p of m.players)p.ready=false}
      this.info(r);this.snap(r,now);
    }
    profile(r,p,id){
      const used=this.players(r).filter(v=>v.id!==id);
      let color=valid(p?.color,G.colors.length)?p.color:0;
      while(used.some(v=>v.color===color))color=(color+1)%G.colors.length;
      const name=(typeof p?.name==='string'?p.name:'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.-]/gu,'').trim().slice(0,16)||'Pilot '+id;
      return {id,name,color,model:valid(p?.model,G.models.length)?p.model:0,ready:false};
    }
    receive(link,msg,now){
      const err=message=>link.send({type:'error',message});
      if(msg.type==='ping'&&Number.isFinite(msg.t)){
        if(link.member&&Number.isFinite(msg.rtt))link.member.ping=G.clamp(Math.round(msg.rtt),0,9999);
        link.send({type:'pong',t:msg.t,at:now});return;
      }
      if(!link.member){
        if(msg.type!=='hello'||msg.version!==VERSION)return err('Spielversion stimmt nicht überein.');
        let r=this.rooms.get(msg.code),m;
        if(!msg.code){
          if(this.rooms.size>=200||this.fixedCode&&this.rooms.size)return err('Server ausgelastet.');
          let code=this.fixedCode||'S'+random(7);
          while(this.rooms.has(code))code='S'+random(7);
          r={code,phase:'lobby',serial:0,members:new Map(),settings:{track:0,mode:0,laps:3},lastInfo:now};
          this.rooms.set(code,r);
        }
        if(!r)return err('Lobby nicht gefunden. Prüfe den Code.');
        if(msg.key){
          m=r.members.get(msg.key);
          if(!m||m.gone)return err('Deine Wiederverbindungsfrist ist abgelaufen.');
          if(m.link)this.drop(m.link);
        }else{
          if(r.phase!=='lobby')return err('Das Rennen läuft bereits.');
          if(!Array.isArray(msg.players)||!msg.players.length||this.players(r).length+msg.players.length>4){
            if(!r.members.size)this.rooms.delete(r.code);
            return err('Nicht genug freie Plätze. Maximal vier Fahrer.');
          }
          m={key:random(32),room:r,players:[],queue:[],input:{},seq:0,ack:0,ping:null};
          r.members.set(m.key,m);if(!r.host)r.host=m.key;
          for(const p of msg.players){
            const id=[1,2,3,4].find(i=>!this.players(r).some(v=>v.id===i));
            m.players.push(this.profile(r,p,id));
          }
        }
        m.link=link;link.member=m;m.lost=null;
        link.send({type:'welcome',code:r.code,key:m.key,at:now,seq:m.seq});
        this.info(r);if(r.race)this.snap(r,now);
        return;
      }
      const m=link.member,r=m.room,host=r.host===m.key,p=m.players.find(p=>p.id===msg.id);
      if(msg.type==='leave'){
        link.member=null;m.link=null;this.remove(m);this.drop(link);return;
      }
      if(msg.type==='input'){
        if(r.phase!=='race'||msg.serial!==r.serial||!Number.isSafeInteger(msg.seq)||msg.seq<=m.seq||
          !Number.isInteger(msg.tick)||!Array.isArray(msg.masks)||msg.masks.length!==m.players.length||
          !msg.masks.every(n=>valid(n,64))||m.queue.length>=40)return;
        // Never advance the clock for client ticks. Only choose a bounded future input slot.
        const tick=Math.max(m.queue.at(-1)?.tick||0,G.clamp(msg.tick,r.race.tick+1,r.race.tick+12));
        m.seq=msg.seq;m.queue.push({tick,seq:msg.seq,masks:msg.masks});return;
      }
      if(msg.type==='ready'&&p&&r.phase!=='race'){
        p.ready=!!msg.value;
        if(r.phase==='results'&&this.members(r).filter(v=>!v.gone).every(v=>v.link&&v.players.every(q=>q.ready))){
          for(const v of this.members(r))if(v.gone)r.members.delete(v.key);
          if(this.players(r).length>=2)return this.start(r,now);
        }
        this.info(r);return;
      }
      if(host&&msg.type==='back'&&r.phase==='results'){
        r.phase='lobby';r.race=null;
        for(const v of this.members(r))if(v.gone)r.members.delete(v.key);
        for(const q of this.players(r))q.ready=false;
        this.info(r);return;
      }
      if(r.phase!=='lobby')return;
      if(msg.type==='profile'&&p){Object.assign(p,this.profile(r,msg.player,p.id));this.info(r)}
      if(!host)return;
      if(msg.type==='settings'&&settings(msg.settings)){
        const {track,mode,laps}=msg.settings;r.settings={track,mode,laps};
        for(const q of this.players(r))q.ready=false;
        this.info(r);
      }
      if(msg.type==='start'){
        if(this.players(r).length<2||!this.members(r).every(v=>v.link&&v.players.every(q=>q.ready)))return err('Mindestens zwei Fahrer und alle bereit.');
        this.start(r,now);
      }
    }
    pump(){
      const now=this.clock();
      for(const l of this.links)if(now-l.seen>8000)this.drop(l);
      for(const r of this.rooms.values()){
        for(const m of this.members(r))if(!m.link&&!m.gone&&now-m.lost>30000)this.remove(m);
        if(!this.rooms.has(r.code))continue;
        if(now-r.lastInfo>=2000){r.lastInfo=now;this.info(r)}
        if(r.phase!=='race')continue;
        const race=r.race,prev=race.tick,target=Math.floor((now-r.start)*G.HZ/1000);
        // Keep elapsed time tied to the monotonic referee clock, even after scheduling jitter.
        while(race.tick<target&&race.tick-prev<120&&!G.done(race)){
          const controls={};
          for(const m of r.members.values()){
            while(m.queue.length&&m.queue[0].tick<=race.tick+1){
              const next=m.queue.shift();m.ack=next.seq;m.last=race.tick;
              m.players.forEach((p,i)=>m.input[p.id]=next.masks[i]);
            }
            if(race.tick-m.last<30)Object.assign(controls,m.input);
          }
          G.step(race,controls);
        }
        if(G.done(race)){r.phase='results';this.snap(r,now);this.info(r)}
        else if(Math.floor(prev/3)!==Math.floor(race.tick/3))this.snap(r,now);
      }
    }
  }
  const api={Referee,random,VERSION};
  if(typeof module!=='undefined')module.exports=api;else root.Protocol=api;
})(globalThis);
