'use strict';
const fs=require('node:fs');
const path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const load=file=>fs.readFileSync('public/'+file,'utf8');
const read64=file=>fs.readFileSync('public/'+file).toString('base64');
const endpoint=process.env.APEX_SERVER||'';
if(endpoint){
  const u=new URL(endpoint);
  if(u.protocol!=='wss:'||u.username||u.password||u.search||u.hash||u.href!==endpoint)throw Error('APEX_SERVER must be a public canonical wss:// URL without credentials or query string');
}
fs.rmSync('dist',{recursive:true,force:true});fs.cpSync('public','dist',{recursive:true});
const config='window.APEX_SERVER='+JSON.stringify(endpoint)+';';
fs.writeFileSync('dist/config.js',config);
const css=load('style.css').replace(/url\(([^)]+)\)/g,(_,src)=>'url(data:'+(src.endsWith('png')?'image/png':'font/woff2')+';base64,'+read64(src)+')');
const credits=fs.readdirSync('public/assets').filter(n=>n.endsWith('.txt')).map(n=>load('assets/'+n)).join('\n').replaceAll('-->','-- >');
const html=load('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
   const js=src==='config.js'?config:load(src);
   return '<script>\n'+js.replace(/<\/script/gi,'<\\/script').replace(/^\/\/# sourceMappingURL=.*$/gm,'')+'\n</script>';
 }).replace('</body>',()=>'<!--\n'+credits+'\n-->\n</body>');
fs.writeFileSync('dist/Apex-Drifters.html',html);
fs.writeFileSync('dist/.nojekyll','');
console.log('GitHub Pages and portable HTML built in dist/');
