const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W=1280,H=720,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();

const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventEvent?.();});addEventListener('keyup',e=>keys[e.code]=false);

const state={mode:'title',level:0,coins:0,score:0,shake:0};
const levels=[
 {name:'THE BACK ALLEY',length:5200,goal:360,platforms:[[-100,620,900,100],[850,560,350,160],[1250,620,600,100],[1900,520,300,200],[2250,620,700,100],[3000,550,350,170],[3400,620,650,100],[4110,520,260,200],[4420,620,780,100]],spikes:[[760,600],[1720,600],[2820,600],[3970,600]],coins:[[520,540],[650,540],[980,480],[1320,540],[1500,540],[2050,440],[2320,540],[2550,540],[3100,470],[3480,540],[3660,540],[4200,440],[4520,540],[4700,540],[4880,540]],enemies:[[1120,520],[2070,480],[2740,580],[3300,580],[4250,480],[4770,580]]},
 {name:'BUTTERY SKYWAY',length:5600,goal:420,platforms:[[-100,620,650,100],[650,620,300,100],[1050,530,280,190],[1450,620,500,100],[2050,480,260,240],[2400,620,600,100],[3100,520,260,200],[3450,620,650,100],[4200,500,250,220],[4550,620,1050,100]],spikes:[[820,600],[1880,600],[3000,600],[4080,600]],coins:[[400,540],[760,540],[1120,450],[1250,450],[1560,540],[2150,400],[2500,540],[2700,540],[3170,440],[3560,540],[3760,540],[4280,420],[4660,540],[4860,540],[5060,540]],enemies:[[1250,490],[2180,440],[2640,580],[3300,480],[4400,460],[5000,580]]}
];
let level,player,particles,clouds,bullets, camera, floating;

function resetLevel(i=state.level){
 level=levels[i];state.level=i;state.coins=0;
 player={x:120,y:500,vx:0,vy:0,w:42,h:64,on:false,dir:1,power:100,cool:0,inv:0,run:0};
 particles=[];bullets=[];camera=0;floating=[];
 clouds=[];for(let i=0;i<18;i++)clouds.push({x:i*360+((i*77)%160),y:80+(i*91)%230,s:(0.7+(i%4)*0.2)});
 level.enemies=level.enemies.map((e,j)=>({x:e[0],y:e[1],start:e[0],j,alive:true,w:44,h:44,dir:j%2?1:-1}));
 level.coins=level.coins.map(c=>({x:c[0],y:c[1],got:false,b:Math.random()*6}));
}
resetLevel(0);

const touch={left:false,right:false,jump:false,power:false};
function bindTouch(el,key){el.addEventListener('pointerdown',e=>{e.preventDefault();touch[key]=true;el.setPointerCapture(e.pointerId)});el.addEventListener('pointerup',e=>{touch[key]=false});el.addEventListener('pointercancel',e=>{touch[key]=false})}

function roundRect(x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}

function start(){if(state.mode==='title'||state.mode==='win'||state.mode==='gameover'){if(state.mode==='win')resetLevel((state.level+1)%levels.length);else resetLevel(state.level);state.mode='play'} }
function fart(){if(player.cool<=0&&player.power>=18){player.power-=18;player.cool=18;player.vy=-11.5;player.vx-=player.dir*3.2;state.shake=7;bullets.push({x:player.x+(player.dir<0?10:player.w-10),y:player.y+48,vx:-player.dir*(420+Math.random()*80),vy:-40,life:72});for(let i=0;i<26;i++)particles.push({x:player.x+player.w/2,y:player.y+52,vx:(-player.dir)*(60+Math.random()*270)+Math.random()*100,vy:-30-Math.random()*140,life:35+Math.random()*30,max:65,c:['#b0df55','#73a932','#e8f08b'][i%3],s:5+Math.random()*9})}}

function update(){
 if(state.mode==='title'||state.mode==='win'||state.mode==='gameover'){if(keys.Space||keys.Enter||touch.jump){start();touch.jump=false}return}
 if(state.mode==='play'){
  let left=keys.ArrowLeft||keys.KeyA||touch.left,right=keys.ArrowRight||keys.KeyD||touch.right;
  if(left)player.vx-=0.9;if(right)player.vx+=0.9;
  player.vx*=0.82;player.vx=Math.max(-7,Math.min(7,player.vx));if(left||right)player.dir=left&&!right?-1:right?1:player.dir;
  if((keys.ArrowUp||keys.KeyW||keys.Space||touch.jump)&&player.on){player.vy=-11.5;player.on=false;touch.jump=false}
  if(keys.KeyX||keys.ShiftLeft||touch.power)fart();
  player.cool--;player.inv--;player.power=Math.min(100,player.power+(player.on?.35:.12));
  player.vy+=0.58;player.vy=Math.min(16,player.vy);player.x+=player.vx;player.y+=player.vy;
  if(player.x<0)player.x=0;if(player.x>level.length-player.w)player.x=level.length-player.w;
  player.on=false;
  for(const p of level.platforms){if(player.x+player.w>p[0]&&player.x<p[0]+p[2]&&player.y+player.h>=p[1]&&player.y+player.h<=p[1]+22&&player.vy>=0){player.y=p[1]-player.h;player.vy=0;player.on=true}}
  if(player.y>760){player.y=500;player.x=Math.max(120,player.x-150);player.vy=0;player.inv=120;state.score=Math.max(0,state.score-100)}
  for(const c of level.coins){if(!c.got&&Math.hypot(player.x+21-c.x,player.y+32-c.y)<38){c.got=true;state.coins++;state.score+=250}}
  for(const s of level.spikes){if(player.x+32>s[0]&&player.x+10<s[0]+55&&player.y+player.h>s[1]&&player.inv<=0){player.inv=120;player.vy=-8;player.vx=-player.dir*7;state.score=Math.max(0,state.score-150)}}
  for(const e of level.enemies){if(!e.alive)continue;e.x+=e.dir*1.15;if(e.x<e.start-80||e.x>e.start+80)e.dir*=-1;if(player.inv<=0&&player.x+player.w>e.x&&player.x<e.x+e.w&&player.y+player.h>e.y&&player.y<e.y+e.h){player.inv=120;player.vy=-9;player.vx=-player.dir*7;state.score=Math.max(0,state.score-200)}}
  for(const b of bullets){b.x+=b.vx/60;b.y+=b.vy/60;b.life--;for(const e of level.enemies)if(e.alive&&b.life>0&&b.x>e.x&&b.x<e.x+e.w&&b.y>e.y&&b.y<e.y+e.h){e.alive=false;b.life=0;state.score+=500;for(let i=0;i<12;i++)particles.push({x:e.x+22,y:e.y+22,vx:(Math.random-.5)*220,vy:(Math.random-.5)*220,life:40,c:'#ffd36a',s:5+Math.random()*7})}}
  bullets=bullets.filter(b=>b.life>0);
  for(const p of particles){p.x+=p.vx/60;p.y+=p.vy/60;p.vy+=3/60;p.life--}
  particles=particles.filter(p=>p.life>0);if(state.shake>0)state.shake--;
  camera+=(player.x-W*.38-camera)*.09;camera=Math.max(0,Math.min(level.length-W,camera));
  if(player.x>level.length-level.goal){state.mode='win';state.score+=1000+state.coins*100}
 }
}

function text(t,x,y,size,color,align='left',stroke=false){ctx.font=`900 ${size}px Trebuchet MS,Arial`;ctx.textAlign=align;ctx.textBaseline='middle';if(stroke){ctx.lineWidth=size*.12;ctx.strokeStyle='#18324a';ctx.strokeText(t,x,y)}ctx.fillStyle=color;ctx.fillText(t,x,y)}

function drawBackground(){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#65d1ec');sky.addColorStop(.7,'#bfe9df');sky.addColorStop(1,'#eef7c8');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(-camera*.12,0);for(const c of clouds){ctx.globalAlpha=.65;circle(c.x,c.y,28*c.s,'#fff');circle(c.x+38*c.s,c.y-10*c.s,36*c.s,'#fff');circle(c.x+72*c.s,c.y+4*c.s,27*c.s,'#fff');}ctx.restore();ctx.globalAlpha=1;
 ctx.fillStyle='#77be84';ctx.beginPath();ctx.moveTo(0,H);for(let x=-100;x<W+200;x+=180){let bx=x-camera*.22%180;ctx.lineTo(bx,H-100);ctx.quadraticCurveTo(bx+90,H-250,bx+180,H-100)}ctx.lineTo(W,H);ctx.fill();
 ctx.fillStyle='#4d9c70';ctx.fillRect(0,H-72,W,72);
}

function drawCity(){ctx.save();ctx.translate(-camera*.35,0);for(let i=-1;i<12;i++){let x=i*170+(i%3)*25,y=H-210-(i%4)*28;ctx.fillStyle=['#6eb0a1','#84b7a3','#70a2a4'][i%3];ctx.fillRect(x,y,130,210);ctx.fillStyle='#d9c99a';for(let r=0;r<3;r++)for(let c=0;c<3;c++){ctx.fillRect(x+22+c*34,y+25+r*42,15,24)}}ctx.restore()}

function drawWorld(){ctx.save();ctx.translate(-camera,0);
 for(const p of level.platforms){ctx.fillStyle='#344e54';ctx.fillRect(p[0],p[1],p[2],p[3]);ctx.fillStyle='#7ac75a';ctx.fillRect(p[0],p[1],p[2],18);ctx.fillStyle='#d2e77a';for(let x=p[0]+8;x<p[0]+p[2];x+=28)ctx.fillRect(x,p[1]+4,14,5);ctx.fillStyle='#263e43';for(let x=p[0]+20;x<p[0]+p[2];x+=55)ctx.fillRect(x,p[1]+35,22,8)}
 for(const s of level.spikes){ctx.fillStyle='#4d6668';ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(s[0]+12,s[1]-28);ctx.lineTo(s[0]+24,s[1]);ctx.lineTo(s[0]+36,s[1]-28);ctx.lineTo(s[0]+48,s[1]);ctx.closePath();ctx.fill()}
 for(const c of level.coins){if(c.got)continue;let y=c.y+Math.sin(performance.now()/180+c.b)*5;ctx.save();ctx.translate(c.x,y);ctx.scale(.55+.45*Math.abs(Math.cos(performance.now()/300+c.b)),1);circle(0,0,20,'#ffce55');circle(0,0,14,'#fff0a1');text('$',0,1,18,'#d49a32','center',false);ctx.restore()}
 for(const e of level.enemies){if(!e.alive)continue;ctx.fillStyle='#be4b72';ctx.beginPath();ctx.ellipse(e.x+22,e.y+25,24,22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';circle(e.x+13,e.y+18,6,'#fff');circle(e.x+31,e.y+18,6,'#fff');ctx.fillStyle='#222';circle(e.x+13,e.y+18,3,'#222');circle(e.x+31,e.y+18,3,'#222');ctx.fillStyle='#d98b9f';ctx.fillRect(e.x+18,e.y+31,9,4)}
 for(const b of bullets){ctx.globalAlpha=Math.max(.2,b.life/72);circle(b.x,b.y,12,'#a1d84c');ctx.globalAlpha=.35;circle(b.x-b.vx*.04,b.y-b.vy*.04,18,'#daf09a');ctx.globalAlpha=1}
 for(const p of particles){ctx.globalAlpha=Math.min(1,p.life/p.max);circle(p.x,p.y,p.s,p.c)}ctx.globalAlpha=1;
 drawFinley();
 ctx.fillStyle='#f2efbd';ctx.fillRect(level.length-level.goal,420,10,200);circle(level.length-level.goal+5,410,30,'#ef805c');text('FINISH',level.length-level.goal+5,370,20,'#18324a','center',true);
 ctx.restore();
}

function drawFinley(){ctx.save();ctx.translate(player.x+21,player.y+32);if(player.inv>0&&Math.floor(player.inv/6)%2===0){ctx.restore();return}ctx.scale(player.dir,1);
 ctx.fillStyle='#27364a';ctx.fillRect(-17,20,34,10);ctx.fillStyle='#3a5570';ctx.fillRect(-14,26,28,12);
 ctx.fillStyle='#df9c70';ctx.beginPath();ctx.arc(0,-13,22,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d6ad62';ctx.beginPath();ctx.arc(-3,-24,21,Math.PI,Math.PI*2);ctx.lineTo(18,-12);ctx.fill();ctx.fillStyle='#fff';circle(-8,-14,5,'#fff');circle(8,-14,5,'#fff');ctx.fillStyle='#203b48';circle(-7,-14,2,'#203b48');circle(9,-14,2,'#203b48');ctx.strokeStyle='#7a4d3c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(1,-6,7,0.15*Math.PI,0.85*Math.PI);ctx.stroke();
 ctx.fillStyle='#f1f0d8';ctx.fillRect(-20,4,40,34);ctx.fillStyle='#f45c46';ctx.fillRect(-20,4,40,10);ctx.fillStyle='#ffe169';ctx.fillRect(-8,10,16,13);ctx.fillStyle='#27364a';ctx.fillRect(-14,38,11,15);ctx.fillRect(3,38,11,15);ctx.restore();
}

function drawHUD(){
 roundRect(18,18,250,62,18,'rgba(25,55,63,.82)');text('FINLEY',38,49,24,'#fff');text(level.name,150,49,13,'#ffe48b','left');
 roundRect(W-220,18,202,62,18,'rgba(25,55,63,.82)');text('★ '+state.score,W-202,49,21,'#fff');text('● '+state.coins,W-70,49,21,'#b9e96a');
 roundRect(W/2-95,18,190,62,18,'rgba(25,55,63,.82)');text('FUME',W/2-72,39,12,'#ffe48b','left');ctx.fillStyle='#1d3840';ctx.fillRect(W/2-45,49,112,12);ctx.fillStyle='#a9d94d';ctx.fillRect(W/2-45,49,112*player.power/100,12);
}

function drawControls(){if(W<900||matchMedia('(pointer: coarse)').matches){let y=H-100;roundRect(24,y,76,76,38,'rgba(20,55,68,.48)');text('‹',62,y+38,54,'#fff','center');roundRect(108,y,76,76,38,'rgba(20,55,68,.48)');text('›',146,y+38,54,'#fff','center');roundRect(W-106,y,82,82,41,'rgba(212,92,74,.72)');text('FART',W-65,y+41,17,'#fff','center');roundRect(W-200,y+10,82,62,31,'rgba(65,132,92,.72)');text('JUMP',W-159,y+41,16,'#fff','center')}
}

function controlButtons(e){const r=canvas.getBoundingClientRect();let x=(e.clientX-r.left),y=(e.clientY-r.top);if(y>H-120){if(x<100)touch.left=true;if(x>=108&&x<184)touch.right=true;if(x>W-200&&x<W-118)touch.jump=true;if(x>W-106)touch.power=true}}
canvas.addEventListener('pointerdown',controlButtons);canvas.addEventListener('pointerup',()=>{touch.left=touch.right=touch.jump=touch.power=false});

function drawTitle(){ctx.fillStyle='#63cfe9';ctx.fillRect(0,0,W,H);ctx.fillStyle='#f9f2c8';ctx.beginPath();ctx.arc(W*.78,H*.23,100,0,Math.PI*2);ctx.fill();ctx.fillStyle='#63b76e';ctx.beginPath();ctx.moveTo(0,H);ctx.quadraticCurveTo(W*.18,H-240,W*.42,H);ctx.quadraticCurveTo(W*.68,H-330,W,H);ctx.fill();
 text('FINLEY',W/2,H*.27,Math.min(92,W*.10),'#18384a','center',true);text('& THE FUME FORCE',W/2,H*.37,Math.min(31,W*.045),'#ef604d','center',true);
 roundRect(W/2-150,H*.48,300,74,37,'#f1d95c');text('PLAY',W/2,H*.48+37,31,'#18384a','center');text('Arrow keys / WASD  •  X for fart blast',W/2,H*.63,18,'#18384a','center');text('Collect coins. Blast baddies. Reach the flag.',W/2,H*.69,17,'#18384a','center');
 ctx.save();ctx.translate(W*.20,H*.70);ctx.scale(1.6,1.6);drawFinley();ctx.restore();
}

function drawOverlay(){if(state.mode==='win'||state.mode==='gameover'){ctx.fillStyle='rgba(18,48,55,.62)';ctx.fillRect(0,0,W,H);roundRect(W/2-220,H/2-150,440,300,28,'#fff3c9');text(state.mode==='win'?'LEVEL CLEARED!':'TRY AGAIN!',W/2,H/2-82,38,'#18384a','center',true);text('Score: '+state.score,W/2,H/2-20,24,'#ef604d','center');text(state.mode==='win'?'NEXT LEVEL':'BACK TO ACTION',W/2,H/2+62,22,'#18384a','center');text('Press any action button',W/2,H/2+105,14,'#607267','center')}}

function draw(){ctx.save();if(state.shake>0)ctx.translate((Math.random-.5)*state.shake,(Math.random-.5)*state.shake);drawBackground();drawCity();if(state.mode==='title')drawTitle();else{drawWorld();drawHUD();drawControls();drawOverlay()}ctx.restore();update();requestAnimationFrame(draw)}
draw();
