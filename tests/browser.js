'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const {PeerServer}=require('peer');
const {serve}=require('../server');
const drive=require('./driver');
const click=(p,id)=>p.locator('[data-action="'+id+'"]').click({timeout:8000});
const wait=(p,fn,ms=12000)=>p.waitForFunction(fn,null,{timeout:ms});
const errors=[];
async function tab(browser,config={}){
  const ctx=await browser.newContext({viewport:{width:1152,height:768},offline:!!config.offline});
  const p=await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  p.on('console',m=>{if(process.env.VERBOSE)console.log(m.text().slice(0,240))});
  await p.addInitScript(({port,controller})=>{
    if(port){
      window.APEX_PEER={host:'127.0.0.1',port,path:'/',secure:false,config:{iceServers:[]}};
      localStorage.setItem('ad.server','""');
    }
    if(controller){
      window.testPad={axes:[0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});
    }
  },config);
  return p;
}
async function driveAll(p){
  await p.evaluate(source=>{
    const steer=eval('('+source+')');
    const timer=setInterval(()=>{
      if(view!=='race'){clearInterval(timer);return}
      if(!race||net&&!pred?.latest)return;
      const r=net?pred.latest.race:race;
      const ids=net?lobby.ids:r.cars.map(c=>c.id);
      for(const [i,id] of ids.entries()){
        const c=r.cars.find(c=>c.id===id);
        const mask=steer(Game,r,c,160-6*i-3*id);
        if(profiles[i].device!==-1){
          [7,6,14,15,2,3].forEach((b,k)=>window.testPad.buttons[b].pressed=!!(mask&(1<<k)));
        }else profiles[i].keys.forEach((code,k)=>{
          const on=!!(mask&(1<<k));
          if(on!==keys.has(code))window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
        });
      }
    },25);
  },drive.toString());
}
async function local(browser){
  const p=await tab(browser,{offline:true,controller:true});
  await p.goto(pathToFileURL(path.resolve('dist/Apex-Drifters.html')).href);
  await click(p,'local');await click(p,'add');await click(p,'add');
  await click(p,'edit-0');await click(p,'bind-0');await p.keyboard.press('f');await click(p,'savePilot');
  await click(p,'edit-3');await p.selectOption('#device','1');await click(p,'savePilot');
  await p.selectOption('#laps','0');await click(p,'start');
  await wait(p,()=>race.tick>0);
  await p.keyboard.down('f');await p.keyboard.down('ArrowUp');await p.keyboard.down('i');
  await p.evaluate(()=>window.testPad.buttons[7].pressed=true);
  await wait(p,()=>race.cars.every(c=>c.vx>10));
  await p.keyboard.press('Escape');
  await wait(p,()=>pause>0);await p.locator('dialog .primary').click();
  await driveAll(p);
  await wait(p,()=>view==='results',45000);
  assert.equal(await p.locator('tbody tr').count(),4);
  assert.ok(await p.evaluate(()=>race.cars.every(c=>c.finish)));
  await click(p,'again');await wait(p,()=>view==='race'&&race.tick===0);
  await p.context().close();console.log('PASS offline HTML · 4 drivers · remapping, keyboard + virtual gamepad, pause, finish, rematch');
}
async function online(browser,base,port,mixed=!!port,live=false){
  const rtc=live||!!port;
  const pages=[],n=mixed?3:4;
  for(let i=0;i<n;i++)pages.push(await tab(browser,{port}));
  const [host,guest]=pages;
  await host.goto(base);
  await click(host,'host');if(mixed)await host.selectOption('#count','1');
  await host.fill('#nickname','Alma');await click(host,'connect');
  await wait(host,()=>!!lobby,20000);
  const code=await host.innerText('#invite');
  assert.equal(code[0],rtc?'P':'S');
  for(let i=1;i<n;i++){
    const p=pages[i];await p.goto(base+(i===1?'#'+code:''));
    if(i>1){await click(p,'join');await p.fill('#code',code)}
    await p.fill('#nickname','Guest '+i);await click(p,'connect');
    await wait(p,()=>!!lobby,18000);
  }
  await wait(host,()=>lobby.players.length===4);
  await click(guest,'edit-0');await guest.selectOption('#model','2');await click(guest,'color-5');await click(guest,'savePilot');
  await wait(host,()=>lobby.players.some(p=>p.model===2&&p.color===5));
  await host.selectOption('#laps','0');await wait(host,()=>lobby.settings.laps===1);
  await host.selectOption('#mode','1');await wait(host,()=>lobby.settings.mode===1);
  await click(host,'next');await wait(host,()=>lobby.settings.track===1);
  await Promise.all(pages.map(async p=>{
    await wait(p,()=>lobby.players.length===4&&lobby.settings.track===1);
    const ids=await p.evaluate(()=>lobby.ids);
    for(const id of ids)await click(p,'ready-'+id);
  }));
  await wait(host,()=>lobby.players.every(p=>p.ready));
  await click(host,'start');await Promise.all(pages.map(p=>wait(p,()=>view==='race'&&pred?.latest)));
  const starts=await Promise.all(pages.map(p=>p.evaluate(()=>pred.latest.start)));
  assert.equal(new Set(starts).size,1);
  const initial=await guest.evaluate(()=>({id:lobby.ids[0],key:net.key,gen:net.generation}));
  await guest.evaluate(()=>net.p2p?net.conn.close():net.socket.close());
  await guest.waitForFunction(gen=>net.connected&&net.generation>gen&&pred?.latest,initial.gen,{timeout:15000});
  assert.ok(await guest.evaluate(o=>net.key===o.key&&lobby.ids[0]===o.id,initial));
  await Promise.all(pages.map(driveAll));
  await Promise.all(pages.map(p=>wait(p,()=>pred.latest.race.cars.every(c=>c.progress>2),14000)));
  try{await Promise.all(pages.map(p=>wait(p,()=>view==='results',50000)))}
  catch(e){console.log('State on timeout',await host.evaluate(()=>race.cars.map(c=>[c.id,c.gate,c.finish,c.x,c.y])));throw e}
  const standings=await Promise.all(pages.map(p=>p.evaluate(()=>Game.ranked(race).map(c=>[c.id,c.finish,c.times]))));
  assert.equal(new Set(standings.map(v=>JSON.stringify(v))).size,1);
  assert.ok(standings[0].every(c=>c[1]>0&&c[2][0]===c[1]));
  await Promise.all(pages.map(p=>click(p,'again')));
  await Promise.all(pages.map(p=>wait(p,()=>view==='race'&&pred.latest.serial===2)));
  console.log('PASS',rtc?'WebRTC':'WebSocket',mixed?'2+1+1':'1+1+1+1','· private code + link, customization, ready, clock, reconnect, identical finishes, rematch',standings[0].map(c=>c[1]));
  await Promise.all(pages.map(p=>p.context().close()));
}
(async()=>{
  const service=serve({host:'127.0.0.1',port:0});await once(service.server,'listening');
  const base='http://127.0.0.1:'+service.server.address().port+'/';
  const peer=await new Promise(resolve=>PeerServer({host:'127.0.0.1',port:0,path:'/'},resolve));
  let browser;
  try{
    const executablePath=process.env.CHROMIUM_PATH;
    browser=await chromium.launch({executablePath,args:['--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
    if(!process.env.ONLY||process.env.ONLY==='local')await local(browser);
    if(!process.env.ONLY||process.env.ONLY==='ws')await online(browser,base);
    if(!process.env.ONLY||process.env.ONLY==='rtc')await online(browser,base,peer.address().port);
    if(!process.env.ONLY||process.env.ONLY==='mixed')await online(browser,base,null,true);
    if(!process.env.ONLY||process.env.ONLY==='rtc4')await online(browser,base,peer.address().port,false);
    if(process.env.ONLY==='live'){
      const site=new URL(process.env.GAME_URL);
      if(site.protocol!=='https:')throw Error('Use HTTPS for the published game.');
      await online(browser,site.href,null,true,true);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();peer.close();service.stop()}
})().then(()=>process.exit(0),err=>{console.error(err);process.exit(1)});
