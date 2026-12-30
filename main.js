"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], clamp=(n,a,b)=>Math.max(a,Math.min(n,b)), rand=(a,b)=>a+(b-a)*Math.random();
const icons={
 sound:'<path d="M3 9v6h4l5 4V5L7 9zM15.5 8.5a5 5 0 010 7M18 5a9.5 9.5 0 010 14"/>',
 muted:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6-6 6"/>',
 gear:'<path d="M10 2h4l.7 2.6 2 1.2 2.7-.6 2 3.5-2 2v2.6l2 2-2 3.5-2.7-.6-2 1.2L14 22h-4l-.7-2.6-2-1.2-2.7.6-2-3.5 2-2v-2.6l-2-2 2-3.5 2.7.6 2-1.2z"/><circle cx="12" cy="12" r="3.3"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M4 15v5h5"/>',
 pad:'<path d="M8 6h8q4-1 5 5 3.2 13-4.6 5H7.6Q0 24 3 11q1-6 5-5Z"/><path d="M6 11h4M8 9v4m7-1h.1M18 10h.1"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',rush:'<path stroke-width="3.5" d="m4 5 7 7-7 7M13 5l7 7-7 7"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 swords:'<path d="m3 3 4 1 12 13-2 2L4 7zM14 20l6-6M18 18l4 4M3 21l6-6M4 14l6 6M14 9l4-5 4-1-1 4-5 5"/>',
 bars:'<path fill="currentColor" stroke-width="0" d="M2 14h5v7H2zm7-5h5v12H9zm7-6h5v18h-5z"/>',
 slashes:'<path fill="currentColor" stroke="none" d="m1 19 2.5-7L18 1 9 12zm3 4 6-10L23 3l-7 10zm9-2 4-7 6-5-2 6z"/>',
 infinity:'<path stroke-width="2.5" d="M12 12C9 8 8 7 6 7c-6 0-6 10 0 10 4 0 8-10 12-10 6 0 6 10 0 10-2 0-3-1-6-5z"/>',
 hammer:'<path d="m11 7-1-1 4-4 8 8-4 4-3-3L5 21l-2-2 10-10z" fill="currentColor"/>',
 guard:'<path d="m12 2 9 4v5q-1 7-9 11Q4 18 3 11V6zM12 6v11"/>',
 up:'<path d="M12 21V4M5 11l7-7 7 7"/>',
 punch:'<path d="M4 11V6q2-3 4 0V4q2-3 4 0v1q2-3 4 0v2q2-3 4 0v7l-4 7H8l-5-7q-2-5 4-4h6v4H8M8 6v4m4-5v5m4-3v4"/>',
 bolt:'<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
 orb:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3" transform="rotate(-35 12 12)"/>',
 burst:'<path d="M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z" fill="currentColor"/>',
 trophy:'<path d="M6 3h12v4q0 8-6 8T6 7zM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6m-5 0h10"/>'
};
function ico(k){return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
$$('[data-icon]').forEach(x=>x.innerHTML=ico(x.dataset.icon));
const roster=[
 {n:'Sukuna',color:'#ff4953',icon:'slashes',moves:['Golpe','Desmantelar','Clivar','Flecha de fogo','Santuário Malevolente'],details:['Um corte rápido atravessa a arena.','Avance e ataque de perto com três cortes.','Dispare uma flecha que explode ao atingir o alvo.','Expanda o domínio e atinja o rival com uma sequência de cortes.']},
 {n:'Nobara',color:'#f28aff',icon:'hammer',moves:['Martelo','Pregos','Grampo','Ressonância','Ressonância'],details:['O martelo dispara pregos. Cada acerto deixa uma marca, até três.','Grampo de Cabelo explode os pregos cravados. Sem marcas, espalha uma armadilha no chão.','Use a boneca de palha para atingir de longe. Cada prego aumenta o dano.','Uma chuva de pregos marca o alvo antes da Ressonância máxima.']},
 {n:'Gojo',color:'#55d4ff',icon:'infinity',moves:['Golpe','Azul','Vermelho','Roxo','Vazio Infinito'],details:['Puxe o rival para perto e emende um combo.','Uma onda de repulsão joga o rival para longe.','Una Azul e Vermelho e solte uma esfera de energia roxa.','Expanda o domínio e paralise o adversário. Aproveite para atacar! A defesa de Gojo ativa o Infinito e reduz ainda mais o dano.']}
];
const graphics=['Ruído procedural','Normal map','Roughness','Bloom','Partículas','Luz volumétrica','Motion blur','Color grading'];
const modeNames=['Duelo','Torneio','Treino','2 jogadores'],levels=['Fácil','Normal','Difícil'];
let cfg={select:0,level:1,mode:0,foe:1,mute:false,volume:0.32,effects:0.74,fx:Array(8).fill(true),wins:0};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('eclipse-v2')||'{}'))}catch{}
function save(){try{localStorage.setItem('eclipse-v2',JSON.stringify(cfg))}catch{}}
let scene='menu',box='',pick2=false,paused=false,game=null,toastID,stime=0;
function toast(s){clearTimeout(toastID);$('#toast').textContent=s;$('#toast').hidden=false;toastID=setTimeout(()=>$('#toast').hidden=true,2000)}
const assets={};
for(const key of ['templo','santuario','capa0','capa1','capa2','luta0','luta1','luta2']){
 const image=new Image();image.onerror=()=>toast('Não foi possível carregar as imagens. Abra o HTML completo ou extraia todo o ZIP.');image.src='assets/'+key+'.webp';assets[key]=image;
}
const music=new Audio('assets/tema.mp3'),sounds=new Audio('assets/fx.mp3');
let ctxA,buffer,unlocked=false;
music.loop=true;
function syncAudio(){
 music.volume=cfg.volume*(scene==='menu'?.56:paused?.28:1);
 if(cfg.mute||!cfg.volume||document.hidden||!unlocked)music.pause();else if(music.paused)music.play().catch(()=>{});
 $('.sound').innerHTML=ico(cfg.mute?'muted':'sound');$('.sound').setAttribute('aria-label',cfg.mute?'Ativar som':'Silenciar')
}
function unlock(){
 if(!unlocked){
  unlocked=true;syncAudio()
  try{
   ctxA=new (window.AudioContext||window.webkitAudioContext)();
   const src=sounds.src;
   if(src.startsWith('data:')){
    const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
    ctxA.decodeAudioData(bytes.buffer,b=>buffer=b);
   }else fetch(src).then(r=>r.arrayBuffer()).then(b=>ctxA.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{});
  }catch{}
 }
 if(ctxA?.state==='suspended')ctxA.resume().catch(()=>{});
}
function sfx(type,rate=1,vol=1){
 if(cfg.mute||!cfg.effects||document.hidden)return;
 const [at,len,pitch,gain]=({tick:[.83,.135,2.15,.29],hit:[3.45,.29,1,.94],heavy:[4.74,.33,.76,1],guard:[.82,.55,.92,.7],swing:[3.46,.21,1.55,.32],magic:[2.14,.58,.69,.56],boom:[6.15,1.64,1,.92],start:[6.15,.9,1.65,.7]})[type];
 const speed=pitch*rate,amp=Math.min(1,gain*vol*cfg.effects);
 if(!buffer){
  if(sounds.readyState>=2){const au=sounds.cloneNode();au.volume=amp;au.currentTime=at;au.playbackRate=speed;au.play().then(()=>setTimeout(()=>au.pause(),len*1000/speed)).catch(()=>{})}
  return
 }
 const s=ctxA.createBufferSource(),g=ctxA.createGain();s.buffer=buffer;s.playbackRate.value=speed;s.connect(g);g.connect(ctxA.destination);g.gain.value=amp;
 const end=ctxA.currentTime+len/speed;g.gain.setValueAtTime(amp,end-.035);g.gain.linearRampToValueAtTime(0,end);s.start(0,at,len)
}
document.addEventListener('pointerdown',unlock,{capture:true});
$('.sound').onclick=()=>{cfg.mute=!cfg.mute;syncAudio();save();sfx('tick')};
$('.expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Tela cheia indisponível neste navegador.')}};
if(!document.documentElement.requestFullscreen)$('.expand').hidden=true;
function drawMenu(){
 $('#heading').textContent=pick2?'Escolha o rival':'Escolha seu lutador';
 $$('.card').forEach((e,i)=>{
 const me=i===cfg.select,foe=pick2&&cfg.foe===i;e.classList.toggle('selected',me);e.classList.toggle('other',foe);e.setAttribute('aria-pressed',pick2?foe:me);e.querySelector('.tag').innerHTML=ico('pad')+(foe?'J2':'J1')
 });
 $('#mode b').textContent=modeNames[cfg.mode];
 $('#level small').textContent=cfg.mode===2?'Adversário':cfg.mode===3?'Controles':'Dificuldade';
 $('#level b').textContent=cfg.mode===2?roster[cfg.foe].n:cfg.mode===3?'Teclado':levels[cfg.level];
 $('#level').classList.toggle('fixed',cfg.mode===3);
 $('#play span').textContent=cfg.mode===3&&!pick2?'Rival':cfg.mode===2?'Treinar':'Lutar';
 save()
}
function setPick(i){
 if(pick2&&i===cfg.select){pick2=false}
 else if(pick2)cfg.foe=i;
 else{cfg.select=i;if(i===cfg.foe)cfg.foe=(i+1)%3}
 sfx('tick',1+i*.08);drawMenu()
}
function cycle(dir){
 let i=((pick2?cfg.foe:cfg.select)+dir+3)%3;
 if(pick2&&i===cfg.select)i=(i+dir+3)%3;setPick(i)
}
roster.forEach((h,i)=>{
 const e=document.createElement('button');e.className='card';e.style.setProperty('--c',h.color);e.style.setProperty('--portrait','url("'+assets['capa'+i].src+'")');e.innerHTML='<div class="inside"><div class="art"></div></div><span class="tag"></span><span class="cardtext"><span class="name">'+h.n+'</span><span class="tech">'+ico(h.icon)+h.moves[4]+'</span></span>';e.onclick=()=>setPick(i);$('#deck').append(e)
});
for(let id of ['mode','level']){
 const e=$('#'+id);[...e.children].forEach((b,i)=>b.onclick=()=>{
 const d=i===0?-1:1;
 if(id==='mode'){cfg.mode=(cfg.mode+d+4)%4;pick2=false}
 else if(cfg.mode===2)cfg.foe=3-cfg.foe-cfg.select;
 else if(cfg.mode<2)cfg.level=(cfg.level+d+3)%3;
 else return;
 drawMenu();sfx('tick')
 })
}
function go(){
 if(cfg.mode===3&&!pick2){pick2=true;drawMenu();sfx('magic');return}
 startGame()
}
$('#play').onclick=go;
function modal(type,title,body,locked=false){
 box=type;clearKeys();$('#overlay').hidden=false;$('#dt').textContent=title;$('#pane').innerHTML=body;$('#close').hidden=locked;
 $('#menu').inert=true;$('#arena').inert=true;
 $('.dialog').scrollTop=0;$('.dialog').className='dialog '+type;
}
function closeBox(){
 box='';$('#overlay').hidden=true;$('#menu').inert=false;$('#arena').inert=false;
}
function dismiss(){
 if(box==='result')return;
 if((box==='settings'||box==='help')&&scene==='fight'){pauseGame();return}
 if(box==='pause'){paused=false;syncAudio()}
 closeBox()
}
$('#close').onclick=dismiss;$('#overlay').onclick=e=>{if(e.target===$('#overlay'))dismiss()};
function button(t,id,hot=false){return '<button id="'+id+'" class="dlgbtn '+(hot?'hot':'')+'">'+t+'</button>'}
function settings(){
 let body='<div class="section">Áudio</div>'+['Música','Efeitos sonoros'].map((n,i)=>'<label class="row">'+n+'<input type="range" min="0" max="100" value="'+Math.round(cfg[i?'effects':'volume']*100)+'"></label>').join('')+'<div class="section">Gráficos da arena</div>'+graphics.map((n,i)=>'<label class="row"><small>0'+(i+1)+'</small><span>'+n+'</span><input type="checkbox" '+(cfg.fx[i]?'checked':'')+'></label>').join('')+button('Concluir','done',true);
 modal('settings','Configurações',body);
 $$('#pane input').forEach((e,i)=>e.oninput=()=>{if(i<2){cfg[i?'effects':'volume']=e.value/100;cfg.mute=false;syncAudio()}else{cfg.fx[i-2]=e.checked;refreshStage()}save()});
 $('#done').onclick=dismiss
}
function help(active=-1){
 let html='<div class="tabs">'+['Controles','Sukuna','Nobara','Gojo'].map((n,i)=>'<button class="tab '+(i-1===active?'on':'')+'">'+n+'</button>').join('')+'</div>';
 const rule=(k,t)=>'<div class="rule"><div>'+k.split(' ').map(s=>'<kbd>'+s+'</kbd>').join('')+'</div><p>'+t+'</p></div>';
 if(active===-1){
 html+='<p>Vença dois rounds por nocaute ou termine o tempo com mais vida. No torneio, derrote os dois rivais.</p>'+rule('A D','Caminhe. Toque duas vezes para avançar rápido.')+rule('W S','Pule com W e segure S para defender. Defenda no instante do golpe para aparar.')+rule('J','Ataque perto do rival. Segure para fazer um combo de três golpes.')+rule('K L','Use as duas técnicas. O botão escurece durante a recarga.')+rule('U I','O especial custa 50 de energia. O poder máximo custa 100. Acerte golpes e defenda para carregar.')+'<p><strong>Celular</strong> · Use os botões na tela. Para ver melhor, jogue na horizontal.</p><p><strong>Dois jogadores</strong> · J1 usa as teclas acima. J2 usa as setas para mover, pular e defender, e 1, 2, 3, 4 e 5 para atacar. Pause com Esc.</p><p><strong>Treino</strong> · Energia ilimitada e rival parado. Use R para reiniciar.</p>'
 }else{
 let h=roster[active];html+='<p>Selecione as outras abas para ver os golpes de cada lutador.</p>'+h.details.map((t,i)=>rule('KLUI'[i],'<strong style="color:'+h.color+'">'+(i===3&&active===1?'Ressonância máxima':h.moves[i+1])+'</strong><br>'+t)).join('')+'<p>U consome 50 de energia e I consome 100.</p>'
 }
 modal('help','Como jogar',html+button('Entendi','ok',true));$('#ok').onclick=dismiss;$$('.tab').forEach((b,i)=>b.onclick=()=>help(i-1))
}
$('#settings').onclick=settings;$('.help').onclick=()=>help();
function pauseGame(){
 if(!game||scene!=='fight'||game.state==='result')return;
 paused=true;syncAudio();
 modal('pause','Jogo pausado',button('Continuar','resume',true)+button('Como jogar','how')+button('Configurações','config')+button('Reiniciar luta','reset')+button('Escolher lutador','exit'));
 $('#resume').onclick=dismiss;$('#how').onclick=()=>help(cfg.select);$('#config').onclick=settings;$('#reset').onclick=()=>startGame(true);$('#exit').onclick=home
}
$('#pause').onclick=pauseGame;
function home(){closeBox();scene='menu';game=null;paused=false;pick2=false;$('#arena').hidden=true;$('#menu').hidden=false;drawMenu();syncAudio();clearKeys()}
window.addEventListener('blur',()=>{clearKeys();if(scene==='fight'&&!paused)pauseGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='fight'&&!paused)pauseGame();syncAudio()});
syncAudio();drawMenu();
