(()=>{
const touch=matchMedia('(pointer:coarse)').matches;
let ws,slot=0,net=false,room=null,target=null,rp=0,remoteNade=false;
const send=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const el=(h,css)=>{const d=document.createElement('div');d.innerHTML=h;d.style.cssText=css;document.body.append(d);return d;};
const open=el('<button>MULTIPLAYER ONLINE</button>','position:fixed;top:90px;left:14px;z-index:9');
const panel=el('','display:none;position:fixed;inset:0;z-index:10;overflow:auto;background:#0b1020f5;text-align:center;padding:20px');
const show=h=>{panel.innerHTML=h;panel.style.display='block';};
const on=(id,f)=>$(id).onclick=()=>{audio=audio||new AudioContext();f();};
const hide=()=>panel.style.display='none';
function home(msg=''){
  show(`<h2>Multiplayer online</h2><p id="mpMsg"></p><input id="mpName" maxlength="14" placeholder="Seu nome"><br><br>
  <button id="mpNew">CRIAR SALA</button><br><br><input id="mpCode" inputmode="numeric" maxlength="4" placeholder="Código"> <button id="mpJoin">ENTRAR EM SALA</button><br><br><button id="mpBot">JOGAR CONTRA BOT</button>`);
  $('mpMsg').textContent=msg;
  on('mpNew',()=>send({t:'create',name:$('mpName').value||'Jogador 1'}));
  on('mpJoin',()=>send({t:'join',code:$('mpCode').value,name:$('mpName').value||'Jogador 2'}));
  on('mpBot',hide);
}
function lobbyUI(){
  show(`<h2>Sala ${room.code}</h2><button id="mpCopy">Copiar código</button><p id="p1"></p><p id="p2"></p><p>Conectado ao servidor</p>
  ${slot?'<p>Esperando o dono iniciar</p>':`<select id="mpMap">${Object.entries(MAPS).map(([k,m])=>`<option value="${k}">${m.name}</option>`).join('')}</select> <button id="mpGo">INICIAR PARTIDA</button>`}<br><br><button id="mpOut">SAIR DA SALA</button>`);
  $('p1').textContent='Jogador 1: '+room.names[0];$('p2').textContent='Jogador 2: '+(room.names[1]||'aguardando...');
  on('mpCopy',()=>{const i=document.createElement('input');i.value=room.code;panel.append(i);i.select();document.execCommand('copy');i.remove();});
  if(!slot){$('mpGo').disabled=!room.names[1];on('mpGo',()=>send({t:'start',map:$('mpMap').value}));}
  on('mpOut',()=>{send({t:'leave'});quit();home();});
}
function quit(){
  if(!net){room=null;return;}
  net=false;room=target=null;document.exitPointerLock&&document.exitPointerLock();
  $('back').onclick();
}
open.onclick=()=>{
  if(ws&&ws.readyState<2)return room?lobbyUI():home();
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  ws.onopen=()=>home();
  ws.onclose=()=>{quit();home('Conexão com o servidor perdida');};
  ws.onmessage=e=>handle(JSON.parse(e.data));
};
function handle(m){
  if(m.t==='err')return home(m.msg);
  if(m.t==='gone'){quit();return home(m.who+' perdeu a conexão ou saiu');}
  if(m.t==='lobby'){room=m;slot=m.slot;return lobbyUI();}
  if(m.t==='start'){net=true;training=false;hide();mine=theirs=0;clearStats();apply();pickMap(m.map);resetRound();target=null;
    state='pause';menu('Partida pronta','Entrar na partida');if(touch)$('btn').onclick();return;}
  if(!net)return;
  if(m.t==='s'){target=m;rp=m.pitch;if(bot.key!==m.key&&WEAPONS[m.key])setWeapon(bot,m.key);setColor(bot,COLORS[m.color]);
    Object.assign(bot,{crouch:m.crouch,slide:m.slide,reload:m.reload,throwT:m.throwT,ammo:m.ammo});}
  if(m.t==='fire'){bot.cool=bot.reload=0;bot.ammo=99;oShoot(bot,player,V(...m.o),V(...m.d));}
  if(m.t==='ice'){const k=[yaw,player.pos.clone(),iceCool,player.floor];
    yaw=m.yaw;player.pos.set(...m.p);player.floor=m.p[1];iceCool=0;oIce();
    [yaw,,iceCool,player.floor]=k;player.pos.copy(k[1]);}
  if(m.t==='brk'){const w=walls[m.i];if(w)oBreak(w);}
  if(m.t==='nade'){const n=mesh(scene,ball(.13),mat(0x3f5a2a));n.position.set(...m.p);n.position.remote=true;
    nades.push({m:n,vel:V(...m.v),type:m.type,t:1.8});}
  if(m.t==='hp'){player.hp=m.hp[slot];bot.hp=m.hp[1-slot];const meu=m.v!==slot;
    (meu?bot:player).flash=.1;beep(900,.08);
    if(meu){damageNumber(bot.pos.clone().add(V(0,1.6,0)),m.dmg,m.head);stats.dealt+=m.dmg;}
    else{$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,120);}}
  if(m.t==='wants'&&$('mpMsg'))$('mpMsg').textContent='O adversário quer jogar de novo';
  if(m.t==='end'){const won=m.winner===slot;state='matchEnd';firing=false;
    if(won&&ANIMS[save.anim]){killFx(save.anim,bot.group,scene);bot.group.visible=false;}else deathSound();
    document.exitPointerLock&&document.exitPointerLock();
    show(`<h1>${won?'VITÓRIA':'DERROTA'}</h1><div id="res"></div><p id="mpMsg"></p><button id="mpAgain">JOGAR NOVAMENTE</button> <button id="mpBack">VOLTAR AO LOBBY</button>`);
    m.st.forEach((s,i)=>{const p=document.createElement('p');p.textContent=`${m.names[i]}: eliminações ${s.kills}, dano ${Math.round(s.dano)}, tiros ${s.tiros}, acertos ${s.acertos}, headshots ${s.head}`;$('res').append(p);});
    on('mpAgain',()=>{send({t:'again'});$('mpMsg').textContent='Esperando o outro jogador';});
    on('mpBack',lobbyUI);}
}
// ===== ganchos no jogo original =====
const oShoot=shoot,oHurt=hurt,oBot=updateBot,oReset=resetRound,oIce=placeIce,oNade=throwNade,oBoom=explode,oBreak=breakIce,oAnim=animate,oLobby=lobbyFrame;
shoot=(who,t,o,d)=>{const a=who.ammo;oShoot(who,t,o,d);if(net&&who===player&&who.ammo<a)send({t:'fire',o:o.toArray(),d:d.toArray()});};
hurt=(who,t,dmg,head,lethal,pt,nade)=>{if(!net)return oHurt(who,t,dmg,head,lethal,pt,nade);
  if(nade?remoteNade:who!==player)return;
  send({t:'hit',dmg:lethal?100:dmg,head,nade:!!nade,self:t===player});};
explode=(p,type)=>{remoteNade=!!p.remote;oBoom(p,type);remoteNade=false;};
throwNade=()=>{const n=nades.length;oNade();if(net&&nades.length>n){const x=nades[n];send({t:'nade',p:x.m.position.toArray(),v:x.vel.toArray(),type:x.type});}};
placeIce=()=>{const ok=iceCool<=0;oIce();if(net&&ok)send({t:'ice',yaw,p:player.pos.toArray()});};
breakIce=w=>{const i=walls.indexOf(w);if(net&&state==='play'&&i>=0&&w.life>0)send({t:'brk',i});oBreak(w);};
resetRound=()=>{oReset();if(!net)return;
  player.pos.set(0,0,slot?-16:16);bot.pos.set(0,0,slot?16:-16);yaw=slot?Math.PI:0;bot.group.rotation.y=slot?0:Math.PI;};
updateBot=dt=>{if(!net)return oBot(dt);if(!target)return;const k=1-Math.exp(-18*dt),g=bot.group.rotation;
  bot.pos.lerp(V(...target.p),k);bot.floor=target.floor;g.y+=Math.atan2(Math.sin(target.yaw-g.y),Math.cos(target.yaw-g.y))*k;};
animate=(a,dt)=>{oAnim(a,dt);if(net&&a===bot)a.arms.rotation.x=rp+a.kick*1.5-(a.reload>0?.6:0)+.25*a.low;};
lobbyFrame=()=>{oLobby();open.style.display=state==='menu'?'block':'none';
  if(net&&room)$('score').textContent=`${room.names[slot]} x ${room.names[1-slot]}`;};
killFeed=()=>{};
setInterval(()=>{if(net&&state!=='matchEnd')send({t:'s',p:player.pos.toArray(),floor:player.floor,yaw,pitch,key:player.key,color:choice.color,
  crouch:player.crouch,slide,reload:player.reload,throwT:player.throwT||0,ammo:player.ammo});},33);
$('back').addEventListener('click',()=>{if(net){net=false;room=null;send({t:'leave'});}});
})();
