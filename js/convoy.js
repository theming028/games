(() => {
'use strict';
const G=Game.prototype;
const animals=[['座头鲸',172,53,50],['蓝鲨',120,39,35],['海豚',96,32,25],['八爪章鱼',75,64,20]];
const routes=['鲸歌海峡','珊瑚哨站','海豚浅滩','冷流暗礁','深潜断层','风暴走廊','暮色外港','无声海沟','最后航标','破晓归航'];
const cues=['鲸群正在南迁，清出第一条通道','护航艇失联，沿礁区寻找回波','幼豚追逐舰尾，留出浅层航道','蓝鲨穿过雷区，提前拦截水雷','潜艇利用温跃层隐蔽，打开声呐','风暴逼近，留意上浮水雷','港口遭到封锁，击退护卫队','深沟出现大型回波，先识别再投弹','最后一座航标亮起，守住迁徙口','击退旗舰，重新开放北海航线'];
const panel=document.createElement('aside');panel.id='route';document.getElementById('hud').append(panel);
const report=document.createElement('p');report.id='rescue';document.querySelector('#restartBtn').before(report);
const sprites=[];
// Bake organic silhouettes in three poses, once per species.
function animal(id,pose){
 const slot=id*3+pose;if(sprites[slot])return sprites[slot];
 const a=document.createElement('canvas');a.width=400;a.height=200;const c=a.getContext('2d');c.translate(200,100);const t=pose-1;
 function path(d,col){c.fillStyle=col;c.fill(new Path2D(d))}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 const body=c.createLinearGradient(0,-55,0,34);body.addColorStop(0,'#a9ebee');body.addColorStop(.35,'#538fb3');body.addColorStop(.71,'#315780');body.addColorStop(1,'#bce0dc');
 if(id===3){
 c.scale(1.85,1);c.lineCap='round';for(let i=0;i<8;i++){let x=(i-3.5)*10;c.strokeStyle=i%2?'#d57169':'#a55370';c.lineWidth=10;c.beginPath();c.moveTo(x*.6,4);c.bezierCurveTo(x,54,x*2+14*t,26,x*2.3+8*t,75-13*Math.cos(i));c.stroke()}
 const head=c.createRadialGradient(-17,-55,5,0,-30,58);head.addColorStop(0,'#ffbe84');head.addColorStop(1,'#ab4566');c.fillStyle=head;c.beginPath();c.ellipse(0,-29,43,55,0,0,7);c.fill();for(let x of [-20,20]){dot(x,-13,9,'#ffdfb5');dot(x+2,-13,5,'#14283c')}
 }else{
 const navy='#254865';c.save();c.translate(-135,0);c.rotate(.20*t);path(id===1?'M8 0L-52 -75Q-45 -15 -36 0L-56 51Q-22 35 8 0':'M10 0Q-28 -47 -57 -34L-39 1L-57 42Q-24 37 10 0',navy);c.restore();
 path(id===0?'M-87 -8Q-68 -39 -65 -31L-34 -9Z':'M-52 -20Q-7 -76 13 -75L5 -51L31 -16Z',body);
 path(['M-148 -7Q-95 -8 -29 -33Q73 -69 157 -32Q202 -7 179 13Q135 67 35 44Q-44 26 -93 13L-148 7Z','M-148 -5Q-15 -38 74 -32Q140 -24 192 -3Q131 31 54 31Q-30 29 -148 6Z','M-145 -6Q-36 -29 35 -46Q136 -63 151 -10L193 -3Q197 8 148 13Q92 55 -12 22L-145 7Z'][id],body);
 path(id===0?'M-40 22Q100 37 185 4Q118 82 -40 22':'M-68 12Q92 23 176 3Q90 57 -68 12','#b5dcdf');
 path(`M61 8Q28 8 -24 ${73+12*t}Q34 57 79 12Z`,navy);dot(119,0,5,'#061c2d');dot(120,-2,1.8,'white');
 if(id===1)for(let x=80;x<100;x+=6)path(`M${x} -12l-3 21 6 -9Z`,navy);
 if(!id){for(let i=0;i<5;i++)path(`M${94+i*10} 24l-12 19 5 -3Z`,'#719aaa');for(let i=0;i<9;i++)dot(25+i*12,-28+5*Math.sin(i),2,'#88b8c6')}
 }
 return sprites[slot]=a;
}
G.resetRoute=function(){this.wild=null;this.nextWild=145;this.noticeUntil=0;this.routeLevel=this.level;this.sailed=0;this.lastAnimal=-1;panel.textContent='';report.textContent=''};
G.reroute=function(){
 let id=this.lastAnimal<0?Math.floor(Math.random()*4):(this.lastAnimal+1+Math.floor(Math.random()*3))%4;
 this.lastAnimal=id;const [name,width,height,fine]=animals[id];const dir=Math.random()<.5?-1:1;
 this.wild={id,name,width,height,fine,dir,entry:this.tick+96,duration:[565,375,340,520][id],lane:[.24,.44,.64,.79][Math.floor(Math.random()*4)],marked:false};
};
G.resolveWild=function(hit){
 const a=this.wild;if(!a)return;
 const delta=hit?-Math.min(this.score,a.fine):a.marked?50:30;
 if(hit){this.mistakes++;this.combo=this.comboTimer=this.consecutiveHits=0}
 else{this.rescued++;this.sailed++;if(a.marked){this.player.shieldActive=true;this.tags++}}
 this.score+=delta;this.levelScore+=delta;this.updateHUD();
 this.notice=hit?`误击${a.name}  −${-delta}  /  连击中断`:`${a.name}安全通过  +${delta}${a.marked?'  /  护盾就绪':''}`;
 this.noticeUntil=this.tick+138;this.wild=null;this.nextWild=this.tick+215+Math.floor(Math.random()*205);
};
G.checkWildlife=function(){
 if(this.practice||this.state!=='playing'||this.transitioning)return;
 if(!this.wild&&this.tick>=this.nextWild&&!this.bossSpawned&&this.submarinesDestroyed<this.submarinesTotal-1)this.reroute();
 const a=this.wild;
 if(!a||this.tick<a.entry)return;
 const u=(this.tick-a.entry)/a.duration;
 if(u>=1){this.resolveWild(false);return}
 a.x=(a.dir===1?u:1-u)*(this.canvas.width+a.width)-a.width/2;
 a.y=180+(this.canvas.height-265)*a.lane+Math.sin(u*10+a.id)*18;
 if(this.sonarScanTimer>0)a.marked=true;
 for(let i=this.bombs.length-1;i>=0;i--){const b=this.bombs[i];
  if(((b.x-a.x)/(a.width*.43+b.width*.35))**2+((b.y-a.y)/(a.height*.34+b.height*.45))**2<=1){this.bombs.splice(i,1);this.burst(b.x,b.y,'splash');this.resolveWild(true);break}
 }
};
G.drawWildlife=function(){
 const a=this.wild,c=this.ctx,w=this.canvas.width,i=this.routeLevel-1;
 let msg=this.practice?'旗舰演练　/　不计战绩':`${String(i+1).padStart(2,'0')}　${routes[i]}　·　护航 ${this.rescued}　误击 ${this.mistakes}`;
 if(!this.practice&&this.tick<145)msg=cues[i];
 if(this.tick<this.noticeUntil)msg=this.notice;
 if(a){
  const dir=a.dir>0?'左舷 →':'← 右舷';
  msg=this.tick<a.entry?`${dir}　${a.name}即将进入　/　注意停火`:`◇ ${a.name}　误击 −${a.fine}　/　${a.marked?'已标记 · 安全通过 +50':'N 标记可获护盾'}`;
  if(Number.isFinite(a.x)){
   c.save();c.translate(a.x,a.y);c.scale(a.dir,1);const pose=this.reduced?1:[0,1,2,1][Math.floor(this.tick/13)%4];
   c.drawImage(animal(a.id,pose),-a.width/2,-a.height/2,a.width,a.height);c.scale(a.dir,1);
   c.strokeStyle=a.marked?'#ffe094':'#86ffdb';c.lineWidth=1.5;c.setLineDash([4,5]);c.beginPath();c.ellipse(0,0,a.width*.53,a.height*.63,0,0,7);c.stroke();
   c.textAlign='center';c.font=`bold 13px ${gameFont}`;c.fillStyle='#031d2aed';c.fillRect(-44,-a.height*.64-23,88,20);c.fillStyle=c.strokeStyle;c.fillText('◇ '+a.name,0,-a.height*.64-8);c.restore();
  }
 }
 if(a&&Number.isFinite(a.x)){
  c.save();const py=this.player.y+50,px=this.player.x;
  const inPath=Math.abs(a.x-px)<a.width*.52+(this.player.weaponLevel===2?42:0);
  if(inPath){c.strokeStyle='#ffc67b96';c.setLineDash([4,7]);c.beginPath();c.moveTo(px,py+22);c.lineTo(px,a.y-a.height*.65-28);c.stroke();c.fillStyle='#221e1bdf';c.fillRect(px-62,py-3,124,24);c.fillStyle='#ffcd8a';c.textAlign='center';c.font=`bold 13px ${gameFont}`;c.fillText('注意停火  /  HOLD',px,py+14)}
  c.restore();
 }
 if(panel.textContent!==msg){panel.textContent=msg;panel.className=msg.startsWith('误击')?'loss':a?'protected':''}
};
const levelUp=G.checkLevelUp;
G.checkLevelUp=function(){
 if(!this.submarines.length&&this.submarinesDestroyed>=this.submarinesTotal&&this.wild){
  if(this.tick>=this.wild.entry)this.resolveWild(false);else this.wild=null;
 }
 levelUp.call(this);
};
for(const end of ['showVictory','gameOver']){const finish=G[end];G[end]=function(){
 finish.call(this);report.textContent=this.practice?'旗舰演练 · 非战役记录':`安全护航 ${this.rescued}　/　声呐护送 ${this.tags}　/　误击 ${this.mistakes}`;
}}
})();
