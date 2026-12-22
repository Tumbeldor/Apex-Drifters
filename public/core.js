// Identical physics on the referee, in the local game and in prediction.
(function (root) {
  "use strict";
  const HZ=60, W=1200, H=720, N=480, WIDTH=92, DT=1/HZ;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const mod=(a,b)=>((a%b)+b)%b;
  const colors=['#ff4949','#43d9ff','#ffc745','#82ed84','#ca89ff','#ff7bbf','#eeeeef','#ff9138'];
  const models=['Falke GT','Viper RS','Blitz XR'];
  const modes=['Rundkurs','Zeitfahren'];
  const tracks=[
    {name:'Alpenring',area:'Österreich',level:'Leicht',points:[[560,605],[875,605],[1040,542],[1090,388],[1040,235],[875,154],[708,203],[560,276],[440,226],[337,123],[202,119],[109,246],[120,432],[244,582]]},
    {name:'Costa Sol',area:'Spanien',level:'Mittel',points:[[550,610],[838,610],[1030,560],[1090,445],[960,345],[835,300],[846,200],[754,102],[564,132],[473,266],[342,244],[229,178],[112,289],[134,500],[260,592]]},
    {name:'Red Canyon',area:'USA',level:'Schwer',points:[[570,610],[913,610],[1087,536],[1072,379],[971,318],[866,414],[746,420],[729,292],[795,144],[642,96],[462,140],[320,103],[136,148],[113,288],[270,341],[443,306],[505,391],[344,503],[361,594]]}
  ];

  // Closed Catmull-Rom curve resampled by arc length. Index 0 is the finish.
  function makeTrack(t){
    const points=t.points,L=points.length, raw=[];
    let length=0;
    for(let i=0;i<=L*100;i++){
      const n=Math.floor(i/100),u=i/100-n;
      const [a,b,c,d]=[-1,0,1,2].map(j=>points[mod(n+j,L)]);
      const [x,y]=[0,1].map(k=>b[k]+0.5*u*((c[k]-a[k])+u*((2*a[k]-5*b[k]+4*c[k]-d[k])+u*(3*(b[k]-c[k])+d[k]-a[k]))));
      if(i)length+=Math.hypot(x-raw[i-1].x,y-raw[i-1].y);
      raw.push({x,y,length});
    }
    const path=[];let j=1;
    for(let i=0;i<N;i++){
      const s=i*length/N;
      while(raw[j].length<s)j++;
      const a=raw[j-1],b=raw[j],f=(s-a.length)/(b.length-a.length);
      path.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
    }
    path.forEach((p,i)=>{
      const a=path[mod(i-1,N)],b=path[(i+1)%N];
      p.a=Math.atan2(b.y-a.y,b.x-a.x);
    });
    return {...t,path,length};
  }
  tracks.forEach((t,i)=>tracks[i]=makeTrack(t));
  function nearest(t,x,y){
    let best=Infinity,index=0;
    for(let i=0;i<N;i++){
      const p=t.path[i],d=(x-p.x)**2+(y-p.y)**2;
      if(d<best){best=d;index=i}
    }
    return {i:index,d:Math.sqrt(best)};
  }
  function place(t,i,offset=0){
    const p=t.path[mod(i,N)];
    return {x:p.x-Math.sin(p.a)*offset,y:p.y+Math.cos(p.a)*offset,a:p.a,vx:0,vy:0,turn:0,drift:false,dirt:false};
  }
  function create(settings,players){
    const t=tracks[settings.track];
    return {tick:0,settings:{...settings},limit:HZ*180*settings.laps,
      cars:players.map((p,j)=>({
        id:p.id,...place(t,j<2?-5:-12,j%2?18:-18),progress:j<2?-5:-12,
        gate:0,lap:0,last:0,times:[],finish:0,dnf:false,reset:0,mask:0
      }))};
  }
  function move(c,mask,t,tick){
    // Bit mask: throttle, reverse/brake, left, right, handbrake, recover.
    if(mask&32 && !(c.mask&32) && tick>=c.reset){
      Object.assign(c,place(t,c.gate-5));c.progress=c.gate-5;c.reset=tick+HZ*3;
    }
    c.mask=mask;
    const {d}=nearest(t,c.x,c.y);
    c.dirt=d>WIDTH/2;
    const speed=Math.hypot(c.vx,c.vy),cos=Math.cos(c.a),sin=Math.sin(c.a);
    let forward=cos*c.vx+sin*c.vy;
    const side=cos*c.vy-sin*c.vx;
    const steer=((mask&8)?1:0)-((mask&4)?1:0),hand=!!(mask&16);
    c.turn+=(steer-c.turn)*0.29;
    c.drift=!c.dirt && (speed>90 && hand || speed>196 && Math.abs(c.turn)>.65 || speed>150 && Math.abs(side)>57);
    const rate=(3.8-Math.min(speed/260,1)*.86)+(hand?.86:0);
    c.a+=c.turn*rate*DT*clamp(speed/43,0,1)*(forward<0?-1:1);
    if(mask&2)forward-=DT*(forward>0?340:134);
    else if(mask&1) forward+=DT*(forward<0?315:182);
    forward*=Math.exp(-DT*((mask&3)?.28:1.04));
    if(hand)forward*=.985;
    if(c.dirt)forward*=Math.exp(-DT*(Math.abs(forward)>108?5:1.38));
    forward=clamp(forward,-94,262);
    const grip=c.dirt?5.4:hand?2.45:c.drift?4.8:12.5;
    const lateral=side*Math.exp(-DT*grip);
    const ca=Math.cos(c.a),sa=Math.sin(c.a);
    c.vx=ca*forward-sa*lateral;c.vy=sa*forward+ca*lateral;
    c.x+=DT*c.vx;c.y+=DT*c.vy;
  }
  function collide(a,b){
    let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d>=23)return;
    if(!d){dx=1;dy=0;d=.0001}else{dx/=d;dy/=d}
    const sep=(23-d)*.5;
    a.x-=sep*dx;a.y-=sep*dy;b.x+=sep*dx;b.y+=sep*dy;
    const impulse=Math.min(0,(b.vx-a.vx)*dx+(b.vy-a.vy)*dy)*.72;
    a.vx+=impulse*dx;a.vy+=impulse*dy;b.vx-=impulse*dx;b.vy-=impulse*dy;
  }
  function step(r,inputs){
    const t=tracks[r.settings.track],active=r.cars.filter(c=>!c.finish&&!c.dnf);
    r.tick++;
    for(const c of active)move(c,inputs[c.id]||0,t,r.tick);
    if(!r.settings.mode)for(let k=0;k<4;k++)for(let i=0;i<active.length;i++)
      for(let j=i+1;j<active.length;j++)collide(active[i],active[j]);
    for(const c of active){
      if(c.x<15||c.x>W-15)c.vx*=-.4;
      if(c.y<15||c.y>H-15)c.vy*=-.4;
      c.x=clamp(c.x,15,W-15);c.y=clamp(c.y,15,H-15);
      const {i,d}=nearest(t,c.x,c.y);
      // Signed distance to the next ordered gate. No progress from cutting across the infield.
      const offset=mod(i-c.gate+N/2,N)-N/2;
      if(d<WIDTH/2+17 && offset>=-18 && offset<=6){
        const prev=c.progress;c.progress=c.gate+offset;
        const p=t.path[c.gate%N];
        if(offset>=0 && prev<c.gate && c.vx*Math.cos(p.a)+c.vy*Math.sin(p.a)>0){
          if(c.gate>0 && c.gate%N===0){
            c.times.push(r.tick-c.last);c.last=r.tick;
            if(++c.lap===r.settings.laps){c.finish=r.tick;c.vx=c.vy=0}
          }
          c.gate+=12;
        }else if(offset>=0)c.progress=prev;
      }
    }
    if(!r.deadline&&r.cars.some(c=>c.finish))r.deadline=r.tick+60*HZ;
    if(r.tick>=Math.min(r.limit,r.deadline||Infinity))for(const c of r.cars)if(!c.finish)c.dnf=true;
  }
  const done=r=>r.cars.every(c=>c.dnf||c.finish);
  const best=c=>c.times.length?Math.min(...c.times):Infinity;
  function ranked(r){
    return [...r.cars].sort((a,b)=>Number(a.dnf)-Number(b.dnf)||
      (r.settings.mode?best(a)-best(b):0)||(a.finish||Infinity)-(b.finish||Infinity)||b.progress-a.progress||a.id-b.id);
  }
  function time(ticks){
    if(!Number.isFinite(ticks))return '–';
    const ms=Math.round(Math.max(0,ticks)*1000/HZ);
    return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
  }
  const api={HZ,W,H,N,WIDTH,DT,clamp,mod,tracks,colors,models,modes,nearest,place,create,step,done,ranked,best,time};
  if(typeof module!=='undefined')module.exports=api;else root.Game=api;
})(globalThis);
