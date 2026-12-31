/* Fixed-step simulation. Arc lengths increase from the inlet towards the whirlpool. */
(function (root) {
'use strict'
const FINISH_COUNT=6, REFILL_COUNT=12
const W=420, H=550, D=32, TOTAL=96, TAU=2*Math.PI
const seas=['珊瑚浅湾','薄荷海峡','琉璃群岛','落日环礁','月光水道','极光冰海','星砂深渊','彩虹之心']
const shapes=['珍珠回廊','贝壳螺旋','潮汐之心','沙漏海沟','水母伞','浪花双湾','鲸尾弯','海龙卷','月牙礁','灯笼鱼','海马弯','环形洋流']
// The first pair is the launcher. The other pairs are Catmull-Rom control points.
const tracks=[
 [210,292, 36,112, 66,56, 151,34, 278,38, 359,76, 384,166, 381,353, 354,458, 259,508, 133,503, 51,448, 34,338, 55,227, 118,149, 225,120, 302,148, 314,222],
 [208,279, 348,500, 208,514, 95,479, 39,389, 42,213, 91,95, 209,39, 332,81, 384,224, 365,371, 275,441, 150,422, 102,334, 126,218, 215,160, 300,202],
 [210,272, 169,454, 82,371, 38,232, 45,102, 118,44, 208,110, 304,46, 378,109, 379,260, 339,396, 224,509, 96,513, 42,473],
 [210,150, 54,279, 36,187, 66,86, 178,40, 321,61, 382,142, 343,230, 149,300, 49,369, 72,467, 180,507, 337,483, 382,404, 325,338, 234,374],
 [211,206, 37,495, 102,424, 46,313, 37,172, 88,83, 212,35, 333,90, 379,185, 364,314, 302,381, 366,469, 223,504, 188,420, 223,336],
 [202,374, 36,175, 62,88, 166,43, 322,64, 378,144, 294,219, 124,206, 43,286, 54,441, 173,512, 323,485, 382,394, 342,306],
 [210,213, 49,453, 87,351, 38,219, 54,100, 151,43, 223,89, 306,44, 385,151, 366,278, 331,377, 384,461, 322,511, 208,453, 142,502],
 [199,245, 37,67, 156,39, 301,63, 379,176, 369,372, 280,490, 148,503, 52,410, 37,256, 87,154, 217,115, 301,189, 284,315, 184,367],
 [157,295, 304,38, 163,40, 58,126, 37,281, 73,430, 210,504, 345,469, 382,378, 307,258, 326,161, 238,124, 160,174],
 [210,315, 38,392, 37,255, 40,130, 110,43, 249,69, 344,44, 382,141, 306,198, 145,168, 111,243, 102,420, 193,504, 346,470, 381,334, 361,260],
 [194,161, 356,45, 193,37, 70,83, 37,201, 141,278, 312,222, 383,304, 350,457, 226,511, 77,465, 49,376, 137,352, 232,399],
 [210,280, 35,221, 84,107, 212,35, 348,98, 385,247, 353,427, 247,512, 101,477, 41,360, 118,228, 200,159, 295,211, 303,344, 224,408]
]
function prng(seed){
 let s=seed>>>0
 return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
function makePath(id,chapter){
 const v=tracks[id], points=[]
 function warp(x,y){
   const s=Math.sin(Math.PI*x/W)*Math.sin(Math.PI*y/H)
   x+=s*16*Math.sin(chapter*1.7+y/88)*(chapter>0)
   y+=s*20*Math.cos(chapter*2+x/89)*(chapter>0)
   return {x:chapter%2?W-x:x,y:chapter%4>=2?H-y:y}
 }
 for(let i=2;i<v.length;i+=2)points.push(warp(v[i],v[i+1]))
 const center=warp(v[0],v[1]), lut=[points[0]]
 let length=0,last=points[0]
 for(let i=0;i<points.length-1;i++){
   const a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c
   for(let j=1;j<=160;j++){
     const t=j/160
     const at=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
     const p={x:at('x'),y:at('y')}
     length+=Math.hypot(p.x-last.x,p.y-last.y)
     while(lut.length<=length)lut.push(p)
     last=p
   }
 }
 function pos(s){
   const f=Math.min(lut.length-1,Math.max(0,s))
   const i=f|0,l=lut[i],r=lut[i+1]||l
   return {x:l.x+(r.x-l.x)*(f-i),y:l.y+(r.y-l.y)*(f-i)}
 }
 return {center,lut,len:lut.length-1,pos}
}
function config(level,mode='normal'){
 const chapter=Math.floor((level-1)/12), section=(level-1)%12
 const layout=(section+chapter*5)%12
 const path=makePath(layout,chapter)
 const calm=mode==='calm',hard=mode==='storm'
 // Ramp up gradually. Keep each control independent of the track length,
 // so a new route won't suddenly halve the player's reaction time.
 const x=Math.min(1,(level-1)/(TOTAL-1)),intro=Math.min(1,(level-1)/12)
 const tier=hard?1:calm?-1:0,boss=section===11
 const colors=level<4?3:level<(hard?13:calm?24:17)?4:level<(hard?43:calm?67:55)?5:6
 const waves=level<10?1:(boss&&level>=24||level>60&&section%3===2?3:2)
 const count=Math.round(36+10*intro+54*x)
 const pace=(13+10*intro+18*x+Math.min(10,Math.max(0,level-TOTAL)*.13))*(hard?1.15:calm?.72:1)
 const gap=Math.round(22-5*intro-4*x-(hard?2:calm?-6:0))
 const pairs=.55-.18*intro-.13*x-tier*.055
 const critRate=6+Math.round(20*x)+(hard?4:calm?-2:0)
 const rewardCap=4+Math.min(2,Math.floor((level-1)/32))+tier
 const tides=!calm&&level>=(hard?3:5)
 return {level,chapter,section,layout,path,colors,waves,count,sea:seas[chapter%8],shape:shapes[layout],
   gap,pairs,critRate,rewardCap,tides,pace,calm,hard,
   current:!calm&&level>=13&&(section%3===2||chapter>=4),
   seconds:6.6-1.9*x-(hard?.8:0),rest:10-3.5*x-(hard?1.5:0),push:hard||boss?4:3,
   par:colors===3?.55:colors===4?.64:colors===5?.72:.79}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
class Game {
 constructor(level=1, emit=()=>{},infinite=false,round=1,mode='normal',luckSeed=0){
   this.infinite=infinite
   this.round=round
   this.mode=mode
   this.spec=config(infinite?Math.min(192,20+round*3):level,mode)
   this.defused=0;this.failed=0
   this.path=this.spec.path;this.center=this.path.center
   this.emit=emit
   this.rand=prng((level*7919+round*3191+521309)^(infinite?431:0))
   // Use separate random streams so bonus rolls never change the ammo sequence.
   this.luck=prng((level*51647+round*911+1999)^luckSeed)
   this.crits=0;this.critAt=-10
   this.rewardRand=prng((level*23117+round*7907+7301)^luckSeed)
   this.earned=0;this.skills=0;this.score=0;this.cleared=0;this.fired=0;this.success=0
   this.misses=0;this.bonus=0
   this.streak=0;this.best=0;this.wave=0;this.status='ready';this.wait=0
   this.elapsed=0;this.frozen=0;this.fireDelay=0;this.hitStop=0
   this.shot=null;this.sequence=0;this.lastScore=-9
   this.loadWave()
 }
 loadWave(){
   this.wave++
   this.missRun=0;this.surge=0;this.surgeSpeed=0
   this.chain=[];this.frozen=0;this.current=0;this.finishing=false
   this.pull=0;this.streak=0;this.lastScore=-9
   this.tide=null;this.rush=0;this.cooldown=Math.max(3,7-this.spec.level*.055)-(this.spec.hard?1:0)
   const {count,colors,pairs,level,gap}=this.spec
   const start=Math.min(this.path.len-gap*D,D*(count-2))
   let prev=-1,repeat=false
   // Populate from the front. Never spawn a run of three.
   for(let i=0;i<count;i++){
     let c=Math.floor(this.rand()*colors)
     if(i&&!repeat&&this.rand()<pairs)c=prev
     if(repeat&&c===prev)c=(c+1+Math.floor(this.rand()*(colors-1)))%colors
     if(level===1&&i<30)c=[2,2,1,1,0,0,2,1,1,2,2,0,0,1,2,2,1,0,0,1,1,0,2,2,0,0,1,1,2,0][i]
     repeat=c===prev;prev=c
     this.chain.unshift({s:start-i*D,c,id:++this.sequence})
   }
   this.ammo=this.pick(true);this.next=this.pick(false,this.ammo)
   if(this.wave===1)this.angle=-Math.PI/2
   // The opening shot teaches a match with the launcher at rest.
   if(level===1&&!this.spec.hard){
     const hit=this.trace()
     if(hit&&this.chain[hit.idx+1]?.c===hit.ball.c){
       if(this.next===hit.ball.c)this.next=this.ammo
       this.ammo=hit.ball.c
     }
   }
   this.updateDanger()
 }
 // Deal rewards only after all effects of the scoring group have resolved.
 // Promoted pearls keep their colours and are never part of that same blast.
 rewardSize(combo){
   return combo>=2&&combo%2===0?Math.min(combo/2,this.spec.rewardCap):0
 }
 awardSkills(){
   const count=this.rewardSize(this.streak),awarded=[]
   if(!count||!this.chain.length)return awarded
   const obstacles=[],candidates=[]
   for(const b of this.chain){
     if(b.skill||this.tide?.target===b)obstacles.push(b)
     else if(b.s>=this.pull)candidates.push({b,rank:(this.visible(b)?6:0)+this.rewardRand()*3})
   }
   // Spread new marks along the track rather than stacking them together.
   for(let i=0;i<count&&candidates.length;i++){
     let best=0,high=-Infinity
     for(let k=0;k<candidates.length;k++){
       const {b,rank}=candidates[k]
       let space=6
       for(const p of obstacles)space=Math.min(space,Math.abs(p.s-b.s)/D)
       if(rank+space>high){high=rank+space;best=k}
     }
     const {b}=candidates.splice(best,1)[0]
     b.skill=['bomb','ice','rainbow'][this.earned%3]
     this.earned++
     obstacles.push(b);awarded.push(b)
   }
   return awarded
 }
 // Resolve a whole chain of embedded powers before splicing. Set iteration
 // visits newly added balls once, even if two blast areas overlap.
 triggerSkills(dead){
   const effects=[]
   for(const b of dead){
     if(!b.skill)continue
     effects.push({...this.path.pos(b.s),skill:b.skill,c:b.c})
     if(b.skill==='ice'){
       this.frozen=Math.min(8,this.frozen+4)
     }else{
       for(const p of this.chain)if(p.s>=0&&
         (b.skill==='bomb'?Math.abs(p.s-b.s)<=D*3+.01:p.c===b.c))dead.add(p)
     }
   }
   if(effects.length){
     this.skills+=effects.length
     this.emit('skills',effects)
   }
   return effects.length
 }
 // Choose an exposed target without consuming the ammunition RNG. Prefer
 // a colour the player already holds and avoid marking a pearl in a gap.
 startTide(){
   const a=this.chain
   let target,priority=-Infinity
   for(let i=a.length-1;i>=0;i--){
     const b=a[i]
     if(b.s<D*3)break
     if(b.skill)continue
     const inHand=b.c===this.ammo||b.c===this.next
     const pair=[a[i-1],a[i+1]].some(p=>p?.c===b.c&&Math.abs(p.s-b.s)<=D+.01)
     const weight=(inHand?4:0)+(pair?2:0)-Math.abs(i/a.length-.71)
     if(weight>priority&&this.visible(b)){target=b;priority=weight}
   }
   if(!target||priority<3){this.cooldown=.45;return}
   const duration=this.spec.seconds
   this.tide={target,left:duration,duration}
   this.emit('tideStart')
 }
 tickTide(dt){
   if(!this.spec.tides||this.frozen>0||!this.chain.length)return
   if(this.tide){
     const t=this.tide
     if(t.target.s<0){
       this.tide=null;this.cooldown=2
       return
     }
     const tick=Math.ceil(t.left)
     t.left-=dt
     if(t.left<=0){
       this.tide=null;this.cooldown=this.spec.rest
       this.failed++
       this.rush=this.spec.push*D
       this.emit('tideFail',{cost:this.spec.push})
     }else if(t.left<=3&&tick!==Math.ceil(t.left))this.emit('tick',{left:Math.ceil(t.left)})
   }else if(this.chain.length>=10&&(this.cooldown-=dt)<=0)this.startTide()
 }
 get goal(){return Math.ceil(this.spec.count*this.spec.waves*this.spec.par)}
 get accurate(){return !this.misses&&!this.failed}
 get head(){return this.chain[this.chain.length-1]}
 get remaining(){return this.head?Math.max(0,this.path.len-this.head.s):Infinity}
 get pressure(){
   if(this.status!=='play'||this.wait>0||this.frozen>0)return 0
   return clamp(1-this.remaining/((this.spec.calm?6:9)*D),0,1)
 }
 get progress(){return Math.min(1,this.cleared/(this.spec.count*this.spec.waves))}
 get stars(){
   if(this.spec.calm)return 1+(this.score>=this.spec.count*this.spec.waves*130)+(this.score>=this.spec.count*this.spec.waves*178)
   return 1+(this.fired<=this.goal)+this.accurate
 }
 visible(b){
   const p=this.path.pos(b.s)
   return this.trace(Math.atan2(p.y-this.center.y,p.x-this.center.x))?.ball===b
 }
 pick(pair=false,avoid=-1){
   const options=[],pairs=[]
   for(let i=0;i<this.chain.length;i++){
     const b=this.chain[i]
     if(b.s<0||(this.finishing&&!this.visible(b)))continue
     options.push(b.c)
     if(b.c===this.chain[i+1]?.c&&this.visible(b))pairs.push(b.c)
   }
   const source=pair&&pairs.length?pairs:options
   if(!source.length)return this.head?.c??0
   const other=source.filter(c=>c!==avoid)
   const from=other.length?other:source
   return from[Math.floor(this.rand()*from.length)]
 }
 refresh(){
   const available=c=>this.chain.some(b=>b.s>=0&&b.c===c&&(!this.finishing||this.visible(b)))
   if(!available(this.ammo))this.ammo=this.pick(true)
   if(!available(this.next))this.next=this.pick(false,this.ammo)
 }
 get active(){return this.status==='ready'||this.status==='play'}
 swap(){
   if(!this.active||this.wait)return
   const old=this.ammo
   this.ammo=this.next;this.next=old
   if(this.shot)this.shot.swapped=!this.shot.swapped
   this.emit('swap')
 }
 // First time of contact with each sphere along the muzzle ray, in board pixels.
 trace(angle=this.angle,from=0,to=800){
   const dx=Math.cos(angle),dy=Math.sin(angle)
   let best=null
   for(let i=this.chain.length-1;i>=0;i--){
     const b=this.chain[i]
     if(b.s<0)break
     const p=this.path.pos(b.s),x=p.x-this.center.x,y=p.y-this.center.y
     const f=x*dx+y*dy,side=x*dy-y*dx
     const disc=(D*.955)**2-side*side
     if(disc<0||f<0)continue
     const root=Math.sqrt(disc),dist=Math.max(from,f-root)
     if(dist>to||dist>f+root||(best&&best.dist<=dist))continue
     best={ball:b,idx:i,dist,x:this.center.x+dist*dx,y:this.center.y+dist*dy}
   }
   return best
 }
 // End a miss where the pearl touches the visible waterline.
 edge(angle=this.angle){
   const x=Math.cos(angle),y=Math.sin(angle),o=this.center,r=D/2
   const tx=(x>0?W-r-o.x:o.x-r)/Math.abs(x)
   const ty=(y>0?H-r-o.y:o.y-r)/Math.abs(y)
   return Math.min(tx,ty)
 }
 shoot(angle=this.angle){
   if(!this.active||this.wait||this.shot||this.fireDelay>0)return false
   this.status='play';this.angle=angle
   this.shot={angle,c:this.ammo,d:54,edge:this.edge(angle)}
   // Sample the launch-time board to preserve the level's seeded colour balance.
   // Only a hit deals that colour. A miss leaves the original pair in hand.
   this.ammo=this.next;this.next=this.shot.c
   this.shot.draw=this.pick(this.rand()<(this.spec.calm?.42:this.spec.hard?.06:.16),this.ammo)
   this.fireDelay=.18;this.fired++
   this.emit('shot',this.shot);return true
 }
 impact(hit,shot){
   const a=this.chain
   let i=hit.idx
   const b=a[i]
   // Finish shots still have to hit the correct colour. Resolve contact
   // before insertion so a successful shot cannot push a neighbour ahead.
   if(this.finishing&&shot.c===b.c){
     this.check(i,1,true)
     return
   }
   const p=this.path.pos(b.s)
   const before=this.path.pos(b.s-2),after=this.path.pos(b.s+2)
   const dot=(hit.x-p.x)*(after.x-before.x)+(hit.y-p.y)*(after.y-before.y)
   if(dot>0)i++
   const spot=dot>0?b.s+D:Math.max(0,b.s-D,i===0?0:a[i-1].s+D)
   const piece={s:spot,c:shot.c,id:++this.sequence}
   // Open space only in the touching segment. Let a matching shot rescue the last ball.
   for(let j=i,s=piece.s+D;j<a.length&&a[j].s<s-.001;j++,s+=D)a[j].s=s
   a.splice(i,0,piece)
   if(!this.check(i,1)){
     this.streak=0;this.emit('stick',{...this.path.pos(piece.s),c:piece.c,fromX:hit.x,fromY:hit.y,id:piece.id})
   }
 }
 check(i,depth,direct=false){
   const a=this.chain,c=a[i].c
   let l=i,r=i
   while(l>0&&a[l-1].c===c&&a[l].s-a[l-1].s<=D+.01&&a[l-1].s>=0)l--
   while(r<a.length-1&&a[r+1].c===c&&a[r+1].s-a[r].s<=D+.01)r++
   if(!direct&&r-l<2)return false
   this.pop(a.slice(l,r+1),depth,direct)
   return true
 }
 rewind(steps){
   // Preserve each gap and leave a few pearls in view at the inlet.
   const room=Math.max(0,(this.head?.s||0)-D*4-this.pull)
   const amount=Math.min(steps*D,room)
   this.pull+=amount
   return amount/D
 }
 pop(group,depth,direct=false){
   const dead=new Set(group)
   const a=this.chain
   const triggered=this.triggerSkills(dead)
   const points=Array.from(dead).map(b=>({...this.path.pos(b.s),c:b.c}))
   for(let i=1;i<a.length;i++)if(dead.has(a[i-1])&&!dead.has(a[i]))a[i].depth=depth+1
   this.chain=a.filter(b=>!dead.has(b))
   if(this.tide&&dead.has(this.tide.target)){
     this.tide=null;this.cooldown=this.spec.rest
     this.defused++
     this.rewind(2)
     this.emit('tideWin')
   }
   if(depth===1)this.success++
   this.streak=this.elapsed-this.lastScore<4?this.streak+1:1
   this.best=Math.max(this.best,this.streak);this.lastScore=this.elapsed
   const critical=this.luck()*100<this.spec.critRate
   // As with a normal triple, include the fired pearl in the score.
   const base=Math.round(100*(dead.size+Number(direct))*(1+.17*Math.min(this.streak-1,8)+.45*(depth-1)))
   const gain=critical?2*base:base
   if(critical){this.crits++;this.critAt=this.elapsed}
   this.score+=gain
   this.cleared=Math.max(this.cleared,this.wave*this.spec.count-this.chain.length)
   // If a blast wipes out every visible pearl, surface a target even
   // when ice has stopped the current or only one queued pearl remains.
   if(this.head&&this.head.s<0){
     const shift=D*.5-this.head.s
     for(const b of this.chain)b.s+=shift
   }
   const enterFinish=!this.finishing&&this.chain.length>0&&this.chain.length<=FINISH_COUNT
   if(enterFinish)this.finishing=true
   const recoil=this.rewind(Math.min(3,this.streak-1)+(critical?1:0))
   const awarded=this.awardSkills()
   this.hitStop=critical?.088:depth>1?.075:.038
   this.emit('pop',{points,awarded,gain,depth,triggered,recoil,critical,combo:this.streak})
   if(!this.chain.length){
     this.finishing=false
     this.wait=this.wave<this.spec.waves ? .24 : .72
     this.shot=null;this.emit('clear')
   }else{
     this.refresh()
     if(enterFinish)this.emit('finishRun')
   }
 }
 move(dt){
   const a=this.chain
   const fast=this.spec.current&&this.elapsed%13>9
   this.current=fast?1:0
   // Watch the queue itself: a separated group near the exit can mask
   // an almost empty board. Only the rearmost group gets the refill boost.
   const deficit=-a[Math.max(0,a.length-REFILL_COUNT)].s
   const refill=deficit>0?Math.min(440,52+deficit*5,deficit/dt):0
   const feed=this.spec.calm||a[0].s>=0?0:clamp((this.path.len*.58-this.head.s)*.65,0,168)
   // The last few roll faster in open water, easing back to normal
   // before the danger zone. Ice and combo rewind retain priority.
   const sparse=clamp((REFILL_COUNT-a.length)/(REFILL_COUNT-FINISH_COUNT),0,1)
   const room=clamp((this.remaining/D-9)/6,0,1)
   const base=this.spec.pace*(fast?1.25:1)
   const cruise=D*(this.spec.calm?1.2:this.spec.hard?2.25:1.8)
   const pace=this.frozen>0?0:base+Math.max(feed,(cruise-base)*sparse*room)
   let speed=pace,start=0
   // A free front segment snaps back if its rear matches the following group.
   // Otherwise the rear group catches up. Re-check joins for cascading matches.
   for(let i=1;i<=a.length;i++){
     if(i<a.length&&a[i].s-a[i-1].s<=D+.001)continue
     const end=i-1, left=a[start-1], first=a[start]
     if(left){
       const gap=first.s-left.s-D
       // Broken sections keep drifting. Otherwise even an untargeted clear
       // can stop the whole level while the rearmost section catches up.
       speed=first.c===left.c&&left.s>=0?-360:this.spec.calm?0:pace*.63
       if(gap+speed*dt<=.002){
         const shift=left.s+D-first.s
         for(let j=start;j<=end;j++)a[j].s+=shift
         const depth=first.depth||2;delete first.depth
         if(first.c===left.c&&this.check(start,depth))return
         start=i;continue
       }
     }else{
       const gap=i<a.length?a[i].s-a[end].s-D:Infinity
       if(i<a.length&&pace>0&&(a[end].c!==a[i].c||a[end].s<0))speed+=Math.min(98,gap*2+28)
       // Ice freezes the threat, not the supply. Feed only at the inlet,
       // never beyond the first 12 slots or into the segment in front.
       if(refill>0){
         const space=Math.min(gap,REFILL_COUNT*D-a[end].s)
         speed=Math.max(speed,Math.min(refill,space/dt))
       }
     }
     for(let j=start;j<=end;j++)a[j].s+=speed*dt
     start=i
   }
 }
 updateDanger(){this.danger=!!this.head&&this.path.len-this.head.s<155}
 step(dt){
   if(this.status!=='play')return
   if(this.hitStop>0){this.hitStop-=dt;return}
   if(this.wait>0){
     this.wait-=dt
     if(this.wait<=0){
       this.wait=0
       if(this.wave===this.spec.waves){
         this.bonus=this.misses?0:Math.round(this.score*.10)
         this.score+=this.bonus
         this.status='won';this.emit('won')
       }
       else{this.loadWave();this.emit('wave',{wave:this.wave})}
     }
     return
   }
   this.elapsed+=dt
   this.frozen=Math.max(0,this.frozen-dt)
   this.fireDelay=Math.max(0,this.fireDelay-dt)
   if(this.elapsed-this.lastScore>=4)this.streak=0
   // Penalties move even frozen or separated groups equally, preserving gaps.
   if(this.surge>0){
     const advance=Math.min(this.surge,this.surgeSpeed*dt)
     for(const b of this.chain)b.s+=advance
     this.surge-=advance
   }
   if(this.pull>0){
     const ds=Math.min(this.pull,dt*(180+this.pull*6),Math.max(0,this.head.s-4*D))
     for(const b of this.chain)b.s-=ds
     this.pull=ds>0?this.pull-ds:0
   }else if(this.rush>0&&!this.frozen){
     const ds=Math.min(this.rush,this.spec.push*D*dt/.8)
     for(const b of this.chain)b.s+=ds
     this.rush-=ds
   }
   if(!this.pull)this.move(dt)
   if(this.shot&&this.chain.length){
     const s=this.shot,to=Math.min(s.edge,s.d+dt*1070),hit=this.trace(s.angle,s.d,to)
     if(hit){
       this.shot=null;this.missRun=0
       if(s.swapped)this.ammo=s.draw
       else this.next=s.draw
       this.impact(hit,s)
     }else if(to>=s.edge){
       this.shot=null;this.streak=0
       this.misses++
       const cost=Math.min(3,++this.missRun)
       this.surge+=cost*D;this.surgeSpeed=this.surge/.18
       this.emit('miss',{...s,cost,d:to,x:this.center.x+Math.cos(s.angle)*to,y:this.center.y+Math.sin(s.angle)*to})
     }else s.d=to
   }
   if(!this.wait)this.tickTide(dt)
   this.updateDanger()
   if(this.head&&this.head.s>=this.path.len+this.pull){
     this.status='lost';this.emit('lost')
   }
 }
}
const api={Game,FINISH_COUNT,config,seas,shapes,makePath,W,H,D,TOTAL,TAU,clamp}
if(typeof module!=='undefined')module.exports=api
else root.Coral=api
})(globalThis)
