"use strict";
const canvas=$('#scene'),c=canvas.getContext('2d',{alpha:false}),dust=$('#dust'),dc=dust.getContext('2d'),tau=2*Math.PI;
const buf=(w,h)=>{let b=document.createElement('canvas');b.width=w;b.height=h;return b};
const stage=buf(1536,864),rays=buf(384,216),bloom=buf(320,180),bloomSoft=buf(320,180),grade=buf(640,360);
let dirty=true,cacheKey='',W=1280,H=720,unit=1,foot=577,zoom=1,center=640;
let first=performance.now(),carry=0,lastDraw=0;
const flakes=Array.from({length:94},()=>[Math.random(),Math.random(),rand(.4,1.35),rand(0,tau)]);
function resize(){
 const r=canvas.getBoundingClientRect(),dpi=Math.min(2,window.devicePixelRatio||1);
 dust.width=innerWidth;dust.height=innerHeight;
 if(!r.width||!r.height)return;
 const q=Math.min(dpi,1920/r.width,1270/r.height);
 canvas.width=Math.round(r.width*q);canvas.height=Math.round(r.height*q);
 W=1280;H=W*r.height/r.width;unit=canvas.width/W;
 foot=.795*H;
}
window.addEventListener('resize',resize);
function menuDust(t){
 dc.clearRect(0,0,dust.width,dust.height);if(!cfg.fx[4])return;
 dc.globalCompositeOperation='lighter';
 const w=dust.width,h=dust.height;
 for(const [x,y,s,p] of flakes){
 const X=(x*w+Math.sin(t*.74+p)*18+t*11*s)%w,Y=h-((1-y)*h+t*22*s)%h;
 dc.globalAlpha=.4+.31*Math.sin(t*2+p);dc.fillStyle=X<w*.46?'#ff593f':'#ad94ff';dc.beginPath();dc.ellipse(X,Y,.9*s,2.5*s,.6,0,tau);dc.fill()
 }
 dc.globalAlpha=1
}
function refreshStage(){dirty=true}
// 1. Campo de altura por ruído de valor com múltiplas frequências.
function hash(x,y){let a=Math.imul(x,374761393)+Math.imul(y,668265263)|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
function noise(x,y){
 let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
 return ((1-a)*hash(i,j)+a*hash(i+1,j))*(1-b)+((1-a)*hash(i,j+1)+a*hash(i+1,j+1))*b
}
function buildStage(){
 if(!assets.templo.naturalWidth)return false;
 const k=cfg.fx.slice(0,3).join()+'/'+cfg.fx[5];if(k===cacheKey){dirty=false;return true}cacheKey=k;
 let b=stage.getContext('2d'),w=stage.width,h=stage.height,top=607,dh=h-top;
 b.drawImage(assets.templo,0,0,w,h);
 const tex=buf(w,dh),tc=tex.getContext('2d'),data=tc.createImageData(w,dh),p=data.data;
 const field=new Float32Array(w*dh),flags=cfg.fx;
 for(let y=0;y<dh;y++)for(let x=0;x<w;x++){
 const z=y*2.6,i=y*w+x;
 field[i]=flags[0]?(.51*noise(x/36,z/23)+.29*noise(x/12,z/8)+.2*noise(x/3,z/3)):Math.sin(x*.061)*Math.cos(y*.67)*.11+.5;
 }
 for(let y=1;y<dh-1;y++)for(let x=1;x<w-1;x++){
 const i=y*w+x,l=i*4;
 // 2. Normal map do piso. Diferenças centrais nas duas direções.
 const nx=flags[1]?(field[i-1]-field[i+1])*1.75:0,ny=flags[1]?(field[i-w]-field[i+w])*1.28:0;
 const nz=1/Math.hypot(nx,ny,1),lambert=(.72+.41*ny-.29*nx)*nz;
 // 3. Rugosidade varia o tamanho e a intensidade do reflexo especular.
 const rough=flags[2]?.17+.63*field[i]:.74;
 const dx=(x/w-.5)*2.1;
 const spec=Math.pow(clamp((1+nx*dx+.18*ny)*nz/Math.hypot(1,dx,.18),0,1),5+72*(1-rough)**2)*(1-rough);
 let a=(lambert-.72)*62+(flags[0]?(field[i]-.5)*54:0);
 p[l]=a<0?5:130;p[l+1]=a<0?10:168;p[l+2]=a<0?30:236;p[l+3]=Math.min(82,Math.abs(a)+spec*65);
 }
 tc.putImageData(data,0,0);b.drawImage(tex,0,top);
 if(flags[5])buildRays();
 // 8. Balanço de cor final. Sombras frias e altas luzes âmbar.
 const gc=grade.getContext('2d'),g=gc.createLinearGradient(0,0,0,360);g.addColorStop(0,'#5c59a4');g.addColorStop(.48,'#ffb286');g.addColorStop(1,'#334799');gc.fillStyle=g;gc.fillRect(0,0,640,360);
 dirty=false;return true
}
// 4. Bloom com extração das altas luzes e desfoque em baixa resolução.
function glowPass(){
 const b=bloom.getContext('2d');b.globalCompositeOperation='source-over';b.drawImage(canvas,0,0,320,180);
 
 b.globalCompositeOperation='source-over';
 c.save();c.globalCompositeOperation='lighter';
 if('filter' in b){
 const tmp=bloomSoft.getContext('2d');tmp.clearRect(0,0,320,180);tmp.filter='brightness(57%) contrast(430%) blur(2px)';tmp.drawImage(bloom,0,0);c.globalAlpha=.26;c.drawImage(bloomSoft,0,0,W,H)
 }else{c.globalAlpha=.026;for(let i=-1;i<=1;i++)c.drawImage(bloom,i*4,i*3,W,H)}
 c.restore()
}
// 5. Partículas balísticas, pétalas e resíduos de energia.
function spark(x,y,col,vx,vy,ttl,r){if(game.sparks.length<320)game.sparks.push({x,y,vx,vy,ttl,life:ttl,col,r})}
function burst(x,y,col,n){
 if(!cfg.fx[4])return;
 for(let i=0;i<n;i++){let a=rand(0,tau),v=rand(100,595);spark(x,y,i%3?col:'#fff8d2',Math.cos(a)*v,Math.sin(a)*v-104,rand(.14,.53),rand(1,4.3))}
}
function wave(type,x,y,col,life,r,d=1){game.fx.push({type,x,y,col,life,ttl:life,r,d})}
function advanceFx(dt){
 let g=game;
 for(let i=g.sparks.length-1;i>=0;i--){
 let p=g.sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=780*dt;if((p.ttl-=dt)<=0)g.sparks.splice(i,1)}
 for(let i=g.fx.length-1;i>=0;i--)if((g.fx[i].ttl-=dt)<=0)g.fx.splice(i,1);
 g.shake=Math.max(0,g.shake-dt*46);g.flash=Math.max(0,g.flash-dt);
 const target=clamp(1370/(Math.abs(g.f[0].x-g.f[1].x)+425),1,1.205);
 g.zoom+=(target-g.zoom)*dt*5;g.camera+=((g.f[0].x+g.f[1].x)/2-g.camera)*dt*6;
}
function petals(t){
 for(let [u,v,s,p] of flakes){
 c.globalAlpha=s*.51;let x=(u*1420+t*31*s)%1420-70,y=(v*730+t*38*s)%730-25;
 c.fillStyle='#ffa2d9';c.beginPath();c.ellipse(x+26*Math.cos(p+t),y,4.4*s,.55+Math.abs(Math.sin(t*3+p))*1.7,t+p,0,tau);c.fill()
 }c.globalAlpha=1
}
// 6. Luz volumétrica em espaço de tela. Integra a visibilidade em 42 amostras
// por raio através de uma máscara do torii e do disco da lua.
function buildRays(){
 const rc=rays.getContext('2d'),w=384,h=216,pic=rc.createImageData(w,h),p=pic.data,mask=new Float32Array(w*h);
 for(let y=0;y<92;y++)for(let x=134;x<250;x++){
 let u=Math.abs(x-192),d=Math.hypot(u,y-43);
 const blocked=(y>53-u*u*.0018&&y<63-u*u*.0013)||(y>=72&&y<=77&&u<51)||(y>54&&Math.abs(u-37)<4.7);
 if(!blocked&&d<39)mask[y*w+x]=.61+.39*noise(x/13,y/6);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=0;for(let k=0;k<42;k++){
 const f=1-k/47;let sx=192+(x-192)*f|0,sy=38+(y-38)*f|0;
 a+=mask[sy*w+sx]*(1-k*.017)
 }
 let l=(y*w+x)*4;p[l]=255;p[l+1]=179;p[l+2]=134;p[l+3]=clamp(a*7.9*(1-y/h)*Math.max(0,1-Math.abs(x-192)/141),0,167);
 }
 rc.putImageData(pic,0,0)
}
function circle(x,y,r,fill,stroke,l=1){
 c.beginPath();c.arc(x,y,Math.max(.001,r),0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
}
function shine(x,y,r,col,a=1){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.32,col+'83');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function line(x,y,u,v,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function poly(coords,col){c.beginPath();c.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fillStyle=col;c.fill()}
function strokeRing(x,y,r,col,l){circle(x,y,r,null,col,l)}
function bolt(x,y,u,v,col,amp){
 c.strokeStyle=col;c.beginPath();c.moveTo(x,y);for(let j=1;j<9;j++)c.lineTo(x+(u-x)*j/9+rand(-amp,amp),y+(v-y)*j/9+rand(-amp,amp));c.lineTo(u,v);c.lineWidth=2.5;c.stroke()
}
function ball(x,y,r,col,t){
 shine(x,y,r*2.6,col,.93);
 circle(x,y,r,col+'c5','#ffffff',2);
 c.save();c.translate(x,y);
 for(let j=0;j<4;j++){
 c.rotate(t*2+j);c.beginPath();c.ellipse(0,0,r*(1.35+j*.085),r*(.48+j*.165),.2,0,Math.PI*1.68);c.strokeStyle=j%2?'#ffffff':col;c.lineWidth=2.6;c.stroke()
 }
 circle(0,0,r*.55,'#ffffffdd');shine(0,0,r*.85,'#ffffff',.72);c.restore()
}
function drawShot(s,t){
 const {type,x,y,r,col,dir}=s;c.save();c.translate(x,y);c.scale(dir,1);
 if(type==='trap'){
 shine(0,0,92,col,.7);
 for(let i=-1;i<=1;i++){line(31*i,-26,22*i,12,'#e0dbea',6);line(31*i-10,-28,31*i+10,-28,'#fff',5)}
 c.scale(1,.21);strokeRing(0,0,68+Math.sin(t*10)*7,col,7);
 }else if(type==='nail'){
 shine(0,0,64,col,.84);poly([-181,-3,6,-7,14,0,-5,6],col);line(-42,0,32,0,'#fff',6);line(-43,-13,-43,13,'#fff',5)
 }else if(type==='slash'){
 c.rotate(.34);shine(0,0,107,col,.73);
 for(let j=0;j<3;j++){c.translate(14,0);poly([-24,-116,10,-19,12,20,-25,112,1,12],col);line(7,-46,7,51,'#fff',3)}
 }else if(type==='fire'){
 shine(0,0,167,'#ff4a12',.93);
 for(let i=0;i<11;i++){let v=rand(-40,40);poly([28,0,-40,v,-rand(93,243),v*1.26,-30,v*.54],i%2?'#ff5d18':'#ffc733')}
 poly([-124,-5,0,-5,-21,-33,61,0,-21,33,0,5,-124,5],'white')
 }else{
 poly([-203,0,-2,-r*.74,0,r*.74],col+'66');ball(0,0,r,col,t);
 if(type==='purple')for(let i=0;i<4;i++)bolt(0,0,rand(-176,64),rand(-150,150),'#efcaff',16)
 }
 c.restore()
}
function drawFx(){
 for(let e of game.fx){
 const {type,x,y,col,d}=e;let f=1-e.ttl/e.life,r=e.r*(.3+.7*Math.sqrt(f));
 c.save();c.translate(x,y);c.globalAlpha=1-f*f;
 if(type==='impact'){
 shine(0,0,r*1.4,col);for(let i=0;i<12;i++){c.rotate(tau/12);poly([-5,0,0,-r*(i%2?1.25:.73),8,0],i%2?'#fff9ce':col)}circle(0,0,r*.24,'white')
 }else if(type==='ring'){strokeRing(0,0,r,col,7*(1-f)+1);strokeRing(0,0,r*.94,'#ffe9df',1.6)}
 else if(type==='arc'){
 c.scale(d,1);c.rotate(-.5+f*1.1);c.beginPath();c.moveTo(-r,-r);c.quadraticCurveTo(r*1.8,-r*.25,r*.4,r);c.quadraticCurveTo(r,-r*.25,-r,-r);c.fillStyle=col;c.fill();line(-r,-r*.85,r*.66,0,'#ffffffaa',2)
 }else if(type==='doll'){
 shine(0,0,211,col,.91);c.scale(.8+.35*f,.8+.35*f);c.rotate(-.25);circle(0,-63,32,'#fce09d','#392032',4);
 for(let s of [-1,1]){line(0,-32,56*s,-39,'#f6c277',21);line(0,15,22*s,83,'#e6ba73',24);bolt(0,0,180*s,-90,col,26)}
 line(0,-42,0,41,'#ffcd7d',34);line(0,-16,0,9,'#a2383a',37);line(-9,11,49,-77,'#ebebfd',6);line(39,-83,60,-70,'white',6)
 }else{
 c.rotate(type==='rain'?-1.34:d);c.shadowColor=col;c.shadowBlur=16;poly([-r,0,0,-8,r,0,0,8],col);poly([-r,0,0,-3,r,0,0,3],'white')
 }
 c.restore()
 }
 if(cfg.fx[4]){
 c.save();c.globalCompositeOperation='lighter';
 for(let p of game.sparks){c.globalAlpha=Math.min(1,2*p.ttl/p.life);line(p.x,p.y,p.x-p.vx*.036,p.y-p.vy*.036,p.col,p.r)}
 c.restore()
 }
}
function choosePose(f){
 let a=f.act;
 if(game.state==='out')return f.pose;
 if(f.frozen)return 7;
 if(f.stun)return 7;
 if(f.dash)return 3;
 if(a){
  if(a.m===0){
   if(a.t<a.delay*.57)return f.id===1?5:1;
   if(a.t>a.dur*.78)return 1;
   return f.chain===3&&f.id!==1?5:4
  }
  if(!a.cast)return a.m===4?10:f.id===1?5:6;
  return a.m===4?10:a.m===2&&f.id===0||f.id===1&&a.m===1?4:9
 }
 if(f.y>2)return 8;
 if(f.guard)return 6;
 if(Math.abs(f.vx)>67)return f.vx*f.face<0?[1,0][Math.floor(f.walk)%2]:[1,2,3,2][Math.floor(f.walk)%4];
 return 0
}
function fighter(f){
 let id=f.id,pose=choosePose(f),img=assets['luta'+id],[sx,sy,sw,sh]=FRAMES[id][pose],h=[234,216,249][id],k=h/FRAMES[id][0][3],w=sw*k,a=sh*k;
 const t=game.t,x=f.x,y=floorY-f.y,co=f.h.color;
 const pivot=[.50,.49,.48,.46,.39,id===1?.5:.24,.5,.54,.49,.39,.5,.51][pose];
 const bob=pose===0?Math.sin(t*3.9+f.p*1.9)*2.3:pose===2?5:0;
 c.save();c.translate(x,y);c.scale(f.face,1);
 if(f.guard||f.frozen)shine(0,-h*.5,h*.85,'#389aff',.53);
 if(f.mp>=100)shine(0,-a*.49,h*.76,co,.24+Math.sin(t*6)*.07);
 const dx=-w*pivot,dy=-a+bob;
 const sprite=(X=0,Y=0)=>c.drawImage(img,sx,sy,sw,sh,dx+X,dy+Y,w,a-bob);
 // 7. Motion blur direcional. Integra o deslocamento durante o obturador.
 if(cfg.fx[6]&&(Math.abs(f.vx+f.slide)>240||Math.abs(f.vy)>450)){
  let mx=clamp((f.vx+f.slide)*.058,-93,93)*f.face,my=-f.vy*.045;
  for(let j=5;j>0;j--){c.globalAlpha=(6-j)*.034;sprite(-mx*j/5,-my*j/5)}
  c.globalAlpha=1
 }
 sprite();
 if(f.flash>.034){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=f.flash*4.6;sprite();c.restore()
 }
 if(f.guard){
  c.save();c.translate(46,-112);c.scale(.6,1);c.fillStyle='#53a5ff1c';circle(0,0,125,'#408ffa22','#99e9ff',3);c.rotate(t*2);c.setLineDash([46,15,7,17]);strokeRing(0,0,132,'#65caff',5);c.restore()
 }
 if(f.act&&!f.act.cast){
  let m=f.act.m;
  if(m>0){
   if(id===2&&m===3){ball(68,-145+28*Math.sin(13*t),24,'#f21868',t);ball(68,-145-28*Math.sin(13*t),24,'#208bff',t)}
   else shine(55,-142,97,m===2&&id===2?'#f41242':co,.78)
  }
 }
 if(f.marks){for(let j=0;j<f.marks;j++){let ax=-45+j*27;line(ax,-83,ax-17,-121,'#fa85ff',5);line(ax-22,-118,ax-10,-124,'#fff',3)}}
 c.restore()
}
function shadow(f){
 const z=1-f.y/600,x=f.x;c.save();c.translate(x,floorY+3);c.scale(z,.13*z);
 circle(0,0,106,'#03051996');c.globalAlpha=.45;circle(0,8,89,'#020212');c.restore();
 if(cfg.fx[2]){
 const [l,t,w,h]=FRAMES[f.id][choosePose(f)],k=[234,216,249][f.id]/FRAMES[f.id][0][3];
 c.save();c.translate(x,floorY+7+f.y*.27);c.scale(f.face,-.42);c.globalAlpha=.21*z;
 c.drawImage(assets['luta'+f.id],l,t,w,h,-w*k*.5,-h*k,w*k,h*k);c.restore()
 }
}
function domain(t){
 let D=game.domain;if(!D)return;
 let id=game.f[D.p].id,al=Math.min(1,D.age*9,(D.life-D.age)*4);
 c.save();c.globalAlpha=al;c.fillStyle=['#26020be0','#28042bc7','#010513f9'][id];c.fillRect(-960,-2100,3200,3800);c.translate(640,291);
 if(!id){
 if(assets.santuario.naturalWidth){
  const rw=Math.max(W/zoom*1.05,H/zoom*1.78),rh=Math.max(H/zoom*1.055,rw*.565);
  c.drawImage(assets.santuario,center-640-rw/2,floorY-291-rh*.785,rw,rh);
 }
 for(let j=-5;j<=5;j++)line(-720,j*100-246,720,j*100+186,'#fc2b4540',1.2);
 }else if(id===1){
 shine(0,45,480,'#c108aa',.72);
 for(let j=0;j<35;j++){
 let x=-620+38*j,y=((t*893+hash(j,2)*900)%900)-540;
 line(x,y,x-65,y+136,'#f28aff',5);line(x-16,y-8,x+14,y+8,'#fff',5)
 }
 }else{
 shine(0,0,490,'#174aca',1);
 for(let j=0;j<370;j++){
 let a=hash(j,2)*tau,r=90+((hash(1,j)+t*.91)%1)*730;
 line(Math.cos(a)*r,Math.sin(a)*r,Math.cos(a)*r*1.09,Math.sin(a)*r*1.09,j%2?'#55cef9ab':'#dbcaff',1+hash(1,j)*1.8)
 }
 circle(0,0,95,'#01020e','#fff',5);c.rotate(-.24);c.scale(1,.23);for(let j=0;j<8;j++)strokeRing(0,0,117+j*16,j%2?'#1c6fff':'#bff7ff',3)
 }
 c.restore()
}
function cutIn(){
 const {p,time}=game.cut,f=game.f[p],c1=f.h.color,pic=assets['capa'+f.id];
 const phase=1.05-time,open=Math.min(1,phase*7,time*6);
 c.save();c.fillStyle='rgba(3,3,15,'+.78*open+')';c.fillRect(0,0,W,H);
 c.translate(W*.5,H*.47);c.rotate(-.055);c.scale(1,Math.max(.001,open));let hh=Math.min(350,H*.56);
 c.fillStyle=c1;c.fillRect(-800,-hh/2-6,1600,hh+12);c.beginPath();c.rect(-800,-hh/2,1600,hh);c.clip();c.fillStyle='#110b20';c.fillRect(-800,-hh/2,1600,hh);
 c.drawImage(pic,-690+phase*58,-[280,382,305][f.id],727,1460);
 let gr=c.createLinearGradient(-283,0,149,0);gr.addColorStop(0,'#05051800');gr.addColorStop(.78,'#070718');c.fillStyle=gr;c.fillRect(-299,-hh*.5,1111,hh);
 for(let j=0;j<54;j++){let yy=rand(-hh*.5,hh*.5);line(810,yy,rand(310,800),yy,c1+'88',rand(1,3))}
 c.textAlign='center';c.fillStyle=c1;c.font='32px Painel';c.fillText(f.id===1?'TÉCNICA MÁXIMA':'EXPANSÃO DE DOMÍNIO',231,-51);
 c.fillStyle='white';c.font='78px Impacto';c.shadowColor='#080417';c.shadowBlur=10;c.fillText(f.id===1?'RESSONÂNCIA MÁXIMA':f.h.moves[4].toUpperCase(),236,48,705);
 c.restore()
}
function label(f){
 if(f.sayTime<=0||game.state!=='play')return;
 const y=clamp(foot-(f.y+288)*zoom,H*.247,H*.65);
 c.save();c.font=(H>850?'36':'26')+'px Impacto';c.textAlign='center';const s=f.say.toUpperCase(),w=c.measureText(s).width+33,x=clamp(W*.5+(f.x-center)*zoom,w/2+9,W-9-w/2);
 c.translate(x,y);c.globalAlpha=Math.min(1,f.sayTime*7);poly([-w*.5+8,-26,w*.5,-26,w*.5-8,11,-w*.5,11],'#08091cf2');c.fillStyle=f.h.color;c.fillText(s,0,1);c.restore()
}
function render(){
 if(!game||!assets.templo.naturalWidth||game.f.some(f=>!assets['luta'+f.id].naturalWidth))return;
 if(dirty&&!buildStage())return;
 const g=game,t=g.t,z=g.zoom,shake=g.shake;
 c.setTransform(unit,0,0,unit,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#08081d';c.fillRect(0,0,W,H);
 zoom=Math.min(z,H/619);
 if(H>850)zoom=Math.max(1,Math.min(H/750,1.84,1260/(Math.abs(g.f[0].x-g.f[1].x)+307)));
 const extent=Math.max(0,(1280-1280/zoom)/2);
 center=clamp(g.camera,640-extent,640+extent);
 if(zoom>1){
 const lo=Math.max(g.f[0].x,g.f[1].x)+111-640/zoom,hi=Math.min(g.f[0].x,g.f[1].x)-111+640/zoom;
 if(lo<hi)center=clamp(center,lo,hi)
 }
 const sw=Math.max(W,H*1.69)*(1.02+(z-1)*.28),sh=Math.max(H,W*.525)*(1.02+(z-1)*.18),dx=(W-sw)/2-clamp((center-640)*.36,-(sw-W)*.48,(sw-W)*.48),dy=(H-sh)*.75;
 c.save();c.translate(rand(-shake,shake),rand(-shake,shake)*.65);
 c.drawImage(stage,dx,dy,sw,sh);
 c.fillStyle='#030b2342';c.fillRect(-16,-16,W+32,H+32);
 if(cfg.fx[5]){
 c.save();c.globalAlpha=.60+Math.sin(t*1.65)*.07;c.globalCompositeOperation='lighter';c.drawImage(rays,dx,dy,sw,sh);c.restore()
 }
 if(cfg.fx[4]){c.save();c.translate(dx,dy);c.scale(sw/1280,sh/720);petals(t);c.restore()}
 c.translate(W/2,foot);c.scale(zoom,zoom);c.translate(-center,-floorY);
 domain(t);for(let f of g.f)shadow(f);
 let order=g.f[0].act?[g.f[1],g.f[0]]:g.f;
 for(let f of order)fighter(f);
 for(let s of g.shots)drawShot(s,t);
 drawFx();c.restore();
 if(cfg.fx[3])glowPass();
 if(cfg.fx[7]){
 c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.21;c.drawImage(grade,0,0,W,H);c.restore()
 }
 const vign=c.createRadialGradient(640,H*.5,220,640,H*.5,Math.hypot(640,H*.56));vign.addColorStop(0,'#01051900');vign.addColorStop(1,'#03031473');c.fillStyle=vign;c.fillRect(0,0,W,H);
 if(g.flash>0){c.fillStyle='rgba(255,219,183,'+g.flash+')';c.fillRect(0,0,W,H)}
 for(const f of g.f)label(f);if(g.cut)cutIn()
}
function loop(now){
 let dt=clamp((now-first)/1000,0,.083);first=now;
 if(scene==='menu'){
  if(now>lastDraw+32){menuDust(now/1000);lastDraw=now}
 }else if(!paused&&game&&game.state!=='result'){
  if(!assets.templo.naturalWidth||game.f.some(f=>!assets['luta'+f.id].naturalWidth)){requestAnimationFrame(loop);return}
  carry+=dt;
  while(carry>=TICK){tick(TICK);carry-=TICK}
  render();updateHud()
 }
 requestAnimationFrame(loop)
}
resize();requestAnimationFrame(loop);
