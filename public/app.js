'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const app=$('#app'),dialog=$('#dialog'),tools=$('#tools');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('ad.'+k))??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem('ad.'+k,JSON.stringify(v))}catch{}};
const labels=['Gas','Bremse / zurück','Links','Rechts','Handbremse','Zurücksetzen'];
const defaults=[
  ['KeyW','KeyS','KeyA','KeyD','Space','KeyR'],
  ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftRight','Enter'],
  ['KeyI','KeyK','KeyJ','KeyL','KeyU','KeyO'],
  ['Numpad8','Numpad5','Numpad4','Numpad6','Numpad0','Numpad7']
];
const keyName=k=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Leertaste',ShiftRight:'Shift R',ShiftLeft:'Shift L'}[k]||k.replace('Key','').replace('Digit','').replace('Numpad','Num '));
const profiles=get('profiles',defaults.map((keys,i)=>({name:'Pilot '+(i+1),color:i,model:i%3,keys,device:-1})));
let sound=get('sound',true),url=get('server',configured||''),view='',net=null,lobby=null,localN=2,onlineN=1;
let settings={track:0,mode:0,laps:3},race=null,pred=null,painter=null,start=0,lastHUD=0,lastCall='',pause=0,seq=0;
let edit=null,rebinding=-1,noticeTimer,ac,motor,motorGain,joining=false;
const keys=new Set();
function tone(f=470,d=.065){
  if(!sound)return;
  try{
    ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
    const osc=ac.createOscillator(),gain=ac.createGain();
    osc.type='square';osc.frequency.value=f;gain.gain.setValueAtTime(.034,ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);
    osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+d);
  }catch{}
}
function engine(c){
  if(!ac)return;
  if(!motor){motor=ac.createOscillator();motor.type='triangle';motorGain=ac.createGain();motorGain.gain.value=0;motor.connect(motorGain);motorGain.connect(ac.destination);motor.start()}
  const speed=c?Math.hypot(c.vx,c.vy):0;
  motor.frequency.setTargetAtTime(52+speed*.57,ac.currentTime,.075);
  motorGain.gain.setTargetAtTime(sound&&speed>3?.075:0,ac.currentTime,.06);
}
function toast(text,keep=false){
  clearTimeout(noticeTimer);
  const target=dialog.open?$('#note'):$('#alerts');
  if(!target)return;
  target.innerHTML=text?`<div class="toast">${esc(text)}</div>`:'';
  if(!keep)noticeTimer=setTimeout(()=>target.replaceChildren(),3400);
}
function square(id,k,title,extra=''){return `<button type="button" class="square ${extra}" data-action="${id}" title="${title}" aria-label="${title}">${icon(k,21)}</button>`}
function btn(id,label,k,primary=false,disabled=false){return `<button type="button" class="btn ${primary?'primary':''}" data-action="${id}" ${disabled?'disabled':''}>${k?icon(k):''}${label}</button>`}
function select(id,title,list,value,off=false){return `<label class="field">${title}<select id="${id}" ${off?'disabled':''}>${list.map((v,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`}
function toolBar(){
  tools.innerHTML=square('sound',sound?'sound':'mute',sound?'Ton ausschalten':'Ton einschalten')+square('options','gear','Einstellungen')+square('fullscreen','full','Vollbild');
}
function modal(title,content){
  dialog.innerHTML=`<div class="controls"><h2>${title}</h2>${square('close','close','Schließen','sm')}</div>${content}<div id="note"></div>`;
  if(!dialog.open)dialog.showModal();
}
function closeModal(){
  if(!dialog.open)return;
  if(pause){start+=now()-pause;pause=0}
  rebinding=-1;edit=null;dialog.close();dialog.replaceChildren();keys.clear();
}
dialog.addEventListener('cancel',e=>{e.preventDefault();if(rebinding>=0){rebinding=-1;showBindings()}else closeModal()});
function change(v){
  view=v;document.body.className=v==='home'?'':v==='race'?'driving':'inside';
  if(v!=='race'){engine(null);painter=null}
}
function home(){
  closeModal();net?.stop(true);net=lobby=pred=race=null;keys.clear();
  change('home');toolBar();toast('');
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  const item=(id,k,name)=>`<button class="menuBtn ${id==='local'?'primary':''}" data-action="${id}">${icon(k)}${name}${icon('arrow')}</button>`;
  app.innerHTML=`<div class="home"><div class="stack">${wordmark()}<div class="tagline">TOP-DOWN RACING</div>
  <div class="menus">${item('local','flag','Lokal spielen')}${item('host','globe','Lobby erstellen')}${item('join','join','Lobby beitreten')}</div></div>
  <div class="hints"><kbd>↑</kbd><kbd>↓</kbd> Auswählen <kbd>Enter</kbd> Bestätigen</div>
  <div class="capacity">${icon('pad',27)} 1–4 Spieler</div></div>`;
}
function options(){
  modal('Einstellungen',`<p>Fahrzeug und Tasten legst du für jeden Fahrer im Fahrerfeld über das Stiftsymbol fest.</p>
    <label class="field">Optionaler WebSocket-Server<input id="url" autocomplete="off" placeholder="wss://server.example/ws" value="${esc(url)}"></label>
    <p>Leer lassen für WebRTC. Auf einem Server muss jeder Mitspieler dieselbe Adresse verwenden. Änderungen gelten ab der nächsten Lobby.</p>
    <p>Das lokale Rennen funktioniert auch ohne Internet.</p>
    ${btn('saveOptions','Speichern',null,true)}${btn('instructions','Fahrhilfe','pad')}`);
}
function instructions(){
  modal('Fahrhilfe',`<p>Lenke aus der Sicht des Autos. Bei hoher Kurvengeschwindigkeit bricht das Heck aus. Nimm kurz Gas weg, um wieder Grip zu bekommen. Mit der Handbremse leitest du den Drift früher ein.</p>
  <p>Schotter bremst. Folge nach einer Abkürzung dem gelben Pfeil zum markierten Kontrollpunkt oder setze das Auto zurück.</p>
  <p>Gamepad · Linker Stick oder Steuerkreuz zum Lenken, RT / A für Gas, LT / B für Bremse und Rückwärtsgang, X für Handbremse, Y zum Zurücksetzen.</p>
  <p>Esc öffnet das Rennmenü. Online läuft die Zeit weiter.</p>${btn('close','Verstanden',null,true)}`);
}
function entry(join,code=''){
  joining=join;
  modal(join?'Lobby beitreten':'Lobby erstellen',`${join?`<label class="field">Einladungscode oder Link<input id="code" placeholder="8 Zeichen" value="${esc(code)}" autocomplete="off"></label>`:''}
  <div class="form">${select('count','Fahrer an diesem PC',['1 Fahrer','2 Fahrer','3 Fahrer'],onlineN-1)}</div>
  <div class="form"><label class="field">Name · Fahrer 1<input id="nickname" maxlength="16" value="${esc(profiles[0].name)}"></label></div>
  <p>Weitere Namen, Autos und Steuerung kannst du in der Lobby ändern.</p>
  <small>${join?'Der Code bestimmt die Verbindungsart.':url?'Spielserver · Unabhängige Rennleitung':'WebRTC · Du leitest das Rennen. Halte den Tab offen und im Vordergrund.'}</small>
  ${btn('connect',join?'Beitreten':'Private Lobby erstellen','globe',true)}`);
  if(join&&!code)$('#code').focus();
}
function deviceConflict(count){
  const active=profiles.slice(0,count);
  const controllers=active.filter(p=>p.device>=0).map(p=>p.device);
  const bindings=active.filter(p=>p.device<0).flatMap(p=>p.keys);
  return new Set(controllers).size!==controllers.length||new Set(bindings).size!==bindings.length;
}
function connect(){
  const code=joining?$('#code').value.trim().split('#').pop().toUpperCase().replace(/[- ]/g,''):'';
  if(joining&&!/^[SP][A-HJ-NP-Z2-9]{7}$/.test(code))return toast('Bitte einen gültigen achtstelligen Code eingeben.');
  onlineN=Number($('#count').value)+1;
  profiles[0].name=$('#nickname').value.trim()||'Pilot 1';save('profiles',profiles);
  closeModal();change('connecting');
  app.innerHTML=`<div class="wrap"><div class="title"><h1>Verbinde …</h1></div>${btn('leave','Abbrechen','close')}</div>`;
  net=new Network({url,code,profiles:profiles.slice(0,onlineN).map(({name,model,color})=>({name,model,color})),event:networkEvent});
  net.open();
}
function networkEvent(type,msg){
  if(type==='error'){home();toast(msg);return}
  if(type==='notice')return toast(msg);
  if(type==='connected'){seq=msg.seq;pred=null;toast('');return}
  if(type==='retry'){toast('Verbindung unterbrochen · Neuer Versuch '+msg,true);return}
  if(type==='ping'){if($('#ping'))$('#ping').textContent=msg+' ms';return}
  if(type==='lobby'){
    const old=lobby;lobby=msg;settings=msg.settings;
    if(msg.phase==='lobby'){
      // Ping changes must not replace a focused input or an open select.
      const stable=l=>JSON.stringify(l,(k,v)=>k==='ping'?undefined:v);
      if(view!=='lobby'||stable(old)!==stable(msg))garage();
      else for(const p of msg.players){
        const field=$('#player-status-'+p.id);
        if(field)field.textContent=status(p,localIndex(p));
      }
    }else if(msg.phase==='results'&&race&&view==='results')results();
    return;
  }
  if(type==='state'){
    if(!lobby||msg.serial!==lobby.serial)return;
    if(!pred||pred.latest?.serial!==msg.serial){
      pred=new Prediction(net,lobby.ids,seq);seq=0;
      if(msg.phase==='race')begin(msg.race,msg.start);
    }
    pred.push(msg);race=msg.race;
    if(msg.phase==='results')results();
  }
}
function roster(){
  return lobby?lobby.players:profiles.slice(0,localN).map((p,i)=>({...p,id:i+1}));
}
function localIndex(p){return lobby?lobby.ids.indexOf(p.id):p.id-1}
function status(p,i){
  if(!lobby)return profiles[i].device<0?profiles[i].keys.slice(0,4).map(keyName).join(' '):'Gamepad '+(profiles[i].device+1);
  return [p.host?'Host':'',i>=0?'Du':'',p.online?p.ping!=null?p.ping+' ms':'Online':'Getrennt'].filter(Boolean).join(' · ');
}
function garage(){
  change('lobby');
  const ps=roster(),s=settings,t=Game.tracks[s.track],locked=lobby&&!lobby.host;
  const canStart=!lobby||ps.length>1&&ps.every(p=>p.online&&p.ready);
  const heading=lobby?`<div class="row"><span class="chip">${net.p2p?'WebRTC':'Server'} · <span id="ping">${net.rtt??'–'} ms</span></span><button class="chip" data-action="invite" title="Einladung kopieren">Code <b id="invite">${lobby.code}</b>${icon('copy',18)}</button></div>`:'';
  const player=p=>{
    const i=localIndex(p);
    return `<div class="pilot" style="--car:${Game.colors[p.color]}"><canvas class="mini"></canvas>
      <div class="details"><strong>P${p.id} · ${esc(p.name)}</strong><small>${Game.models[p.model]} · <span id="player-status-${p.id}">${esc(status(p,i))}</span></small></div>
      ${i>=0?square('edit-'+i,'edit','Fahrer '+p.id+' bearbeiten','sm'):''}
      ${lobby?`<button class="ready ${p.ready?'yes':''}" data-action="ready-${p.id}" ${i<0?'disabled':''}>${p.ready?'✓ Bereit':i<0?'Wartet':'Bereit?'}</button>`:localN>1&&i===localN-1?square('remove','close','Fahrer entfernen','sm'):''}
      </div>`;
  };
  app.innerHTML=`<div class="wrap"><button class="back" data-action="leave">${icon('left',16)} Hauptmenü</button>
    <div class="title"><h1>${lobby?'Private Lobby':'Lokales Rennen'}</h1>${heading}</div>
    <div class="grid"><section class="panel"><div class="controls"><h2>Fahrerfeld · ${ps.length}/4</h2><button class="chip" data-action="instructions">${icon('pad',18)} Fahrhilfe</button></div>
    <div class="pilots">${ps.map(player).join('')}
    ${ps.length<4?lobby?`<button class="empty" data-action="invite">${icon('copy')} Freunde einladen</button>`:`<button class="empty" data-action="add">${icon('plus')} Fahrer hinzufügen</button>`:''}</div></section>
    <section class="panel"><div class="controls"><h2>Rennstrecke</h2><small>${s.track+1} / 3</small></div>
    <canvas class="track" width="600" height="360"></canvas>
    <div class="trackName">${locked?'<span></span>':square('prev','left','Vorige Strecke','sm')}<div><h2>${t.name}</h2><small>${t.area} · ${t.level}</small></div>${locked?'<span></span>':square('next','arrow','Nächste Strecke','sm')}</div>
    <div class="form">${select('mode','Modus',Game.modes,s.mode,locked)}${select('laps','Runden',[1,2,3,4,5,6,7,8,9],s.laps-1,locked)}</div></section></div>
    <div class="footer"><p>${lobby&&!canStart?'Mindestens zwei Fahrer. Jeder Fahrer muss sich bereit melden.':s.mode?'Zeitfahren ohne Kollisionen. Die schnellste Einzelrunde gewinnt.':'Rundkurs mit Kollisionen. Wer zuerst die Ziellinie überquert, gewinnt.'}</p>
    ${locked?'<span class="chip">Der Gastgeber startet</span>':btn('start','Rennen starten','flag',true,!canStart)}</div></div>`;
  all('.mini').forEach((el,i)=>miniature(el,ps[i]));
  $('.track').getContext('2d').drawImage(course(s.track),0,0,600,360);
}
function setSettings(patch){
  const next={...settings,...patch};
  if(net)net.send({type:'settings',settings:next});else{settings=next;garage()}
}
function editPilot(i){
  const p=roster().find(p=>localIndex(p)===i);
  edit={i,...structuredClone(profiles[i]),name:p.name,color:p.color,model:p.model};
  modal('Fahrer '+p.id,`<label class="field">Name<input maxlength="16" value="${esc(p.name)}" id="name"></label>
  <canvas class="mini"></canvas>
  ${select('model','Fahrzeug',Game.models,p.model)}<div class="swatches"></div>
  ${select('device','Steuerung',['Tastatur','Gamepad 1','Gamepad 2','Gamepad 3','Gamepad 4'],edit.device+1)}
  <div id="bindings"></div>${btn('savePilot','Übernehmen',null,true)}`);
  paintPilot();showBindings();
}
function paintPilot(){
  miniature($('#dialog .mini'),edit);
  $('.swatches').innerHTML=Game.colors.map((c,i)=>`<button aria-label="Farbe ${i+1}" aria-pressed="${i===edit.color}" style="--color:${c}" data-action="color-${i}" ${roster().some(p=>localIndex(p)!==edit.i&&p.color===i)?'disabled':''}></button>`).join('');
}
function pads(){try{return navigator.getGamepads?.()||[]}catch{return []}}
function showBindings(){
  $('#bindings').innerHTML=edit.device<0?`<div class="binding">${labels.map((v,i)=>`<button data-action="bind-${i}">${v}<kbd>${rebinding===i?'Taste …':esc(keyName(edit.keys[i]))}</kbd></button>`).join('')}</div>`:
    `<p>${pads()[edit.device]?'Verbunden':'Noch nicht erkannt. Drücke eine Taste am Gamepad.'}</p><small>RT / A · Gas  &nbsp; LT / B · Bremsen<br>Stick / Steuerkreuz · Lenken<br>X · Handbremse  &nbsp; Y · Zurücksetzen</small>`;
}
function savePilot(){
  const {i,color,model,device,keys}=edit,name=$('#name').value.trim()||'Pilot '+(i+1);
  const used=profiles.slice(0,lobby?onlineN:localN).filter((_,j)=>j!==i);
  if(device>=0&&used.some(p=>p.device===device))return toast('Dieses Gamepad ist bereits belegt.');
  if(device===-1&&(new Set(keys).size<6||used.some(p=>p.device===-1&&p.keys.some(k=>keys.includes(k)))))return toast('Taste doppelt belegt. Bitte andere Taste wählen.');
  profiles[i]={name,color,model,device,keys};save('profiles',profiles);
  closeModal();
  if(net)net.send({type:'profile',id:lobby.ids[i],player:{name,color,model}});else garage();
}
function mask(p){
  if(dialog.open)return 0;
  if(p.device<0)return p.keys.reduce((n,k,i)=>keys.has(k)?n|(1<<i):n,0);
  const pad=pads()[p.device];if(!pad)return 0;
  const b=i=>pad.buttons[i]?.pressed||pad.buttons[i]?.value>.22;
  return (b(7)||b(0)||b(12)?1:0)|(b(6)||b(1)||b(13)?2:0)|
    (pad.axes[0]<-.28||b(14)?4:0)|(pad.axes[0]>.28||b(15)?8:0)|(b(2)?16:0)|(b(3)?32:0);
}
function begin(r,s){
  closeModal();change('race');race=r;start=s;lastHUD=-1000;lastCall='';keys.clear();
  app.innerHTML=`<div class="race"><div class="hud"><div id="standings"></div>
  <div id="clock"></div><canvas id="map" width="240" height="144"></canvas>${square('pause','pause','Rennmenü','sm')}</div>
  <div class="board"><canvas id="circuit" width="1200" height="720"></canvas><div id="countdown"></div></div></div>`;
  painter=new Painter($('#circuit'),$('#map'),settings.track,roster());
}
function pauseMenu(){
  if(!net){pause=now();engine(null)}
  keys.clear();
  modal(net?'Rennmenü':'Pause',`<p>${net?'Das Rennen läuft weiter. '+(net.hosting?'Wenn du gehst, endet die Lobby für alle.':''):'Die Zeit ist angehalten.'}</p>
  ${profiles.slice(0,net?onlineN:localN).map((p,i)=>`<p>${esc(p.name)} · ${p.device<0?p.keys.map(keyName).map(esc).join(' / '):'Gamepad '+(p.device+1)}</p>`).join('')}<small>Gas / Bremse / Links / Rechts / Handbremse / Zurücksetzen</small>
  ${btn('close','Weiterfahren','flag',true)}${!net?btn('again','Neu starten'):''}${btn('leave','Zum Hauptmenü')}`);
}
function results(){
  if(view!=='results'){closeModal();tone(860,.35)}
  change('results');const ps=roster(),ordered=Game.ranked(race);
  app.innerHTML=`<div class="wrap" id="results"><button class="back" data-action="leave">${icon('left',16)} Hauptmenü</button>
    <div class="title"><h1>Ergebnis</h1><div class="chip">${Game.tracks[settings.track].name} · ${Game.modes[settings.mode]}</div></div>
    <section class="panel scroll"><table><thead><tr><th>Platz</th><th>Fahrer</th><th>Runden</th><th>Gesamt</th><th>Beste Runde</th>${net?'<th>Revanche</th>':''}</tr></thead><tbody>
    ${ordered.map((c,i)=>{
      const p=ps.find(p=>p.id===c.id);
      if(!p)return '';
      return `<tr><td>${c.dnf?'–':i+1}</td><td style="color:${Game.colors[p.color]}">P${p.id} · ${esc(p.name)}</td><td>${c.lap} / ${settings.laps}</td><td>${c.dnf?'DNF':Game.time(c.finish)}</td><td>${Game.time(Game.best(c))}</td>${net?`<td>${p.ready?'✓ Bereit':p.online?'Wartet':'Offline'}</td>`:''}</tr>`;
    }).join('')}</tbody></table></section>
    <div class="footer"><div>${!net||lobby.host?btn('back','Zur Lobby','left'):'Alle Fahrer müssen zustimmen.'}</div>
    ${btn('again',net&&ps.filter(p=>localIndex(p)>=0).every(p=>p.ready)?'Zusage zurücknehmen':'Revanche','flag',true)}</div></div>`;
}
function frame(){
  requestAnimationFrame(frame);
  if(view!=='race'||pause)return;
  const elapsed=(net?net.clock():now())-start;
  const masks=profiles.slice(0,net?onlineN:localN).map(mask);
  let visual;
  if(net){
    if(!pred?.latest)return;
    visual=pred.frame(masks);
  }else{
    const target=Math.min(race.tick+120,Math.floor(elapsed*Game.HZ/1000));
    const input=Object.fromEntries(masks.map((m,i)=>[i+1,m]));
    while(race.tick<target&&!Game.done(race))Game.step(race,input);
    if(Game.done(race))return results();
    visual=race;
  }
  painter.draw(visual);
  const countdown=elapsed<0?String(Math.min(3,Math.ceil(-elapsed/1000))):elapsed<780?'LOS!':'';
  if(countdown!==lastCall){lastCall=countdown;$('#countdown').textContent=countdown;if(countdown)tone(elapsed<0?390:780,.22)}
  if(now()-lastHUD>70){
    lastHUD=now();engine(visual.cars.find(c=>net?lobby.ids.includes(c.id):true));
    const ps=roster();
    $('#standings').innerHTML=Game.ranked(race).map((c,i)=>{
      const p=ps.find(p=>p.id===c.id),v=visual.cars.find(x=>x.id===c.id);
      if(!p)return '';
      const state=c.finish?Game.time(c.finish):c.dnf?'DNF':!net||p.online?`Runde ${Math.min(c.lap+1,settings.laps)}/${settings.laps} · ${v.dirt?'Dirt':v.drift?'Drift':Math.round(Math.hypot(v.vx,v.vy)*.8)+' km/h'}`:'Getrennt';
      return `<div class="score" style="--car:${Game.colors[p.color]}"><b>${i+1}. P${p.id} ${esc(p.name)}</b><span>${state}</span></div>`;
    }).join('');
    const left=Math.ceil((Math.min(race.limit,race.deadline||Infinity)-race.tick)/Game.HZ);
    $('#clock').innerHTML=Game.time(Math.max(0,elapsed*Game.HZ/1000))+`<br><small>${left<=60?'Noch '+left+' s':net?(net.rtt??'–')+' ms':Game.tracks[settings.track].name}</small>`;
  }
}
async function invite(){
  const address=location.protocol==='file:'?'https://tumbeldor.github.io/Apex-Drifters/':location.origin+location.pathname;
  const link=address+'#'+lobby.code;
  try{await navigator.clipboard.writeText(link);toast('Einladungslink kopiert')}
  catch{modal('Einladungslink',`<input id="link" readonly value="${esc(link)}"><p>Link kopieren oder den Code ${esc(lobby.code)} weitergeben.</p>`);$('#link').select()}
}
function changeReady(p,value){
  if(value&&deviceConflict(onlineN))return toast('Doppelt belegte Steuerung. Bitte mit dem Stift ändern.');
  net.send({type:'ready',id:p.id,value})}
function act(action){
  const [id,n]=action.split('-'),i=Number(n);
  if(id!=='sound')tone();
  switch(id){
    case 'local':garage();break;
    case 'host':entry(false);break;
    case 'join':entry(true);break;
    case 'connect':connect();break;
    case 'invite':invite();break;
    case 'sound':sound=!sound;tone();save('sound',sound);toolBar();break;
    case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>toast('Vollbild ist nicht verfügbar.'));break;
    case 'options':options();break;
    case 'saveOptions':{
      const value=$('#url').value.trim();
      if(value)try{
        const u=new URL(value);
        if(!['wss:','ws:'].includes(u.protocol)||u.username||u.password||u.hash||u.search||u.protocol==='ws:'&&location.protocol==='https:')throw Error();
      }catch{return toast('Bitte eine gültige WebSocket-Adresse ohne Zugangsdaten eintragen.')}
      url=value;save('server',url);closeModal();break;
    }
    case 'instructions':instructions();break;
    case 'close':closeModal();break;
    case 'leave':home();break;
    case 'prev':case 'next':setSettings({track:Game.mod(settings.track+(id==='prev'?-1:1),3)});break;
    case 'add':{
      const p=profiles[localN];
      while(profiles.slice(0,localN).some(v=>v.color===p.color))p.color=(p.color+1)%Game.colors.length;
      localN++;garage();break;
    }
    case 'remove':localN--;garage();break;
    case 'edit':editPilot(i);break;
    case 'color':edit.color=i;paintPilot();break;
    case 'bind':rebinding=i;showBindings();break;
    case 'savePilot':savePilot();break;
    case 'ready':{
      const p=lobby.players.find(p=>p.id===i);changeReady(p,!p.ready);break;
    }
    case 'start':
      if(!net&&deviceConflict(localN))return toast('Doppelt belegte Steuerung. Bitte mit dem Stift ändern.');
      if(net)net.send({type:'start'});else begin(Game.create(settings,roster()),now()+3000);break;
    case 'pause':pauseMenu();break;
    case 'again':{
      if(!net){begin(Game.create(settings,roster()),now()+3000);break}
      const own=lobby.players.filter(p=>localIndex(p)>=0),yes=!own.every(p=>p.ready);
      own.filter(p=>p.ready!==yes).forEach(p=>changeReady(p,yes));break;
    }
    case 'back':if(net)net.send({type:'back'});else garage();break;
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-action]');if(button&&!button.disabled)act(button.dataset.action);
});
document.addEventListener('change',e=>{
  const v=Number(e.target.value);
  switch(e.target.id){
    case 'mode':setSettings({mode:v});break;
    case 'laps':setSettings({laps:v+1});break;
    case 'model':edit.model=v;paintPilot();break;
    case 'device':edit.device=v-1;rebinding=-1;showBindings();break;
  }
});
window.addEventListener('keydown',e=>{
  if(dialog.open){
    if(rebinding>=0&&e.code!=='Escape'){
      e.preventDefault();edit.keys[rebinding]=e.code;rebinding=-1;showBindings();
    }else if(e.key==='Enter'&&e.target.tagName==='INPUT'){
      e.preventDefault();act(e.target.id==='name'?'savePilot':e.target.id==='url'?'saveOptions':e.target.id==='link'?'close':'connect');
    }
    return;
  }
  if(view==='race'){
    if(e.code==='Escape'&&!e.repeat){e.preventDefault();pauseMenu();return}
    if(profiles.some(p=>p.keys.includes(e.code))){e.preventDefault();keys.add(e.code)}
  }else if(view==='home'){
    const items=all('.menuBtn'),i=items.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();items[Game.mod((i<0?0:i)+(e.key==='ArrowDown'?1:-1),3)].focus();
    }else if(e.key==='Enter'&&document.activeElement===document.body)act('local');
  }else if(e.code==='Escape')home();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('gamepaddisconnected',()=>toast('Gamepad getrennt. Bitte wieder verbinden.'));
window.addEventListener('gamepadconnected',()=>{if(edit)showBindings();else toast('Gamepad verbunden')});
document.addEventListener('visibilitychange',()=>{
  keys.clear();
  if(document.hidden&&view==='race'&&!net&&!dialog.open)pauseMenu();
});
const invitation=location.hash.slice(1).toUpperCase();
home();if(/^[SP][A-HJ-NP-Z2-9]{7}$/.test(invitation))entry(true,invitation);
requestAnimationFrame(frame);
