(()=>{
if(!matchMedia('(pointer:coarse)').matches)return;
const make=(css,html='',parent=document.body)=>{const d=document.createElement('div');d.style.cssText=css;d.innerHTML=html;parent.append(d);return d;};
const svg=p=>`<svg viewBox="0 0 48 48" width="68%" height="68%" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none">${p}</svg>`;
const I={
 fire:'<path fill="#fff" d="M4 15h36l4 3v7H27l-3 5h-4l-3 11H8l5-16H4z"/>',
 aim:'<circle cx="24" cy="24" r="14"/><path d="M24 3v13M24 32v13M3 24h13M32 24h13"/>',
 jump:'<circle cx="27" cy="8" r="4" fill="#fff"/><path d="M13 14l10 4 11-7M23 18l-2 11 9 3-3 9M21 29l-10 4M14 45h20"/>',
 run:'<circle cx="31" cy="8" r="4" fill="#fff"/><path d="M14 18l11-4 6 8 9 2M27 17l-6 12 10 6-3 11M21 29l-6 8H5M3 14h7M2 24h9"/>',
 reload:'<path fill="#fff" d="M16 6h14l1 14 5 21-14 3-6-22z"/><path stroke="#333" d="M19 14h9M20 22h10"/>',
 weapon:'<path d="M8 17h30l-8-9M40 31H10l8 9"/>',
 ice:'<path d="M24 4l17 9v22l-17 9-17-9V13zM7 13l17 9 17-9M24 22v22"/>',
 nade:'<circle cx="22" cy="30" r="13" fill="#fff"/><path d="M17 11h11v7H17zM28 11l11 4v10"/>',
 dash:'<path d="M20 10l14 14-14 14M32 10l14 14-14 14M2 16h14M2 32h14"/>',
 crouch:'<circle cx="28" cy="13" r="5" fill="#fff"/><path d="M24 20l-9 11 15 2-7 10h-9M24 22l12 5M6 45h36"/>',
 slide:'<circle cx="12" cy="17" r="5" fill="#fff"/><path d="M15 23l11 11 18 2M26 34l-9 4H6M20 26l13-5M4 45h40"/>'};
// nome, direita, baixo, tamanho (em % da altura), ligado por padrão
const B={jump:['Pulo',4,3,18,1],aim:['Mira',31,30,17,1],reload:['Recarregar',24,8,17,1],weapon:['Trocar arma',4,52,17,1],
 ice:['Parede de gelo',44,8,17,1],run:['Correr',0,4,17,1],nade:['Granada',24,52,17,0],dash:['Dash',51,30,17,0],crouch:['Agachar',51,52,17,0],slide:['Deslizar',64,8,17,0]};
let cfg={};try{cfg=JSON.parse(localStorage.getItem('duelo-botoes'))||{};}catch(e){}
for(const k in B)if(cfg[k]===undefined)cfg[k]=!!B[k][4];
document.exitPointerLock=()=>{};
renderer.domElement.requestPointerLock=()=>{state='play';$('menu').style.display=$('lobby').style.display='none';};
const hud=make('display:none;position:fixed;inset:0;z-index:4;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none');
const key=(code,type='keydown')=>dispatchEvent(new KeyboardEvent(type,{code}));
const turn=(dx,dy)=>{const s=.006*(ads?.55:1);yaw-=dx*s;pitch=Math.max(-1,Math.min(.8,pitch-dy*s));};
// cada dedo é capturado pelo próprio controle, então todos funcionam juntos
function control(node,down,move,up){let id=null,x,y;
  node.style.touchAction='none';
  node.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(id!==null)return;id=e.pointerId;x=e.clientX;y=e.clientY;
    try{node.setPointerCapture(id);}catch(_){}down&&down(e);};
  node.onpointermove=e=>{if(e.pointerId!==id)return;e.stopPropagation();move&&move(e,e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY;};
  node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{if(e.pointerId!==id)return;e.stopPropagation();id=null;up&&up();};}
control(make('position:absolute;right:0;top:0;width:55%;height:100%','',hud),null,(e,dx,dy)=>turn(dx,dy));
const round='position:absolute;box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff9;background:radial-gradient(circle at 35% 30%,#4a5575cc,#0b1020aa);box-shadow:0 3px 10px #0008;';
const button=(icon,r,b,s)=>make(`${round}right:${r}vh;bottom:${b}vh;width:${s}vh;height:${s}vh`,svg(I[icon]),hud);
// analógico
const base=make(round+'left:6vh;bottom:8vh;width:36vh;height:36vh;background:#0b102066','',hud);
const knob=make(round+'left:30%;top:30%;width:40%;height:40%;pointer-events:none;background:radial-gradient(circle at 35% 30%,#fff,#8892b0)','',base);
const stick=e=>{const r=base.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;
  knob.style.transform=`translate(${x*R*.75}px,${y*R*.75}px)`;Object.assign(keys,{KeyA:x<-.35,KeyD:x>.35,KeyW:y<-.35,KeyS:y>.35});};
const stop=()=>{knob.style.transform='';Object.assign(keys,{KeyA:false,KeyD:false,KeyW:false,KeyS:false});};
control(base,stick,stick,stop);
const fire=button('fire',4,24,25);fire.style.background='radial-gradient(circle at 35% 30%,#ff7a45dd,#a51d12cc)';
control(fire,()=>firing=true,(e,dx,dy)=>turn(dx,dy),()=>firing=false);
const act={jump:()=>{key('Space');key('Space','keyup');},aim:()=>ads=!ads,reload:()=>key('KeyR'),weapon:()=>key('KeyQ'),ice:()=>key('KeyE'),
 run:()=>keys.ShiftLeft=!keys.ShiftLeft,nade:()=>key('KeyG'),dash:()=>{lastSpace=performance.now();tryDash();},crouch:()=>key('ControlLeft'),slide:()=>key('KeyC')};
const nodes={};
for(const k in B){const [,r,b,s]=B[k],n=nodes[k]=button(k,r,b,s);if(k==='run'){n.style.right='';n.style.left='45vh';}
  control(n,()=>{n.style.transform='scale(.9)';act[k]();},null,()=>n.style.transform='');}
const pause=make('position:absolute;left:47%;top:60px;padding:6px 14px;border-radius:8px;background:#000a','❚❚',hud);
control(pause,()=>{state='pause';firing=ads=false;keys.ShiftLeft=false;stop();menu('Pausado','Continuar');});
const apply_=()=>{for(const k in B)nodes[k].style.display=cfg[k]?'flex':'none';if(!cfg.run)keys.ShiftLeft=false;};apply_();
// configuração dos botões
const open=make('position:fixed;left:10px;top:45%;z-index:9;padding:10px 14px;border-radius:10px;background:#000c;border:2px solid #ffd400','⚙ Configurações v6');
const panel=make('display:none;position:fixed;inset:0;z-index:10;overflow:auto;background:#0b1020f7;text-align:center;padding:14px');
open.onclick=()=>{panel.innerHTML='<h3>Configurações (v6)</h3>';
  for(const k in B){const t=make('display:inline-block;margin:5px;padding:10px 14px;border-radius:10px;border:2px solid','',panel);
    const paint=()=>{t.textContent=`${B[k][0]}: ${cfg[k]?'LIGADO':'desligado'}`;t.style.borderColor=cfg[k]?'#ffd400':'#555';};paint();
    t.onclick=()=>{cfg[k]=!cfg[k];paint();apply_();try{localStorage.setItem('duelo-botoes',JSON.stringify(cfg));}catch(e){}};}
  for(const [k,n] of [['mira','Mirar ao atirar'],['aim','Aimbot fraco']]){const t=make('margin:8px auto;max-width:280px;padding:12px;border-radius:10px;border:2px solid','',panel);
    const paint=()=>{t.textContent=`${n}: ${opt[k]?'LIGADO':'desligado'}`;t.style.borderColor=opt[k]?'#ffd400':'#555';};paint();
    t.onclick=()=>{opt[k]=!opt[k];paint();try{localStorage.setItem('duelo-opcoes',JSON.stringify(opt));}catch(e){}};}
  make('margin:10px auto;width:140px;padding:12px;border-radius:10px;background:#e08a00','PRONTO',panel).onclick=()=>panel.style.display='none';
  panel.style.display='block';};
setInterval(()=>{hud.style.display=state==='play'?'block':'none';
  open.style.display=(state==='menu'||state==='pause')&&$('menu').style.display!=='none'?'block':'none';
  nodes.aim.style.borderColor=ads?'#ffd400':'#fff9';nodes.run.style.borderColor=keys.ShiftLeft?'#ffd400':'#fff9';},100);
// opções: mirar ao atirar e aimbot fraco (só contra o bot)
let opt={mira:true,aim:true},was=false,prev=false,last=performance.now();
try{Object.assign(opt,JSON.parse(localStorage.getItem('duelo-opcoes')));}catch(e){}
const help=now=>{requestAnimationFrame(help);const dt=Math.min((now-last)/1000,.05);last=now;
  const want=opt.mira&&firing&&state==='play';
  if(want&&!was){prev=ads;ads=true;was=true;}else if(!want&&was){ads=state==='play'&&prev;was=false;}
  if(!opt.aim||state!=='play'||!bot.group.visible||bot.pos.distanceTo(player.pos)>15||!canSee(eye(player),eye(bot)))return;
  const d=bot.pos.clone().add(V(0,1.2-.35*bot.low,0)).sub(camera.position).normalize();
  const dy=Math.atan2(Math.sin(Math.atan2(-d.x,-d.z)-yaw),Math.cos(Math.atan2(-d.x,-d.z)-yaw)),dp=Math.asin(d.y)-recoil-pitch;
  if(Math.hypot(dy,dp)>.5)return; // só puxa se o bot já estiver perto da mira
  const k=1-Math.exp(-(firing?5:2.5)*dt);yaw+=dy*k;pitch+=dp*k;};
requestAnimationFrame(help);
})();
