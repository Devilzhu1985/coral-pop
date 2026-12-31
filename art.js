'use strict'
const Art=(()=>{
 const {W,H,D,TAU,clamp}=Coral
 const pic=name=>{const i=new Image;i.src='./assets/'+name+'.webp';return i}
 const hero=pic('diver-q')
 const palettes=[
   ['#ff7d7b','#fff2d4','#ff364c','#b60636','#ffba8c'],
   ['#61e8ff','#e4ffff','#22b0ff','#2749bf','#86fcff'],
   ['#ffdc3a','#fffed1','#ffa408','#da5307','#fff96a'],
   ['#64f774','#f3ffc3','#07cb70','#007d62','#c6ff80'],
   ['#c996ff','#ffeaff','#a560ff','#5622ae','#eeaaff'],
   ['#ffc2e1','#fff5fc','#ff85c9','#cf3088','#ffe3f3']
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
 // Cache the buns at high resolution. Only transforms and sprite selection
 // run per frame, including for the ammo previews on small screens.
 function bakeBun([mid,high,base,low,shine],i,face){
   const c=layer(48,48,4)
   c.translate(24,24)
   c.lineJoin=c.lineCap='round'
   const skin=new Path2D('M-20 4 C-20 -7 -14.5 -13.6 -7 -15 Q-5 -16.7 -2 -16.4 Q0 -18.6 3 -16.6 Q6 -17 8 -14.9 C16 -13.4 20 -5.5 20 4 C20 13.9 11 17.5 0 17.5 C-11 17.5 -20 13.9 -20 4Z')
   c.save();c.translate(0,1.2);c.strokeStyle='#00152fbc';c.lineWidth=1.7;c.stroke(skin);c.restore()
   const jelly=c.createRadialGradient(-6,-10,1,0,0,21)
   ;[[0,high],[.25,mid],[.67,base],[.94,low],[1,base]].forEach(([p,k])=>jelly.addColorStop(p,k))
   c.fillStyle=jelly;c.fill(skin)
   c.strokeStyle=stops(c.createLinearGradient(0,-16,0,17),high,mid,low);c.lineWidth=1.3;c.stroke(skin)
   c.save();c.clip(skin)
   const oval=(x,y,w,h,r,fill)=>{
     c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=fill;c.fill()
   }
   // Light from the water bounces back through the curved base.
   const bounce=stops(c.createRadialGradient(1,17,0,1,17,22),shine,mid+'bc',high+'00')
   oval(0,10,22,14,0,bounce)
   c.strokeStyle=shine+'8f';c.lineWidth=1.15
   c.beginPath();c.moveTo(-16,10);c.bezierCurveTo(-10,18,10,18,16,10);c.stroke()
   // Pinched folds meet just under the little knot.
   for(const k of [-1,1]){
     c.save();c.scale(k,1)
     for(const [x,y,s] of [[16,-3,7],[7,-5,2.5]]){
       c.beginPath();c.moveTo(s,-16.5);c.quadraticCurveTo(x-2,-12,x,y)
       c.quadraticCurveTo(x-3.7,-11,s-2,-16)
       c.fillStyle=low+'5e';c.fill()
       c.beginPath();c.moveTo(s-2.2,-15.8);c.quadraticCurveTo(x-4,-11,x-.9,y)
       c.strokeStyle=high+'8e';c.lineWidth=1.05;c.stroke()
     }
     c.restore()
   }
   oval(-10.8,-9,4.3,1.95,-.69,'#ffffffba')
   oval(-15.5,-4,1.25,1.65,.46,'#ffffffc2')
   oval(.2,-15.8,1.85,.79,-.1,'#ffffffc4')
   // Retain a shape cue for each colour. The icon sits above the eyes.
   c.save();c.translate(0,-6.7);c.scale(.40,.40);symbol(c,i)
   c.strokeStyle=low+'aa';c.lineWidth=2.5;c.stroke();c.fillStyle=high;c.fill();c.restore()
   c.translate(0,1.25)
   const ink='#29162b'
   for(const k of [-1,1]){
     const x=k*8
     oval(k*12.1,8.15,4,2.2,k*-.18,i===0||i===5?'#ffaba5':'#ff7587cf')
     for(const j of [-1,1])oval(k*12.1+j*1.15,8.1,.61,1.05,.31,'#fff5dec4')
     if(face==='squeeze'||face==='blink'){
       c.beginPath()
       if(face==='blink'){
         c.moveTo(x-3,3.7);c.quadraticCurveTo(x,6.1,x+3,3.7)
       }else{
         c.moveTo(x+k*2.4,.2);c.lineTo(x-k*2,3.2);c.lineTo(x+k*2.4,5.2)
       }
       c.lineWidth=2.35;c.strokeStyle=ink;c.stroke()
     }else{
       oval(x,3.35,3.12,3.8,k*.05,ink)
       oval(x,5.4,1.9,1,0,'#834361')
       circle(c,x-1,1.85,1.37,'#fff')
       circle(c,x+.98,4.8,.68,'#fff6f4')
       if(face==='oh'){
         c.beginPath();c.moveTo(x-1.9*k,-3.6);c.lineTo(x+1.6*k,-2.3)
         c.strokeStyle=ink;c.lineWidth=1.55;c.stroke()
       }
     }
   }
   if(face==='oh')oval(0,9,2,2.5,0,ink)
   else if(face==='squeeze'){
     oval(0,8.3,3.45,3.15,0,ink);oval(0,9.65,2.22,1.26,0,'#ff8994')
   }else{
     c.beginPath();c.moveTo(-3,7.2);c.bezierCurveTo(-2,11.5,2,11.5,3,7.2)
     c.strokeStyle=ink;c.lineWidth=1.94;c.stroke()
   }
   c.restore()
   return c.canvas
 }
 const buns=palettes.map((p,i)=>({
   smile:bakeBun(p,i,'smile'),blink:bakeBun(p,i,'blink'),
   squeeze:bakeBun(p,i,'squeeze'),oh:bakeBun(p,i,'oh')
 }))
 function bun(c,id,x,y,d=D,face='smile',stretch=1,tilt=0){
   if(d<=0)return
   const s=d*1.2
   c.save();c.translate(x,y);c.rotate(tilt);c.scale(stretch,1/stretch)
   c.drawImage(buns[id][face],-s/2,-s/2,s,s)
   c.restore()
 }
 // Keep the outer colour readable even on a small screen. Each power has
 // a different silhouette as well as a glint that travels around its rim.
 function skillMark(c,skill,x,y,t,reduce){
   c.save();c.translate(x,y)
   circle(c,0,0,15.2,null,'#61320a',2.4)
   circle(c,0,0,15.4,null,'#ffdf64',1.45)
   const angle=reduce?-1:t*2.5
   star(c,Math.cos(angle)*15,Math.sin(angle)*15,3.9,4,.27)
   c.fillStyle='#fff9d0';c.fill()
   c.lineJoin='round';c.lineCap='round'
   c.translate(0,-8.1);c.scale(.66,.66)
   circle(c,0,0,11.8,'#351742d9','#ffed8e',1.75)
   if(skill==='bomb'){
     c.beginPath();c.moveTo(3,-5);c.quadraticCurveTo(4,-12,8,-8)
     c.lineWidth=3;c.strokeStyle='#743523';c.stroke()
     c.lineWidth=1.4;c.strokeStyle='#fff383';c.stroke()
     circle(c,-1,1,8.6,stops(c.createLinearGradient(-3,-7,2,10),'#785685','#2a153f','#0c0b23'),'#fff4b5',1.2)
     c.beginPath();c.moveTo(1,-6);c.lineTo(-5,2);c.lineTo(-1,2);c.lineTo(-3,7);c.lineTo(4,0);c.lineTo(0,0)
     c.fillStyle='#ffd531';c.fill()
     star(c,8,-8,4.9,6,.42);c.fillStyle='#fff8a1';c.fill()
   }else if(skill==='ice'){
     c.beginPath()
     for(let j=0;j<6;j++){
       c.rotate(Math.PI/3);c.moveTo(0,0);c.lineTo(0,-10)
       c.moveTo(-2.5,-8);c.lineTo(0,-5);c.lineTo(2.5,-8)
     }
     c.strokeStyle='#0052a0';c.lineWidth=4.4;c.stroke()
     c.strokeStyle='#edffff';c.lineWidth=2.3;c.stroke()
   }else{
     c.beginPath();c.arc(0,4,7.3,Math.PI,TAU);c.strokeStyle='#301454';c.lineWidth=10;c.stroke()
     for(let k=0;k<3;k++){
       c.beginPath();c.arc(0,4,10-k*2.8,Math.PI,TAU)
       c.strokeStyle=['#ff5275','#ffed58','#3effea'][k];c.lineWidth=2.7;c.stroke()
     }
     for(const k of [-1,1])circle(c,k*7.5,5,3,'#fff')
   }
   c.restore()
 }
 function tideMark(c,g,t,reduce){
   const {target,left,duration}=g.tide,p=g.path.pos(target.s)
   const angle=TAU*left/duration-Math.PI/2
   const color=left<=2?'#ff6336':'#ffd43d'
   c.save();c.translate(p.x,p.y);c.lineCap='round'
   const r=20+(reduce?0:Math.sin(t*9)*.85)
   circle(c,0,0,r,null,'#331449e6',5.8)
   c.beginPath();c.arc(0,0,r,-Math.PI/2,angle)
   c.strokeStyle=color;c.lineWidth=4;c.stroke()
   star(c,Math.cos(angle)*r,Math.sin(angle)*r,5,4,.41);c.fillStyle='#fffee4';c.fill()
   c.rotate(reduce?0:t*1.7)
   for(let i=0;i<4;i++){
     c.rotate(Math.PI/2);c.beginPath();c.moveTo(-4,-r-6);c.lineTo(4,-r-6);c.lineTo(0,-r-1);c.closePath()
     c.fillStyle=color;c.fill();c.strokeStyle='#522542';c.lineWidth=1;c.stroke()
   }
   c.restore()
 }
 // Cache both offset rails once per path. Only the visible length and
 // dash phase change during successive rewinds.
 function rails(path){
   const sides=[[],[]]
   for(let s=0;s<path.len;s+=7){
     const p=path.pos(s),q=path.pos(s+3)
     const a=Math.atan2(q.y-p.y,q.x-p.x),x=18*Math.sin(a),y=18*Math.cos(a)
     sides[0].push({x:p.x+x,y:p.y-y});sides[1].push({x:p.x-x,y:p.y+y})
   }
   return sides
 }
 function drawWake(c,g,t,reduce,edges,light){
   const back=g.pull>0
   if(!back&&!g.rush)return
   const dir=back?-1:1
   const col=back?'#4ffff2':'#ff7644'
   c.save();c.lineCap='round';c.lineJoin='round'
   const end=Math.min(g.path.len,g.head.s+40)
   for(const side of edges){
     c.beginPath()
     for(let i=0;i*7<end;i++)c.lineTo(side[i].x,side[i].y)
     if(!light){c.strokeStyle=col+'75';c.lineWidth=7;c.stroke()}
     c.strokeStyle=col;c.lineWidth=2.6;c.setLineDash([11,19])
     c.lineDashOffset=reduce?0:-dir*t*160;c.stroke();c.setLineDash([])
   }
   c.restore()
 }
 function makeTrack(path,canvas,scale){
   canvas.width=W*scale;canvas.height=H*scale
   const ctx=canvas.getContext('2d');ctx.scale(scale,scale)
   const {lut,pos,len}=path
   ctx.lineCap=ctx.lineJoin='round'
   ctx.beginPath()
   for(let j=0;j<=len;j+=3)ctx.lineTo(lut[j].x,lut[j].y)
   function line(w,k){ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke()}
   ctx.shadowColor='#001633';ctx.shadowBlur=6.3*scale;ctx.shadowOffsetY=3.3*scale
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
   const hue=palettes[s.c][0]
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
   const hue=palettes[s.c][0]
   if(!reduce&&t<.13)wake(c,s.x,s.y,s,t/.13)
   c.save();c.translate(s.x,s.y);c.rotate(s.angle)
   if(t<.097){
     const k=t/.097
     c.globalAlpha=1-k*k
     c.save();c.scale(1-.9*k,1+.22*Math.sin(k*Math.PI)-.9*k*k)
     c.rotate(-s.angle)
     bun(c,s.c,0,0,32,'oh')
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
 // The pilot is drawn in the original portrait's 480-unit coordinate space.
 // The glasses, ears and headphones stay fixed as the lids and hair move.
 function eyelid(c,x,amount,smile){
   if(amount<.01)return
   c.save()
   c.translate(x,0);if(x>240)c.scale(-1,1)
   c.globalAlpha*=Math.min(1,amount*2)
   c.lineCap='round'
   const skin=stops(c.createLinearGradient(0,216,0,255),'#ffb18e','#ffab90','#ffbaa0','#ffd5b5')
   c.beginPath();c.moveTo(-44,254);c.quadraticCurveTo(-45,213,0,218)
   c.quadraticCurveTo(42,213,40,258);c.quadraticCurveTo(0,249,-44,254)
   c.fillStyle=skin;c.fill()
   c.beginPath();c.moveTo(-34,247)
   c.quadraticCurveTo(0,smile?220:246+15*amount,32,249)
   c.strokeStyle='#92403850';c.lineWidth=12;c.stroke()
   c.strokeStyle='#331824';c.lineWidth=8;c.stroke()
   c.beginPath();c.moveTo(-27,smile?243:249);c.lineTo(-38,241)
   c.strokeStyle='#491e24';c.lineWidth=5;c.stroke()
   c.restore()
 }
 function mouth(c,mood){
   const cheerful=mood==='cheer'||mood==='happy'
   const gasp=mood==='gasp'
   if(!cheerful&&!gasp&&mood!=='pout'&&mood!=='cry')return
   const cover=c.createRadialGradient(249,339,9,249,339,27)
   cover.addColorStop(0,'#ffa689');cover.addColorStop(.52,'#ffa88b');cover.addColorStop(1,'#ffa48400')
   circle(c,249,339,27,cover)
   c.save();c.translate(249,337);c.lineCap='round';c.lineJoin='round'
   if(cheerful){
     if(mood==='happy'){
       c.beginPath();c.moveTo(-17,-4);c.quadraticCurveTo(0,18,17,-4)
       c.lineWidth=6;c.strokeStyle='#752934';c.stroke()
     }else{
       c.beginPath();c.moveTo(-19,-6);c.quadraticCurveTo(0,-1,19,-6)
       c.bezierCurveTo(14,19,-14,19,-19,-6)
       c.fillStyle='#6c1e2a';c.fill();c.lineWidth=4;c.strokeStyle='#84232a';c.stroke()
       c.beginPath();c.moveTo(-15,-5);c.quadraticCurveTo(0,-1,15,-5)
       c.quadraticCurveTo(0,6,-15,-5);c.fillStyle='#fff4e2';c.fill()
       c.beginPath();c.ellipse(0,8,8,3.5,0,0,TAU);c.fillStyle='#fc7980';c.fill()
     }
   }else if(gasp){
     c.beginPath();c.ellipse(0,0,10,13,0,0,TAU);c.fillStyle='#6a2631';c.fill()
     circle(c,0,6,4,'#ff7c79')
   }else{
     c.beginPath();c.moveTo(-15,5);c.quadraticCurveTo(0,-11,15,5)
     c.lineWidth=6;c.strokeStyle='#772832';c.stroke()
   }
   c.restore()
 }
 function drawPilot(c,stage,dx){
   if(!hero.naturalWidth)return
   const {reduce,time:t,kick,pilotMood:mood}=stage
   const cheer=mood==='cheer',up=cheer||mood==='happy'
   const low=mood==='pout'||mood==='cry',nervous=low||mood==='gasp'
   const age=t-stage.shotAt
   const wiggle=reduce?0:Math.exp(-age*7)*Math.sin(age*27)
   const bob=reduce?0:Math.sin(t*2.8)
   c.save();c.translate(-55,-54);c.scale(110/480,108/480)
   // Pivot the crown under the hairline and let loose locks spring back later.
   c.drawImage(hero,0,81,480,399,0,81,480,399)
   c.save();c.translate(241,93);c.rotate(.007*bob+.048*wiggle*(dx<0?-1:1))
   c.translate(-241,-93-2*bob-12*wiggle)
   c.drawImage(hero,0,0,480,101,0,0,480,101)
   c.restore()
   const flick=reduce?0:4*bob+22*Math.sin(age*26-.6)*Math.exp(-age*6)
   for(const [x,y,dir] of [[188,64,-1],[250,51,1],[309,70,1]]){
     c.save();c.translate(x,y);c.scale(dir,1)
     c.beginPath();c.moveTo(-13,4);c.bezierCurveTo(14,-9,5+flick,-34,28+flick,-48)
     c.bezierCurveTo(13+flick,-21,25,0,-6,11)
     c.fillStyle=stops(c.createLinearGradient(-4,-8,17,1),'#322025','#5e433a','#170f17');c.fill()
     c.beginPath();c.moveTo(-7,3);c.quadraticCurveTo(8,-2,14+flick*.7,-32)
     c.strokeStyle='#cf96617a';c.lineWidth=2;c.stroke()
     c.restore()
   }
   const blink=reduce?0:Math.sin(Math.PI*clamp(((t+1.74)%4.15)/.175,0,1))
   const wink=reduce?0:Math.sin(Math.PI*clamp(age/.178,0,1))**.55
   const side=stage.game.fired%2?0:1
   for(const [i,x] of [181,313].entries()){
     const squeeze=up&&kick<.2&&(cheer||i===side&&age<.51)
     const lid=Math.max(blink,i===side?wink:0,squeeze||mood==='cry'?1:0)
     eyelid(c,x,lid,up||wink>.12)
     if(up||low){
       const pink=c.createRadialGradient(x,271,0,x,271,32)
       pink.addColorStop(0,up?'#ff4d6799':'#ff6b7366');pink.addColorStop(1,'#ff475c00')
       circle(c,x,271,32,pink)
     }
   }
   if(kick<.28||nervous)mouth(c,mood)
   if(nervous){
     const tear=mood==='cry'
     for(const x of tear?[162,331]:[385]){
       c.save();c.translate(x,(tear?260:160)+(reduce?0:(tear?19:6)*(1+Math.sin(t*6+x))))
       c.beginPath();c.moveTo(0,-19);c.bezierCurveTo(0,-15,-22,8,-7,15)
       c.bezierCurveTo(9,23,18,8,0,-19)
       c.fillStyle=stops(c.createLinearGradient(0,-18,0,17),'#c9ffff','#4fcfff','#1698f4')
       c.fill();c.lineWidth=3;c.strokeStyle='#105390';c.stroke();circle(c,-4,5,4,'#fff')
       c.restore()
     }
   }else if(cheer){
     for(const dir of [-1,1]){
       star(c,245+dir*176,185,17+bob*3,4,.34)
       c.fillStyle='#fff35c';c.fill();c.strokeStyle='#ffaf24';c.lineWidth=3;c.stroke()
     }
   }
   c.restore()
 }
 function preview(c,id){
   c.clearRect(0,0,108,108)
   bun(c,id,54,54,102)
 }
 class Stage{
   constructor(el,g,track=null,mobile=false){
     this.c=el.getContext('2d')
     this.mobile=mobile;this.light=false;this.track=track
     this.board=makeTrack(g.path,track||document.createElement('canvas'),mobile?2:3)
     if(track)track.style.transform=''
     this.edges=rails(g.path);this.game=g
     this.awards=[];this.flares=[];this.sparks=[];this.words=[];this.rings=[];this.shake=0;this.punch=0;this.time=0
     this.pops=[];this.motion=new WeakMap();this.lossAge=null
     this.pilotMood='smile';this.shotAt=-15;this.swapAt=-15
     this.aiming=false;this.reduce=false;this.beat=0;this.swirl=0;this.splashes=[];this.landing=null;this.kick=0;this.kickAngle=g.angle
   }
   swapped(){this.swapAt=this.time}
   launch(s){this.shotAt=this.time;this.kick=1;this.kickAngle=s.angle}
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
   activate(effects){
     for(const v of effects)this.flares.push({...v,time:0})
   }
   drawFlares(c,dt){
     for(const f of this.flares){
       f.time+=dt
       const u=clamp(f.time/.56,0,1)
       const color=f.skill==='ice'?'#9bffff':f.skill==='bomb'?'#ffb331':'#ff85ed'
       c.save();c.translate(f.x,f.y);c.globalAlpha=(1-u)**1.4
       const r=this.reduce?25:16+82*(1-(1-u)**3)
       if(f.skill==='rainbow'){
         for(let i=0;i<5;i++)circle(c,0,0,r-i*3,null,palettes[i][0],3.2)
       }else{
         circle(c,0,0,r,color+'3a',color,3)
         circle(c,0,0,r*.82,null,'#fffeeb',1.7)
       }
       if(!this.reduce)for(let j=0;j<12;j++){
         c.rotate(TAU/12);star(c,r,0,7*(1-u)+2,4,.24)
         c.fillStyle=j%2?'#fff':color;c.fill()
       }
       c.restore()
     }
     this.flares=this.flares.filter(f=>f.time<.56)
   }
   drawAwards(c,dt){
     if(!this.awards.length)return
     this.awards=this.awards.filter(f=>{
       if(this.reduce||!this.game.chain.includes(f.ball)||f.ball.s<0)return false
       f.age+=dt
       if(f.age>=.82)return false
       const p=this.game.path.pos(f.ball.s),u=Math.min(1,f.age/.32)
       c.save()
       if(u<1){
         // A short curved trail follows the winning pearl as the chain rolls back.
         const mx=(f.from.x+p.x)*.5,my=(f.from.y+p.y)*.5-56*f.bend
         for(let i=7;i>=0;i--){
           const t=u-i*.028
           if(t<0)continue
           const k=1-t,x=k*k*f.from.x+2*t*k*mx+t*t*p.x,y=k*k*f.from.y+2*t*k*my+t*t*p.y
           c.globalAlpha=1-i/8
           if(i)circle(c,x,y,4-i*.4,'#ffe064')
           else{star(c,x,y,9,4,.34);c.fillStyle='#fff6bb';c.fill()}
         }
       }
       const a=clamp((f.age-.28)/.54,0,1)
       c.translate(p.x,p.y)
       c.globalAlpha=(1-a)*.94
       circle(c,0,0,18+11*a,null,'#ffed8b',2.8-2*a)
       c.rotate(f.bend*a*1.2)
       for(let j=0;j<5;j++){
         c.rotate(TAU/5)
         star(c,20+17*a,0,3+Math.sin(a*Math.PI)*4,4,.32)
         c.fillStyle=j%2?'#fff9c7':'#ffcb25';c.fill()
       }
       c.restore()
       return true
     })
   }
   burst({points,awarded=[],gain,depth,triggered,combo,recoil,critical}){
     const n=points.length
     const mid=points[n>>1]
     if(!this.reduce)awarded.forEach((ball,i)=>this.awards.push({ball,from:mid,bend:i%2?1:-1,age:0}))
     const strong=critical||depth>1||triggered||combo>3
     const cap=this.light?72:this.mobile?136:300
     const amount=this.reduce?3:Math.min(this.light?8:17,Math.max(2,Math.floor(cap*.7/n)))
     this.shake=this.reduce?0:strong?6:2.3;this.punch=.23
     for(let {x,y,c} of points){
       if(!this.reduce)this.pops.push({x,y,c,age:0})
       this.rings.push({x,y,c,d:this.reduce?0:-.27})
       for(let j=0;j<amount;j++){
         const a=Math.random()*TAU,s=45+Math.random()*186
         this.sparks.push({x,y,c,delay:this.reduce?0:.105,dx:s*Math.cos(a),dy:s*Math.sin(a),life:.34+.43*Math.random(),size:Math.random()*4+2,shape:j%4})
       }
     }
     if(critical&&!this.reduce)for(let j=0;j<18;j++){
       const a=j*TAU/18,s=j%2?250:165
       this.sparks.push({x:mid.x,y:mid.y,c:2,dx:s*Math.cos(a),dy:s*Math.sin(a),life:.52,size:j%2?5:7,shape:j%2?0:2})
     }
     // Prefer the freshest spray when several groups burst at once.
     if(this.sparks.length>cap)this.sparks.splice(0,this.sparks.length-cap)
     const chain=combo>1?combo+' 连击':''
     const back=recoil>=.99?'退 '+Math.floor(recoil+.01)+' 格':''
     this.words.push({str:'+'+gain,critical,sub:[chain,back].filter(Boolean).join('  «  '),
       x:clamp(mid.x,88,W-88),y:clamp(mid.y,critical?102:74,H-30),time:this.reduce?0:-.15,strong})
   }
   drawBun(c,b,t,dt){
     const {path,frozen}=this.game,p=path.pos(b.s)
     const landing=this.landing
     let size=1,stretch=1,angle=0,face='smile'
     if(!this.reduce){
       // Tie the wobble to distance so it stops under ice and reverses on a combo.
       let prev=this.motion.get(b)
       if(!prev){prev={s:b.s,speed:0};this.motion.set(b,prev)}
       if(dt){
         const speed=clamp((b.s-prev.s)/dt,-320,320)
         prev.speed+=(speed-prev.speed)*Math.min(1,dt*18)
         prev.s=b.s
       }
       const v=prev.speed,k=Math.min(1,Math.abs(v)/45)
       const q=path.pos(b.s+6),r=path.pos(b.s-6)
       const slope=(q.y-r.y)/12
       const spring=Math.sin(b.s*.082+b.id*2.17)
       angle=k*(.075*spring+.15*slope*Math.sign(v))
       stretch+=k*.056*spring
       if(this.game.status==='ready')stretch+=.019*Math.sin(t*3.8+b.id*.9)
       p.y-=k*(.8-.8*spring)
       if(!frozen&&(t+b.id*1.39)%4.6<.11)face='blink'
       if(v<-100)face='oh'
       if(landing?.id===b.id){
         const u=clamp(landing.age/.13,0,1),weight=(1-u)**3
         p.x+=(landing.fromX-p.x)*weight;p.y+=(landing.fromY-p.y)*weight
         stretch+=.24*Math.sin(landing.age*36)*Math.exp(-landing.age*9)
         if(landing.age<.09)face='squeeze'
         if(u<1)circle(c,p.x,p.y,16+u*10,null,'rgba(205,255,255,'+(1-u)*.82+')',2)
       }
       if(b.s<D)size+=.13*Math.sin(Math.PI*b.s/D)
     }
     bun(c,b.c,p.x,p.y,D*size*clamp((b.s+15)/24,.32,1),face,stretch,angle)
     if(b.skill&&b.s>=0)skillMark(c,b.skill,p.x,p.y,t,this.reduce)
     if(frozen>0)circle(c,p.x,p.y,15,'#8cffff35','#b1ffff',1.6)
   }
   drawPops(c,dt){
     for(const p of this.pops){
       const u=clamp(p.age/.19,0,1)
       const swell=Math.sin(Math.PI*clamp(u/.64,0,1))
       const vanish=clamp((u-.52)/.48,0,1)
       c.save();c.globalAlpha=1-vanish**2
       bun(c,p.c,p.x,p.y-6*u,D*(1+.27*swell)*(1-vanish**2),'squeeze',
         1+.24*Math.sin(TAU*u)*(1-u),.12*swell)
       c.restore()
       p.age+=dt
     }
     this.pops=this.pops.filter(p=>p.age<.19)
   }
   // The simulation has ended. Only the renderer moves the visible pieces.
   sink(){
     this.lossAge=0
     this.sinking=this.game.chain.filter(b=>b.s>=0)
     const span=Math.max(0,this.game.path.len-this.sinking[0].s)
     this.sinkTime=this.reduce?.12:.52+Math.min(.84,span/1700)
     this.lossTime=this.sinkTime+(this.reduce?.16:.42)
     this.shake=this.reduce?0:5
     this.words=[];this.awards=[];this.flares=[]
   }
   drawSink(c){
     const path=this.game.path,exit=path.pos(path.len)
     const t=this.lossAge,a=clamp(t/this.sinkTime,0,1)
     const end=clamp((t-this.sinkTime)/(this.lossTime-this.sinkTime),0,1)
     if(this.reduce){
       c.save();c.globalAlpha=1-t/this.lossTime
       for(const b of this.sinking){
         const p=path.pos(b.s);bun(c,b.c,p.x,p.y,D,'oh')
       }
       c.restore();return
     }
     const force=Math.sin(a*Math.PI)**.65
     c.save();c.translate(exit.x,exit.y)
     circle(c,0,0,92,stops(c.createRadialGradient(0,0,12,0,0,92),'#ff563ee0','#ed4e7275','#ff666600'))
     c.scale(1+force*.26,1+force*.26)
     portal(c,{x:0,y:0},true,this.swirl+5*t,a<1)
     c.lineCap='round'
     for(let j=0;j<3;j++){
       const dir=TAU*j/3+9*t
       c.beginPath();c.arc(0,0,30+force*8,dir,dir+1.25)
       c.lineWidth=2+2*force;c.strokeStyle=j===1?'#ff8594':'#fff1aa';c.stroke()
     }
     c.restore()
     // Accelerate down the existing path, then funnel the last few pixels in a spiral.
     const span=path.len-this.sinking[0].s
     const advance=(span+32)*a**1.65
     for(const b of this.sinking){
       const distance=Math.max(0,path.len-b.s)-advance
       if(distance<=-32)continue
       const pos=path.pos(path.len-Math.max(0,distance))
       const k=clamp((28-distance)/60,0,1)
       const spin=k*TAU+2*t,orbit=Math.sin(k*Math.PI)*9
       bun(c,b.c,pos.x+orbit*Math.cos(spin),pos.y+orbit*Math.sin(spin),D*(1-k*k),
         'oh',1+.1*Math.sin(b.s+t*12),k*TAU+.12*Math.sin(b.s+t*8))
     }
     c.save();c.translate(exit.x,exit.y)
     if(end>0){
       c.globalAlpha=1-end
       circle(c,0,0,22+end*61,null,'#ffdeaa',5-4*end)
       circle(c,0,0,14+end*45,null,'#bdfaff',2.3)
     }
     for(let i=0;i<24;i++){
       const v=(i*.316+1.55*t)%1,r=25+v*v*57+end*37
       const dir=TAU*i/24+t*6-v*2
       c.globalAlpha=(1-v**2)*(1-end)*Math.min(1,t*6)
       bead(c,Math.cos(dir)*r,Math.sin(dir)*r-end*26,1.5+i%4,'#f8ffff')
     }
     c.restore()
   }
   draw(dt){
     const c=this.c,g=this.game,{center:o,path}=g, {x,y}=o
     const t=this.time+=dt
     const sinking=this.lossAge!==null
     if(sinking)this.lossAge=Math.min(this.lossTime,this.lossAge+dt)
     const sway=this.reduce?0:Math.sin(t*3)*2.1
     c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0)
     c.clearRect(0,0,W,H)
     c.save()
     this.shake=Math.max(0,this.shake-dt*23);this.punch=Math.max(0,this.punch-dt)
     if(this.shake){
       const sx=this.shake*(2*Math.random()-1),sy=this.shake*(2*Math.random()-1)
       c.translate(sx,sy)
       if(this.track)this.track.style.transform='translate('+sx*100/W+'%,'+sy*100/H+'%)'
     }else if(this.track?.style.transform)this.track.style.transform=''
     if(!this.track)c.drawImage(this.board,0,0,W,H)
     portal(c,path.pos(0),false,t,false)
     const heat=g.pressure
     this.beat=Math.max(0,this.beat-dt*3.7)
     const pulse=this.reduce?0:this.beat*this.beat
     this.swirl+=dt*(this.reduce?1:1+heat*2.95)
     drawDanger(c,path,heat,pulse)
     if(!sinking||this.reduce)portal(c,path.pos(path.len),true,this.swirl,heat>.38)
     if(!this.reduce)for(let i=0;i<(this.light?8:22);i++){
       const px=12+(i*71)%398+Math.sin(t+i)*7,py=H-((t*12+i*131)%H)
       if(i%5===1){
         circle(c,px,py,3+i%4,'#5efbff12','#adfbff57',.9);circle(c,px-1,py-2,1,'#ffffffaf')
       }else circle(c,px,py,.85+i%3*.33,'#8affff95')
     }
     const {angle:a}=g,dx=Math.cos(a),dy=Math.sin(a)
     if(sinking)this.drawSink(c)
     else{
       if(g.head)drawWake(c,g,t,this.reduce,this.edges,this.light)
       for(const b of g.chain)if(b.s>=-1)this.drawBun(c,b,t,dt)
       if(heat&&g.head){
         const p=path.pos(g.head.s)
         circle(c,p.x,p.y,17.5+pulse*3,null,heat>.52?'#ff643c':'#ffcb36',2.4)
       }
       this.drawAwards(c,dt)
       if(g.tide)tideMark(c,g,t,this.reduce)
       if(g.surge>0&&g.head){
         const tip=path.pos(g.head.s)
         circle(c,tip.x,tip.y,19,null,'#ff8446',3)
       }
     }
     this.drawPops(c,dt)
     c.save();c.translate(x,y)
     let aura=stops(c.createRadialGradient(0,0,20,0,0,93),'#51fff790','#00edff4a','#05cfff00')
     circle(c,0,0,93,aura)
     circle(c,0,0,56,'#0524438c','#65f6ff85',1.5)
     c.save();c.lineCap='round'
     c.rotate(t*.34);c.setLineDash([1,9])
     circle(c,0,0,59,null,'#aafffcbc',1.8)
     c.restore()
     const u=clamp(1-this.kick,0,1), recoil=this.reduce?0:Math.sin(u*Math.PI*1.65)*this.kick*this.kick*15
     c.save();c.translate(-Math.cos(this.kickAngle)*recoil,sway-Math.sin(this.kickAngle)*recoil)
     const bounce=this.reduce?0:Math.sin(this.punch/.23*Math.PI)*.11
     c.scale(1+bounce,1-bounce*.5)
     c.rotate(dx*.19+(this.reduce?0:Math.sin(t*2)*.025))
     if(sinking&&!this.reduce){const k=Math.min(1,this.lossAge*2.8);c.translate(0,9*k);c.rotate(-.26*k)}
     drawPilot(c,this,dx)
     c.restore()
     c.save();c.rotate(a);c.translate(-recoil*.74,0)
     // Only a short sight on the muzzle. No prediction, snap or aim assist.
     if(g.active&&!g.wait){
       c.beginPath();c.moveTo(84,-9);c.lineTo(98,0);c.lineTo(84,9);c.lineTo(87,0);c.closePath()
       c.fillStyle='#ffdc51';c.fill();c.strokeStyle='#fff9dd';c.lineWidth=1.6;c.stroke()
     }
     // Brass muzzle with a lit rim.
     circle(c,62,0,22,'#042044')
     circle(c,62,0,20.5,stops(c.createLinearGradient(43,0,82,0),'#ff9c27','#fff3b8','#ffb42e'))
     circle(c,62,0,17.8,'#092544')
     c.restore()
     const reload=this.reduce?1:clamp((u-.14)*1.8,0,1)
     const exchange=this.reduce?0:Math.sin(Math.PI*clamp((t-this.swapAt)/.21,0,1))
     const scale=1-(1-reload)**3+.11*Math.sin(Math.PI*reload)+exchange*.12
     const dist=62-recoil*.74-8*(1-reload)
     if(exchange>.01)circle(c,dist*dx,dist*dy,22+exchange*3,null,'#a6fff7',exchange*3)
     if(scale>0){
       bun(c,g.ammo,dist*dx,dist*dy,34*scale,sinking?'oh':!this.reduce&&t%3.8>3.65?'blink':'smile',1+.14*Math.sin(reload*Math.PI))
     }
     if(!this.reduce&&u<.69){
       c.save();c.rotate(this.kickAngle);c.globalAlpha=1-u/.69
       c.beginPath();c.ellipse(68+22*u,0,5+10*u,15+23*u,0,0,TAU)
       c.strokeStyle='#b3ffff';c.lineWidth=2;c.stroke();c.restore()
     }
     const under=Math.sin(a)>.69?-1:1
     c.save();c.translate(0,under*57)
     circle(c,0,0,16,'#063660','#92f7ff',1.6);bun(c,g.next,0,0,25-3*exchange,sinking?'oh':'smile')
     c.strokeStyle='#d9ffff';c.lineWidth=2.5;c.lineCap='round'
     c.beginPath();c.arc(0,0,20,-.7,.64);c.stroke()
     c.beginPath();c.moveTo(21,11);c.lineTo(15,13);c.lineTo(15,7);c.stroke();c.restore()
     if(g.frozen>0&&!sinking)label(c,g.frozen.toFixed(1)+' s',0,4,23,'#aeffff')
     c.restore()
     if(g.shot&&!sinking){
       const s=g.shot,ux=Math.cos(s.angle),uy=Math.sin(s.angle)
       const px=x+s.d*ux,py=y+s.d*uy
       if(!this.reduce)wake(c,px,py,s,0)
       c.save();c.translate(px,py);c.rotate(s.angle)
       if(!this.reduce){
         // Squish against the muzzle, stretch along the shot, then rebound.
         const flight=clamp((s.d-54)/140,0,1)
         const stretch=1.03+.32*Math.sin(flight*7.9-1.68)*(1-flight)
         c.scale(stretch,1/stretch)
       }
       c.rotate(-s.angle)
       bun(c,s.c,0,0,33,this.reduce?'smile':s.d<105?'squeeze':'oh')
       c.restore()
     }
     this.kick=Math.max(0,this.kick-dt/.18)
     for(const s of this.splashes){splash(c,s,this.reduce);s.age+=dt}
     this.splashes=this.splashes.filter(s=>s.age<.45)
     if(this.landing&&(this.landing.age+=dt)>.37)this.landing=null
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
     this.drawFlares(c,dt)
     for(const p of this.rings){
       p.d+=dt*3.5
       if(p.d<0)continue
       c.globalAlpha=clamp(1-p.d,0,1)
       circle(c,p.x,p.y,14+p.d*26,null,palettes[p.c][1],3*(1.1-p.d))
     }
     this.rings=this.rings.filter(p=>p.d<1)
     for(const v of this.sparks){
       if(v.delay>0){v.delay-=dt;continue}
       v.life-=dt;v.x+=dt*v.dx;v.y+=dt*v.dy;v.dy+=dt*270;v.dx*=1-dt*2
       c.globalAlpha=clamp(v.life*3,0,1)
       const fill=palettes[v.c][v.shape===2?1:0]
       if(v.shape===0){star(c,v.x,v.y,v.size*1.6,4,.34);c.fillStyle='#fffadb';c.fill()}
       else if(v.shape===1){
         c.save();c.translate(v.x,v.y);c.rotate(v.life*9)
         c.fillStyle=fill;c.fillRect(-v.size,-v.size*.48,v.size*2,v.size*.96)
         c.fillStyle='#fffc';c.fillRect(-v.size*.8,-v.size*.35,v.size,.32*v.size)
         c.restore()
       }
       else circle(c,v.x,v.y,v.size,fill)
     }
     this.sparks=this.sparks.filter(v=>v.life>0)
     for(const v of this.words){
       v.time+=dt
       if(v.time<0)continue
       c.globalAlpha=clamp(3-3*v.time,0,1)
       const py=v.y-v.time*44
       const scale=this.reduce?1:1+.24*Math.sin(Math.min(1,v.time*4)*Math.PI)
       if(v.critical){
         c.save();c.translate(v.x,py-32);c.rotate(-.10)
         label(c,'暴击 ×2',0,0,23*scale,'#ffcc32');c.restore()
       }
       label(c,v.str,v.x,py,(v.critical?32:v.strong?29:24)*scale,v.critical?'#fff8cb':'#fff6ae')
       if(v.sub)label(c,v.sub,v.x,py+26,17,'#fff')
     }
     this.words=this.words.filter(v=>v.time<1)
     c.restore()
   }
 }
 return {Stage,preview}
})()
