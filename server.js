const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000, T=path.join(__dirname,'node_modules','three'), rooms={};
const srv=http.createServer((q,r)=>{
  const u=q.url.split('?')[0];
  const send=(type,body)=>{r.writeHead(200,{'Content-Type':type+';charset=utf-8'});r.end(body)};
  const fail=()=>{r.writeHead(404);r.end()};
  if(u==='/') return send('text/html',fs.readFileSync(path.join(__dirname,'jogo-v16.html'),'utf8')
    .replaceAll('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','/three/build/three.min.js')
    .replaceAll('https://cdn.jsdelivr.net/npm/three@0.128.0/','/three/')
    .replace(/<\/body>(?![\s\S]*<\/body>)/,'<script src="/mp.js"></script><script src="/touch.js"></script></body>'));
  if(u==='/mp.js'||u==='/touch.js') return send('text/javascript',fs.readFileSync(path.join(__dirname,u.slice(1))));
  if(u.startsWith('/three/')){const f=path.join(T,u.slice(7));
    if(f.startsWith(T+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()) return send('text/javascript',fs.readFileSync(f));}
  fail();
});
const out=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const all=(R,m)=>R.p.forEach(w=>out(w,m));
const lobby=R=>R.p.forEach((w,i)=>out(w,{t:'lobby',code:R.code,slot:i,names:R.p.map(x=>x&&x.name)}));
function leave(ws){const R=ws.room;if(!R)return;ws.room=null;const i=R.p.indexOf(ws),o=R.p[1-i];
  delete rooms[R.code];if(o){o.room=null;out(o,{t:'gone',who:ws.name});}}
function start(R){R.hp=[100,100];R.live=true;R.ready=[false,false];R.st=[0,1].map(()=>({dano:0,tiros:0,acertos:0,head:0,kills:0}));all(R,{t:'start',map:R.map});}
new WebSocketServer({server:srv,maxPayload:4096}).on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('close',()=>leave(ws));
  ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
    if(!m)return;
    const name=String(m.name||'Jogador').slice(0,14);
    if(m.t==='create'){leave(ws);let c;do c=String(1000+Math.random()*9000|0);while(rooms[c]);
      ws.name=name;ws.room=rooms[c]={code:c,p:[ws,null],map:'arena',ready:[]};return lobby(ws.room);}
    if(m.t==='join'){const R=rooms[m.code];
      if(!R)return out(ws,{t:'err',msg:'Sala não existe'});
      if(R.p[1]||R.p[0]===ws)return out(ws,{t:'err',msg:'Sala cheia'});
      leave(ws);ws.name=name;ws.room=R;R.p[1]=ws;return lobby(R);}
    const R=ws.room;if(!R)return;const i=R.p.indexOf(ws),o=R.p[1-i];
    if(m.t==='leave')return leave(ws);
    if(!o)return;
    if(m.t==='start'&&i===0&&!R.live){R.map=String(m.map);return start(R);}
    if(m.t==='again'&&!R.live&&R.st){R.ready[i]=true;out(o,{t:'wants'});if(R.ready[0]&&R.ready[1])start(R);return;}
    if(!R.live)return;
    if(m.t==='hit'){const d=Math.max(0,Math.min(100,+m.dmg||0)),v=m.self?i:1-i,real=Math.min(R.hp[v],d);
      R.hp[v]-=real;if(!m.self){R.st[i].dano+=real;if(!m.nade)R.st[i].acertos++;if(m.head)R.st[i].head++;}
      all(R,{t:'hp',hp:R.hp,v,dmg:real,head:!!m.head,self:!!m.self});
      if(R.hp[v]<=0){R.live=false;R.st[1-v].kills++;all(R,{t:'end',winner:1-v,st:R.st,names:R.p.map(x=>x.name)});}
      return;}
    if(['s','fire','ice','nade','brk'].includes(m.t)){if(m.t==='fire')R.st[i].tiros++;out(o,m);}
  });
  ws.wsSrv=true;clients.add(ws);ws.on('close',()=>clients.delete(ws));
});
const clients=new Set();
setInterval(()=>clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping();}),10000);
srv.listen(PORT,'0.0.0.0',()=>{console.log('Rodando na porta '+PORT);
  Object.values(os.networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal).forEach(n=>console.log('Celular/outro PC: http://'+n.address+':'+PORT));});
