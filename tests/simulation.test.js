const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../public/core');
const {Referee}=require('../public/referee');
const drive=require('./driver');
const fs=require('node:fs'),vm=require('node:vm');
const drivers=[1,2,3,4].map(id=>({id}));
for(let track=0;track<3;track++)for(let mode=0;mode<2;mode++){
  test(G.tracks[track].name+' · '+G.modes[mode]+' · four cars finish two laps',()=>{
    const r=G.create({track,mode,laps:2},drivers);
    while(r.tick<3600&&!G.done(r))G.step(r,Object.fromEntries(r.cars.map((c,i)=>[c.id,drive(G,r,c,186-i*6)])));
    assert.ok(G.done(r));
    for(const c of r.cars){
      assert.ok(c.finish>0);assert.equal(c.times.length,2);
      assert.equal(c.times[0]+c.times[1],c.finish);
    }
    const metric=c=>mode?G.best(c):c.finish,order=G.ranked(r).map(metric);
    assert.deepEqual(order,[...order].sort((a,b)=>a-b));
  });
}
test('Dirt, drift, wrong direction, shortcut and recovery',()=>{
  const r=G.create({track:0,laps:1,mode:1},drivers);
  const [a,b,c,d]=r.cars;
  b.y=350;
  for(let i=0;i<80;i++)G.step(r,{1:1,2:1,3:2,4:0});
  assert.ok(a.vx>b.vx&&b.dirt);assert.equal(c.gate,0);
  for(let i=0;i<6;i++)G.step(r,{1:1|4|16});
  assert.ok(a.drift);
  Object.assign(d,G.place(G.tracks[0],250));
  for(let i=0;i<25;i++)G.step(r,{4:1});
  assert.equal(d.gate,0);G.step(r,{4:32});assert.ok(d.x<560&&d.y>560);
});
test('Simultaneous four-way collisions separate symmetrically and deterministically',()=>{
  const r=G.create({track:0,laps:1,mode:0},drivers);
  r.cars.forEach((c,i)=>{
    const a=i*Math.PI/2;Object.assign(c,{x:560+Math.cos(a)*13,y:605+Math.sin(a)*13,a:a+Math.PI,vx:-Math.cos(a)*140,vy:-Math.sin(a)*140});
  });
  const other=structuredClone(r);
  for(let k=0;k<8;k++){G.step(r,{});G.step(other,{})}
  assert.deepEqual(r,other);
  for(const a of r.cars)for(const b of r.cars)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>22.9);
});
function fixture(groups=[1,1,1,1]){
  const sim={now:0},ref=new Referee(()=>sim.now);
  sim.ref=ref;sim.clients=[];
  sim.add=(num,key)=>{
    const client={events:[],key};
    const link=ref.connect(m=>{
      if(m.type==='welcome'){client.key=m.key;sim.code=m.code}
      if(m.type==='lobby')client.ids=m.ids;
      client.events.push(structuredClone(m));
    },()=>client.closed=true);
    Object.assign(client,link);
    client.receive({type:'hello',key,code:sim.code,version:1,players:Array.from({length:num},()=>({name:'Driver'}))});
    sim.clients.push(client);return client;
  };
  groups.forEach(n=>sim.add(n));sim.room=ref.rooms.get(sim.code);
  sim.go=()=>{
    for(const c of sim.clients)if(c.ids&&!c.closed)for(const id of c.ids)c.receive({type:'ready',id,value:true});
    sim.clients[0].receive({type:'start'});
  };
  return sim;
}
test('Private lobby, ownership, readiness, seat limit, host only and immutable time',()=>{
  const s=fixture([2,1,1]),[host,guest]=s.clients;
  const fifth=s.add(1);assert.equal(fifth.events.at(-1).type,'error');fifth.disconnect();
  guest.receive({type:'settings',settings:{track:2,laps:1,mode:0}});
  guest.receive({type:'ready',id:1,value:true});
  host.receive({type:'start'});assert.equal(s.room.phase,'lobby');assert.equal(s.room.settings.track,0);
  assert.ok(!s.ref.players(s.room)[0].ready);
  s.go();const r=s.room.race;
  guest.receive({type:'state',finish:2,x:900,at:0,lap:3});
  guest.receive({type:'input',serial:1,tick:999999,seq:1,masks:[1]});
  s.now=3499;s.ref.pump();assert.equal(r.tick,0);
  s.now=4000;s.ref.pump();assert.equal(r.tick,30);
  assert.equal(r.cars[0].vx,0);assert.ok(r.cars[2].vx>0);
  assert.ok(r.cars.every(c=>!c.finish&&!c.lap));
  const key=guest.key;guest.disconnect();const fake=s.add(1,'wrong');assert.ok(!fake.ids);fake.disconnect();
  const resumed=s.add(1,key);assert.deepEqual(resumed.ids,[3]);assert.equal(resumed.events.at(-1).race.tick,30);
});
test('Dropout, expiry, DNF and host transfer',()=>{
  const s=fixture([1,3]);s.go();s.clients[0].disconnect();
  for(let i=0;i<32;i++){
    s.now+=1000;s.clients[1].receive({type:'ping',t:s.now});s.ref.pump();
  }
  assert.equal(s.room.host,s.clients[1].key);assert.ok(s.room.race.cars[0].dnf);
  assert.ok(!s.add(1,s.clients[0].key).ids);
});
test('Different RTTs, jitter, predicted controls, reconciliation and matching authoritative results',()=>{
  const s=fixture(),delays=[0,20,60,120],timeline=[];
  const Prediction=vm.runInNewContext(fs.readFileSync('public/network.js','utf8')+'\nPrediction',{window:{},Game:G,structuredClone});
  const clients=s.clients.map((c,i)=>{
    const net={connected:true,rtt:delays[i]*2,clock:()=>s.now,
      send:m=>timeline.push({at:s.now+delays[i],fn:()=>c.receive(m)})};
    return new Prediction(net,c.ids);
  });
  s.clients[0].receive({type:'settings',settings:{track:0,laps:1,mode:1}});
  s.go();
  for(let frame=0;frame<2600;frame++){
    s.now=frame*1000/60;
    for(let i=0;i<4;i++){
      const c=s.clients[i];
      if(frame%60===0)c.receive({type:'ping',t:frame});
      for(const m of c.events.splice(0))if(m.type==='state'){
        timeline.push({at:s.now+delays[i]+frame%11,fn:()=>clients[i].push(m)});
      }
    }
    for(const ev of timeline.filter(e=>e.at<=s.now)){ev.fn();timeline.splice(timeline.indexOf(ev),1)}
    clients.forEach((p,i)=>{
      if(!p.latest)return;
      const r=p.latest.race,c=r.cars[i];
      const visual=p.frame([drive(G,r,c,146)]);
      assert.ok(visual.tick-r.tick<=24);
      if(visual.tick>r.tick&&visual.cars[i].x!==c.x)p.predicted=true;
    });
    s.ref.pump();
    if(clients.every(c=>c.latest?.phase==='results'))break;
  }
  for(const p of clients){
    assert.ok(p.predicted);assert.ok(p.latest.ack>30);assert.equal(p.latest.phase,'results');
    assert.ok(p.latest.race.cars.every(c=>c.finish));
    assert.deepEqual(p.latest.race,s.room.race);
  }
});
