(() => {
'use strict';
const game=Game.prototype, ice='#85ffed', amber='#ffb268';
game.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const bind=game.bindUI;
game.bindUI=function(){
 bind.call(this);
 const drill=document.getElementById('drill'),dock=document.getElementById('dock');
 if(drill)drill.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();this.startPractice()});
 if(dock)dock.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();this.backToPort()});
};
game.backToPort=function(){
 this.state='menu';this.choosing=false;
 this.gameoverScreen.classList.add('hidden');
 this.menuScreen.classList.remove('hidden');
 this.hud.classList.add('hidden');
 const b=document.getElementById('startBtn');if(b)b.focus();
};
game.startPractice=function(){
 this.startGame(1);
 this.practice=true;this.totalLevels=1;this.submarinesTotal=1;
 this.queue=[];this.wave=1;this.seaMines=[];this.lives=5;
 this.bossSpawned=true;this.bossWarningActive=false;
 this.menuScreen.classList.add('hidden');
 this.gameoverScreen.classList.add('hidden');
 this.hud.classList.remove('hidden');
 if(!this.flagship)this._spawnBossEntity();
 this.updateHUD();
};
const spawn=game._spawnBossEntity;
game._spawnBossEntity=function(){
 spawn.call(this);
 const b=this.flagship=this.submarines.at(-1);
 b.maxHp=b.hp=6+Math.floor(this.level/2);
 b.phase=1;b.age=0;b.targets=[];b.y=this.canvas.height*.67;
 b.speed=2.1+this.level*.09;
};
// Freeze the firing origin and targets for the entire telegraph.
game.commandBoss=function(b){
 const W=this.canvas.width,H=this.canvas.height,edge=b.width/2;
 if(b.x<edge&&b.direction===1&&!b.entered){b.x+=4;return}
 b.entered=true;
 const phase=b.hp>b.maxHp*2/3?1:b.hp>b.maxHp/3?2:3;
 if(phase!==b.phase){b.phase=phase;b.age=0;b.targets.length=0;this.soundManager.playSonar();if(phase===2)this.sonarScanCooldown=0}
 const period=[0,204,240,216][phase]-this.level*2;
 const t=b.age++%period,fire=period-(phase===3?88:52),lock=fire-50;
 b.diving=phase===2&&t<70;
 b.exposed=phase===3&&t>=fire;
 b.speed=t>=lock&&t<=fire||b.exposed?0:(1.9+this.level*.11)*(b.diving?1.8:1);
 b.x+=b.speed*b.direction;
 if(b.x<edge||b.x>W-edge){b.direction=b.x<edge?1:-1;b.x=Math.min(W-edge,Math.max(edge,b.x))}
 if(t<lock)b.y+=((b.diving?H-105:215+(H-320)*(.56+.29*Math.sin(this.tick*.023)))-b.y)*.045;
 if(t===lock){
  const gap=Math.max(108,Math.min(170,W*.16));
  for(const offset of (phase===1?[0]:phase===2?[-.55,.55]:[-1,0,1])){
   const x=this.player.x+gap*offset;
   if(x>=8&&x<=W-8)b.targets.push(x);
  }
 }
 if(t===fire){
  for(const x of b.targets){const shot=new Torpedo(b.x,b.y,1,true,this);shot.angle=Math.atan2(120-b.y,x-b.x);shot.vx=5.6*Math.cos(shot.angle);shot.vy=5.6*Math.sin(shot.angle);this.torpedoes.push(shot)}
  b.targets.length=0;
 }
};
game.drawTactics=function(){
 const c=this.ctx,W=this.canvas.width,H=this.canvas.height,b=this.flagship,p=this.player;
 c.save();c.textAlign='center';c.font='bold 14px ' + gameFont;
 if(this.guard){c.strokeStyle=ice;c.lineWidth=2;c.beginPath();c.arc(p.x,120,84,0,Math.PI*2*this.guard/72);c.stroke()}
 if(this.combo>1){c.fillStyle=ice;c.font=`bold ${16+Math.round(this.impact/5)}px ${gameFont}`;c.fillText(`×${this.combo} CHAIN`,W/2,183);c.fillRect(W/2-45,191,90*this.comboTimer/this.comboTimeout,2)}
 if(this.bossWarningActive||b&&!b.sinking){
  let label='发现旗舰   /   左舷接近';
  if(!this.bossWarningActive){
   label=b.diving?(this.sonarScanTimer?'已定位   /   立即投弹':'静默潜航   /   启动声呐'):b.exposed?'核心暴露   /   集中火力':['','I   定点锁定','II   潜航夹击','III   扇形齐射 · 瞄准中段'][b.phase];
   if(b.targets.length){c.strokeStyle='#ff885a';c.lineWidth=2;c.setLineDash([6,7]);c.beginPath();for(const x of b.targets){c.moveTo(b.x,b.y);c.lineTo(x,120)}c.stroke();c.setLineDash([]);c.fillStyle=amber;for(const x of b.targets)c.fillRect(x-15,135,30,4)}
   if(b.phase===3){c.strokeStyle=b.exposed?ice:amber;c.lineWidth=2;c.strokeRect(b.x-b.width*(b.exposed?.45:.26),b.y-26,b.width*(b.exposed?.9:.52),52)}
  }
  const y=H-60;c.fillStyle='#031728e6';c.fillRect(W/2-152,y,304,42);c.fillStyle=b?.exposed?ice:amber;c.font='bold 15px ' + gameFont;c.fillText(label,W/2,y+24);c.fillRect(W/2-152,y+39,304*(b?b.hp/b.maxHp:1-this.bossWarningTimer/120),3);
 }
 c.restore();
};
// Paint the skyline, caustic shafts and distant ridges once per size.
game.drawOcean=function(){
 const {width:w,height:h}=this.canvas;
 if(!this.backdrop||this.backdrop.width!==w||this.backdrop.height!==h){
  const bg=this.backdrop=document.createElement('canvas');bg.width=w;bg.height=h;
  const c=bg.getContext('2d'),sky=c.createLinearGradient(0,0,0,135),sea=c.createLinearGradient(0,135,0,h);
  sky.addColorStop(0,'#13294a');sky.addColorStop(.55,'#6585ac');sky.addColorStop(1,'#f4bd98');c.fillStyle=sky;c.fillRect(0,0,w,136);
  c.fillStyle='#fff0bf';c.beginPath();c.arc(w*.77,109,21,0,7);c.fill();
  for(let i=1;i<=3;i++){c.fillStyle=['','#776f88','#465879','#223c59'][i];c.beginPath();c.moveTo(0,136);for(let x=0;x<w+6;x+=5)c.lineTo(x,132-(4-i)*(.5+.5*Math.cos(x*.014+i))*(7+3*Math.sin(x*.07+i)+Math.sin(x*.33)));c.lineTo(w,136);c.fill()}
  sea.addColorStop(0,'#43c3bf');sea.addColorStop(.12,'#15758b');sea.addColorStop(.52,'#073856');sea.addColorStop(1,'#031125');c.fillStyle=sea;c.fillRect(0,135,w,h);
  const rays=c.createLinearGradient(0,135,0,h*.84);rays.addColorStop(0,'#affff724');rays.addColorStop(1,'#86faff00');c.fillStyle=rays;
  for(let i=0;i<w/44+5;i++){let x=i*44+17*Math.sin(i*19);c.beginPath();c.moveTo(x,135);c.lineTo(x+16+14*Math.cos(i*32),135);c.lineTo(x-h*.24+66,h);c.lineTo(x-h*.24,h);c.fill()}
  for(let i=0;i<2;i++){c.fillStyle=i?'#041426':'#0a263e';c.beginPath();c.moveTo(0,h);for(let x=0;x<w+10;x+=9)c.lineTo(x,h-60+32*i-22*Math.sin(x*.023+i)-13*Math.cos(x*.066)-8*Math.sin(x*.27));c.lineTo(w,h);c.fill()}
  c.fillStyle='#a8f6ff70';c.font=`11px ${gameFont}`;for(let y=194;y<h-70;y+=32){c.fillRect(0,y,(y-194)%96?6:14,1);if(!((y-194)%96))c.fillText(`${Math.round((y-98)/96)*50} m`,20,y+4)}
 }
 this.ctx.drawImage(this.backdrop,0,0);if(this.storm){this.storm.drawClouds(this.ctx);this.storm.drawRain(this.ctx);if(!this.reduced)this.storm.drawLightning(this.ctx);this.storm.drawOverlay(this.ctx)}
};
game.drawWaves=function(){const c=this.ctx,t=this.waveOffset;c.save();for(let k=0;k<3;k++){c.strokeStyle=['#f1ffffcc','#9efaff80','#b4fffa40'][k];c.lineWidth=2;c.beginPath();for(let x=0;x<=this.canvas.width+8;x+=8)c.lineTo(x,135+5*k+Math.sin(x*.046+t*2+k)*2+Math.cos(x*.09-t*3)*1.5);c.stroke()}c.restore()};
})();
