'use strict'
const assert=require('node:assert/strict')
const {Game,config,TOTAL,D}=require('./engine.js')
const step=(g,secs)=>{for(let i=0;i<Math.round(120*secs);i++)g.step(1/120)}
function pacingTests(){
 const beads=(colors,origin)=>colors.map((c,i)=>({c,s:origin+D*i,id:i+1}))
 for(const mode of ['calm','normal','storm']){
   // Clear every visible ball while a single pearl is waiting under ice.
   const last=new Game(1,()=>{},false,1,mode)
   last.status='play';last.luck=()=>.99
   last.chain=beads([1,2,2,2],-D)
   last.chain[1].skill='ice'
   last.check(2,1)
   assert(last.frozen>0&&last.head.s>=0)
   assert.equal(last.ammo,1)
   assert(last.shoot(choose(last).angle))
   step(last,.45)
   assert.deepEqual(last.chain.map(b=>b.c),[1,1],'the final pair must stay on the track')
   assert.equal(last.score,300)
   assert(last.shoot(choose(last).angle))
   step(last,.45)
   assert.equal(last.chain.length,0,'a third matching bun ends the wave')
   assert.equal(last.score,600)
   assert.equal(last.skills,1);assert.equal(last.fired,2)
   step(last,1);assert.equal(last.status,'won')

   // After a wipe, restock from the existing queue even in calm mode.
   const refill=new Game(36,()=>{},false,1,mode)
   refill.status='play';refill.luck=()=>.99
   refill.chain=beads(Array.from({length:20},(_,i)=>i%3).concat(4,4,4),-20*D)
   refill.check(21,1)
   const queue=refill.chain.slice()
   step(refill,.9)
   assert(refill.chain.filter(b=>b.s>=0).length>=12)
   assert.deepEqual(refill.chain,queue)
   assert(refill.head.s<refill.path.len*.45)

   // A frozen front group cannot get shoved closer to the exit by refill.
   const split=new Game(32,()=>{},false,1,mode)
   split.status='play';split.frozen=4
   const front=split.path.len-2*D
   split.chain=beads(Array.from({length:15},(_,i)=>i%3),-15*D)
   split.chain.push({c:4,s:front,id:16})
   split.tide={target:split.head,left:3,duration:4}
   step(split,1.5)
   assert.equal(split.head.s,front);assert.equal(split.tide.left,3)
   assert(split.chain.filter(b=>b.s>=0).length>=12)
   assert(split.chain.at(-2).s<12*D)
 }
 // The refill boost must never accelerate a short queue that is already visible.
 for(let count=1;count<=6;count++){
   const end=new Game(1)
   end.status='play';end.luck=()=>.99
   end.chain=beads([...Array.from({length:count},(_,i)=>i%2),2,2,2],6*D)
   end.check(count,1)
   const {s,c}=end.head
   end.hitStop=0
   step(end,1)
   assert(Math.abs(end.head.s-s-end.spec.pace)<.001)
   end.head.skill='ice'
   end.impact({idx:count-1,...end.path.pos(end.head.s)},{c})
   assert.equal(end.chain.length,count+1)
   assert.equal(end.skills,0)
   end.impact({idx:count,...end.path.pos(end.head.s)},{c})
   assert.equal(end.chain.length,count-1)
   assert.equal(end.skills,1)
 }
 const f=new Game(10)
 f.status='play';f.luck=()=>.99
 f.chain=beads([0,1,1,0,2,0,2,2,2],8*D)
 f.check(8,1)
 assert.equal(f.chain.length,6)
 const contact=(i,c)=>{
   const p=f.path.pos(f.chain[i].s)
   f.impact({idx:i,x:p.x,y:p.y},{c})
 }
 contact(1,1)
 assert.deepEqual(f.chain.map(b=>b.c),[0,0,2,0])
 assert.equal(f.streak,2);assert.equal(f.earned,1)
 contact(0,2);assert.equal(f.chain.length,5);assert.equal(f.streak,0)
 f.angle=.42;f.pop(f.chain,1)
 assert(!f.shoot());step(f,.35)
 assert.equal(f.wave,2);assert.equal(f.angle,.42)
 assert.equal(f.streak,0)
 assert(f.shoot())

 const regular=new Game(1)
 regular.chain=beads([1,0,0,1,2,2,1,0,0,0],D)
 regular.check(8,1)
 assert.equal(regular.chain.length,7)
 const p=regular.path.pos(regular.head.s)
 regular.impact({idx:6,...p},{c:1})
 assert.equal(regular.chain.length,8,'a pair needs a third at every stage')
}
function simpleTests(){
 pacingTests()
 const g=new Game()
 step(g,200);assert.equal(g.status,'ready')
 const a=g.ammo,b=g.next
 g.swap();assert.equal(g.ammo,b);assert.equal(g.next,a);g.swap()
 const aim=choose(g)
 if(aim.swap)g.swap()
 g.shoot(aim.angle);step(g,.44)
 assert.equal(g.score,300);assert.equal(g.skills,0);assert.equal(g.earned,0)
 const learn=new Game(1)
 learn.status='play';step(learn,10);assert(!learn.tide);assert.equal(learn.failed,0)
 for(let n=1;n<=TOTAL;n++){
   const maps=['calm','normal','storm'].map(m=>new Game(n,()=>{},false,1,m,n+400))
   for(const item of maps){
     const {spec}=item
     assert.equal(item.chain.filter(b=>b.skill).length,0)
     if(n>1){
       const old=config(n-1,item.mode)
       assert(spec.pace>=old.pace&&spec.critRate>=old.critRate&&spec.rewardCap>=old.rewardCap)
     }
   }
   for(let j=1;j<maps.length;j++){
     const now=maps[j].spec,prev=maps[j-1].spec
     assert(now.rewardCap>=prev.rewardCap&&now.critRate>prev.critRate)
   }
 }
 // On a critical hit, double the full gain and add a cell of knockback.
 const bonus=new Game(96)
 bonus.chain=Array.from({length:14},(_,j)=>({s:(j+2)*D,c:j%3,id:j}))
 bonus.luck=()=>.259
 bonus.pop(bonus.chain.slice(0,3),1)
 assert.equal(bonus.crits,1);assert.equal(bonus.score,600);assert.equal(bonus.pull,D)
 bonus.luck=()=>.26
 bonus.pop(bonus.chain.slice(0,3),1)
 assert.equal(bonus.crits,1);assert.equal(bonus.score,951);assert.equal(bonus.pull,2*D)
 bonus.luck=()=>0
 for(const b of bonus.chain)delete b.skill // isolate scoring from earned blasts
 bonus.pop(bonus.chain.slice(0,3),1)
 assert.equal(bonus.crits,2);assert.equal(bonus.pull,5*D)
 assert.equal(bonus.score,1755)
 const p=new Game()
 p.chain=[1,1,0,0,0,1].map((c,i)=>({id:i,c,s:80+i*D}))
 p.status='play';assert(p.check(3,1));step(p,1.6)
 assert.equal(p.status,'won');assert.equal(p.best,2)

 // Hit a bomb without making a match. Inserting a pearl alone cannot
 // activate it. A subsequent match propagates bomb -> ice + rainbow.
 const z=new Game()
 z.chain=[2,1,0,0,2,1,2,0,1,2,0].map((c,i)=>({id:i,c,s:250+i*D}))
 z.chain[3].skill='bomb';z.chain[4].skill='ice';z.chain[5].skill='rainbow'
 assert(!z.check(3,1));assert.equal(z.skills,0)
 const bullet={id:11,c:0,s:z.chain[3].s}
 for(const b of z.chain.slice(3))b.s+=D
 z.chain.splice(3,0,bullet)
 // Bomb clears indices 1..7. Rainbow also takes out index 9.
 assert(z.check(3,1));assert.equal(z.skills,3);assert.equal(z.score,800)
 assert.equal(z.frozen,4);assert.deepEqual(z.chain.map(b=>b.id),[0,7,9,10])
 const cold=new Game()
 cold.chain=[0,0,0,1].map((c,i)=>({id:i,c,s:100+i*D}))
 cold.chain[0].skill='ice';cold.status='play';cold.check(2,1)
 const coldHead=cold.head.s;step(cold,1.5);assert.equal(cold.head.s,coldHead)
 step(cold,3);assert(cold.head.s>coldHead)
 // Every separated group, including the invisible tail, rolls back equally.
 const r=new Game()
 r.status='play';r.frozen=6;r.luck=()=>.95
 r.chain=Array.from({length:24},(_,i)=>({c:i%3,s:(i-4)*D+(i>14?D:0),id:i}))
 for(let k=0;k<5;k++){
   for(const b of r.chain)delete b.skill // isolate movement from earned blasts
   const before=r.chain.slice(3).map(b=>b.s)
   r.pop(r.chain.slice(0,3),1)
   const back=Math.min(k,3)*D
   assert.equal(r.pull,back);step(r,.48)
   r.chain.forEach((b,i)=>assert(Math.abs(b.s-before[i]+back)<.01))
 }
 step(r,4.1);assert.equal(r.streak,0)
 // Tides pause under ice, reward a timely pop, and surge after expiry.
 const t=new Game(5);t.luck=()=>.95;t.status='play'
 t.startTide()
 assert(t.tide&&t.visible(t.tide.target))
 assert([t.ammo,t.next].includes(t.tide.target.c))
 const clock=t.tide.left
 t.frozen=2;step(t,1);assert.equal(t.tide.left,clock)
 t.pop([t.tide.target],1)
 assert.equal(t.defused,1);assert.equal(t.pull,2*D);assert(!t.tide)
 const u=new Game(5);u.status='play'
 u.startTide();u.tide.left=.015;step(u,.03)
 assert.equal(u.failed,1);assert(u.rush>0)
 const calm=new Game(1,()=>{},false,1,'calm')
 calm.status='play';step(calm,6);assert(!calm.tide)
 assert.equal(calm.failed,0)
 // Test the payout ladder with no skills at spawn or on a single match.
 const rewards=[]
 const gift=new Game(24,(name,v)=>{if(name==='pop')rewards.push(v.awarded)})
 gift.status='play'
 gift.luck=()=>.99
 for(const b of gift.chain)b.s+=gift.path.len-5-gift.head.s
 const marker=gift.chain.find(b=>b.s>D*5)
 gift.tide={target:marker,left:6,duration:6}
 const colors=new Map(gift.chain.map(b=>[b,b.c]))
 for(let chain=1;chain<=10;chain++){
   const group=gift.chain.filter(b=>!b.skill&&b!==marker&&b.s>=0).slice(0,3)
   assert.equal(group.length,3)
   gift.pop(group,1)
   assert.equal(gift.streak,chain)
   assert.equal(rewards.at(-1).length,[0,1,0,2,0,3,0,4,0,4][chain-1])
   assert(rewards.at(-1).every(b=>gift.chain.includes(b)&&b.skill&&b.s>=0&&b!==marker&&colors.get(b)===b.c))
   assert.equal(gift.skills,0,'awards must not trigger during the awarding blast')
   gift.pull=0
 }
 assert.equal(gift.earned,14)
 assert.equal(new Set(rewards.flat()).size,14)
 assert.deepEqual(new Set(rewards.flat().map(b=>b.skill)),new Set(['bomb','ice','rainbow']))
 const before=gift.earned
 gift.elapsed+=4.1
 gift.pop(gift.chain.filter(b=>!b.skill&&b!==marker).slice(0,3),1)
 assert.equal(gift.earned,before);assert.equal(gift.streak,1)
 assert(gift.chain.includes(rewards[1][0]))
 gift.pop([rewards[1][0]],1)
 assert(gift.skills>=1)
 assert.equal(gift.earned,gift.skills+gift.chain.filter(b=>b.skill).length)
 gift.pop(gift.chain,1);step(gift,1.3)
 assert.equal(gift.wave,2);assert.equal(gift.streak,0)
 assert(!gift.chain.some(b=>b.skill))
 // An automatic rebound counts. Clearing the wave has no eligible targets.
 const auto=new Game()
 auto.chain=[2,2,1,1,0,0,0,1,2,0,1].map((c,i)=>({id:i,c,s:280+i*D}))
 auto.luck=()=>.9
 auto.status='play';auto.check(5,1);step(auto,.55)
 assert.equal(auto.best,2);assert.equal(auto.earned,1)
 const scarce=new Game()
 scarce.streak=5;scarce.lastScore=0
 scarce.chain=[0,0,0,2].map((c,i)=>({id:i,c,s:300+i*D}))
 scarce.check(1,1);assert.equal(scarce.earned,1)
 assert.equal(scarce.chain.length,1);assert.equal(scarce.chain[0].c,2)
 assert.equal(scarce.skills,0)
 // Waterline splashes must end at the visible rim, without blocking the next shot.
 for(const angle of [Math.PI,2.6,-2.95]){
   const events=[]
   const m=new Game(1,(name,p)=>{if(name==='miss')events.push(p)},false,1,'calm')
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
 // A whiff keeps the pair, even with a swap in flight. Ice stops natural
 // movement, which lets us measure the exact extra distance without drift.
 const costs=[]
 const m=new Game(1,(kind,v)=>{if(kind==='miss')costs.push(v.cost)},false,1,'calm')
 const pair=[m.ammo,m.next].sort()
 m.frozen=6
 const emptyAngle=g=>{
   for(let i=0;i<180;i++)if(!g.trace(i*.035))return i*.035
   throw Error('No open water')
 }
 for(const cost of [1,2,3,3]){
   const start=m.head.s
   assert(m.shoot(emptyAngle(m)))
   if(cost===2)m.swap()
   step(m,.55)
   assert.deepEqual([m.ammo,m.next].sort(),pair)
   assert(Math.abs(m.head.s-start-cost*D)<.001)
   assert.equal(m.score,0);assert.equal(m.skills,0)
 }
 assert.deepEqual(costs,[1,2,3,3]);assert.equal(m.misses,4)
 const hit=choose(m)
 assert(m.shoot(hit.angle))
 const held=m.ammo
 m.swap();step(m,.5)
 assert.equal(m.missRun,0)
 if(m.chain.some(b=>b.s>=0&&b.c===held))assert.equal(m.next,held)
 assert(m.shoot(emptyAngle(m)));step(m,.55)
 assert.equal(costs.at(-1),1)
 m.pop(m.chain,1);step(m,2);assert.equal(m.bonus,0)
 const close=new Game()
 close.chain=[{id:1,c:0,s:close.path.len-D/2}]
 close.frozen=6;close.shoot(emptyAngle(close));step(close,.7)
 assert.equal(close.status,'lost')
 const sweep=new Game(10)
 sweep.status='play'
 sweep.pop(sweep.chain,1);step(sweep,1.3)
 assert.equal(sweep.wave,2);assert.equal(sweep.bonus,0)
 sweep.pop(sweep.chain,1)
 const base=sweep.score
 step(sweep,2);step(sweep,2)
 assert.equal(sweep.status,'won');assert.equal(sweep.bonus,Math.round(base*.10))
 assert.equal(sweep.score,base+sweep.bonus)
 const mixed=new Game(10,()=>{},false,1,'calm')
 mixed.shoot(emptyAngle(mixed));step(mixed,.6)
 mixed.pop(mixed.chain,1);step(mixed,1.3)
 assert.equal(mixed.missRun,0);assert.equal(mixed.misses,1)
 mixed.pop(mixed.chain,1);step(mixed,1.3)
 assert.equal(mixed.bonus,0)
 let l=new Game()
 l.shoot(2.9);step(l,130);assert.equal(l.status,'lost')
}
function choose(g,hunt=true){
 const a=g.chain,options=[]
 for(let i=a.length-1;i>=0;i--){
   const b=a[i]
   if(b.s<0)break
   const p=g.path.pos(b.s)
   const angle=Math.atan2(p.y-g.center.y,p.x-g.center.x)
   if(g.trace(angle)?.ball!==b)continue
   const pair=(b.c===a[i-1]?.c&&b.s-a[i-1].s<=D+.1)||(b.c===a[i+1]?.c&&a[i+1].s-b.s<=D+.1)
   const same=b.c===g.ammo||b.c===g.next
   const near=[b,a[i-1],a[i+1]].filter(o=>o&&o.c===b.c&&Math.abs(o.s-b.s)<=D+.1)
   const tide=near.includes(g.tide?.target)
   const skill=near.some(o=>o.skill)
   const score=(b.c===g.ammo?12:b.c===g.next?11:0)+(pair?5:0)+i/a.length+
     (hunt&&same?((tide?7:0)+(skill?4:0)+(i===a.length-1&&g.danger?2:0)):0)
   options.push({angle,score,swap:b.c===g.next&&b.c!==g.ammo})
 }
 return options.sort((x,y)=>y.score-x.score)[0]
}
function play(n,interval=1,mode='normal'){
 const g=new Game(n,()=>{},false,1,mode)
 for(let i=0;i<500&&g.active;i++){
   if(g.wait){step(g,1);continue}
   let move=choose(g)
   if(!move){step(g,.1);continue}
   if(move.swap)g.swap()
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
 const mode=process.argv[3]||'normal'
 for(let i=1;i<=TOTAL;i++){
   const {path}=config(i),{lut,center}=path
   for(let j=0;j<lut.length;j+=4){
     const {x,y}=lut[j]
     margin=Math.min(margin,x,420-x,y,550-y)
     rad=Math.min(rad,Math.hypot(x-center.x,y-center.y))
     for(let k=j+92;k<lut.length;k+=4)clearance=Math.min(clearance,Math.hypot(x-lut[k].x,y-lut[k].y))
   }
   const g=play(i,interval,mode)
   shots+=g.fired
   if(g.status!=='won')lost.push([i,g.status,g.fired,g.wave])
 }
 console.log({mode,interval,rad,margin,clearance,shots,lost,passed:TOTAL-lost.length})
 assert(rad>=84&&margin>=24&&clearance>=42)
 // A fixed metronome should hit difficulty spikes. Check that each map
 // has a winning path, reporting retries separately from first-pass wins.
 if(!process.argv[2]){
   assert(lost.length<=12,'Too many regular levels lost on first try')
   for(const difficulty of ['calm','normal','storm']){
     const retry=difficulty===mode?lost.map(v=>v[0]):Array.from({length:TOTAL},(_,i)=>i+1)
     const attempts={}
     for(const n of retry){
       const tempos=difficulty===mode?[1.05,.75,.65,.7,.55]:[.85,1.05,.75,.65,.7,.55]
       const win=tempos.find(t=>play(n,t,difficulty).status==='won')
       assert(win,'No winning route at '+difficulty+' '+n)
       attempts[win]=(attempts[win]||0)+1
     }
     console.log({difficulty,levelsChecked:retry.length,winsByInterval:attempts})
   }
 }
}
module.exports={choose,play}
