(() => {
'use strict';
const g=Game.prototype, panel=document.getElementById('refit');
let active;
g.openRefit=function(){
 active=this;this.choosing=true;this.keys={};this.fireBuffer=0;this.choiceAt=Date.now();panel.showModal();
};
function select(kit){
 if(!active||![1,2,3].includes(kit))return;
 const run=active;active=null;panel.close();run.loadout=kit;run.player.weaponLevel=[1,2,3,1][kit];
 run.totalPausedMs+=Date.now()-run.choiceAt;run.choosing=false;run.keys={};run.delay=42;run.updateHUD();run.soundManager.playPowerup();
}
panel.oncancel=e=>e.preventDefault();
panel.onclick=e=>select(Number(e.target.closest('button')?.dataset.kit));
window.addEventListener('keydown',e=>{
 if(!active)return;
 e.stopImmediatePropagation();if(e.key==='Tab'||e.key==='Enter')return;
 e.preventDefault();if(!e.repeat)select(Number(e.key));
},true);
// Bounded effects: one record per event, no object per shard or bubble.
g.burst=function(x,y,type){
 if(!this.rings)return;
 if(this.rings.length>=18)this.rings.shift();
 this.rings.push({x,y,type,start:this.tick,duration:{splash:15,hull:31,hit:21,final:52}[type]});
 if(!this.reduced)this.freeze=Math.max(this.freeze||0,{splash:0,hull:1,hit:2,final:5}[type]);
};
const draw=g.drawTactics;
g.drawTactics=function(){
 const c=this.ctx;c.save();
 for(let i=this.rings.length-1;i>=0;i--){
  const r=this.rings[i],u=(this.tick-r.start)/r.duration;
  if(u>=1){this.rings.splice(i,1);continue}
  const water=r.type==='splash',big=r.type==='final',size=water?31:big?165:r.type==='hit'?50:86,R=5+size*u*(2-u);
  c.globalAlpha=(1-u)*.82;c.strokeStyle=water?'#eeffff':'#ffdfa3';c.lineWidth=1+(1-u)*(big?4:1);
  c.beginPath();c.ellipse(r.x,r.y,R,R*(water?.13:.68),0,0,Math.PI*2);c.stroke();
  if(this.reduced)continue;
  const count=water?8:big?22:11;
  for(let j=0;j<count;j++){
   const a=water?Math.PI*(1.08+j*.118):j*2.4,dist=R*(.65+(j%5)*.14);
   const x=r.x+Math.cos(a)*dist,y=r.y+Math.sin(a)*dist+u*u*size*.8;
   c.fillStyle=water?'#e1ffff':j%3===0?'#26394e':j%3===1?'#ffc576':'#b2dae5';
   c.fillRect(x,y,water?2:big?7:4,water?4:3);
  }
 }
 c.restore();draw.call(this);
};
})();
