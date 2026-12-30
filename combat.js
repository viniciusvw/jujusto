"use strict";
// Mundo com passo fixo de 1/120 s. Coordenadas em unidades da arena.
const floorY=577, bound=1160, TICK=1/120;
const maps=[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','KeyU','KeyI'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Digit1','Digit2','Digit3','Digit4','Digit5']];
const keys=[new Set(),new Set()],pending=[{},{}],pointers=new Map();
function clearKeys(){keys.forEach(k=>k.clear());pending[0]={};pending[1]={};pointers.clear();$$('.held').forEach(b=>b.classList.remove('held'))}
function press(p,a){
 if(!game||paused||game.state==='result'||game.state==='out')return;
 if(keys[p].has(a))return;
 keys[p].add(a);
 const f=game.f[p];
 if(a<2){
  if(f.lastKey===a&&game.t-f.when<.285&&game.state==='play'&&!f.stun&&!f.act&&!f.dashWait&&!f.y){f.dash=.15;f.dashWait=.58;f.dir=a*2-1;sfx('swing',.86);burst(f.x,floorY,'#a7c4ff',9)}
  f.lastKey=a;f.when=game.t
 }else if(a===3)f.parry=.14;
 else pending[p][a]=game.t+.22;
}
function mapped(code){
 const c=code.replace('Numpad','Digit'),j=maps[1].indexOf(c);
 if(j!==-1)return [cfg.mode===3?1:0,j];
 return [0,maps[0].indexOf(c)]
}
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return;
 unlock();const c=e.code;
 if(c==='Escape'||(c==='KeyP'&&scene==='fight')){if(e.repeat)return;if(box)dismiss();else if(scene==='fight')pauseGame();else if(pick2){pick2=false;drawMenu()}return}
 if(box){if(c==='Enter'&&box==='result'&&!e.repeat){e.preventDefault();$('#next').click()}return}
 if(scene==='menu'){
  if(e.repeat)return;
  if(['KeyA','ArrowLeft','KeyD','ArrowRight','Enter','Space'].includes(c)){
   if((c==='Enter'||c==='Space')&&document.activeElement?.matches('button:focus-visible')&&!document.activeElement.matches('.card'))return;
   e.preventDefault();if(c==='Enter'||c==='Space')go();else cycle(c==='KeyD'||c==='ArrowRight'?1:-1)
  }return
 }
 if(c==='KeyR'&&cfg.mode===2&&!e.repeat){startGame(true);return}
 const [p,a]=mapped(c);if(a<0)return;e.preventDefault();if(!e.repeat)press(p,a)
});
document.addEventListener('keyup',e=>{const [p,a]=mapped(e.code);keys[p].delete(a)});
function controls(){
 let h=game.f[0].h,cmds=$('#cmds'),labels=['Esquerda','Direita','Pular','Defesa',...h.moves],ics=['left','right','up','guard','punch',h.icon,'bolt','orb','burst'];
 if(cfg.select===1)labels[8]='Ress. máxima';
 cmds.innerHTML=labels.map((n,i)=>'<button class="act a'+i+'" aria-label="'+n+'" style="--c:'+h.color+'"><kbd>'+'ADWSJKLUI'[i]+'</kbd>'+ico(ics[i])+'<span>'+n+'</span><small></small></button>').join('');
 game.buttons=$$('.act');
 game.buttons.forEach((e,i)=>{
  e.onpointerdown=ev=>{ev.preventDefault();if(paused)return;e.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,i);press(0,i)};
  e.onlostpointercapture=e.onpointerup=e.onpointercancel=ev=>{if(!pointers.has(ev.pointerId))return;pointers.delete(ev.pointerId);keys[0].delete(i)};
  e.oncontextmenu=ev=>ev.preventDefault()
 });
}
function make(id,p){
 return {id,p,h:roster[id],x:p?902:378,prevX:p?902:378,face:p?-1:1,y:0,vy:0,vx:0,slide:0,life:100,lag:100,mp:cfg.mode===2?100:50,stun:0,frozen:0,dash:0,guard:false,dashWait:0,guardLock:0,parry:0,act:null,flash:0,combo:0,hits:0,chain:0,link:0,cd:[0,0,0,0,0],marks:0,walk:0,ai:.48,lastKey:-1,when:-2,pose:0,dir:0,say:'',sayTime:0}
}
function startGame(again=false,advance=false){
 let rival=cfg.foe,stage=0;
 if(again&&game){rival=game.rival;stage=game.stage}
 else if(advance&&game){stage=1;rival=3-game.rival-cfg.select}
 else if(cfg.mode<=1)rival=(cfg.select+1+Math.floor(Math.random()*2))%3;
 game={rival,stage,round:1,score:[0,0],t:0,timer:90,camera:640,zoom:1,state:'intro'};
 closeBox();scene='fight';paused=false;$('#menu').hidden=true;$('#arena').hidden=false;$('#toast').hidden=true;
 syncAudio();newRound();controls();resize();updateHud()
}
function newRound(){
 clearKeys();Object.assign(game,{state:'intro',wait:cfg.mode===2?.72:1.7,timer:90,f:[make(cfg.select,0),make(game.rival,1)],shots:[],fx:[],sparks:[],freeze:0,shake:0,cut:null,domain:null,queue:[],flash:0,camera:640,zoom:1});
 game.huds=$$('.fighter').map((e,p)=>{
  let f=game.f[p];e.style.setProperty('--c',f.h.color);e.innerHTML='<div class="face"></div><div class="meter"><div class="names"><b>'+f.h.n+'</b><small>'+(p?(cfg.mode===3?'J2':cfg.mode===2?'TREINO':'CPU'):'J1')+'</small><span class="points">'+[0,1].map(i=>'<i class="'+(game.score[p]>i?'won':'')+'"></i>').join('')+'</span></div><div class="life"><div></div><div></div></div><div class="mp"><div></div></div><div class="under"><span></span><strong></strong></div></div>';
  e.querySelector('.face').style.backgroundImage='url("'+assets['capa'+f.id].src+'")';
  return {lag:e.querySelector('.life div'),life:e.querySelector('.life div+div'),mp:e.querySelector('.mp>div'),text:e.querySelector('.under span'),combo:e.querySelector('strong')}
 });
 $('.timer small').textContent=cfg.mode===2?'Treino':'Round '+game.round;
 sfx('start');showBanner(cfg.mode===2?'Treino':'Round '+game.round,cfg.mode===1?'Torneio · Luta '+(game.stage+1)+' de 2':'')
}
function showBanner(t,sub=''){
 const b=$('#banner');b.innerHTML=t+(sub?'<small>'+sub+'</small>':'');b.hidden=!t;b.style.animation='none';if(t){void b.offsetWidth;b.style.animation='up .19s ease-out'}
}
function setText(el,t){if(el.textContent!==t)el.textContent=t}
function updateHud(){
 setText($('.timer strong'),cfg.mode===2?'∞':String(Math.ceil(game.timer)));
 for(const f of game.f){
 const u=game.huds[f.p];u.life.style.width=f.life+'%';u.lag.style.width=f.lag+'%';u.mp.style.width=f.mp+'%';
 setText(u.text,Math.floor(f.mp)+' / 100'+(f.marks?'   •   '+f.marks+(f.marks===1?' PREGO':' PREGOS'):''));
 setText(u.combo,f.combo>0&&f.hits>=2?f.hits+' HITS':'')
 }
 const f=game.f[0];
 game.buttons.forEach((el,i)=>{
 const cd=f.cd[i-4]||0,low=i===7&&f.mp<50||i===8&&f.mp<100;
 el.classList.toggle('held',keys[0].has(i));el.classList.toggle('dim',cd>0||low);el.classList.toggle('ready',i>6&&!low&&cd<=0);
 setText(el.querySelector('small'),cd>0?cd.toFixed(1):low?(i===7?'50':'100'):'')
 })
}
function finishRound(){
 const a=game.f[0],b=game.f[1],w=Math.abs(a.life-b.life)<.01?-1:a.life>b.life?0:1;
 if(w>=0)game.score[w]++;game.winner=w;game.state='out';game.wait=2.1;game.shots=[];game.queue=[];game.domain=null;
 for(const f of game.f){f.act=null;f.guard=false;f.dash=f.stun=f.frozen=f.vx=f.slide=0;f.pose=w<0?0:f.p===w?10:11}
 showBanner(w<0?'Empate':game.timer<=0?'Tempo!':'K.O.',w<0?'Novo round':game.f[w].h.n+' venceu o round');sfx('boom',.76)
}
function results(){
 game.state='result';showBanner('');const w=game.winner,won=w===0,local=cfg.mode===3,advance=won&&cfg.mode===1&&game.stage===0;
 let title=local?'Vitória de J'+(w+1):!won?'Derrota':advance?'Primeira vitória':cfg.mode===1?'Torneio concluído':'Vitória!';
 if(won&&!local){cfg.wins++;save()}
 let subtitle=advance?'Próxima luta contra '+roster[3-cfg.select-game.rival].n+'.':local?'Duelo local':'Vitórias contra a CPU neste navegador · '+cfg.wins;
 modal('result',title,'<div class="finalscore">'+game.f[0].h.n+'  '+game.score[0]+' × '+game.score[1]+'  '+game.f[1].h.n+'</div><p>'+subtitle+'</p>'+button(advance?'Próxima luta':'Revanche','next',true)+button('Voltar à seleção','exit'),true);
 $('#next').onclick=()=>startGame(!advance,advance);$('#exit').onclick=home
}
function think(f,o){
 if(cfg.mode===2)return;
 f.ai-=TICK;if(f.ai>0)return;
 const d=Math.abs(f.x-o.x),level=cfg.level,roll=Math.random(),k=keys[1];k.clear();
 f.ai=rand(.17,.35)*[1.83,1.18,.79][level];if(f.stun||f.frozen)return;
 let danger=game.shots.some(s=>s.p===0&&Math.abs(s.x-f.x)<320)||(o.act&&d<200);
 if(danger&&roll<[.14,.39,.64][level]){press(1,3);return}
 if(roll<[.28,.13,.04][level])return;
 if(d>155)k.add(f.x>o.x?0:1);
 if(roll>.9&&d<260){k.add(f.x>o.x?1:0);if(level)press(1,2)}
 let m=-1;
 if(f.mp>=100)m=4;
 else if(f.mp>=50&&roll<.43&&(o.marks>0||f.id!==1||d<240))m=3;
 else if(f.id===1&&o.marks&&f.cd[2]<=0)m=2;
 else if(d<158&&roll<.81)m=0;
 else if(d<326&&f.cd[2]<=0&&f.id===0)m=2;
 else if(f.cd[1]<=0&&d<830)m=1;
 else if(f.id!==0&&f.cd[2]<=0)m=2;
 if(m>=0)press(1,m+4)
}
function say(f,s,time=.78){f.say=s;f.sayTime=time}
function launch(f,m){
 const o=game.f[1-f.p];
 if(f.cd[m]>0||m===3&&f.mp<50||m===4&&f.mp<100)return false;
 if(m===0){f.chain=f.link>0?f.chain%3+1:1;f.link=.62}
 const delay=[f.chain===3?.158:.092,.184,.206,.41,.16][m],dur=[f.chain===3?.44:.275,.46,.55,.8,.85][m];
 f.face=o.x>=f.x?1:-1;f.guard=false;
 f.act={m,t:0,delay,dur,cast:false};f.cd[m]=[0,1.55,2.15,2.1,3.2][m]*(cfg.mode===2?.55:1);
 if(m>2&&cfg.mode!==2)f.mp-=m===3?50:100;
 if(m===0||m===2&&f.id===0)f.slide=f.face*(m===2?1010:Math.abs(f.x-o.x)>135?295:95);
 if(m>0){say(f,f.h.moves[m]);sfx('magic',m>2?.8:1.4);burst(f.x,floorY-f.y-130,f.h.color,14)}
 else sfx('swing');
 if(m===4){game.cut={p:f.p,time:1.05};sfx('boom',.83);f.sayTime=0}
 return true
}
function shoot(f,type,speed,dmg,r,col,force,offset=0){
 game.shots.push({p:f.p,x:f.x+f.face*57,y:floorY-f.y-126+offset,dir:f.face,v:speed*f.face,type,dmg,r,col,force,ttl:2.3,from:f.x})
}
function scheduleHit(f,type,delay=0,amount=0){game.queue.push({p:f.p,type,delay,amount})}
function cast(f,m){
 let o=game.f[1-f.p],dist=Math.abs(o.x-f.x),vertical=Math.abs(o.y-f.y),id=f.id,col=f.h.color;
 if(m===0){
 const heavy=f.chain===3;
 wave('arc',f.x+f.face*83,floorY-f.y-135,col,.18,heavy?95:69,f.face);
 if(dist<(heavy?223:186)&&vertical<157&&f.face*(o.x-f.x)>-45)hit(f,o,heavy?8:4,heavy?630:160,col,'hit');
 return
 }
 if(m===1){
 if(!id)shoot(f,'slash',1060,9,42,col,350);
 if(id===1){shoot(f,'nail',1150,7,16,col,165);wave('ring',f.x+f.face*80,floorY-130-f.y,col,.23,57)}
 if(id===2)shoot(f,'blue',805,8,48,'#22afff',-1100)
 }
 if(m===2){
 if(!id){
  wave('arc',f.x+f.face*102,floorY-f.y-115,col,.28,125,f.face);
  if(dist<250&&vertical<182){for(let i=0;i<3;i++)scheduleHit(f,'claw',.098*i,i)}
 }else if(id===1){
  if(o.marks){scheduleHit(f,'pin',.03,o.marks);o.marks=0}
  else{game.shots.push({type:'trap',p:f.p,x:clamp(f.x+f.face*206,88,1192),y:floorY-14,ttl:3.4,r:45,dmg:9,v:0,dir:1,force:390,col})}
 }else shoot(f,'red',965,12,54,'#ff2547',1190)
 }
 if(m===3){
 if(!id)shoot(f,'fire',1130,19,62,'#ff9025',890);
 if(id===1){scheduleHit(f,'doll',0,14+3*o.marks);o.marks=0}
 if(id===2)shoot(f,'purple',950,20,87,'#ae60ff',930)
 }
 if(m===4){
 game.domain={p:f.p,age:0,life:[1.66,1.58,2.46][id]};
 game.shots=[];game.queue=[];o.act=null;o.dash=0;
 if(id===0){for(let i=0;i<11;i++)scheduleHit(f,'shrine',i*.104,i)}
 if(id===1){for(let i=0;i<6;i++)scheduleHit(f,'rain',i*.14,i);scheduleHit(f,'final',1.03,18)}
 if(id===2){hit(f,o,18,0,col,'void',true);o.frozen=2.18;o.guard=false;o.vx=o.slide=o.vy=0;f.act.dur=.45}
 }
}
function resolve(q){
 const f=game.f[q.p],o=game.f[1-q.p],c=f.h.color,x=o.x,y=floorY-o.y-120;
 switch(q.type){
 case 'shrine':case 'claw':{
 const ult=q.type==='shrine',end=q.amount===(ult?10:2);
 if(!ult&&Math.abs(f.x-x)>305)break;
 wave('slash',x+rand(-35,35),y+rand(-62,63),'#ff243c',.26,ult?rand(280,580):157,(q.amount%2?1:-1)*rand(.35,1.3));
 hit(f,o,ult?end?7:2.3:end?6:4,end?700:0,c,'slash',ult);break
 }
 case 'rain':wave('rain',x+rand(-25,25),y,c,.22,135);hit(f,o,2,0,c,'nail',true);break;
 case 'doll':case 'final':case 'pin':
 wave(q.type==='pin'?'ring':'doll',x,y,c,.51,155);
 hit(f,o,q.type==='pin'?6+4*q.amount:q.amount,520,c,q.type,q.type==='final');if(q.type==='final')o.marks=0;break
 }
}
function hit(f,o,amount,force,color,type,pierce=false){
 if(o.life<=0||f.life<=0||o.act?.m===4&&!o.act.cast)return;
 if(o.dash>0&&!pierce){say(o,'Esquiva');return}
 const x=o.x,y=floorY-o.y-135,block=o.guard&&!pierce,parry=block&&o.parry>0,strong=amount>=8||pierce;
 if(block){
  sfx('guard',parry?1.2:.95);wave('ring',x,y,'#78efff',.32,120);burst(x,y,'#9efffd',14);
  say(o,parry?'Aparou!':o.id===2?'Infinito':'Defesa',.48);o.mp=Math.min(100,o.mp+(parry?15:5));o.guardLock=.18;
  if(!parry){o.life=Math.max(0,o.life-amount*(o.id===2?.08:.17));o.slide=f.face*100}
  if(parry&&Math.abs(f.x-o.x)<202){f.stun=.28;f.act=null;f.slide=-f.face*375}
  return
 }
 let dmg=amount;
 if(f.p===1&&cfg.mode<2)dmg*=[.57,.81,1][cfg.level];
 if(f.combo>0&&f.hits>4&&!pierce)dmg*=.78;
 o.life=Math.max(0,o.life-dmg);o.mp=Math.min(100,o.mp+amount*.88);f.mp=Math.min(100,f.mp+(pierce?0:amount*.85+2));
 o.act=null;o.guard=false;o.flash=.105;
 o.stun=Math.max(o.stun,pierce?.21:type==='blue'?.38:strong?.265:.177);
 const side=Math.sign(o.x-f.x)||f.face;
 o.slide=side*(force<0?-Math.min((Math.abs(o.x-f.x)-107)*7.5,3800):force);
 if(force>=590&&!o.frozen)o.vy=230;
 if(type==='nail')o.marks=Math.min(3,o.marks+1);
 f.hits=f.combo>0?f.hits+1:1;f.combo=1.08;
 game.shake=Math.max(game.shake,strong?8:3.5);game.freeze=pierce?.018:strong?.064:.035;
 game.flash=strong?.1:.035;
 wave('impact',x-side*26,y,color,.21,strong?100:61);burst(x-side*15,y,color,strong?30:15);
 if(strong)wave('ring',x,y,color,.32,151);
 sfx(strong?'heavy':'hit',rand(.9,1.22));if(amount>14)sfx('boom',1.15)
}
function simulateFighter(f,dt){
 const o=game.f[1-f.p],k=keys[f.p],q=pending[f.p];
 f.prevX=f.x;
 for(const n of ['stun','frozen','flash','dash','dashWait','guardLock','parry','combo','link','sayTime'])f[n]=Math.max(0,f[n]-dt);
 for(let i=0;i<5;i++)f.cd[i]=Math.max(0,f.cd[i]-dt);
 f.lag=Math.max(f.life,f.lag-dt*25);
 f.mp=cfg.mode===2?100:Math.min(100,f.mp+dt*2.15);
 if(f.frozen)return;
 if(f.p&&cfg.mode<2)think(f,o);
 let can=!f.stun&&!f.act&&!f.dash;
 f.guard=can&&k.has(3)&&!f.y;
 if(can)f.face=o.x>=f.x?1:-1;
 if(f.guard)f.pose=6;
 if(can&&!f.guard&&!f.guardLock){
  if(q[2]>=game.t&&f.y===0){f.vy=935;delete q[2];burst(f.x,floorY,'#9fcaff',7);sfx('swing',.82)}
  for(let a=8;a>=4;a--){
   if(q[a]>=game.t||a===4&&k.has(4)){
    delete q[a];
    if(launch(f,a-4))break;
    if(a>=7&&f.p===0&&f.mp<(a===8?100:50))say(f,'Falta energia',.55)
   }
  }
 }
 if(f.act){
  const a=f.act;a.t+=dt;
  if(!a.cast&&a.t>=a.delay){a.cast=true;cast(f,a.m)}
  if(a.t>=a.dur)f.act=null;
 }
 const axis=Number(k.has(1))-Number(k.has(0));
 const speed=(f.p===1&&cfg.mode<2?[235,296,354][cfg.level]:361)*(f.id===1?1.07:1);
 const target=f.dash?f.dir*1070:(!f.act&&!f.guard&&!f.stun?axis*speed:0);
 f.vx+=(target-f.vx)*Math.min(1,dt*(f.dash?65:28));f.x+=dt*(f.vx+f.slide);f.slide*=Math.exp(-dt*7);
 f.walk+=dt*Math.abs(f.vx)/45;
 f.vy-=2360*dt;f.y+=f.vy*dt;
 if(f.y<=0){if(f.vy<-400)burst(f.x,floorY,'#beccdd',8);f.y=f.vy=0}
 f.x=clamp(f.x,128,bound);
}
function tick(dt){
 if(!game||paused||game.state==='result')return;
 const g=game;
 if(g.cut){g.cut.time-=dt;if(g.cut.time<=0)g.cut=null;return}
 if(g.freeze>0){g.freeze-=dt;return}
 g.t+=dt;advanceFx(dt);
 if(g.state==='intro'){
  g.wait-=dt;if(g.wait<.61&&!g.introFight){showBanner(cfg.mode===2?'Treine!':'Lutem!');g.introFight=true}
  if(g.wait<=0){g.state='play';g.introFight=false;showBanner('')}return
 }
 if(g.state==='out'){for(const f of g.f)f.y=Math.max(0,f.y-680*dt);
 if((g.wait-=dt)<=0){if(g.score.includes(2))results();else{g.round++;newRound()}}return}
 if(cfg.mode!==2)g.timer=Math.max(0,g.timer-dt);
 const [a,b]=g.f;
 simulateFighter(a,dt);if(g.cut)return;simulateFighter(b,dt);if(g.cut)return;
 if(Math.abs(a.y-b.y)<170&&Math.abs(a.x-b.x)<122){
  const d=Math.sign(b.x-a.x)||a.face,mid=clamp((a.x+b.x)/2,189,bound-61);
  a.x=mid-61*d;b.x=mid+61*d
 }
 for(let i=g.shots.length-1;i>=0;i--){
  const s=g.shots[i],o=g.f[1-s.p],f=g.f[s.p];s.x+=s.v*dt;s.ttl-=dt;
  if(s.type!=='trap'&&cfg.fx[4]&&Math.random()<.62)spark(s.x,s.y+rand(-s.r,s.r),s.col,-s.v*.22,rand(-66,66),.22,3);
  if(Math.abs(s.x-o.x)<s.r+46&&Math.abs(s.y-(floorY-o.y-118))<s.r+93){
   hit(f,o,s.dmg,s.force,s.col,s.type);wave('ring',s.x,s.y,s.col,.31,s.r*2);s.ttl=0;
  }
  if(s.x>1420||s.x< -140||s.ttl<=0)g.shots.splice(i,1)
 }
 for(let i=g.queue.length-1;i>=0;i--){let q=g.queue[i];if((q.delay-=dt)<=0){g.queue.splice(i,1);resolve(q)}}
 if(g.domain&&(g.domain.age+=dt)>g.domain.life)g.domain=null;
 if(cfg.mode===2){
  if(b.life<=0){b.life=b.lag=100;say(b,'Vida restaurada')}
  else if(!a.combo&&!b.marks)b.life=Math.min(100,b.life+dt*12);
  if(b.life>b.lag)b.lag=b.life
 }else if(a.life<=0||b.life<=0||g.timer<=0)finishRound()
}
