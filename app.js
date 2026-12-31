'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const {W,H,TOTAL,Game,seas}=Coral
const nativeApp=location.hostname==='appassets.androidplatform.net'
const gameVersion='1.7.0'
const webVersion='1.7.0'
const appleTouch=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
const installed=navigator.standalone||matchMedia('(display-mode: standalone)').matches
const mobileDevice=nativeApp||appleTouch||/Android|Mobile/i.test(navigator.userAgent)
const wideScreen=matchMedia('(min-width:840px) and (min-height:500px) and (min-aspect-ratio:11/10)')
let desktop=!mobileDevice&&(matchMedia('(pointer:fine)').matches||!navigator.maxTouchPoints)
document.documentElement.classList.toggle('desktop',desktop)
const webTools=$('#webTools')
const webURL=$('link[rel="canonical"]').href
const repo='https://github.com/Devilzhu1985/coral-pop'
const apk=repo+'/releases/latest/download/Coral-Pop.apk'
if(!nativeApp&&!installed){
 document.documentElement.classList.add('web')
 webTools.hidden=false
 $('#getAndroid').href=apk
 $(appleTouch?'#getIOS':'#getAndroid').hidden=false
}
if(!CSS.supports('height: 100dvh')){
 const fit=()=>document.documentElement.style.setProperty('--viewport',window.innerHeight+'px')
 window.addEventListener('resize',fit)
 fit()
}
const key='coralpop-save-1'
const settings={mode:'normal',level:1,open:1,stars:{},high:{},endless:0,music:true,fx:true,buzz:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
try{Object.assign(settings,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(settings))}catch{}}
const board=$('#board'),panel=$('#panel'),overlay=$('#overlay')
// Keep the UI and track crisp. Only the moving layer changes resolution.
const touchRendering=mobileDevice||!desktop
let lighter=false,frameWindow=0,sampledFrames=0
function fitCanvas(){
 const cap=touchRendering?(lighter?1.5:2):3
 const scale=Math.min(cap,Math.max(1.4,window.devicePixelRatio*board.clientWidth/W))
 const width=Math.round(W*scale),height=Math.round(H*scale)
 if(board.width!==width||board.height!==height){
   board.width=width;board.height=height
   if(stage)stage.draw(0)
 }
}
// A sustained frame rate below 45 fps warrants less fill work for this
// session. Ignore pauses and isolated stalls. Never throttle input or physics.
function watchFrames(dt){
 if(!touchRendering||lighter||game.status!=='play'||stage.time<.6||dt<=0||dt>.1)return
 sampledFrames++;frameWindow+=dt
 if(frameWindow<1.5)return
 if(sampledFrames<45*frameWindow){
   lighter=true;stage.light=true
   fitCanvas()
 }
 frameWindow=0;sampledFrames=0
}
const music=new Audio(),track='./assets/lagoon.mp3'
music.loop=true;music.volume=.2
// A WebKit media request can bypass the service worker. Read the cached
// track as a blob so it still plays after the phone loses its connection.
if(appleTouch&&navigator.serviceWorker?.controller){
 fetch(track).then(r=>{
   if(!r.ok)throw Error('Audio unavailable')
   return r.blob()
 }).then(blob=>{music.src=URL.createObjectURL(blob);setAudio()})
   .catch(()=>{music.src=track;setAudio()})
}else music.src=track
let ac,fxBus,musicBus,fxBuffer,unlocked=false,lastWarning=-10
// Decode once, before the first tap, so even a quick first shot has its transient.
const fxReady=fetch('./assets/sfx.wav').then(r=>r.arrayBuffer()).then(async bytes=>{
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
 fxBuffer=await new Offline(1,1,48000).decodeAudioData(bytes)
}).catch(()=>{}) // Pitch envelopes still work in browsers without offline decoding.
let victoryBuffer,victorySource,victoryFrame=0
fetch('./assets/victory.mp3').then(r=>r.arrayBuffer()).then(async bytes=>{
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
 victoryBuffer=await new Offline(1,1,48000).decodeAudioData(bytes)
}).catch(()=>{})
function endCelebration(){
 cancelAnimationFrame(victoryFrame)
 if(victorySource){victorySource.stop();victorySource=null}
 const score=$('.points strong')
 if(score)score.textContent=(game.score+endlessBase).toLocaleString('en-US')
}
const samples={pop:[.023,.27],splash:[.334,.78],glass:[1.12,.25],tinkle:[1.37,.4],ice:[1.77,.77],heartbeat:[2.54,.48]}
function sample(name,gain=1,rate=1,delay=0){
 if(!ac||!fxBuffer||!settings.fx||document.hidden)return
 const [start,length]=samples[name],src=ac.createBufferSource(),v=ac.createGain()
 src.buffer=fxBuffer;src.playbackRate.value=rate;v.gain.value=gain
 src.connect(v);v.connect(fxBus)
 src.start(ac.currentTime+delay,start,length)
}
function buttonSound(){
 sample('pop',.34,1.85)
 blip(740,1160,.095,.092)
}
function unlock(){
 if(!unlocked)unlocked=true
 try{
   if(!ac){
     ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
     fxBus=ac.createGain();fxBus.gain.value=settings.fx?1:0
     fxBus.connect(ac.destination)
     // Some iOS versions ignore volume changes on an HTML audio element.
     if(appleTouch&&music.volume===1){
       const bus=ac.createGain();bus.gain.value=.2
       ac.createMediaElementSource(music).connect(bus);bus.connect(ac.destination)
       musicBus=bus
     }
   }
   if(ac.state!=='running')ac.resume().catch(()=>{})
 }catch{}
 setAudio()
}
function setAudio(){
 if(music.src&&unlocked&&settings.music&&!document.hidden&&!modal&&game?.active){
   if(music.paused)music.play().catch(()=>{})
 }else music.pause()
}
// Short pitch envelopes create the launch, glass tap and bubble transients.
function blip(from,to,duration,volume=.1,delay=0,wave='sine'){
 if(!ac||!settings.fx||document.hidden)return
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
 o.type=wave;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g);g.connect(fxBus);o.start(t);o.stop(t+duration+.01)
}
function buzz(ms){if(settings.buzz&&navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(ms)}
let game,stage,modal='',last=0,acc=0,pressed=null,shown=0,displayTip='',mapPage=0,endlessBase=0,installEvent
let toastUntil=0,flashTimer=0
const title=s=>'<h1 id="title">'+s+'</h1>'
const btn=(action,str,cls='secondary')=>'<button class="'+cls+'" data-act="'+action+'">'+str+'</button>'
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const stars=n=>'<div class="stars" aria-label="'+n+' 星">'+[1,2,3].map(i=>'<svg class="'+(n>=i?'lit':'')+'"><use href="#star"/></svg>').join('')+'</div>'
const modeNames={calm:'舒缓',normal:'激流',storm:'风暴'}
function modes(){
 return '<div class="modes">'+Object.entries(modeNames).map(([id,label])=>btn('mode-'+id,label,id===game.mode?'picked':'')).join('')+'</div>'+
   '<div class="modeHint">切换难度会重开'+(game.infinite?'无尽挑战':'本关')+'，已解锁进度保留</div>'
}
function announce(s,seconds=1.3,reward=false){
 $('#banner').classList.toggle('comboGift',reward)
 $('#banner').textContent=s;$('#banner').classList.add('show')
 toastUntil=performance.now()+seconds*1000
}
function flash(){
 if(!settings.motion)return
 const f=$('#flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go')
 clearTimeout(flashTimer);flashTimer=setTimeout(()=>f.classList.remove('go'),260)
}
// Keep reactions on the game clock, so pausing cannot consume them.
const buddy=$('#buddy')
let reaction='',reactionEnd=0
function react(mood,seconds){
 reaction=mood;reactionEnd=stage.time+seconds
}
function updateBuddy(g){
 const current=stage.time<reactionEnd?reaction:''
 const alarm=g.pressure>.48||g.tide?.left<=2||g.rush>0
 let mood='smile'
 if(g.status==='lost')mood='cry'
 else if(g.status==='won'||g.wait>0||current==='cheer')mood='cheer'
 else if(alarm||current==='gasp')mood='gasp'
 else if(current)mood=current
 else if(stage.aiming||g.shot||g.status==='play')mood='focus'
 stage.pilotMood=mood
 if(buddy.dataset.mood!==mood)buddy.dataset.mood=mood
}
function effects(name,v){
 switch(name){
   case 'shot':
     stage.launch(v)
     sample('pop',.66,1.16+v.c*.033)
     blip(670,142,.145,.16);break
   case 'miss':
     stage.miss(v);react('pout',1.12)
     game.missAt=game.elapsed
     buzz(15+v.cost*7)
     blip(245,80,.28,.16,0,'triangle')
     sample('splash',.64,1.31);blip(420,150,.20,.12);break
   case 'swap':
     stage.swapped();drawSpare(game)
     sample('glass',.34,.93);sample('pop',.5,1.48,.06)
     blip(430,980,.15,.11);break
   case 'stick':
     stage.stick(v)
     sample('glass',.42,.70+v.c*.051);blip(510,240,.13,.13,0,'triangle');break
   case 'pop':{
     stage.burst(v)
     if(v.combo>=2||v.critical||v.triggered||v.depth>1)react('cheer',1.45)
     else react('happy',.95)
     if(v.awarded.length){
       announce(v.combo+' 连击　技能珠 +'+v.awarded.length,1.05,true)
       sample('tinkle',.56,1.08+v.awarded.length*.1,.14)
     }
     const pitch=540+Math.min(v.combo,10)*54
     const boom=v.triggered||v.depth>1||v.critical
     if(v.critical){
       sample('tinkle',.85,1.36)
       blip(375,1650,.23,.13,.048,'triangle')
     }
     if(v.recoil){
       sample('glass',.36,1+.08*Math.min(v.combo,6))
       blip(310,650+Math.min(v.combo,8)*100,.28,.10,.04,'triangle')
     }
     if(boom){flash();blip(165,39,.4,.28,0,'triangle')}
     for(let i=0;i<Math.min(7,v.points.length);i++)blip(pitch+i*53,pitch*1.83+i*83,.15,.11,i*.038)
     buzz(v.critical?[24,30,24]:boom?32:13)
     break
   }
   case 'skills':{
     stage.activate(v);flash()
     const names={ice:'冰封',bomb:'爆破',rainbow:'彩虹'}
     announce(v.length===1?names[v[0].skill]+'！':'技能连锁 ×'+v.length,1)
     v.slice(0,4).forEach(({skill},i)=>{
       if(skill==='ice')sample('ice',.68,1,i*.095)
       else if(skill==='bomb')sample('splash',.7,.68,i*.095)
       else sample('tinkle',.72,1.32,i*.095)
     })
     break
   }
   case 'tideStart':sample('glass',.56,.68);blip(860,350,.36,.12);break
   case 'tick':sample('pop',.62,.92+v.left*.12);buzz(9);break
   case 'tideFail':react('gasp',1);sample('splash',.74,.67);blip(245,45,.48,.19,0,'triangle');buzz(55);break
   case 'tideWin':react('cheer',1.25);sample('tinkle',.69,1.25);announce('光环击破 · 退潮！',1);break
   case 'wave':reactionEnd=0;sample('splash',.55,.95);announce('第 '+v.wave+' 波');break
   case 'clear':
     if(game.wave===game.spec.waves){resetStick();stage.celebrate()}
     sample('tinkle',.65,.84,.12);blip(550,1650,.37,.14);flash();break
   case 'won':
     updateBuddy(game)
     game.newRecord=game.infinite?game.score+endlessBase>settings.endless:game.score>(settings.high[game.spec.level]||0)
     game.unlocked=!game.infinite&&settings.open===game.spec.level&&settings.open<TOTAL
     if(game.infinite){
       settings.endless=Math.max(settings.endless,game.score+endlessBase)
     }else{
       const n=game.spec.level
       settings.open=Math.max(settings.open,Math.min(n+1,TOTAL))
       settings.stars[n]=Math.max(game.stars,settings.stars[n]||0)
       settings.high[n]=Math.max(game.score,settings.high[n]||0)
       settings.level=n===settings.open-1?settings.open:n
     }
     save();finish(true,true);break
   case 'lost':
     updateBuddy(game)
     if(game.infinite){settings.endless=Math.max(settings.endless,game.score+endlessBase);save()}
     resetStick();setAudio();stage.sink()
     board.classList.remove('swapTarget')
     $('#app').inert=true;webTools.inert=true
     $('#banner').classList.remove('show')
     sample('splash',.78,.68);blip(380,59,.59,.19,0,'triangle');buzz(75)
     break
 }
}
function load(n,infinite=false,round=1){
 if(!infinite){settings.level=n;save()}
 if(round===1)endlessBase=0
 resetStick()
 game=new Game(n,effects,infinite,round,settings.mode,Math.floor(Math.random()*4294967296))
 stage=new Art.Stage(board,game,$('#track'),touchRendering)
 stage.reduce=!settings.motion;stage.light=lighter
 frameWindow=0;sampledFrames=0
 reactionEnd=0;shown=0;acc=0;pressed=null;displayTip='';lastWarning=-10
 $('#level').textContent=infinite?'无尽 '+round:'第 '+n+' 关'
 $('#water').style.filter='hue-rotate('+[0,-22,19,-43,40,-9,57,-32][game.spec.chapter%8]+'deg)'
 $('#banner').classList.remove('show')
 resume();renderUI(0);stage.draw(0)
}
function pulseDanger(dt){
 const heat=game.pressure
 if(heat&&game.elapsed-lastWarning>=1.05-.61*heat){
   lastWarning=game.elapsed
   stage.beat=1
   // Reinforce the beat in the midrange for small phone speakers.
   sample('heartbeat',.43+heat*.31,1+heat*.25)
   blip(290,112,.16,.062+heat*.064,0,'triangle')
   blip(222,94,.12,.046+heat*.04,.22-.056*heat,'triangle')
   if(heat>.75)buzz(11)
 }
 if(!heat){stage.beat=0;lastWarning=-10}
 const level=heat*(.65+(settings.motion?.32*stage.beat:0))
 const shade=$('#warning')
 if(level||shade.style.opacity!=='0')shade.style.opacity=level.toFixed(2)
 const target=.2-.115*heat
 if(musicBus){
   const volume=musicBus.gain
   volume.value+=(target-volume.value)*Math.min(1,dt*6)
 }else if(Math.abs(music.volume-target)>.001)music.volume+=(target-music.volume)*Math.min(1,dt*6)
}
function put(sel,value){
 const el=$(sel)
 if(el.textContent!==value)el.textContent=value
}
let lastPortion=-1,formattedScore=-1
const formatPoints=new Intl.NumberFormat('en-US')
function readings(g){
 const s=g.spec,zone=$('#readings'),t=g.tide
 const critical=g.elapsed-g.critAt<.72&&g.active
 zone.classList.toggle('tide',!!t)
 zone.classList.toggle('urgent',!!t&&t.left<=2)
 zone.classList.toggle('hot',g.pressure>.35)
 zone.classList.toggle('charged',g.streak>=2)
 zone.classList.toggle('critical',critical)
 put('#phase',t?'光环':s.waves>1?g.wave+'/'+s.waves+' 波':modeNames[g.mode])
 put('#leftCount',t?t.left.toFixed(1)+' 秒':g.chain.length+' 颗')
 put('#distance',g.head?Math.ceil(g.remaining/Coral.D)+' 格':'安全')
 put('#combo',critical?'×2':g.streak?'×'+g.streak:s.critRate+'%')
 put('#dialText',critical?'暴击':g.streak?'连击':'暴击率')
 const portion=Math.round(g.streak?100*Math.max(0,1-(g.elapsed-g.lastScore)/4):0)
 if(portion!==lastPortion){
   $('.dial').style.setProperty('--portion',portion+'%');lastPortion=portion
 }
 const disabled=!g.active||g.wait>0
 if(fire.disabled!==disabled)fire.disabled=disabled
 if(swapButton.disabled!==disabled)swapButton.disabled=disabled
 drawSpare(g)
}
function renderUI(dt){
 const g=game, s=g.spec
 pulseDanger(dt);readings(g);updateBuddy(g)
 const delta=g.score+endlessBase-shown
 if(delta>0)shown+=Math.min(delta,Math.ceil(delta*dt*12))
 if(formattedScore!==shown){
   formattedScore=shown
   const formatted=formatPoints.format(shown)
   $('#score').textContent=formatted;$('#score').classList.toggle('long',formatted.length>=6)
 }
 const f=Math.round(100*g.progress)
 if($('#bar').getAttribute('aria-valuenow')!==String(f)){
   $('#bar').setAttribute('aria-valuenow',f);$('#fill').style.width=f+'%'
 }
 let msg=''
 const nextCombo=g.streak+2-g.streak%2
 const missed=g.missRun>0&&g.elapsed-g.missAt<1.45
 if(g.status==='lost')msg='小包子被卷走啦！'
 else if(g.wait>0)msg=g.wave===s.waves?'全部清空！':'清空！'
 else if(missed)msg=(g.missRun===1?'空射':'连续空射 ×'+g.missRun)+'　·　珠链前进 '+Math.min(3,g.missRun)+' 格'
 else if(g.status==='ready'&&desktop)msg=wideScreen.matches?'瞄准同色包子，凑齐 3 颗就能消除':'移动鼠标瞄准 · 左键发射 · 右键或空格换珠'
 else if(g.status==='ready')msg=stage.aiming?'稳住方向，右手点发射':'左手瞄准 · 右手换色或发射'
 else if(g.rush>0)msg='激流来袭！珠链前进 '+s.push+' 格'
 else if(g.tide)msg=g.frozen?'冰封 '+g.frozen.toFixed(1)+' 秒 · 先消光环珠！':'消掉光环珠退 2 格 · 超时前进 '+s.push+' 格'
 else if(g.pressure>.67)msg='快消除！马上就要掉进漩涡了'
 else if(g.frozen>0)msg='冰封中 · '+g.frozen.toFixed(1)+' 秒'
 else if(g.pressure)msg='小心漩涡！打出连击让珠链后退'
 else if(g.streak&&g.chain.length>=4)msg='再连消 '+(nextCombo-g.streak)+' 次 · '+nextCombo+' 连奖励 '+g.rewardSize(nextCombo)+' 颗技能珠'
 else if(g.current)msg='洋流加速！'
 else if(!g.earned&&g.chain.length>=4)msg='4 秒内连续消除两次，赢得技能珠'
 else if(g.fired<g.goal&&!s.calm)msg='省弹挑战 · 还可发射 '+(g.goal-g.fired)+' 次得星'
 else msg=desktop?'右键或空格交换当前珠和备用珠':'点「换色」切换到键上的备用包子'
 if(msg!==displayTip){
   displayTip=msg
   $('#tip').innerHTML=msg;$('#tip').classList.toggle('alert',g.pressure>0||g.streak>1)
   $('#tip').classList.toggle('critical',missed||g.pressure>.52||g.rush>0||g.tide?.left<=2)
 }
 if(toastUntil&&performance.now()>toastUntil){$('#banner').classList.remove('show');toastUntil=0}
}
function loop(now){
 const elapsed=(now-last)/1000
 const dt=Math.max(0,Math.min(elapsed,.065));last=Math.max(now,last)
 if(!modal&&!document.hidden){
   watchFrames(elapsed)
   acc+=dt
   while(acc>=1/120&&!modal){game.step(1/120);acc-=1/120}
   const before=stage.lossAge
   stage.draw(dt);renderUI(dt)
   if(game.status==='lost'){
     if(before<stage.sinkTime&&stage.lossAge>=stage.sinkTime){
       sample('pop',.62,.68);blip(215,65,.30,.13)
     }
     if(stage.lossAge>=stage.lossTime)finish(false)
   }
 }
 requestAnimationFrame(loop)
}
function show(type,html,prize=false){
 endCelebration()
 panel.classList.toggle('victory',prize)
 modal=type;resetStick();setAudio()
 overlay.hidden=false;panel.innerHTML=html;panel.scrollTop=0
 $('#app').inert=true;webTools.inert=true
}
function resume(){
 endCelebration()
 panel.classList.remove('victory')
 modal='';overlay.hidden=true;panel.innerHTML='';$('#app').inert=false;webTools.inert=false
 last=performance.now();acc=0;setAudio()
}
function closePanel(){if(game.active)resume();else finish(game.status==='won')}
function settingsPage(){
 if(!game.active)return
 const options=[['music','音乐'],['fx','音效'],['motion','动效']]
 if(navigator.vibrate)options.push(['buzz','震动'])
 show('pause',title('珊瑚弹珠')+'<small>'+(game.infinite?'无尽潮汐 '+game.round:'第 '+game.spec.level+' 关')+' · '+game.spec.sea+' · '+game.spec.shape+'</small>'+
   modes()+'<div class="luck">暴击率 '+game.spec.critRate+'%　·　连击单次最多送 '+game.spec.rewardCap+' 颗技能珠</div>'+(game.spec.calm?'':'<small>发数 '+game.fired+' / '+game.goal+'　·　空射 '+game.misses+'　·　超时 '+game.failed+'</small>')+
   '<div class="toggles">'+options.map(([k,s])=>btn('toggle-'+k,s+'<i></i>','toggle'+(settings[k]?' on':''))).join('')+'</div>'+
   btn('resume','继续游戏','primary')+'<div class="actions">'+btn('restart','重新开始')+btn('map','选择关卡')+'</div>'+
   btn('help','玩法说明','text')+btn('invite','扫码分享','text invite')+btn('install',nativeApp?'检查更新':'安装到手机','text')+
   '<small class="build">'+(nativeApp?'安卓版':'网页版')+' v'+(nativeApp?gameVersion:webVersion)+'</small>')
}
function help(){
 show('help',title('潜水指南')+'<div class="guide">'+
 (desktop?'<p><b>电脑操作</b>　移动鼠标瞄准，左键发射，右键或空格换珠。也可用方向键左右微调、回车发射，按 Esc 暂停。</p>':'<p><b>左右配合</b>　左手拖动摇杆瞄准，右手点「发射」，每次一颗。松开摇杆保留方向。点「换色」换上键里显示的备用包子，左手可以继续瞄准。也可以点发射手头像换色。</p>')+
 '<p><b>软糖小包子</b>　沿轨道把同色小包子凑成相邻的 3 颗或更多就能消除，最后几颗也一样。看颜色和额头的小图案来配对。</p>'+
 '<p><b>快速补珠</b>　场上珠子太少时，后续的珠子会加速入场。冰封时只在入口补珠，靠近漩涡的珠子和光环倒计时仍会停住。</p>'+
 '<p><b>暴击</b>　每次消除都可能触发，得分翻倍，珠链额外退 1 格。关卡越靠后、所选难度越高，暴击率和连击奖励上限越高。</p>'+
 '<p><b>连击退潮</b>　相邻 3 颗同色珠会消除。4 秒内继续消除，2 连击全链退 1 格，3 连击退 2 格，4 连击起每次退 3 格。缺口回弹造成的消除也算。入口处会留几颗珠子供瞄准。</p>'+
 '<p><b>连击赢技能珠</b>　每波开局全是普通珠。2 连送 1 颗、4 连送 2 颗、6 连送 3 颗，此后每增加 2 连多送 1 颗，单次最多送 '+game.spec.rewardCap+' 颗。奖励只会把场上可用的普通珠变成技能珠，断连后仍保留。</p>'+
 '<p><b>击碎才触发</b>　看包子的颜色来配对。炸弹会炸掉两边 3 格内的珠子，雪花冻结前线和光环倒计时 4 秒，彩虹清掉轨道上与它同色的珠子。技能珠被连带击碎也能触发。</p>'+
 '<p><b>抢消光环珠</b>　激流从第 5 关、风暴从第 3 关开始出现。倒计时结束前消掉带光环的彩珠，整串回退 2 格。超时会向漩涡多冲 3 格，风暴难度或海域最后一关多冲 4 格。舒缓难度没有光环珠。</p>'+
 '<p><b>空射</b>　打空会断连击，原球回到备用位。连续空射使珠链多走 1、2、3 格，每次最多 3 格，冰封时也生效。命中或换波后重新算。整关零空射加分 10%。</p>'+
 '<p><b>三星目标</b>　通关得一星，在本关发数内通关再得一星，零空射且光环无超时再得一星。舒缓难度按总分评星。难度间共享解锁进度、最高分和星级。</p></div>'+btn('pause','知道了','primary'))
}
const qrPath='./docs/play.png'
let qrFile,shareFrom=''
function shareGame(){
 shareFrom=modal
 const fromPause=shareFrom==='pause',exit=fromPause?'pause':'close'
 const picture=nativeApp?'<a class="primary" href="coralpop://share-qr">发送二维码</a>':
   '<a class="primary" id="saveQR" href="'+qrPath+'" download="Coral-Pop.png">保存二维码</a>'
 const link=nativeApp?'<a class="secondary" href="coralpop://share-link">分享链接</a>':
   navigator.share?btn('link','分享链接'):navigator.clipboard?btn('copy','复制链接'):''
 show('share',title('珊瑚弹珠')+'<p>朋友扫码就能玩</p>'+
   '<img class="webQR" src="'+qrPath+'" alt="珊瑚弹珠网页版二维码">'+
   '<small class="url">'+webURL+'</small><div class="actions shareActions">'+picture+link+'</div>'+
   btn(exit,fromPause?'返回暂停菜单':shareFrom==='result'?'返回结算':'返回游戏','text'))
 if(!nativeApp&&navigator.canShare&&navigator.share)prepareShare($('#saveQR'))
}
async function prepareShare(anchor){
 try{
   if(!qrFile){
     const response=await fetch(qrPath)
     if(!response.ok)return
     qrFile=new File([await response.blob()],'Coral-Pop.png',{type:'image/png'})
   }
   if(!navigator.canShare({files:[qrFile]}))return
   anchor.textContent='发送二维码'
   anchor.onclick=e=>{
     e.preventDefault()
     sendGame('image')
   }
 }catch{} // The normal download link remains available.
}
async function sendGame(type){
 try{
   if(type==='image'){await navigator.share({files:[qrFile]});return}
   if(type==='link'){await navigator.share({title:'珊瑚弹珠',url:webURL});return}
   await navigator.clipboard.writeText(webURL)
   if(modal==='share')put('[data-act="copy"]','链接已复制')
 }catch(e){
   if(modal!=='share'||e.name==='AbortError')return
   if(type==='image'){
     const anchor=$('#saveQR')
     anchor.onclick=null;anchor.textContent='保存二维码'
     put('#panel p','保存二维码后即可发送给朋友')
   }else put('#panel p','长按下方网址即可复制')
 }
}
function install(direct=false){
 if(nativeApp){
   show('install',title('版本与更新')+'<p>安装包 v'+(window.androidVersion||gameVersion)+' · 游戏资源 v'+gameVersion+
     '<br>下载后打开安装包，选择更新，保留进度。</p>'+
     '<a class="primary" href="coralpop://check">检查更新</a>'+
     '<a class="secondary" href="'+repo+'/releases/latest">打开发布页</a>'+btn('pause','返回','text'))
   return
 }
 const iosSteps='<ol class="steps"><li>用 <b>Safari</b> 打开游戏，轻点工具栏或页面菜单里的<b>共享</b>。</li>'+
   '<li>向下滑，选择<b>添加到主屏幕</b>。</li>'+
   '<li>如果有<b>作为网页 App 打开</b>，请开启它，再点<b>添加</b>。</li></ol>'
 const android='<a class="'+(appleTouch?'text':'primary')+'" href="'+apk+'">下载安卓版 APK</a>'
 const webInstall=installEvent?btn('pwa','安装离线网页版'):''
 const iosGuide=appleTouch&&!installed
 show('install',title(iosGuide?'添加到主屏幕':'安装到手机')+
   (iosGuide?iosSteps:'')+
   (direct?'':android+webInstall+
     (appleTouch||installed?'':'<p>iPhone 可用 Safari 打开，轻点「共享」，再选「添加到主屏幕」。</p>')+
     '<p class="savemsg">网页进度保存在当前浏览器，与安卓版分开保存。</p>')+
   '<small id="offline"></small>'+
   (direct?btn('close','返回游戏','primary'):btn('pause','返回','text')))
 const offline=$('#offline')
 if(navigator.serviceWorker&&location.protocol!=='file:'){
   offline.textContent='正在准备离线资源…'
   navigator.serviceWorker.ready.then(()=>{offline.textContent='已缓存，可以离线玩'}).catch(()=>{offline.textContent='请联网打开游戏'})
 }
}
function map(page){
 mapPage=page
 const earned=Object.values(settings.stars).reduce((x,y)=>x+y,0)
 let list=''
 for(let i=1;i<=12;i++){
   const n=page*12+i,locked=n>settings.open
   list+='<button class="cell '+(n===settings.level?'chosen':'')+'" data-act="level-'+n+'" '+(locked?'disabled':'')+'>'+n+(locked?'':stars(settings.stars[n]||0))+'</button>'
 }
 show('map',title('海域地图')+btn('close','×','close')+'<small>收集星星　'+earned+' / 288</small>'+
 '<div class="book"><button class="arrow" data-act="prev" aria-label="上一海域" '+(page?'':'disabled')+'>‹</button>'+(page+1)+' · '+seas[page]+'<button class="arrow" data-act="next" aria-label="下一海域" '+(page<7?'':'disabled')+'>›</button></div>'+
 '<div class="map">'+list+'</div>'+btn('endless','无尽潮汐 · 最高 '+settings.endless,'primary')+btn('close','返回游戏','text'))
}
function finish(win,first=false){
 const g=game,n=g.spec.level,last=n===TOTAL&&!g.infinite
 const lead=g.infinite?'无尽潮汐 · 第 '+g.round+' 轮':'第 '+n+' 关 · '+g.spec.sea
 const record=g.infinite?settings.endless:settings.high[n]||0
 const total=g.score+endlessBase,format=num=>num.toLocaleString('en-US')
 if(!win){
   show('result',title('小包子被卷走啦')+'<small>'+lead+'</small>'+
     '<div class="buddy sad" data-mood="cry" role="img" aria-label="小伙伴掉眼泪了"><div class="portrait"></div></div>'+
     '<div class="big">'+format(total)+'</div><div class="tally"><div>最高连击<b>×'+g.best+'</b></div><div>最佳分数<b>'+format(record)+'</b></div></div>'+
     '<div class="luck">暴击 '+g.crits+' 次 · 触发技能 '+g.skills+' 次</div>'+modes()+btn('restart','再来一次','primary')+'<div class="actions">'+btn('map','选择关卡')+btn('invite','扫码分享')+'</div>')
   return
 }
 const chapter=!g.infinite&&n%12===0
 const headline=last?'八海全通！':chapter?'海域征服！':g.stars===3?'三星通关！':g.infinite?'乘风破浪！':'闯关成功！'
 const next=g.infinite?'下一轮 · 第 '+(g.round+1)+' 轮':last?'96 关全部完成':chapter?
   (g.unlocked?'解锁新海域 · ':'下一海域 · ')+seas[g.spec.chapter+1]:
   (g.unlocked?'已解锁':'继续挑战')+'第 '+(n+1)+' 关 · '+Coral.config(n+1).shape
 const reward='暴击 '+g.crits+' 次 · 技能珠 '+g.earned+' 颗'+(g.bonus?' · 零空射 +10%':'')
 const badge=g.newRecord?'新纪录':g.infinite?'累计得分':'本关得分'
 const objectives=g.spec.calm?'':'<div class="objectives"><span class="'+(g.fired<=g.goal?'':'unmet')+'">发数 '+g.fired+'/'+g.goal+'</span><span class="'+(g.accurate?'':'unmet')+'">'+(g.accurate?'零空射 · 零超时':'空射 '+g.misses+' · 超时 '+g.failed)+'</span></div>'
 const animate=first&&settings.motion
 show('result','<div class="prize'+(animate?' reveal':'')+'">'+
   '<div class="sea">'+lead+'</div>'+title(headline)+
   '<div class="treasure"><div class="rays"></div><img src="./assets/treasure.webp" alt="">'+
   '<div class="buddy champ" data-mood="cheer" role="img" aria-label="小伙伴举拳欢呼"><div class="portrait"></div></div>'+
   '<div class="awards" aria-label="'+g.stars+' 星">'+[1,2,3].map(i=>'<div class="award">'+svg('star')+(g.stars>=i?'<span class="gold">'+svg('star')+'</span>':'')+'</div>').join('')+'</div></div>'+
   '<div class="haul"><div class="points"><span class="badge">'+badge+'</span><strong>'+format(animate?endlessBase:total)+'</strong></div>'+
   '<div class="reward'+(g.bonus?' clean':'')+'">'+reward+'</div>'+objectives+
   '<div class="resultStats">最高连击 <b>×'+g.best+'</b><i></i>最佳分数 <b>'+format(record)+'</b></div></div>'+
   '<div class="newlevel">'+svg('star')+next+svg('star')+'</div>'+
   btn('advance',last?'挑战无尽潮汐':g.infinite?'继续挑战':'下一关','primary')+
   '<div class="actions">'+btn('map','选关')+btn('restart',g.infinite?'重新挑战':'重玩本关')+btn('invite','扫码分享')+'</div></div>',true)
 if(!first)return
 if(ac&&settings.music&&victoryBuffer&&!document.hidden){
   victorySource=ac.createBufferSource()
   const gain=ac.createGain();gain.gain.value=.44
   victorySource.buffer=victoryBuffer
   victorySource.connect(gain);gain.connect(ac.destination);victorySource.start()
 }
 if(!animate){sample('tinkle',.65,1.05);buzz(25);return}
 const field=$('.treasure')
 for(let i=0;i<(chapter?52:32);i++){
   const chip=document.createElement('i')
   const angle=(i*137.5)*Math.PI/180
   const distance=105+i*47%135
   chip.style.cssText='--x:'+Math.round(Math.cos(angle)*distance)+'px;--y:'+Math.round(Math.sin(angle)*distance-54)+'px;--delay:'+(i%9)*.091+'s;--hue:'+['#ffdd38','#fff9d6','#44ffdb','#ff81a6','#69deff'][i%5]
   field.append(chip)
 }
 const counter=$('.points strong'),start=performance.now()
 let awarded=0
 function count(now){
   const elapsed=now-start
   const u=Coral.clamp((elapsed-220)/1310,0,1)
   counter.textContent=format(endlessBase+Math.round(g.score*(1-(1-u)**2)))
   if(awarded<g.stars&&elapsed>=460+awarded*300){
     sample('tinkle',.55,1.02+.22*awarded)
     buzz(awarded===2?30:14)
     awarded++
   }
   if(u<1||awarded<g.stars)victoryFrame=requestAnimationFrame(count)
 }
 victoryFrame=requestAnimationFrame(count)
}
function act(a){
 const [kind,id]=a.split('-')
 switch(kind){
   case 'pause':settingsPage();break
   case 'resume':resume();break
   case 'close':closePanel();break
   case 'mode':
     if(id!==game.mode&&Object.prototype.hasOwnProperty.call(modeNames,id)){
       settings.mode=id;save()
       load(game.infinite?1:game.spec.level,game.infinite)
       announce(modeNames[id]+'难度',1)
     }
     break
   case 'toggle':
     settings[id]=!settings[id];save()
     if(id==='fx'&&fxBus)fxBus.gain.setTargetAtTime(settings.fx?1:0,ac.currentTime,.006)
     document.body.classList.toggle('reduce',!settings.motion);stage.reduce=!settings.motion
     settingsPage();break
   case 'restart':load(game.infinite?1:game.spec.level,game.infinite);break
   case 'help':help();break
   case 'install':install();break
   case 'invite':shareGame();break
   case 'link':case 'copy':sendGame(kind);break
   case 'pwa':installEvent?.prompt();installEvent=null;settingsPage();break
   case 'map':map(Math.floor((settings.level-1)/12));break
   case 'prev':map(mapPage-1);break
   case 'next':map(mapPage+1);break
   case 'level':if(+id<=settings.open)load(+id);break
   case 'endless':load(1,true);break
   case 'advance':
     if(game.infinite){endlessBase+=game.score;load(1,true,game.round+1)}
     else if(game.spec.level===TOTAL)load(1,true)
     else load(game.spec.level+1)
 }
}
panel.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 unlock();act(b.dataset.act);buttonSound()
})
// A mobile browser may suppress the compatibility click immediately
// after dragging. Honour a touch released on the same control once.
function gameButton(button,open){
 function activate(){
   if(modal||!game.active)return
   unlock();buttonSound();open()
 }
 button.addEventListener('pointerup',e=>{
   if(e.pointerType==='touch'&&e.isPrimary&&button.contains(document.elementFromPoint(e.clientX,e.clientY)))activate()
 })
 button.onclick=activate
}
$('#shareGame').onclick=shareGame
$('#getIOS').onclick=()=>install(true)
gameButton($('#pause'),settingsPage)
gameButton($('#levels'),()=>map(Math.floor((settings.level-1)/12)))
const stick=$('#stick'),knob=$('#stick b'),fire=$('#fire'),swapButton=$('#swap')
const spare=$('#spareBun').getContext('2d')
let spareColor=-1
function drawSpare(g){
 if(spareColor===g.next)return
 spareColor=g.next
 Art.preview(spare,g.next)
 swapButton.setAttribute('aria-label','换色，换成'+['红','蓝','黄','绿','紫','粉'][g.next]+'色包子')
}
let trigger=null,swapping=null,avatarTap=null
function release(el,id){
 if(id!=null&&el.hasPointerCapture(id))el.releasePointerCapture(id)
}
function resetStick(){
 const l=pressed?.id,r=trigger,s=swapping,a=avatarTap?.id
 pressed=null;trigger=null;swapping=null;avatarTap=null
 if(stage)stage.aiming=false
 stick.classList.remove('active')
 fire.classList.remove('down');swapButton.classList.remove('down')
 knob.style.transform=''
 release(stick,l);release(fire,r);release(swapButton,s);release(board,a)
}
function steer(e){
 if(e.pointerId!==pressed?.id||modal)return
 const dx=e.clientX-pressed.x,dy=e.clientY-pressed.y,d=Math.hypot(dx,dy)
 const factor=Math.min(1,pressed.radius/Math.max(d,1))
 knob.style.transform='translate('+dx*factor+'px,'+dy*factor+'px)'
 if(d<pressed.radius*.24)return
 stage.aiming=true
 game.angle=Math.atan2(dy,dx)
 stick.style.setProperty('--dir',game.angle+'rad')
 stick.classList.add('active')
}
function accept(e){
 return e.button===0&&!modal&&game.active&&!game.wait
}
// Each control captures its own finger. Releasing the stick recentres
// the knob but keeps the last angle, even when the firing finger is held.
stick.addEventListener('pointerdown',e=>{
 if(e.button!==0||modal||!game.active||pressed||(game.wait&&game.wave===game.spec.waves))return
 e.preventDefault();unlock()
 const r=stick.getBoundingClientRect()
 pressed={id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.235}
 stick.setPointerCapture(e.pointerId)
 steer(e)
})
stick.addEventListener('pointermove',steer)
function releaseAim(e){
 if(e.pointerId!==pressed?.id)return
 pressed=null;stage.aiming=false
 stick.classList.remove('active')
 knob.style.transform=''
}
fire.addEventListener('pointerdown',e=>{
 if(!accept(e)||trigger!==null)return
 e.preventDefault();unlock()
 trigger=e.pointerId;fire.setPointerCapture(trigger)
 fire.classList.add('down')
 game.shoot()
})
fire.addEventListener('click',e=>{
 if(!modal&&e.detail===0){unlock();game.shoot()}
})
function releaseFire(e){
 if(e.pointerId!==trigger)return
 trigger=null;fire.classList.remove('down')
}
// Switch on contact, even when the other thumb is steering. The synthetic
// click following a touch must not undo the switch.
swapButton.addEventListener('pointerdown',e=>{
 if(!accept(e)||swapping!==null)return
 e.preventDefault();unlock()
 swapping=e.pointerId;swapButton.setPointerCapture(swapping)
 swapButton.classList.add('down')
 game.swap()
})
swapButton.addEventListener('click',e=>{
 if(!modal&&e.detail===0){unlock();game.swap()}
})
function releaseSwap(e){
 if(e.pointerId!==swapping)return
 swapping=null;swapButton.classList.remove('down')
}
function boardPoint(e){
 const r=board.getBoundingClientRect()
 return {x:(e.clientX-r.left)*W/r.width-game.center.x,y:(e.clientY-r.top)*H/r.height-game.center.y}
}
function setDesktop(on){
 if(desktop!==on){
   desktop=on
   document.documentElement.classList.toggle('desktop',on)
   resetStick();fitCanvas()
 }
 board.setAttribute('aria-label',on?'弹珠轨道，移动鼠标瞄准，左键发射，右键或空格换珠':'弹珠轨道，左手摇杆瞄准，右手点换色或发射')
}
setDesktop(desktop)
// Mouse aiming follows the pointer, including shots past the edge of the track.
// Never steer a shot from a phone tap or a click on the toolbar.
function mouseAim(e){
 if(e.pointerType!=='mouse'||modal||pressed||!game.active||(game.wait&&game.wave===game.spec.waves))return
 if(e.target.closest('button,a,nav,header,#readings,#pcGuide,#overlay'))return
 if(!desktop&&!mobileDevice)setDesktop(true)
 const {x,y}=boardPoint(e)
 const swap=Math.hypot(x,y)<43
 board.classList.toggle('swapTarget',swap)
 if(!swap)game.angle=Math.atan2(y,x)
 if(e.type!=='pointerdown'||(e.button!==0&&e.button!==2))return
 e.preventDefault();unlock()
 if(e.button===2||swap)game.swap()
 else game.shoot()
}
document.addEventListener('pointermove',mouseAim)
document.addEventListener('pointerdown',mouseAim)
document.addEventListener('pointerdown',e=>{
 if(desktop&&e.pointerType==='touch'&&!modal)setDesktop(false)
},true)
document.addEventListener('contextmenu',e=>{
 if(desktop&&!modal&&!e.target.closest('a,nav'))e.preventDefault()
})
board.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||!accept(e)||avatarTap)return
 const {x,y}=boardPoint(e)
 if(Math.hypot(x,y)>=52&&Math.hypot(x,y-(Math.sin(game.angle)>.69?-57:57))>=21)return
 e.preventDefault();unlock()
 avatarTap={id:e.pointerId,x:e.clientX,y:e.clientY}
 board.setPointerCapture(e.pointerId)
})
for(const ev of ['pointerup','pointercancel','lostpointercapture']){
 stick.addEventListener(ev,releaseAim)
 fire.addEventListener(ev,releaseFire)
 swapButton.addEventListener(ev,releaseSwap)
 board.addEventListener(ev,e=>{
   if(e.pointerId!==avatarTap?.id)return
   if(ev==='pointerup'&&!modal&&Math.hypot(e.clientX-avatarTap.x,e.clientY-avatarTap.y)<14)game.swap()
   avatarTap=null
 })
}
$('#app').oncontextmenu=()=>false
window.addEventListener('blur',resetStick)
window.addEventListener('resize',()=>{resetStick();fitCanvas()})
// Safari can finish applying the safe-area and split view sizes after resize.
if(window.ResizeObserver)new ResizeObserver(fitCanvas).observe(board)
// On touch screens, Safari may wait for the end of the first tap to unlock audio.
if(appleTouch)document.addEventListener('touchend',()=>{
 if(unlocked&&(!ac||ac.state!=='running'||music.paused))unlock()
},{passive:true})
function back(){
 if(!modal&&game.status==='lost')return
 if(!modal&&game.active)settingsPage()
 else if((modal==='share'&&shareFrom==='pause')||modal==='help'||(modal==='install'&&$('[data-act="pause"]')))settingsPage()
 else if(modal!=='result')closePanel()
 else map(Math.floor((settings.level-1)/12))
}
window.coralBack=back
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!e.repeat)back();return}
 if(modal||!game.active||e.target.closest('button,a')||e.repeat&&!e.key.startsWith('Arrow'))return
 if(!unlocked)unlock()
 if(e.code==='Space'){e.preventDefault();game.swap()}
 else if(e.key==='Enter')game.shoot()
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight')game.angle+=e.key==='ArrowLeft'?-.08:.08
})
function background(){
 resetStick();endCelebration()
 if(game.status==='play'&&!modal)settingsPage()
 music.pause()
}
window.coralPause=background
document.addEventListener('visibilitychange',()=>{if(document.hidden)background();else setAudio()})
window.addEventListener('pagehide',background)
window.addEventListener('pageshow',()=>{fitCanvas();setAudio()})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
if(!nativeApp&&'serviceWorker' in navigator&&location.protocol!=='file:'){
 const sw=navigator.serviceWorker
 const updating=!!sw.controller
 sw.addEventListener('controllerchange',()=>{
   if(updating&&game?.status==='ready'&&!modal&&!pressed)location.reload()
 },{once:true})
 sw.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
}
document.body.classList.toggle('reduce',!settings.motion)
fitCanvas()
load(settings.level)
requestAnimationFrame(loop)
