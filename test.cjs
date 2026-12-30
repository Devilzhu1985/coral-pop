'use strict'
const assert=require('node:assert/strict')
const {Game,config,TOTAL,D}=require('./engine.js')
const step=(g,secs)=>{for(let i=0;i<Math.round(120*secs);i++)g.step(1/120)}
function simpleTests(){
 const g=new Game()
 step(g,200);assert.equal(g.status,'ready')
 const a=g.ammo,b=g.next
 g.swap();assert.equal(g.ammo,b);assert.equal(g.next,a);g.swap()
 g.shoot();step(g,.44)
 assert.equal(g.score,300)
 assert(g.use(1));const head=g.head.s;step(g,1.5);assert.equal(g.head.s,head)
 const p=new Game()
 p.chain=[1,1,0,0,0,1].map((c,i)=>({id:i,c,s:80+i*D}))
 p.status='play';assert(p.check(3,1));step(p,1.6)
 assert.equal(p.status,'won');assert.equal(p.best,2)
 for(let k of [0,2]){
   const z=new Game(),n=z.chain.length
   const c=z.trace().ball.c
   z.use(k);z.shoot();step(z,.32)
   assert(z.chain.length<n)
   assert.equal(z.charges[k],0)
   if(k===2)assert(!z.chain.some(o=>o.s>0&&o.c===c))
 }
 // Waterline splashes must end at the visible rim, without blocking the next shot.
 for(const angle of [Math.PI,2.6,-2.95]){
   const events=[]
   const m=new Game(1,(name,p)=>{if(name==='miss')events.push(p)})
   assert(!m.trace(angle))
   m.streak=4
   const n=m.chain.length
   assert(m.shoot(angle))
   step(m,.205)
   assert.equal(events.length,1)
   const {x,y}=events[0]
   assert(Math.abs(Math.min(x,y,420-x,550-y)-D/2)<.01)
   assert.equal(m.chain.length,n);assert.equal(m.score,0);assert.equal(m.streak,0)
   assert(m.shoot(angle))
 }
 let l=new Game()
 l.shoot(2.9);step(l,130);assert.equal(l.status,'lost')
}
function choose(g){
 const a=g.chain,options=[]
 for(let i=a.length-1;i>=0;i--){
   const b=a[i]
   if(b.s<0)break
   const p=g.path.pos(b.s)
   const angle=Math.atan2(p.y-g.center.y,p.x-g.center.x)
   if(g.trace(angle)?.ball!==b)continue
   const pair=(b.c===a[i-1]?.c&&b.s-a[i-1].s<=D+.1)||(b.c===a[i+1]?.c&&a[i+1].s-b.s<=D+.1)
   const score=(b.c===g.ammo?12:b.c===g.next?11:0)+(pair?5:0)+i/a.length
   options.push({angle,score,swap:b.c===g.next&&b.c!==g.ammo})
 }
 return options.sort((x,y)=>y.score-x.score)[0]
}
function play(n,interval=1){
 const g=new Game(n)
 for(let i=0;i<500&&g.active;i++){
   if(g.wait){step(g,1);continue}
   let move=choose(g)
   if(!move){step(g,.1);continue}
   if(move.swap)g.swap()
   if(g.chain.length>12&&g.charges[2]&&(g.danger||g.fired%15===9))g.use(2)
   else if(g.chain.length>10&&g.charges[0]&&(g.danger||move.score<9||g.fired%17===13))g.use(0)
   if(g.danger)g.use(1)
   g.shoot(move.angle)
   step(g,interval)
   for(let j=1;j<g.chain.length;j++)assert(g.chain[j].s-g.chain[j-1].s>D-.05,'spacing at level '+n)
 }
 return g
}
if(require.main===module){
 simpleTests()
 let clearance=100,margin=100,rad=220,shots=0
 const lost=[],interval=+process.argv[2]||.85
 for(let i=1;i<=TOTAL;i++){
   const {path}=config(i),{lut,center}=path
   for(let j=0;j<lut.length;j+=4){
     const {x,y}=lut[j]
     margin=Math.min(margin,x,420-x,y,550-y)
     rad=Math.min(rad,Math.hypot(x-center.x,y-center.y))
     for(let k=j+92;k<lut.length;k+=4)clearance=Math.min(clearance,Math.hypot(x-lut[k].x,y-lut[k].y))
   }
   const g=play(i,interval)
   shots+=g.fired
   if(g.status!=='won')lost.push([i,g.status,g.fired,g.wave])
 }
 console.log({interval,rad,margin,clearance,shots,lost,passed:TOTAL-lost.length})
 assert(rad>=84&&margin>=24&&clearance>=42)
 if(!process.argv[2])assert.equal(lost.length,0)
}
module.exports={choose,play}
