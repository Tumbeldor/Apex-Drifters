'use strict';
const shapes={
  flag:'<path fill="currentColor" stroke="none" d="M2 2h2v20H2zm3 0h16v13H5zm1 1v3h3V3zm6 0v3h4V3zm4 3v4h4V6zM9 6v4h3V6zm-3 4v4h3v-4zm6 0v4h4v-4z" fill-rule="evenodd"/>',
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 9h18M3 15h18"/>',
  join:'<path d="M13 3h7v18h-7M3 12h12m-5-5 5 5-5 5"/>',
  gear:'<path d="m9 3 1-1h4l1 3 2 1 3-.3 2 4-2 2v2l2 2-2 4-3-.6-2 1-1 2h-4l-1-2-2-1-3 .5-2-4 2-2v-2l-2-2 2-4 3 .3 2-1z"/><circle cx="12" cy="12.5" r="3.5"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  arrow:'<path d="m8 5 7 7-7 7" stroke-width="3"/>',
  left:'<path d="m15 5-7 7 7 7" stroke-width="3"/>',
  close:'<path d="M5 5l14 14m0-14L5 19"/>',
  edit:'<path d="m4 15 13-13 5 5L9 20l-6 1zm10-10 5 5"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  copy:'<path d="M8 8h13v13H8zM15 5V2H2v13h3"/>',
  pad:'<path d="M8 6h8c3 0 4 1 5 6l1 5q-1 5-6-1H8q-5 6-6 1l1-5q1-6 5-6zM6 11h5m-2.5-2.5v5M15 12h.2M18 10h.2"/>',
  pause:'<path stroke-width="5" d="M8 4v16M16 4v16"/>'
};
function icon(k,n=22){return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">'+shapes[k]+'</svg>'}
function wordmark(){
  const glyphs={
    A:'M0 94V22L21 0H86V94H58V67H28V94ZM28 44H58V23H34L28 29Z',
    P:'M0 94V0H73L86 13V50L71 65H28V94ZM28 43H55L59 39V24H28Z',
    E:'M0 94V0H86V22H28V36H76V56H28V72H86V94Z',
    X:'M0 0H33L45 26L56 0H87L60 46L88 94H55L42 67L30 94H-2L26 46Z',
    D:'M0 94V0H67L86 18V76L68 94ZM28 71H54L58 67V27L54 23H28Z',
    R:'M0 94V0H72L86 14V45L71 59L88 94H56L42 62H28V94ZM28 40H55L59 36V23H28Z',
    I:'M0 0H30V94H0Z',F:'M0 0H84V23H28V38H75V59H28V94H0Z',
    T:'M0 0H86V24H57V94H29V24H0Z',
    S:'M0 94V71H58V58H14L0 44V14L14 0H86V22H28V35H72L86 49V80L72 94Z'
  };
  function line(str,id,x,y,sx,sy){
    let ox=0;
    const d=[...str].map(k=>{const out='<path transform="translate('+ox+',0)" d="'+glyphs[k]+'"/>'; ox+=k==='I'?39:94;return out}).join('');
    return '<g transform="translate('+x+' '+y+') skewX(-14) scale('+sx+' '+sy+')" fill-rule="evenodd"><g id="'+id+'">'+d+'</g></g>';
  }
  return `<svg role="img" aria-label="Apex Drifters" class="logo" viewBox="0 0 470 203" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="top" x2="0" y2="1"><stop stop-color="#fffdec"/><stop offset=".54" stop-color="#fff"/><stop offset=".55" stop-color="#d8d3f0"/><stop offset="1" stop-color="#b9abd6"/></linearGradient><linearGradient id="hot" x2="0" y2="1"><stop stop-color="#fff491"/><stop offset=".12" stop-color="#ffce39"/><stop offset=".56" stop-color="#ff842d"/><stop offset=".57" stop-color="#ff6031"/><stop offset="1" stop-color="#ff3150"/></linearGradient></defs>
  <g stroke="#120b23" stroke-width="12" stroke-linejoin="round">${line('APEX','toptext',86,10,1,1.08)}${line('DRIFTERS','bottomtext',30,120,.614,.715)}</g>
  <g transform="translate(86 10) skewX(-14) scale(1 1.08)"><use href="#toptext" fill="#6a4479" transform="translate(0 6)"/><use href="#toptext" fill="url(#top)"/></g>
  <g transform="translate(30 120) skewX(-14) scale(.614 .715)"><use href="#bottomtext" fill="#a61b4b" transform="translate(0 9)"/><use href="#bottomtext" fill="url(#hot)"/></g>
  <path fill="#fff" d="M16 42h71l-4 12H49zm-10 24h71l-4 12H35zM0 90h70l-3 12H29z"/></svg>`;
}
function carSprite(s,p,x,y,a,scale=1){
  const color=Game.colors[p.color];
  s.save();s.translate(x,y);s.rotate(a);s.scale(scale,scale);
  const rect=(x,y,w,h,c)=>{s.fillStyle=c;s.fillRect(x,y,w,h)};
  const glass='#191d38',model=p.model;
  rect(-16,-9,32,18,'#0c0a19');rect(-14,-10,27,20,'#13122c');
  for(const i of [-10,7]){rect(i,-11,7,4,'#0d0e1b');rect(i,7,7,4,'#0d0e1b')}
  rect(-15,-8,30,16,color);rect(-12,-9,24,18,color);
  rect(-12,-9,24,2,'#ffffff77');rect(-13,6,26,3,'#20082260');
  if(model===1){rect(-14,-3,28,2,'white');rect(-14,1,28,2,'white')}
  if(model===2){rect(8,-5,4,10,glass);rect(-13,-6,9,12,'#353249')}
  rect(-10,-7,17,14,glass);rect(6,-6,3,12,glass);
  rect(4,-5,3,10,'#426281');rect(4,-5,2,6,'#92cfee');
  rect(-6,-6,9,12,color);rect(-6,-6,9,2,'#ffffff88');rect(-5,5,8,2,'#0006');
  if(model===1)rect(-6,-2,9,4,'#faf1dc');
  rect(13,-7,2,5,'#fff9c7');rect(13,2,2,5,'#fff9c7');
  rect(-16,-7,2,5,'#ff334c');rect(-16,2,2,5,'#ff334c');
  if(model!==2){rect(-14,-10,3,20,glass);rect(-14,-10,1,20,'#9b93b2')}
  s.restore();
}
function miniature(canvas,p){
  canvas.width=160;canvas.height=100;
  carSprite(canvas.getContext('2d'),p,80,50,0,4);
}
const courses=[];
function pathLine(ctx,t,width,color,dash=[]){
  ctx.beginPath();for(const p of t.path)ctx.lineTo(p.x,p.y);ctx.closePath();
  ctx.setLineDash(dash);ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
}
function course(index){
  if(courses[index])return courses[index];
  const canvas=document.createElement('canvas'),t=Game.tracks[index];
  canvas.width=1200;canvas.height=720;
  const s=canvas.getContext('2d');
  let seed=index+81;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{s.fillStyle=c;s.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const circle=(x,y,r,c)=>{s.beginPath();s.arc(x,y,r,0,Math.PI*2);s.fillStyle=c;s.fill()};
  const ground=['#579957','#dab174','#c47952'][index];
  rect(0,0,1200,720,ground);
  for(let i=0;i<650;i++)circle(random()*1200,random()*720,8+random()*54,i%2?'#22233209':'#fff79d0d');
  for(let i=0;i<45000;i++)rect(random()*1200,random()*720,2+Math.floor(random()*5),2,i%5?'#30193216':'#ffff9933');
  if(index!==2){
    const x=index?578:626,y=index?422:428;
    s.save();s.translate(x,y);s.scale(index?1.33:1.75,1);
    circle(0,0,89,'#553c352b');circle(0,0,82,'#e1c383');circle(0,0,76,'#83decb');circle(0,0,68,'#32aab4');circle(-3,4,55,'#30889e');
    for(let i=0;i<60;i++)rect(random()*90-47,random()*75-38,random()*8+1,2,'#ccfffbbb');
    s.restore();
  }
  function tree(x,y,z){
    s.save();s.translate(x,y);s.scale(z,z);
    circle(4,4,18,'#100e2538');
    if(index===0){
      const palette=random()>.5?['#163b38','#236047','#399158','#8bb958']:['#103c3d','#19534a','#247354','#68aa59'];
      for(let j=0;j<3;j++){
        const w=17-j*3,h=10-j*10;
        rect(-w,h-8,w*2,9,palette[0]);rect(2-w,h-12,w*2-4,9,palette[1]);
        rect(5-w,h-17,w*2-10,9,palette[2]);rect(8-w,h-20,w-6,9,palette[3]);
      }
    }else if(index===1){
      for(let j=0;j<7;j++){
        s.rotate(Math.PI*2/7);rect(0,-4,20,9,'#285543');rect(5,-6,12,7,'#4e983d');rect(16,-3,8,5,'#92ad48');
      }
      circle(0,0,5,'#ddd15a');
    }else{
      rect(-6,-17,13,34,'#884638');rect(-9,-16,11,30,'#337054');rect(-7,-16,3,29,'#80a458');
      rect(-16,-3,27,6,'#31654b');rect(-16,-12,5,12,'#57934c');rect(9,-9,5,12,'#598f58');
    }
    s.restore();
  }
  for(let i=0;i<580;i++){
    const x=random()*1200,y=random()*720;
    if(Game.nearest(t,x,y).d<90||index!==2&&Math.hypot((x-(index?578:626))/(index?1.33:1.75),y-428)<95)continue;
    if(random()<.66)tree(x,y,.5+random()*.72);
    else {rect(x-9,y,22,10,'#523c4977');rect(x-12,y-5,20,11,index===2?'#974839':'#66716b');rect(x-9,y-9,15,8,index===2?'#e0955b':'#b2b99a')}
  }
  pathLine(s,t,137,'#46303a32');pathLine(s,t,129,index===2?'#e0a163':'#ba8959');
  pathLine(s,t,119,'#dca663');
  for(let i=0;i<6500;i++){
    const p=t.path[Math.floor(random()*480)],d=(random()<.5?1:-1)*(51+random()*15);
    rect(p.x-d*Math.sin(p.a),p.y+d*Math.cos(p.a),3,2,i%2?'#67393566':'#ffdf8966');
  }
  pathLine(s,t,108,'#37303a');pathLine(s,t,104,'#fff3d3');pathLine(s,t,104,'#e64b46',[17,17]);
  pathLine(s,t,92,'#373549');pathLine(s,t,86,'#4b4959');pathLine(s,t,78,'#575564');
  pathLine(s,t,2,'#c8bac078',[17,18]);
  for(let i=0;i<16500;i++){
    const p=t.path[Math.floor(random()*480)],d=(random()-.5)*88;
    rect(p.x-d*Math.sin(p.a),p.y+d*Math.cos(p.a),2,1,i%2?'#09072921':'#fff9e112');
  }
  s.save();s.translate(t.path[0].x,t.path[0].y);s.rotate(t.path[0].a);
  for(let i=0;i<3;i++)for(let j=0;j<18;j++)rect(5*i,-45+5*j,5,5,(i+j)%2?'#0c0a1e':'white');
  for(const x of [-10,-50])for(const y of [-18,18]){
    rect(x,y-12,2,24,'#fcf2d9');rect(x-25,y-12,25,2,'#fcf2d9');rect(x-25,y+12,25,2,'#fcf2d9');
  }
  for(const x of [38,62,86]){
    s.beginPath();s.moveTo(x,-11);s.lineTo(x+10,0);s.lineTo(x,11);s.strokeStyle='#ffdc63';s.lineWidth=5;s.stroke();
  }
  s.restore();
  for(let k=1;k<16;k++){
    const p=t.path[k*30];s.save();s.translate(p.x+Math.sin(p.a)*72,p.y-Math.cos(p.a)*72);s.rotate(p.a);
    rect(-15,-4,30,12,'#241932');rect(-14,-5,28,9,'#ffca41');
    for(let j=-10;j<13;j+=8){rect(j,-4,3,3,'#241932');rect(j+3,-1,3,3,'#241932');rect(j,2,3,2,'#241932')}
    s.restore();
  }
  courses[index]=canvas;return canvas;
}
class Painter{
  constructor(board,map,track,players){
    this.s=board.getContext('2d');this.m=map.getContext('2d');this.bg=course(track);
    this.t=Game.tracks[track];this.players=players;this.particles=[];this.last=-1;
    this.trail=document.createElement('canvas');this.trail.width=1200;this.trail.height=720;
  }
  draw(r){
    const {s,m,t}=this,step=r.tick!==this.last;this.last=r.tick;
    s.drawImage(this.bg,0,0);s.drawImage(this.trail,0,0);
    m.clearRect(0,0,240,144);m.save();m.scale(.2,.2);pathLine(m,t,36,'#9588ba');
    for(const c of r.cars){
      const p=this.players.find(p=>p.id===c.id);
      if(!p)continue;
      if(step&&!c.finish&&!c.dnf&&(c.drift||c.dirt&&Math.hypot(c.vx,c.vy)>30)){
        const a=this.trail.getContext('2d');
        if(c.drift){a.save();a.translate(c.x,c.y);a.rotate(c.a);a.fillStyle='#13132552';a.fillRect(-14,-9,6,3);a.fillRect(-14,6,6,3);a.restore()}
        this.particles.push({x:c.x-14*Math.cos(c.a),y:c.y-14*Math.sin(c.a),dirt:c.dirt,life:18});
      }
      s.save();s.globalAlpha=c.dnf?.2:c.finish?.55:1;
      s.fillStyle='#09041566';s.beginPath();s.ellipse(c.x+3,c.y+5,18,11,c.a,0,Math.PI*2);s.fill();
      carSprite(s,p,c.x,c.y,c.a,1.08);
      const labelBelow=c.y<40||r.cars.some(o=>o.id!==c.id&&Math.abs(o.x-c.x)<28&&o.y<c.y&&c.y-o.y<51);
      const labelY=c.y+(labelBelow?20:-37);
      s.fillStyle='#100c23';s.fillRect(c.x-13,labelY,26,17);
      s.textAlign='center';s.font='14px Chakra';s.fillStyle=Game.colors[p.color];s.fillText(c.finish?'✓':'P'+c.id,c.x,labelY+13);
      const gate=t.path[c.gate%Game.N],dist=Math.hypot(c.x-gate.x,c.y-gate.y);
      if(!c.finish&&dist>118){
        s.save();s.translate(c.x,c.y);s.rotate(Math.atan2(gate.y-c.y,gate.x-c.x));
        s.fillStyle='#ffe455';s.beginPath();s.moveTo(40,0);s.lineTo(26,-7);s.lineTo(26,7);s.fill();s.restore();
        s.strokeStyle=Game.colors[p.color];s.lineWidth=4;s.beginPath();s.arc(gate.x,gate.y,14,0,Math.PI*2);s.stroke();
      }
      s.restore();m.fillStyle=Game.colors[p.color];m.beginPath();m.arc(c.x,c.y,39,0,Math.PI*2);m.fill();
    }
    m.restore();
    for(const d of this.particles){
      s.globalAlpha=d.life/32;s.fillStyle=d.dirt?'#e7b072':'#e3dbfa';
      const w=20-d.life;s.fillRect(d.x-w/2,d.y-w/2,w,w);if(step){d.y-=.4;d.life--}
    }
    this.particles=this.particles.filter(p=>p.life>0);s.globalAlpha=1;
  }
}
