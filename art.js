'use strict'
const Art=(()=>{
 const {W,H,D,TAU,clamp}=Coral
 const pic=name=>{const i=new Image;i.src='./assets/'+name+'.webp';return i}
 const hero=pic('diver-2d01d832'),tools=pic('tools')
 const palettes=[
   ['#ff5059','#fff0b4','#ff1e46','#a3033d','#ff9195'],
   ['#37cffd','#dbffff','#0089fe','#3031ac','#86fcff'],
   ['#ffdc3a','#fffed1','#ffa408','#da5307','#fff96a'],
   ['#64f774','#f3ffc3','#07cb70','#007d62','#c6ff80'],
   ['#c77aff','#ffe2ff','#9d3df9','#5117b6','#ff9eff'],
   ['#ff93d3','#fff2f9','#ff48bd','#a60b92','#ffbcfc']
 ]
 function layer(w,h,scale=1){
   const c=document.createElement('canvas')
   c.width=w*scale;c.height=h*scale
   const ctx=c.getContext('2d');ctx.scale(scale,scale)
   return ctx
 }
 function stops(g,...colors){
   colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
 }
 function circle(c,x,y,r,fill,stroke,l=1){
   c.beginPath();c.arc(x,y,r,0,TAU)
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
 }
 function star(c,x,y,r,n=5,inner=.53){
   c.beginPath()
   for(let i=0;i<2*n;i++){
     const a=i*Math.PI/n-Math.PI/2,b=i%2?inner*r:r
     c.lineTo(x+b*Math.cos(a),y+b*Math.sin(a))
   }c.closePath()
 }
 function symbol(c,id){
   c.beginPath()
   if(id===0){
     c.moveTo(0,9);c.bezierCurveTo(-21,-4,-6,-14,0,-6);c.bezierCurveTo(6,-14,21,-4,0,9)
   }else if(id===1){
     c.moveTo(0,-10);c.lineTo(8,0);c.lineTo(0,10);c.lineTo(-8,0)
   }else if(id===2)star(c,0,0,10)
   else if(id===3){
     c.moveTo(-6,7);c.quadraticCurveTo(-12,-6,9,-9);c.quadraticCurveTo(10,8,-3,8);c.lineTo(4,-3)
   }else if(id===4){
     c.arc(0,0,9,-1.2,1.2,true);c.bezierCurveTo(-4,5,-4,-5,3,-8)
   }else {for(let i=0;i<6;i++){c.rotate(TAU/6);c.moveTo(0,0);c.quadraticCurveTo(8,-9,0,-10);c.quadraticCurveTo(-7,-8,0,0)}}
   c.closePath()
 }
 const orbs=palettes.map(([mid,high,base,low,shine],i)=>{
   const c=layer(48,48,4)
   c.translate(24,24)
   const edge=stops(c.createLinearGradient(0,-20,0,20),high,mid,low,low)
   circle(c,0,1,20.7,'#001432aa')
   circle(c,0,0,20,edge)
   const glass=c.createRadialGradient(-5,-10,0,-1,-3,22)
   ;[[0,high],[.32,mid],[.62,base],[.87,low],[1,mid]].forEach(([p,k])=>glass.addColorStop(p,k))
   circle(c,0,0,18.7,glass)
   c.save();c.clip()
   c.fillStyle=stops(c.createRadialGradient(3,18,1,3,18,13),shine,shine+'77',shine+'00')
   c.fillRect(-20,-20,40,40)
   c.restore()
   c.lineJoin='round';c.lineCap='round'
   c.save();c.translate(0,1.3);c.scale(.85,.85);symbol(c,i)
   c.lineWidth=2.3;c.strokeStyle=low+'a6';c.stroke()
   c.fillStyle=high+'cb';c.fill();c.restore()
   c.beginPath();c.ellipse(-5,-10,10,5,-.34,0,TAU)
   c.fillStyle=stops(c.createLinearGradient(0,-16,0,-5),'#ffffffe8','#ffffff0a');c.fill()
   c.beginPath();c.ellipse(-8,-12,5,2.5,-.55,0,TAU);c.fillStyle='white';c.fill()
   circle(c,-13.5,-6,1.65,'#ffffffdb')
   c.beginPath();c.arc(0,0,16,.45,1.52);c.strokeStyle=shine+'a6';c.lineWidth=1.5;c.stroke()
   circle(c,12,9,1.15,'#ffffffc0')
   return c.canvas
 })
 function orb(c,id,x,y,d=D){
   if(d<=0)return
   const s=d*1.2
   c.drawImage(orbs[id],x-s/2,y-s/2,s,s)
 }
 function power(c,k,x,y,d){
   if(!tools.naturalWidth)return
   c.drawImage(tools,k*300,0,300,tools.naturalHeight,x-d/2,y-d/2,d,d)
 }
 function makeTrack(path){
   const ctx=layer(W,H,3)
   const {lut,pos,len}=path
   ctx.lineCap=ctx.lineJoin='round'
   ctx.beginPath()
   for(let j=0;j<=len;j+=3)ctx.lineTo(lut[j].x,lut[j].y)
   function line(w,k){ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke()}
   ctx.shadowColor='#001633';ctx.shadowBlur=19;ctx.shadowOffsetY=10
   line(41,'#052443')
   ctx.shadowColor='transparent'
   line(39,stops(ctx.createLinearGradient(0,0,0,H),'#7affef','#35c6dc','#0a86b2','#4ddaea'))
   line(36,'#105a78');line(33,'#052845')
   line(29,'#053456');line(24,'#063d60')
   line(19,'#07385a')
   for(let j=len-37;j>18;j-=15){
     const p=pos(j),p2=pos(j+3)
     if(((len-37-j)/15)%6===0){
       ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p2.y-p.y,p2.x-p.x))
       ctx.beginPath();ctx.moveTo(-2,-4);ctx.lineTo(2,0);ctx.lineTo(-2,4)
       ctx.lineWidth=2.6;ctx.strokeStyle='#67e2ee8a';ctx.stroke();ctx.restore()
     }else circle(ctx,p.x,p.y,1.65,'#85edfa68')
   }
   return ctx.canvas
 }
 function drawDanger(c,path,heat,beat){
   if(!heat)return
   const p=path.pos(path.len)
   const col=heat>.52?'#ff361f':'#ff9015'
   c.save()
   const r=66+beat*13
   const glow=stops(c.createRadialGradient(p.x,p.y,6,p.x,p.y,r),col+'ca',col+'67',col+'00')
   circle(c,p.x,p.y,r,glow)
   c.lineCap='round';c.lineJoin='round'
   c.beginPath()
   for(let i=0;i<192;i+=2){
     const pt=path.pos(path.len-i)
     c.lineTo(pt.x,pt.y)
   }
   c.globalAlpha=.34+heat*.35+beat*.25
   c.lineWidth=42;c.strokeStyle=col;c.stroke()
   c.lineWidth=37;c.strokeStyle='#661b32';c.stroke()
   c.setLineDash([5,10]);c.lineWidth=3.2;c.strokeStyle='#ffed9c';c.stroke()
   c.setLineDash([])
   circle(c,p.x,p.y,33+beat*6,null,'#ffcf5c',2+beat)
   c.restore()
 }
 function portal(c,p,isEnd,t,danger){
   const hot=isEnd&&danger
   c.save();c.translate(p.x,p.y)
   const r=isEnd?28:23
   circle(c,0,1,r+2,'#001b39')
   circle(c,0,0,r,stops(c.createLinearGradient(0,-r,0,r),...(isEnd?['#fffbcd','#ffc34c','#a84516','#ffca42']:['#8affff','#218eb1','#055087','#5ff7ff'])))
   circle(c,0,0,r-3.5,'#062345',isEnd?'#913d2e':'#114773',1.5)
   circle(c,0,0,r-6,stops(c.createRadialGradient(0,0,3,0,0,r-5),'#040c2c',hot?'#983441':'#1d1553',hot?'#ff4726':isEnd?'#b147ef':'#0574ad'))
   c.rotate(t*(isEnd?1.9:-1))
   for(let j=0;j<7;j++){
     c.rotate(TAU/7)
     c.beginPath();c.moveTo(0,5);c.bezierCurveTo(10,9,22,1,16,-13);c.bezierCurveTo(18,-1,9,7,0,5)
     c.fillStyle=hot?'#ffb645':isEnd?'#f598ff':'#6bd8fc';c.fill()
   }
   if(isEnd){
     c.rotate(-t*1.9)
     for(let j=0;j<8;j++){c.rotate(TAU/8);circle(c,0,25.3,1.35,'#fff6b9','#a05b1e',.8)}
     if(hot)circle(c,0,0,r+4+Math.sin(t*12)*3,null,'#ff756a',2.5)
   }
   c.restore()
 }
 function label(c,str,x,y,size=20,color='#fff6ae'){
   c.save();c.textAlign='center';c.textBaseline='middle'
   c.font='1000 '+size+'px "Arial Rounded MT Bold",Arial,"Microsoft YaHei",sans-serif'
   c.strokeStyle='#022648';c.lineJoin='round';c.lineWidth=size*.2
   c.strokeText(str,x,y+1);c.fillStyle=color;c.fillText(str,x,y);c.restore()
 }
 function bead(c,x,y,r,tint){
   circle(c,x,y,r,tint+'40','#aeffffc9',.9)
   circle(c,x-r*.3,y-r*.37,r*.28,'#ffffff')
 }
 // Taper the wake to the muzzle. After a miss the tail catches up with the ripple.
 function wake(c,x,y,s,age){
   const hue=s.power===0?'#ffa637':s.power===2?'#f79bff':palettes[s.c][0]
   const w=Math.min(82,s.d-58)*(1-age)
   if(w<3)return
   c.save();c.translate(x,y);c.rotate(s.angle)
   c.globalAlpha=1-age
   const g=stops(c.createLinearGradient(-w,0,0,0),hue+'00',hue+'73',hue+'d9','#ffffffeb')
   c.fillStyle=g
   c.beginPath();c.moveTo(-w,0)
   c.quadraticCurveTo(-w*.43,-2,-3,-13)
   c.lineTo(-3,13);c.quadraticCurveTo(-w*.43,3,-w,0);c.fill()
   c.lineWidth=1.6;c.strokeStyle='#deffffac';c.lineCap='round'
   for(const dir of [-1,1]){
     c.beginPath();c.moveTo(-w*.76,dir*3);c.quadraticCurveTo(-w*.3,dir*4,-6,dir*10);c.stroke()
   }
   for(let j=0;j<6;j++){
     const f=(s.d*.003+j*.373)%1
     bead(c,-w*f,(j%2===0?1:-1)*(7+6*f+Math.sin(f*6+j)*3),1.2+(1-f)*1.6,hue)
   }
   c.restore()
 }
 function splash(c,s,reduce){
   const t=s.age,progress=clamp(t/.45,0,1)
   const hue=s.power===0?'#ffb14b':s.power===2?'#fc9eff':palettes[s.c][0]
   if(!reduce&&t<.13)wake(c,s.x,s.y,s,t/.13)
   c.save();c.translate(s.x,s.y);c.rotate(s.angle)
   if(t<.097){
     const k=t/.097
     c.globalAlpha=1-k*k
     c.save();c.scale(1-.9*k,1+.22*Math.sin(k*Math.PI)-.9*k*k)
     c.rotate(-s.angle)
     if(s.power>=0)power(c,s.power,0,0,36)
     else orb(c,s.c,0,0,32)
     c.restore()
   }
   // Two travelling pressure arcs and an inward spray, distinct from a scoring pop.
   for(let i=0;i<(reduce?1:2);i++){
     const u=clamp((t-.05*i)/.33,0,1)
     if(u===0||u===1)continue
     const r=9+(reduce?10:33)*(1-(1-u)**3)
     c.globalAlpha=(1-u)**1.55
     c.beginPath();c.ellipse(3,0,r*.82,r,0,Math.PI*.32,Math.PI*1.68)
     c.strokeStyle=i?'#d5ffff':hue;c.lineWidth=(i?3:5)*(1-u)+.6;c.stroke()
   }
   if(!reduce)for(let i=0;i<13;i++){
     const u=clamp(t/(.26+.18*(i%4)/3),0,1)
     if(u>=1)continue
     const angle=(i-6)*.256+.05*Math.sin(i*11)
     const d=10+(22+26*(.5+.5*Math.sin(i*8.21)))*(1-(1-u)**2)
     const up=19*progress*progress
     const x=-d*Math.cos(angle)-up*Math.sin(s.angle),y=d*Math.sin(angle)-up*Math.cos(s.angle)
     c.globalAlpha=1-u*u
     const r=(1.9+i%3)*(1-u*.5)
     if(i%3===0)bead(c,x,y,r,hue)
     else{
       c.beginPath();c.ellipse(x,y,r*(2.8-2*u),r*.58,-angle,0,TAU)
       c.fillStyle=i%2?'#c4fbff':hue;c.fill()
     }
   }
   c.restore()
 }
 class Stage{
   constructor(el,g){
     this.c=el.getContext('2d')
     this.board=makeTrack(g.path);this.game=g
     this.sparks=[];this.words=[];this.rings=[];this.shake=0;this.punch=0;this.time=0
     this.aiming=false;this.reduce=false;this.beat=0;this.swirl=0;this.splashes=[];this.landing=null;this.kick=0;this.kickAngle=g.angle
   }
   launch(s){this.kick=1;this.kickAngle=s.angle}
   miss(s){
     this.splashes.push({...s,age:0})
     if(!this.reduce)this.shake=1.6+s.cost*.7
   }
   celebrate(){
     if(this.reduce)return
     this.finale=0
     this.punch=.23
   }
   stick(s){this.landing={...s,age:0}}
   burst({points,gain,depth,type,combo}){
     const n=points.length
     const mid=points[n>>1]
     const strong=depth>1||type!=='match'||combo>3
     this.shake=this.reduce?0:strong?6:2.3;this.punch=.23
     for(let {x,y,c} of points){
       this.rings.push({x,y,c,d:0})
       const amount=this.reduce?3:Math.max(5,Math.min(17,140/n))
       for(let j=0;j<amount;j++){
         const a=Math.random()*TAU,s=45+Math.random()*186
         this.sparks.push({x,y,c,dx:s*Math.cos(a),dy:s*Math.sin(a),life:.34+.43*Math.random(),size:Math.random()*4+2,shape:j%4})
       }
     }
     this.words.push({str:'+'+gain,sub:depth>1?'回弹 ×'+depth:combo>1?combo+' 连击':type==='bomb'?'爆破！':type==='rainbow'?'彩虹！':'',
       x:clamp(mid.x,56,W-56),y:clamp(mid.y,74,H-30),time:0,strong})
   }
   draw(dt){
     const c=this.c,g=this.game,{center:o,path}=g, {x,y}=o
     const t=this.time+=dt
     const sway=this.reduce?0:Math.sin(t*3)*2.1
     c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0)
     c.clearRect(0,0,W,H)
     c.save()
     this.shake=Math.max(0,this.shake-dt*23);this.punch=Math.max(0,this.punch-dt)
     if(this.shake)c.translate(this.shake*(2*Math.random()-1),this.shake*(2*Math.random()-1))
     c.drawImage(this.board,0,0,W,H)
     portal(c,path.pos(0),false,t,false)
     const heat=g.pressure
     this.beat=Math.max(0,this.beat-dt*3.7)
     const pulse=this.reduce?0:this.beat*this.beat
     this.swirl+=dt*(this.reduce?1:1+heat*2.95)
     drawDanger(c,path,heat,pulse)
     portal(c,path.pos(path.len),true,this.swirl,heat>.38)
     if(!this.reduce)for(let i=0;i<22;i++){
       const px=12+(i*71)%398+Math.sin(t+i)*7,py=H-((t*12+i*131)%H)
       if(i%5===1){
         circle(c,px,py,3+i%4,'#5efbff12','#adfbff57',.9);circle(c,px-1,py-2,1,'#ffffffaf')
       }else circle(c,px,py,.85+i%3*.33,'#8affff95')
     }
     const {angle:a}=g,dx=Math.cos(a),dy=Math.sin(a)
     const hit=g.trace(),guide=hit?.dist??g.edge(a)
     const focus=this.aiming||g.status==='ready'
     if(!g.wait&&!g.shot&&g.active){
       c.save();c.globalAlpha=focus?1:.52
       c.translate(x,y);c.rotate(a)
       for(let f=83+(this.reduce?0:t*23%13);f<guide+1;f+=13){
         circle(c,f,0,hit?2.25:2.8,hit?'#ffffff':'#ff9948',hit?'#7af7ff88':'#7f261b',1)
       }
       c.restore()
     }
     for(let b of g.chain){
       if(b.s<-1)continue
       const p=path.pos(b.s)
       const landing=this.landing
       let size=1
       if(!this.reduce&&landing?.id===b.id){
         const u=clamp(landing.age/.125,0,1),k=(1-u)**3
         p.x+=(landing.fromX-p.x)*k;p.y+=(landing.fromY-p.y)*k
         size+=.11*Math.sin(u*Math.PI)
         circle(c,p.x,p.y,16+u*10,null,'rgba(205,255,255,'+(1-u)*.82+')',2)
       }
       orb(c,b.c,p.x,p.y,D*size*clamp((b.s+15)/24,.32,1))
       if(heat&&b===g.head)circle(c,p.x,p.y,17.5+pulse*3,null,heat>.52?'#ff643c':'#ffcb36',2.4)
       if(g.frozen>0)circle(c,p.x,p.y,15,'#8cffff35','#b1ffff',1.6)
     }
     if(this.aiming&&!hit&&g.active&&!g.shot&&!g.wait){
       const cost=Math.min(3,g.missRun+1)
       label(c,'空射 +'+cost+' 格',clamp(x+dx*guide,56,W-56),clamp(y+dy*guide+(Math.abs(dx)>.72?-26:0),24,H-24),17,'#ffb374')
     }
     if(g.surge>0&&g.head){
       const tip=path.pos(g.head.s)
       circle(c,tip.x,tip.y,19,null,'#ff8446',3)
     }
     if(hit&&focus&&!g.wait&&!g.shot&&g.active){
       const p=path.pos(hit.ball.s)
       circle(c,p.x,p.y,18.8+Math.sin(t*7),null,'#fffdd5',2.2)
       if(this.aiming&&guide>88)circle(c,hit.x,hit.y,14,'#ffffff33','#ffeeb9',1.3)
     }
     c.save();c.translate(x,y)
     let aura=stops(c.createRadialGradient(0,0,20,0,0,93),'#51fff790','#00edff4a','#05cfff00')
     circle(c,0,0,93,aura)
     circle(c,0,0,56,'#0524438c','#65f6ff85',1.5)
     c.save();c.rotate(t*.34);c.setLineDash([1,9]);c.lineCap='round'
     circle(c,0,0,59,null,'#aafffcbc',1.8);c.restore()
     const u=clamp(1-this.kick,0,1), recoil=this.reduce?0:Math.sin(u*Math.PI*1.65)*this.kick*this.kick*15
     c.save();c.translate(-Math.cos(this.kickAngle)*recoil,sway-Math.sin(this.kickAngle)*recoil)
     const bounce=Math.sin(this.punch/.23*Math.PI)*.11
     c.scale(1+bounce,1-bounce*.5)
     c.rotate(dx*.19+Math.sin(t*2)*.025)
     if(hero.naturalWidth)c.drawImage(hero,-55,-54,110,108)
     c.restore()
     c.save();c.rotate(a);c.translate(-recoil*.74,0)
     // Brass muzzle with a lit rim.
     circle(c,62,0,22,'#042044')
     circle(c,62,0,20.5,stops(c.createLinearGradient(43,0,82,0),'#ff9c27','#fff3b8','#ffb42e'))
     circle(c,62,0,17.8,'#092544')
     c.restore()
     const reload=this.reduce?1:clamp((u-.14)*1.8,0,1)
     const scale=1-(1-reload)**3+.11*Math.sin(Math.PI*reload)
     const dist=62-recoil*.74-8*(1-reload)
     if(scale>0){
       if(g.power<0)orb(c,g.ammo,dist*dx,dist*dy,34*scale)
       else power(c,g.power,dist*dx,dist*dy,37*scale)
     }
     if(!this.reduce&&u<.69){
       c.save();c.rotate(this.kickAngle);c.globalAlpha=1-u/.69
       c.beginPath();c.ellipse(68+22*u,0,5+10*u,15+23*u,0,0,TAU)
       c.strokeStyle='#b3ffff';c.lineWidth=2;c.stroke();c.restore()
     }
     const under=Math.sin(a)>.69?-1:1
     c.save();c.translate(0,under*57)
     circle(c,0,0,16,'#063660','#92f7ff',1.6);orb(c,g.next,0,0,25)
     c.strokeStyle='#d9ffff';c.lineWidth=2.5;c.lineCap='round'
     c.beginPath();c.arc(0,0,20,-.7,.64);c.stroke()
     c.beginPath();c.moveTo(21,11);c.lineTo(15,13);c.lineTo(15,7);c.stroke();c.restore()
     if(g.frozen>0)label(c,g.frozen.toFixed(1)+' s',0,4,23,'#aeffff')
     c.restore()
     if(g.shot){
       const s=g.shot,ux=Math.cos(s.angle),uy=Math.sin(s.angle)
       const px=x+s.d*ux,py=y+s.d*uy
       if(!this.reduce)wake(c,px,py,s,0)
       c.save();c.translate(px,py);c.rotate(s.angle)
       if(!this.reduce)c.scale(1.09,.94)
       c.rotate(-s.angle)
       if(s.power>=0)power(c,s.power,0,0,36)
       else orb(c,s.c,0,0,33)
       c.restore()
     }
     this.kick=Math.max(0,this.kick-dt/.18)
     for(const s of this.splashes){splash(c,s,this.reduce);s.age+=dt}
     this.splashes=this.splashes.filter(s=>s.age<.45)
     if(this.landing&&(this.landing.age+=dt)>.125)this.landing=null
     if(this.finale!==undefined&&!this.reduce){
       this.finale+=dt
       const u=clamp(this.finale/.83,0,1)
       c.save()
       for(let i=0;i<2;i++){
         const k=clamp(1.4*u-.29*i,0,1)
         if(k<=0||k>=1)continue
         c.globalAlpha=(1-k)*.84
         circle(c,x,y,62+295*k,null,i?'#91fffc':'#ffdb62',2+9*(1-k))
       }
       c.globalAlpha=Math.sin(u*Math.PI)**.7
       for(let i=0;i<40;i++){
         const a=i*TAU/40+u*.28,r=60+(75+124*(i*13%21)/20)*(1-(1-u)**2)
         star(c,x+Math.cos(a)*r,y+Math.sin(a)*r,4+(i%4)*2.5,4,.31)
         c.fillStyle=i%3?'#ffe474':'#fcffff';c.fill()
       }
       c.restore()
       if(u===1)this.finale=undefined
     }
     for(const p of this.rings){
       p.d+=dt*3.5;c.globalAlpha=clamp(1-p.d,0,1)
       circle(c,p.x,p.y,14+p.d*26,null,palettes[p.c][1],3*(1.1-p.d))
     }
     this.rings=this.rings.filter(p=>p.d<1)
     for(const v of this.sparks){
       v.life-=dt;v.x+=dt*v.dx;v.y+=dt*v.dy;v.dy+=dt*270;v.dx*=1-dt*2
       c.globalAlpha=clamp(v.life*3,0,1)
       const fill=palettes[v.c][v.shape===2?1:0]
       if(v.shape===0){star(c,v.x,v.y,v.size*1.6,4,.34);c.fillStyle='#fffadb';c.fill()}
       else if(v.shape===1)circle(c,v.x,v.y,v.size,null,'#a8faff',1.2)
       else circle(c,v.x,v.y,v.size,fill)
     }
     this.sparks=this.sparks.filter(v=>v.life>0)
     for(const v of this.words){
       v.time+=dt
       c.globalAlpha=clamp(3-3*v.time,0,1)
       const py=v.y-v.time*44
       label(c,v.str,v.x,py,(v.strong?29:24)*(1+.24*Math.sin(Math.min(1,v.time*4)*Math.PI)))
       if(v.sub)label(c,v.sub,v.x,py+26,17,'#fff')
     }
     this.words=this.words.filter(v=>v.time<1)
     c.restore()
   }
 }
 return {Stage}
})()
