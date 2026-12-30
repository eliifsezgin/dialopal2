/* DialoWorld giriş tanıtımı. Sayfa normal kaydırılır (kaydırma ele geçirilmez); her bölümün ilerlemesi
   0–1 arasında hesaplanır ve sahneler bu değere göre çizilir. Ses yalnızca kullanıcı açınca çalar. */
(function(){
'use strict'
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const easeOut=t=>1-Math.pow(1-t,3)
try{localStorage.setItem('dialoworld.introSeen','1')}catch(e){}

/* ---------- Bölüm iskeleti ---------- */
const chapters=$$('.chapter').map(el=>{el.style.setProperty('--len',el.dataset.len);return {el,id:el.id,tone:el.dataset.tone,p:0,sp:0,top:0,len:0}})
const byId=Object.fromEntries(chapters.map(c=>[c.id,c]))
function measure(){for(const c of chapters){const r=c.el.getBoundingClientRect();c.top=r.top+scrollY;c.len=Math.max(1,c.el.offsetHeight-innerHeight)}}

/* ---------- Karakter verisi (harita sırası) ---------- */
const objects='Gelişim aynası|Günlük|Posta|Takvim|Kupalar|Hikâye|Yazma|Kelime oyunu|Akıllı tekrar|Kartlar|Mikrofon|Dinleme|Sesli hikâye|Kayıt|Ses testi|Menü|Kahve|Sipariş|Telefon|Ödeme|Valiz|Pasaport|Bilet|Pusula|Dünya'.split('|')
const cast=[
 {name:'Lumi',img:'m2',room:'Lumi’nin Evi',tone:'#0d5a54',text:'Günün başladığı yer. Lumi gelişimini aynada gösterir, günlüğünü tutar, postanı getirir.'},
 {name:'Lexi',img:'m1',room:'Lexi’nin Kütüphanesi',tone:'#1d4d3c',text:'Hikâyeler, kelime oyunları ve akıllı tekrar. Lexi okuduğunu yazıya dönüştürmeni ister.'},
 {name:'Nino',img:'m0',room:'Nino’nun Stüdyosu',tone:'#3a2b5e',text:'Mikrofon açık. Nino ile dinler, sesini kaydeder ve kendi konuşmanı karşılaştırırsın.'},
 {name:'Kiki',img:'m3',room:'Kiki’nin Kafesi',tone:'#7d3528',text:'Menüyü oku, sipariş ver, telefonla rezervasyon yap. Kiki gerçek bir kafe gibi cevap verir.'},
 {name:'Yuki',img:'m4',room:'Yuki’nin Havalimanı',tone:'#123f66',text:'Valiz, pasaport, bilet. Yuki ile yolculuğun her adımında gereken cümleleri çalışırsın.'}
]
cast.forEach((c,i)=>{c.objs=[0,1,2,3,4].map(k=>5*i+k);c.tags=c.objs.map(k=>objects[k]);c.bg='img/'+(i+1)+'1.webp'})

/* ---------- Yükleme ---------- */
const preload=['img/01.webp','img/02.webp','img/03.webp','img/m0.webp','img/m1.webp','img/m2.webp','img/m3.webp','img/m4.webp','img/a0.webp','img/a1.webp','img/a2.webp','img/a3.webp','img/11.webp',...Array.from({length:25},(_,i)=>'img/o'+i+'.webp')]
let loaded=0
const pctEl=$('#pct'),barEl=$('#bar'),t0=performance.now()
let shown=0
function loadTick(){const target=loaded/preload.length*100;shown=lerp(shown,target,.12);if(target-shown<.6)shown=target;pctEl.textContent=Math.round(shown);barEl.style.width=shown+'%';if(shown<100)requestAnimationFrame(loadTick);else finishLoad()}
function finishLoad(){const wait=Math.max(0,(reduce?0:900)-(performance.now()-t0));setTimeout(()=>{document.body.classList.add('ready');setTimeout(()=>{document.body.classList.remove('loading');$('.loader').style.display='none';measure()},reduce?0:1150)},wait)}
preload.forEach(src=>{const im=new Image();im.onload=im.onerror=()=>{loaded++};im.src=src})
requestAnimationFrame(loadTick)
setTimeout(()=>{loaded=preload.length},9000) // yavaş bağlantıda perde sonsuza kadar kapalı kalmasın

/* ---------- Hero: zıplayan oyuncak harfler, yörüngedeki rehberler, adaya açılan kapı ---------- */
const heroCopy=$('.hero-copy'),heroAfter=$('.hero-after'),cue=$('.scrollcue'),portal=$('.portal'),cloudsNear=$$('.clouds.near i'),cloudsFar=$$('.clouds.far i'),toy=$('.toy')
const palette=[['#ff7a5c','#c9462c'],['#ffc53d','#cf8c0c'],['#4fd1b5','#1c917d'],['#9b7bff','#6245c7'],['#4cb8ff','#1e7cc2']]
const letters=[]
;[['row1','Dialo'],['row2','World']].forEach(([id,word],r)=>{const row=$('#'+id);[...word].forEach(ch=>{const i=letters.length,el=document.createElement('span');el.className='ch';el.textContent=ch;const col=palette[(i+r)%5];el.style.setProperty('--c',col[0]);el.style.setProperty('--d',col[1]);row.appendChild(el)
 const ang=(i/9.5)*Math.PI*2+Math.random()*.5
 const L={el,i,y:-innerHeight*1.3,vy:0,x:0,vx:0,r:(Math.random()-.5)*60,vr:0,s:1,vs:0,dx:Math.cos(ang),dy:Math.sin(ang)-.35,spin:(Math.random()-.5)*720,cx:0,cy:0}
 L.col=col[0]
 el.addEventListener('pointerenter',()=>{if(!L.drag)kick(L,.55)})
 // Fareyle tutup fırlatılabilir; dokunmatikte yalnızca dokunma (sayfa kaydırması engellenmesin).
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||reduce)return;e.preventDefault();el.setPointerCapture(e.pointerId);L.drag=true;L.moved=0;L.gx=e.clientX-L.x;L.gy=e.clientY-L.y;L.hist=[[e.clientX,e.clientY,performance.now()]];el.classList.add('held')})
 el.addEventListener('pointermove',e=>{if(!L.drag)return;const nx=e.clientX-L.gx,ny=e.clientY-L.gy;L.moved+=Math.hypot(nx-L.x,ny-L.y);L.x=nx;L.y=ny;L.r=clamp((e.clientX-L.hist[0][0])*.15,-40,40);L.hist.push([e.clientX,e.clientY,performance.now()]);if(L.hist.length>5)L.hist.shift()})
 const drop=()=>{if(!L.drag)return;L.drag=false;el.classList.remove('held');const h=L.hist,a=h[0],b=h[h.length-1],dt=Math.max(16,b[2]-a[2]);L.vx=(b[0]-a[0])/dt*16;L.vy=(b[1]-a[1])/dt*16;L.vr=L.vx*.8;if(L.moved>40){burst(b[0],b[1],L.col);pop(240+i*40)}}
 el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop)
 el.addEventListener('click',e=>{if(L.moved>6){L.moved=0;return}hit(L,e.clientX,e.clientY)})
 letters.push(L)})})
function kick(L,f){L.vy-=20*f;L.vr+=(Math.random()<.5?-1:1)*16*f;L.vs-=.28*f}
/* Harf avı: her harf bir İngilizce kelime öğretir; on harfin hepsi bulununca ada kutlar. */
const words=[['Dream','hayal'],['Island','ada'],['Adventure','macera'],['Listen','dinle'],['Ocean','okyanus'],['World','dünya'],['Open','aç'],['Read','oku'],['Learn','öğren'],['Dance','dans et']]
const found=new Set(),hunt=$('#hunt'),huntN=$('#huntN')
function hit(L,x,y){
 kick(L,1);burst(x,y,L.col);pop(320+L.i*60)
 const [en,tr]=words[L.i],w=document.createElement('div');w.className='wordpop';w.style.left=x+'px';w.style.top=Math.max(160,y)+'px';w.style.setProperty('--c',L.col)
 w.innerHTML='<b>'+en.replace(/^./,m=>'<u>'+m+'</u>')+'</b><span>'+tr+'</span>';document.body.appendChild(w);setTimeout(()=>w.remove(),1900)
 if(!found.has(L.i)){found.add(L.i);L.el.classList.add('found');if(huntN)huntN.textContent=found.size;if(hunt){hunt.classList.remove('bump');void hunt.offsetWidth;hunt.classList.add('bump')}if(found.size===letters.length)celebrate()}
}
function celebrate(){
 if(hunt){hunt.classList.add('done');hunt.innerHTML='<b>Harika!</b> On kelimenin hepsini buldun.'}
 pals.forEach((P,k)=>setTimeout(()=>{P.vj-=26;P.say.innerHTML='Well done!<small>Aferin!</small>';P.say.classList.add('on');clearTimeout(P.hold);P.hold=setTimeout(()=>P.say.classList.remove('on'),2600)},k*120))
 if(reduce)return
 for(let k=0;k<7;k++)setTimeout(()=>burst(innerWidth*(.1+Math.random()*.8),innerHeight*(.05+Math.random()*.3),palette[k%5][0]),k*140)
 letters.forEach((L,k)=>setTimeout(()=>{L.vy-=30;L.vr+=360/8},k*60))
 pop(523);setTimeout(()=>pop(659),140);setTimeout(()=>pop(784),280)
}
/* Klavye: harfe basınca o harf zıplar (yalnızca açılış ekranındayken, yazı alanı yokken). */
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||byId.ada.p>.05)return;const k=e.key.toLocaleLowerCase('tr');if(k.length!==1)return
 const m=letters.filter(L=>L.el.textContent.toLocaleLowerCase('tr')===k||(k==='ı'&&L.el.textContent==='i'));if(!m.length)return
 const L=m.find(L=>!found.has(L.i))||m[0],r=L.el.getBoundingClientRect();hit(L,r.left+r.width/2,r.top+r.height*.4)})
let dropAt=0
function measureLetters(){letters.forEach(L=>{const r=L.el.getBoundingClientRect();L.cx=r.left+r.width/2-L.x;L.cy=r.top+r.height/2-L.y})}
function drawLetters(t,p){
 if(!dropAt&&document.body.classList.contains('ready')){dropAt=t+(reduce?0:250);setTimeout(measureLetters,2500)}
 const sc=Math.pow(smooth(.03,.4,p),1.6),far=Math.max(innerWidth,innerHeight)*1.3
 for(const L of letters){
  const live=dropAt&&t>dropAt+L.i*85
  if(reduce){L.y=0;L.r=0;L.s=1;L.x=0}
  else if(live&&!L.drag){
   let tx=0,ty=Math.sin(t/520+L.i*.7)*6,tr=Math.sin(t/900+L.i)*3
   const d=Math.hypot(mx-L.cx,my-L.cy)
   if(d<200&&d>1&&p<.05){const f=1-d/200;tx+=(L.cx-mx)/d*f*26;ty+=(L.cy-my)/d*f*26;tr+=(L.cx-mx)/d*f*14}
   L.vx+=(tx-L.x)*.09;L.vy+=(ty-L.y)*.11;L.vr+=(tr-L.r)*.1;L.vs+=(1-L.s)*.18
   L.vx*=.8;L.vy*=.8;L.vr*=.82;L.vs*=.72
   L.x+=L.vx;L.y+=L.vy;L.r+=L.vr;L.s+=L.vs
  }
  const sx=L.dx*far*sc,sy=L.dy*far*sc,sq=clamp(L.s,.6,1.4),g=1+sc*.6
  L.el.style.transform='translate('+(L.x+sx)+'px,'+(L.y+sy)+'px) rotate('+(L.r+L.spin*sc)+'deg) scale('+((2-sq)*g)+','+(sq*g)+')'
  L.el.style.opacity=1-smooth(.3,.42,p)
 }
}
/* Rehberler: tıklayınca zıplar ve iki dilde selam verir */
const greet=[
 [['Hi, I’m Lumi!','Selam, ben Lumi!'],['Welcome home!','Eve hoş geldin!']],
 [['Let’s read a story.','Hadi bir hikâye okuyalım.'],['New word: island!','Yeni kelime: ada!']],
 [['Can you hear me?','Beni duyuyor musun?'],['Say it with me!','Benimle söyle!']],
 [['Coffee or tea?','Kahve mi çay mı?'],['Table for two?','İki kişilik masa mı?']],
 [['Ready to fly?','Uçmaya hazır mısın?'],['Passport, please!','Pasaport lütfen!']]]
const pals=$$('.pal').map((el,i)=>{const P={el,i,jump:0,vj:0,n:0,hold:0,say:el.querySelector('.say')}
 el.addEventListener('click',()=>{P.vj-=16;const g=greet[i][P.n++%2];P.say.innerHTML=g[0]+'<small>'+g[1]+'</small>';P.say.classList.add('on');clearTimeout(P.hold);P.hold=setTimeout(()=>P.say.classList.remove('on'),2400);const r=el.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height*.3,palette[i][0]);pop(520+i*90)})
 return P})
function drawPals(t,p){
 const pr=Math.min(portal.offsetWidth/2,innerHeight*.18),out=Math.pow(smooth(.04,.45,p),1.5)
 const Rx=pr*1.6*(1+out*2.6),Ry=pr*.62*(1+out*2.6),spin=reduce?0:t/7000
 for(const P of pals){
  P.vj+=(0-P.jump)*.16;P.vj*=.78;P.jump+=P.vj
  const a=P.i/5*Math.PI*2+spin+p*2.4,depth=Math.sin(a)
  const x=Math.cos(a)*Rx,y=depth*Ry-pr*.1,s=(.72+.4*(depth+1)/2)*(1+out*1.4)
  const hop=reduce?0:-Math.abs(Math.sin(t/380+P.i*1.3))*10
  P.el.style.zIndex=depth>-.15?4:1
  P.el.style.transform='translate(calc(-50% + '+x+'px),calc(-60% + '+(y+hop+P.jump)+'px)) scale('+s+') rotate('+(Math.cos(a)*-8)+'deg)'
  P.el.style.opacity=1-smooth(.3,.46,p)
  P.el.style.visibility=p>.47?'hidden':''
 }
}
function drawHero(p,t){
 drawLetters(t,p);drawPals(t,p)
 const base=Math.min(innerWidth*(innerWidth<820?.58:.34),innerHeight*.36),cover=Math.hypot(innerWidth,innerHeight)*1.06
 const g=Math.pow(smooth(.1,.6,p),1.7),bob=reduce?0:Math.sin(t/900)*8*(1-g)
 portal.style.setProperty('--pr',lerp(base,cover,g)+'px');portal.style.setProperty('--ps',1.3-.3*g)
 const tl=reduce||mx<0?0:(1-g);portal.style.transform='translate(-50%,calc(-50% + '+bob+'px)) perspective(900px) rotateX('+((my-innerHeight/2)/innerHeight*-14*tl)+'deg) rotateY('+((mx-innerWidth/2)/innerWidth*18*tl)+'deg)';portal.style.top=lerp(innerWidth<820?56:60,50,g)+'%';pals.length&&($('.pals').style.top=portal.style.top)
 cloudsNear.forEach((c,k)=>c.style.transform='translateX('+(k?1:-1)*70*smooth(.2,.55,p)+'vw) translateY('+(reduce?0:Math.sin(t/1500+k)*6)+'px)')
 cloudsFar.forEach((c,k)=>c.style.translate=((reduce?0:Math.sin(t/4000+k*2)*24)+(mx>0?(mx-innerWidth/2)*-.02*(k+1):0))+'px '+(-p*120*(k+1))+'px')
 if(mx>0)toy.style.translate=((mx-innerWidth/2)*-.012)+'px '+((my-innerHeight/2)*-.012)+'px'
 heroCopy.style.opacity=1-smooth(.02,.14,p);heroCopy.style.transform='translateY('+(40*smooth(0,.14,p))+'px)'
 cue.style.opacity=.7*(1-smooth(0,.08,p))
 const a=smooth(.66,.84,p);heroAfter.style.opacity=a;heroAfter.style.transform='translateY('+(40*(1-a))+'px)'
}
/* Konfeti ve "pıt" sesi (ses yalnızca kullanıcı açtıysa) */
let confetti=[]
function burst(x,y,col){if(reduce)return;const cols=[col,'#ffc53d','#4fd1b5','#fff6e6','#9b7bff'];for(let k=0;k<26;k++){const a=Math.random()*Math.PI*2,v=3+Math.random()*7;confetti.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-5,r:Math.random()*6.28,vr:(Math.random()-.5)*.4,w:5+Math.random()*6,h:3+Math.random()*4,c:cols[k%5],life:1})}}
function drawConfetti(){if(!confetti.length)return;for(const c of confetti){c.vy+=.28;c.vx*=.985;c.x+=c.vx;c.y+=c.vy;c.r+=c.vr;c.life-=.011;ctx.save();ctx.globalAlpha=clamp(c.life*1.6);ctx.translate(c.x,c.y);ctx.rotate(c.r);ctx.fillStyle=c.c;ctx.fillRect(-c.w/2,-c.h/2,c.w,c.h);ctx.restore()}confetti=confetti.filter(c=>c.life>0&&c.y<innerHeight+40)}
let actx=null
function pop(f){const b=document.getElementById('sound');if(!b||b.getAttribute('aria-pressed')!=='true')return;try{actx=actx||new AudioContext();const o=actx.createOscillator(),g=actx.createGain(),n=actx.currentTime;o.type='triangle';o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*2.2,n+.09);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(.18,n+.012);g.gain.exponentialRampToValueAtTime(.0001,n+.22);o.connect(g).connect(actx.destination);o.start(n);o.stop(n+.25)}catch(e){}}

/* ---------- Zaman ---------- */
const skies=$$('.sky img'),orb=$('#orb'),arc=$('#arcpath'),arcLen=arc.getTotalLength()
const clockH=$('#clockH'),clockM=$('#clockM'),timeWord=$('#timeWord'),timeText=$('#timeText'),timeSteps=$$('.time-steps li')
const times=[
 {w:'Gündüz',t:'Ada senin saatinle yaşar. Sabah ışığında her yer canlı; dersler, sohbetler ve görevler seni bekler.',c:'#ffd36b'},
 {w:'Gün batımı',t:'Akşamüstü ada turuncuya döner. Aynı yerler, aynı ilerleme; yalnızca ışık değişir.',c:'#ff8a4c'},
 {w:'Gece',t:'Gece fenerler yanar. Saati istersen kendin de seçebilirsin: Yerel saat, gündüz, gün batımı ya da gece.',c:'#e9f0ff'}]
let timeIdx=-1
function drawTime(p){
 const a=smooth(.22,.42,p),b=smooth(.58,.78,p)
 skies[0].style.opacity=1;skies[1].style.opacity=a;skies[2].style.opacity=b
 skies.forEach((im,i)=>im.style.transform='scale('+(1.12-.1*p)+') translateX('+(-2*p+i*.4)+'%)')
 const pt=arc.getPointAtLength(arcLen*clamp(p*1.05));orb.setAttribute('cx',pt.x);orb.setAttribute('cy',pt.y)
 const mins=p<.5?lerp(360,1080,p/.5):p<.75?lerp(1080,1260,(p-.5)/.25):lerp(1260,1430,(p-.75)/.25)
 clockH.textContent=String(Math.floor(mins/60)).padStart(2,'0');clockM.textContent=String(Math.floor(mins%60/5)*5).padStart(2,'0')
 const i=p<.4?0:p<.7?1:2
 if(i!==timeIdx){timeIdx=i;orb.style.fill=times[i].c;timeWord.classList.add('out');setTimeout(()=>{timeWord.textContent=times[i].w;timeText.textContent=times[i].t;timeWord.classList.remove('out')},reduce?0:220);timeSteps.forEach((li,k)=>li.classList.toggle('on',k===i))}
}

/* ---------- Karakterler ---------- */
const pal=$('#pal'),orbit=$('#orbit'),giant=$('#giantName'),castCopy=$('.cast-copy'),castRoom=$('.cast-room'),castDots=$$('.cast-dots i'),palWrap=$('.pal-wrap')
const castName=$('#castName'),castNum=$('#castNum'),castRoomName=$('#castRoom'),castText=$('#castText'),castTags=$('#castTags')
const orbs=[0,1,2,3,4].map(()=>{const im=document.createElement('img');im.alt='';orbit.appendChild(im);return im})
let castIdx=-1,castTone=cast[0].tone
function setCast(i){
 castIdx=i;const c=cast[i]
 castName.textContent=c.name;castNum.textContent='0'+(i+1);castRoomName.textContent=c.room;castText.textContent=c.text;castTags.innerHTML=c.tags.map(t=>'<li>'+t+'</li>').join('')
 castCopy.classList.remove('in');void castCopy.offsetWidth;castCopy.classList.add('in')
 pal.src='img/'+c.img+'.webp';giant.textContent=c.name.toUpperCase()
 orbs.forEach((im,k)=>im.src='img/o'+c.objs[k]+'.webp')
 castRoom.style.backgroundImage='url('+c.bg+')'
 castDots.forEach((d,k)=>d.classList.toggle('on',k===i))
 castTone=c.tone
}
function drawCast(p,t){
 const f=clamp(p*5,0,4.999),i=Math.floor(f),q=f-i
 if(i!==castIdx)setCast(i)
 const e=smooth(0,.2,q),x=i<4?smooth(.84,1,q):0
 const bob=reduce?0:Math.sin(t/700)*8
 pal.style.opacity=e*(1-x)
 pal.style.transform='translateY('+(bob+60*(1-e)-40*x)+'px) scale('+(.72+.28*e-.2*x)+') rotate('+(-14*(1-e)+10*x+(reduce?0:Math.sin(t/900)*2))+'deg)'
 const W=palWrap.offsetWidth,R=W*.78*smooth(.06,.42,q)*(1+.9*x)
 orbs.forEach((im,k)=>{
  const ang=(k/5)*Math.PI*2+q*2.2+(reduce?0:t/5200),depth=Math.sin(ang)
  const ox=Math.cos(ang)*R,oy=depth*R*.48-R*.08
  im.style.opacity=smooth(.04,.22,q)*(1-x)
  im.style.zIndex=depth>0?3:0
  im.style.transform='translate(calc(-50% + '+ox+'px),calc(-50% + '+oy+'px)) scale('+(.72+.32*(depth+1)/2)+') rotate('+(Math.cos(ang)*12)+'deg)'
 })
 pal.style.zIndex=2
 giant.style.transform='translateX('+lerp(30,-72,q)+'vw)'
}

/* ---------- Yol ---------- */
const track=$('#track'),pathFill=$('#pathFill'),rungs=$$('.rungs b')
let rungsUp=false
function drawPath(p){
 const max=Math.max(0,track.scrollWidth-innerWidth)
 track.style.transform='translateX('+(-max*smooth(.06,.9,p))+'px)'
 pathFill.style.transform='scaleX('+p+')'
 const up=p>.62;if(up!==rungsUp){rungsUp=up;rungs.forEach((r,k)=>r.style.setProperty('--h',up?(22+k*15.6)+'%':'20%'))}
}

/* ---------- Macera halkası ---------- */
const ring=$('#ring'),faces=$$('#ring figure'),questText=$('#questText')
const quests=['Gizemli Orman: köprüden geçmek için doğru fiili bul.','Antik Tapınak: tapınağın ne zaman yapıldığını anlatan kalıbı seç.','Kayıp Şehir: Türkçe cümlenin İngilizce karşılığını bul.','Gizli Mağara: altın anahtarın yerini dinleyip söyle.']
let questIdx=-1
const STEP=52
function layoutRing(){const w=ring.offsetWidth,z=w*1.15;faces.forEach((f,i)=>f.style.transform='rotateY('+(i*STEP)+'deg) translateZ('+z+'px)');ring.dataset.z=z}
function drawQuest(p){
 const z=+ring.dataset.z||300,rot=-smooth(.05,.95,p)*STEP*3
 ring.style.transform='translateZ('+(-z)+'px) rotateY('+rot+'deg) rotateX('+(reduce?0:Math.sin(p*Math.PI)*-6)+'deg)'
 const i=clamp(Math.round(-rot/STEP),0,3)
 faces.forEach((f,k)=>{const d=Math.abs(k*STEP+rot)/STEP;f.style.opacity=1-clamp(d-.15)*.55;f.style.filter='brightness('+(1-clamp(d)*.45)+')'})
 if(i!==questIdx){questIdx=i;questText.style.opacity=0;setTimeout(()=>{questText.textContent=quests[i];questText.style.opacity=1},reduce?0:180)}
}

/* ---------- Parçacıklar ---------- */
const cv=$('#motes'),ctx=cv.getContext('2d')
let motes=[],dpr=1
function sizeCanvas(){dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;const n=Math.round(Math.min(90,innerWidth/16));motes=Array.from({length:n},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.6+Math.random()*2.2,v:.15+Math.random()*.5,ph:Math.random()*6.28,tw:.5+Math.random()*1.5}))}
let lastY=scrollY,vel=0
function drawMotes(t,light){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight)
 const col=light?'6,47,53':'255,240,205'
 for(const m of motes){
  m.y-=m.v+vel*.06*m.r;m.x+=Math.sin(t/1600+m.ph)*.25
  if(m.y<-10){m.y=innerHeight+10;m.x=Math.random()*innerWidth}if(m.y>innerHeight+10){m.y=-10}
  const a=(light?.18:.55)*(.5+.5*Math.sin(t/1000*m.tw+m.ph))
  ctx.beginPath();ctx.fillStyle='rgba('+col+','+a+')';ctx.arc(m.x,m.y,m.r,0,6.283);ctx.fill()
 }
}

/* ---------- İmleç ve mıknatıs düğmeler ---------- */
let mx=-100,my=-100
addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY},{passive:true})
$$('.magnet').forEach(el=>{
 el.addEventListener('pointermove',e=>{if(reduce)return;const r=el.getBoundingClientRect();el.style.transform='translate('+((e.clientX-r.left-r.width/2)*.28)+'px,'+((e.clientY-r.top-r.height/2)*.38)+'px)'})
 el.addEventListener('pointerleave',()=>el.style.transform='')
})

/* ---------- Ses (yalnızca kullanıcı açarsa) ---------- */
const soundBtn=$('#sound');let audio=null,fade=0
soundBtn.addEventListener('click',()=>{
 const on=soundBtn.getAttribute('aria-pressed')!=='true'
 soundBtn.setAttribute('aria-pressed',on);$('.sound-label').textContent=on?'Ses açık':'Ses kapalı'
 if(on){if(!audio){audio=new Audio('city.mp3');audio.loop=true}audio.volume=0;audio.play().catch(()=>{});clearInterval(fade);fade=setInterval(()=>{audio.volume=Math.min(.35,audio.volume+.02);if(audio.volume>=.35)clearInterval(fade)},60)}
 else if(audio){clearInterval(fade);fade=setInterval(()=>{audio.volume=Math.max(0,audio.volume-.03);if(audio.volume<=0){clearInterval(fade);audio.pause()}},50)}
})
$('#replay').addEventListener('click',()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'}))

/* ---------- Bölüm bağlantıları ---------- */
const navLinks=$$('.chapters a')
navLinks.forEach(a=>a.addEventListener('click',e=>{const c=byId[a.getAttribute('href').slice(1)];if(!c)return;e.preventDefault();scrollTo({top:c.top+(c.id==='ada'?0:c.len*.02),behavior:reduce?'auto':'smooth'})}))

/* ---------- Ana döngü ---------- */
const prog=$('#prog'),root=document.documentElement
let tone=''
function frame(t){
 const y=scrollY;vel=lerp(vel,y-lastY,.2);lastY=y
 const k=reduce?1:.14
 for(const c of chapters){c.p=clamp((y-c.top)/c.len);c.sp=lerp(c.sp,c.p,k);if(Math.abs(c.sp-c.p)<.0004)c.sp=c.p}
 drawHero(byId.ada.sp,t);drawTime(byId.zaman.sp);drawCast(byId.karakterler.sp,t);drawPath(byId.yol.sp);drawQuest(byId.macera.sp)
 // Etkin bölüm ve renk tonu
 let active=null;for(const c of chapters)if(y+innerHeight*.5>=c.top)active=c
 const finalOn=y+innerHeight*.5>=$('#gir').offsetTop
 const want=finalOn?'#062f35':active?(active.id==='karakterler'?castTone:active.tone):'#062f35'
 if(want!==tone){tone=want;root.style.setProperty('--tone',tone)}
 document.body.classList.toggle('light',!finalOn&&!!active&&((active.id==='yol'&&byId.yol.p<1)||(active.id==='ada'&&byId.ada.p<.5)))
 navLinks.forEach(a=>a.classList.toggle('on',!finalOn&&active&&a.getAttribute('href')==='#'+active.id))
 prog.style.transform='scaleX('+clamp(y/(root.scrollHeight-innerHeight))+')'
 if(!reduce){drawMotes(t,active&&(active.id==='yol'||(active.id==='ada'&&byId.ada.p<.5))&&!finalOn);drawConfetti()}
 requestAnimationFrame(frame)
}

function resize(){measure();sizeCanvas();layoutRing();measureLetters()}
addEventListener('resize',resize)
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measureLetters)
resize();setCast(0);requestAnimationFrame(frame)
window.DW_INTRO={chapters,cast,state:()=>({castIdx,timeIdx,questIdx,tone})}
})()
