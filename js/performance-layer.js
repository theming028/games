(() => {
'use strict';
const lite=(navigator.deviceMemory||8)<=4 || navigator.hardwareConcurrency<=4;
const atlas=new Image(), frames=window.fleetFrames, lod=lite?2:1;
let ready=false;
atlas.onload=()=>{ready=!!frames;document.body.style.setProperty('--fleet',`url("${atlas.src}")`);document.body.classList.add('loaded')};
atlas.src=`assets/atlases/fleet${lod}.png`;
const proto=Game.prototype, step=1000/60;
proto.resizeBattle=function(){
 const old=this.canvas, ratio=Math.max(1,520/innerHeight,480/innerWidth),W=Math.round(innerWidth*ratio),H=Math.round(innerHeight*ratio);
 const d=Math.min(devicePixelRatio/ratio,lite?1.25:2,Math.sqrt((lite?1600000:3600000)/(W*H)));
 for(const list of [this.submarines,this.queue,this.torpedoes,this.bombs,this.seaMines,this.medkits,this.powerups,this.player?[this.player]:[]])for(const e of list||[]){e.x*=W/old.width;if(e!==this.player)e.y=120+(e.y-120)*(H-120)/Math.max(1,old.height-120);if(e.depthY)e.depthY*=H/old.height}
 old.width=W;old.height=H;this.surface.width=Math.round(W*d);this.surface.height=Math.round(H*d);this.ctx.setTransform(this.surface.width/W,0,0,this.surface.height/H,0,0);
 this.ctx.font=`10px ${gameFont}`;
};
proto.enqueueSub=function(s,i){
 if(!i){this.resetRoute();this.loadout=0;this.player.weaponLevel=1;this.player.fireCooldown=0;this.freeze=0;this.rings=[];this.guard=0;this.flagship=null;this.impact=0;for(const b of wake)b.life=0;this.queue=[];this.wave=0;this.delay=1;this.bombs=[];this.torpedoes=[];this.powerups=[];this.fireBuffer=0;this.tick=0;this.keys={};this.transitioning=false}
 const h=this.canvas.height;s.y=176+(h-260)*[.26,.59,.9][i%3];s.x=this.canvas.width*(i===0?.36:.17+.66*((i*7)%11)/10);s.direction=i%2?-1:1;
 if(i===0){s.type='normal';s.speed=1.8}
 if(i%5===3){s.type='elite';s.speed=3;s.points=25}
 s.fireTimer=145+i%4*36;this.queue.push(s);
};
const transition=proto.showLevelTransition;
proto.showLevelTransition=function(){this.transitioning=true;transition.call(this)};
const update=proto.update;
proto.update=function(){
 if(this.choosing||this.transitioning&&this.state==='playing')return;
 if(this.freeze>0){this.freeze--;return}
 if(this.state==='playing'){
 if(this.guard>0)this.guard--;
 if(this.impact>0)this.impact--;
 this.beforeKills=this.submarinesDestroyed;
 this.tick++;const alive=this.submarines.some(s=>!s.sinking);
 if(alive)this.delay=48;
 if(!alive&&this.wave===1&&!this.loadout&&this.queue.length&&this.delay===12){this.openRefit();return}
 if(!alive&&this.queue.length&&--this.delay<=0){this.wave++;this.delay=48;this.submarines.push(...this.queue.splice(0,Math.min(3+this.wave+Math.floor(this.level/3),8)))}
 if(this.keys[' ']||this.fireBuffer>0){if(!this.player.fireCooldown){this.player.dropBomb();this.fireBuffer=0}else if(this.fireBuffer)this.fireBuffer--}
 if(this.tick%6===1)this.telemetry.textContent=`波次 ${this.wave}   /   击沉 ${this.submarinesDestroyed} · ${this.submarinesTotal}     N 声呐 ${this.sonarScanTimer?'扫描中':this.sonarScanCooldown?Math.ceil(this.sonarScanCooldown/60)+'s':'就绪'}`;
 }
 update.call(this);
 if(this.submarinesDestroyed>this.beforeKills)this.impact=22;
 if(this.screenShake.timer>0)this.screenShake.intensity=this.reduced?0:Math.min(12,this.screenShake.timer*.35);
};
const swim=Submarine.prototype.update;
Submarine.prototype.update=function(){
 if(this.isLevelBoss&&!this.sinking)return this.game.commandBoss(this);
 if(!this.sinking){if(this.fireTimer<=46&&this.intent==null)this.intent=Math.random()<(this.isLevelBoss?.8:.3);
 if(this.fireTimer<=1){if(this.intent){let t=new Torpedo(this.x,this.y,this.direction,this.isLevelBoss,this.game);this.game.torpedoes.push(t);if(this.isLevelBoss&&this.hp<=2){let u=new Torpedo(this.x,this.y,this.direction,true,this.game);u.vx=-t.vx;u.vy=t.vy;u.angle=Math.atan2(u.vy,u.vx);this.game.torpedoes.push(u)}}this.intent=null;this.fireTimer=this.fireInterval+1}}
 swim.call(this);
};
// Fixed capacity wake pool, no per-frame allocation on the atlas path.
const wake=Array.from({length:lite?90:240},()=>({life:0}));let cursor=0;
const move=Torpedo.prototype.update;
Torpedo.prototype.update=function(){if(!ready)return move.call(this);this.x+=this.vx;this.y+=this.vy;if(++this.life%3===0){let b=wake[cursor++%wake.length];b.life=22;b.x=this.x-this.vx*4;b.y=this.y-this.vy*4}};
function paint(Type,fn){const fallback=Type.prototype.draw;Type.prototype.draw=function(c){if(!ready)return fallback.call(this,c);c.save();c.translate(this.x,this.y);fn(this,c);c.restore()}}
function sprite(c,key,width,dy=0){const [x,y,w,h]=frames[key],height=width*h/w;c.drawImage(atlas,x/lod,y/lod,w/lod,h/lod,-width/2,dy-height/2,width,height)}
paint(Player,(s,c)=>{
 c.translate(0,Math.sin(s.game.waveOffset*2)*2);if(s.sinking)c.rotate(s.sinkRotation);
 if(s.shieldActive||s.game.goldenShip){c.strokeStyle=s.shieldActive?'#85feff':'#ffcf65';c.lineWidth=2;c.beginPath();c.ellipse(0,-10,93,54,0,0,7);c.stroke()}
 sprite(c,'ship'+Number(!!s.game.keys.ArrowLeft||!!s.game.keys.a),166,-18);
 c.fillStyle='#7ffafa';c.fillRect(-25,23,50*(1-s.fireCooldown/(s.reload||25)),3);
 for(const q of s.damageParticles){c.globalAlpha=q.alpha;c.fillStyle=q.type==='fire'?'#ff922c':'#495465';c.fillRect(q.x-s.x,q.y-s.y,q.size,q.size)}
});
paint(Submarine,(s,c)=>{
 if(s.sinking){c.rotate(s.sinkAngle);c.globalAlpha=s.sinkOpacity}else if(s.hitShake>0)c.translate(Math.sin(s.hitShake--*2)*4,0);
 if(s.diving&&!s.game.sonarScanTimer&&!s.sinking)c.globalAlpha=.16;
 const w=s.width,edge=Math.min(s.x,s.game.canvas.width-s.x),turn=Number(edge<w*.78);
 c.save();c.scale(s.direction,1);sprite(c,({normal:'sub',elite:'escort',boss:'boss'})[s.type]+turn,w*1.1);c.restore();
 if(s.sinking)return;
 if(s.intent){c.fillStyle='#ff8b54';c.fillRect(-20,-s.height/2-14,40*(1-s.fireTimer/46),3);c.fillText('!',-3,-s.height/2-17)}
 if(s.isLevelBoss){c.fillStyle='#442925';c.fillRect(-70,39,140,5);c.fillStyle='#ffc155';c.fillRect(-70,39,140*s.hp/s.maxHp,5)}
 if(s.game.sonarScanTimer){let x=s.x+Math.max(0,s.y-140)/(s.game.player.weaponLevel===3?3.5:4)*s.speed*s.direction,span=s.game.canvas.width-w;x=((x-w/2)%(span*2)+2*span)%(2*span);x=w/2+Math.min(x,2*span-x)-s.x;c.strokeStyle='#8bffec';c.beginPath();c.moveTo(0,0);c.lineTo(x,0);c.stroke();c.strokeRect(x-6,-6,12,12)}
});
paint(Bomb,(s,c)=>{c.rotate(1.57);sprite(c,'charge',29)});
paint(HomingBomb,(s,c)=>{c.rotate(1.57);sprite(c,'missile',34)});
paint(Torpedo,(s,c)=>{c.rotate(s.angle);sprite(c,s.isBoss?'missile':'torpedo',s.length*1.15);c.fillStyle='#ff5936';c.fillRect(s.length*.44,-2,5,4)});
paint(SeaMine,(s,c)=>{c.rotate(.15*Math.sin(s.blinkTimer*.04));sprite(c,'mine',38);c.fillStyle=s.blinkTimer%36<18?'#ff5540':'#ffdb85';c.fillRect(-2,-2,4,4)});
const bind=proto.bindUI;
proto.bindUI=function(){bind.call(this);this.telemetry=document.createElement('div');this.telemetry.id='tactical';this.hud.append(this.telemetry);const meter=document.createElement('output');meter.id='meter';meter.hidden=true;this.hud.append(meter);this.meter=meter;
 const clear=()=>{this.keys={};this.fireBuffer=0;if(this.state==='playing'&&!this.isPaused)this.togglePause()};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 window.addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();meter.hidden=!meter.hidden}});
 for(const [label,key] of [['◀','ArrowLeft'],['▶','ArrowRight'],['声呐','n'],['投弹',' ']]){let b=document.createElement('button');b.className='pad';b.textContent=label;this.hud.append(b);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);window.dispatchEvent(new KeyboardEvent('keydown',{key}))};b.onlostpointercapture=()=>{this.keys[key]=false}}
};
proto.gameLoop=function(now){
 const elapsed=now-(this.lastTime??now);this.lastTime=now;this.nextFrame??=t=>this.gameLoop(t);requestAnimationFrame(this.nextFrame);
 if(this.choosing||this.isPaused||!['playing','sinking'].includes(this.state)){this.acc=0;return}
 this.acc=Math.min((this.acc||0)+elapsed,step*4);if(this.acc<step-.001)return;
 while(this.acc>=step-.001){this.update();this.acc-=step;for(const q of wake)if(q.life)q.life--}
 this.draw();const c=this.ctx;c.save();for(const q of wake)if(q.life){c.globalAlpha=q.life/36;c.fillStyle='#dcfbff';c.fillRect(q.x,q.y,2,2)}c.restore();
 this.samples??=[];this.samples.push(elapsed);this.draws=(this.draws||0)+1;this.startMeter??=now;if(now-this.startMeter>=1000){this.samples.sort((a,b)=>a-b);this.meter.textContent=`${Math.round(this.draws*1000/(now-this.startMeter))} FPS · ${ready?'ATLAS':'VECTOR'} · ${this.submarines.length} SUB`;this.startMeter=now;this.samples.length=0;this.draws=0}
};
window.SubmarineWarPerformance={get ready(){return ready},lod};
})();
