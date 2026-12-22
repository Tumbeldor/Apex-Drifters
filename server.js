'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {WebSocketServer,WebSocket}=require('ws');
const {Referee}=require('./public/referee');
function serve({origins=process.env.ALLOWED_ORIGINS||'',port=Number(process.env.PORT||8080),host='0.0.0.0'}={}){
  const allowed=origins.split(',').map(s=>s.trim()).filter(Boolean);
  const ref=new Referee(),ws=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
  const base=path.join(__dirname,'public');
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
  const server=http.createServer((req,res)=>{
    let pathname;
    try{pathname=new URL(req.url,'http://localhost').pathname}catch{return res.writeHead(400).end()}
    if(pathname==='/health')return res.writeHead(200).end('ok');
    if(pathname==='/config.js')return res.writeHead(200,{'Content-Type':mime['.js']}).end("window.APEX_SERVER='same-origin';");
    if(pathname==='/')pathname='/index.html';
    const file=path.resolve(base,'.'+pathname);
    if(!file.startsWith(base+path.sep)||!mime[path.extname(file)])return res.writeHead(404).end();
    fs.readFile(file,(err,body)=>{
      if(err)return res.writeHead(404).end();
      res.writeHead(200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}).end(body);
    });
  });
  const attempts=new Map();
  server.on('upgrade',(req,socket,head)=>{
    const origin=req.headers.origin||'';
    const ip=req.socket.remoteAddress,now=Date.now();
    let rate=attempts.get(ip);
    if(!rate||now-rate.at>60000){rate={at:now,n:0};attempts.set(ip,rate)}
    if(req.url!=='/ws'||(allowed.length&&!allowed.includes(origin))||++rate.n>100||ws.clients.size>=800){
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
    }
    ws.handleUpgrade(req,socket,head,s=>{
      const channel=ref.connect(msg=>{
        if(s.readyState!==WebSocket.OPEN)return;
        if(s.bufferedAmount>262144){s.terminate();return}
        s.send(JSON.stringify(msg));
      },()=>s.close());
      s.on('message',(data,binary)=>{
        if(binary)return s.close(1003);
        let msg;try{msg=JSON.parse(data.toString())}catch{return s.close(1007)}
        channel.receive(msg);
      });
      s.on('error',()=>s.terminate());
      s.on('close',channel.disconnect);
    });
  });
  const interval=setInterval(()=>ref.pump(),8);
  const cleanup=setInterval(()=>{for(const [ip,r] of attempts)if(Date.now()-r.at>=60000)attempts.delete(ip)},60000);
  server.listen(port,host);
  return {server,ref,ws,stop(){
    clearInterval(interval);clearInterval(cleanup);
    for(const s of ws.clients)s.terminate();
    ws.close();server.close();
  }};
}
if(require.main===module){
  const arg=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:undefined;
  const app=serve({host:arg('--host'),port:Number(arg('--port')||process.env.PORT||8080)});
  app.server.on('listening',()=>console.log('Apex Drifters · http://localhost:'+app.server.address().port));
}
module.exports={serve};
