/* DialoWorld uygulaması: görünüm, yönlendirme ve olaylar.
   Veri: js/data.js · Kurallar: js/rules.js · Kayıt: js/store.js · Sunucu: js/api.js · Ses: js/media.js · Hareket: motion.js */
(function(){
'use strict'
// İlk ziyarette sinematik tanıtım (giris.html) açılır; test kipi, tek dosya sürümü ve doğrudan bağlantılar etkilenmez.
try{if(!/[?&]test=1/.test(location.search)&&!location.hash&&!window.DW_ASSETS&&location.protocol!=="file:"&&!localStorage.getItem("dialoworld.introSeen")){location.replace("giris.html");return}}catch(e){}
const D=DW.data,R=DW.rules,S=DW.store,A=DW.api,M=DW.media
const {levels,lessons,placement,position,bank,unitNames,references,examples,focusTips,objects,targets,vocab,test,country,places,flags,sessions,names,rooms,actors,roomCenters,voices,daily,stages}=D
const sequence=R.sequence,levelOf=R.levelOfLesson
// Öğrenme sırası: her seviyede temel dersler, hikâye/diyaloglar ve gerçek hayat sahneleri; sonra bir üst seviye.
const studyOrder=levels.flatMap((_,i)=>[0,1,2,3,24,25,26,27,48,49,50,51].map(k=>k+4*i))
const hasRecording=k=>k<48

/* ---------- Durum ---------- */
const opened=S.open(A.memberId)
let s=opened.state,db=opened.info.db
const nowMs=()=>Date.now()+(S.testMode?(+sessionStorage.getItem('dwOffset')||0):0)
const today=()=>R.dateKey(new Date(nowMs()))
function save(){
 if(A.isLost())return false
 if(!S.write(db,s)){toast('İlerleme kaydedilemedi. Tarayıcı depolaması dolu veya kapalı olabilir.');return false}
 return true
}
DW.state=()=>s

/* ---------- Küçük yardımcılar ---------- */
const $=q=>document.querySelector(q),main=$('main'),modal=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const asset=p=>(window.DW_ASSETS&&window.DW_ASSETS[p])||p
const imgUrl=n=>asset('img/'+n+'.webp')
const pic=(n,c='',alt='')=>'<img class="'+c+'" src="'+imgUrl(n)+'" alt="'+esc(alt)+'" decoding="async">'
const link=(r,t,c='')=>'<a class="'+c+'" href="#'+r+'">'+t+'</a>'
const btn=(a,t,c='option',extra='')=>'<button type="button" class="'+c+'" data-a="'+a+'"'+extra+'>'+t+'</button>'
const grid=t=>'<div class="grid">'+t+'</div>'
const flex=t=>'<div class="flex">'+t+'</div>'
const bar=(x,n,label)=>'<progress max="'+n+'" value="'+x+'"'+(label?' aria-label="'+esc(label)+'"':'')+'></progress>'
const card=(r,n,t)=>link(r,pic(n)+'<b>'+t+'</b>','card')
const xp=()=>R.xpOf(s.done)
const day=()=>s.done[today()]||[]
const all=()=>R.allActivities(s.done)
const slot=()=>R.effectiveSlot(s.time,new Date(nowMs()))
const placeArt=p=>(p===0?'0':String(p))+slot()
const fmt=ms=>new Date(ms).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})
DW.ui={pic,esc,asset}

const title=Object.fromEntries(Object.entries(test).map(([k,v])=>[k,v[1]]))
Object.assign(title,{togo:'Kiki ile paket sipariş',london:'Londra’ya ilk yolculuğum',wreview:'Kelime tekrarı',write:'Yazma',chat:'Kafe diyaloğu',speak:'Konuşma',match:'Kelime oyunu',review:'Akıllı tekrar',culture:'Kültür rotası',games:'Mini oyunlar',challenge:'Günlük meydan okuma',rain:'Kelime yağmuru',build:'Cümle kurma',memory:'Hafıza kartları'})
sessions.forEach(([name],i)=>{if(i)title['chat'+i]='Kafe · '+name})
lessons.forEach((l,i)=>title['lesson'+i]=l[0])
vocab.forEach((w,i)=>title['word'+i]='Kelime · '+w[0])
country.forEach((c,i)=>title['land'+i]='Damga · '+c)

let route='world',navigated=false,timer=null

/* ---------- Bildirim, onay ve ortak çerçeve ---------- */
function toast(t){clearTimeout(timer);const el=$('#toast');el.textContent='';requestAnimationFrame(()=>{el.textContent=t});timer=setTimeout(()=>el.textContent='',4200)}
let opener=null,modalYes=null,trigger=null
function openModal(html,label){
 opener=trigger&&trigger.isConnected?trigger:document.activeElement
 modal.innerHTML=html
 modal.setAttribute('aria-label',label)
 if(!modal.open)modal.showModal()
 const first=modal.querySelector('[data-first]')||modal.querySelector('button')
 first&&first.focus()
}
function restoreFocus(){modalYes=null;const o=opener;opener=null;if(o&&o.isConnected)o.focus({preventScroll:true})}
function closeModal(){if(modal.open){modal.close();restoreFocus()}}
modal.addEventListener('close',restoreFocus)
function askConfirm(text,yesLabel,onYes){
 modalYes=onYes
 openModal('<h2 id="dlgTitle">Emin misin?</h2><p>'+text+'</p>'+flex(btn('modalYes',yesLabel,'primary')+btn('close','Vazgeç','pill',' data-first')),'Onay')
}

function notices(){
 const out=[]
 const info=opened.info
 if(!info.persistent)out.push('Bu tarayıcı yerel kayda izin vermiyor. İlerlemen sayfa kapanınca kaybolur.')
 if(info.corrupt)out.push('Kayıtlı ilerleme okunamadı. Eski kayıt silinmedi, yedeğe taşındı. '+btn('downloadBackup','Yedeği indir','pill'))
 else if(info.fixed.length)out.push('Kayıttaki bazı alanlar okunamadı ve sıfırlandı. Önceki hâli yedeklendi.')
 if(A.isLost())out.push('Oturum değişti veya kapandı. Bu sekme artık kayıt yapmıyor. '+flex('<a class="primary" href="'+esc(A.home)+'">DialoPal’a git</a>'+btn('reload','Sayfayı yenile','pill')))
 $('#notice').innerHTML=out.map(t=>'<div class="banner">'+t+'</div>').join('')
}

const paths=['M3 4l6 2 6-2 6 2v14l-6-2-6 2-6-2zM9 6v14m6-16v14','M2 19l7-13 5 9 3-5 5 9z','M5 4h14v17H5zM8 11l3 3 5-6','M4 4h16v16H4zM8 4v16m3-12h6','M3 20h18M5 16v-4m7 4V5m7 11V8','M5 17h14l-1-8a6 6 0 00-12 0zM10 20q2 3 4 0','M12 3a4 4 0 100 8 4 4 0 000-8M4 21a8 7 0 0116 0z']
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+paths[i]+'"/></svg>'
function header(){
 document.body.classList.toggle('still',!s.motion)
 // Ders, sınav ve görev sırasında telefonda alt menü gizlenir; "Ara ver" ve ilerleme görünür kalır.
 const focus=/^(lesson|exam|togo|london|hotel|metro)/.test(route)
 document.body.classList.toggle('focus',focus)
 const nav=[['world','Dünya'],['adventure','Macera'],['daily','Görevler'],['book','Kelimeler'],['stats','Gelişim']]
 const current=r=>r===route||(r==='daily'&&['weekly','events'].includes(route))
 $('header').innerHTML=link('world',pic('m2')+'<span>Dialo<b>World</b></span>','brand')+
  (A.memberId&&!focus?'<a class="pill back" href="'+esc(A.home)+'">← DialoPal’a dön</a>':'')+
  (focus?link(route==='togo'?'r3':/^(london|hotel|metro)/.test(route)?'r4':'course','Ara ver','pill pause'):'')+
  '<nav aria-label="DialoWorld menüsü">'+nav.map(([r,t],i)=>'<a href="#'+r+'"'+(current(r)?' class="active" aria-current="page"':'')+'>'+icon(i)+'<span>'+t+'</span></a>').join('')+'</nav>'+
  '<div class="flex tools"><span class="pill xp" aria-label="Toplam '+xp()+' XP">★ '+xp()+' XP</span>'+
  '<a class="icon" href="#alerts" aria-label="Bildirimler">'+icon(5)+'</a><a class="icon" href="#profile" aria-label="Profil">'+icon(6)+'</a></div>'
}

function page(t,html){
 document.title=t+' • DialoWorld'
 main.innerHTML='<div class="wide"><div class="label">DialoPal　/　DialoWorld</div><h1 tabindex="-1">'+t+'</h1>'+html+'</div>'
}
/* i: karakter (names dizini). Varsayılan arka plan karakterin mekânıdır; art sabit bir görsel ya da {place} olabilir. */
const homeOf=[3,2,1,4,5]
function bgAttr(art){
 if(typeof art==='number')return ' data-place="'+art+'" style="--bg:url(\''+imgUrl(placeArt(art))+'\')"'
 return ' style="--bg:url(\''+imgUrl(art)+'\')"'
}
function scene(i,t,html,art){
 document.title=t+' • DialoWorld'
 main.innerHTML='<section class="scene"'+bgAttr(art===undefined||art===null?homeOf[i]:art)+'><div class="shell"><div class="intro">'+puppet(i)+'<div><h1 tabindex="-1">'+t+'</h1><p>'+names[i]+' ile İngilizce</p></div></div><article class="panel">'+html+'</article></div></section>'
}
/* Saat değişince yalnızca arka planlar güncellenir; açık yanıtlar ve taslaklar korunur. */
let lastSlot=slot()
function refreshArt(){
 const now=slot();if(now===lastSlot)return;lastSlot=now
 // Yeni görsel önce arka planda yüklenir; eski görsel o ana kadar ekranda kalır (boş kare görünmez).
 const ready=(url,apply)=>{const im=new Image();im.onload=im.onerror=()=>{if(lastSlot===now)apply(url)};im.src=url}
 document.querySelectorAll('[data-place]').forEach(el=>ready(imgUrl(placeArt(+el.dataset.place)),u=>el.style.setProperty('--bg','url(\''+u+'\')')))
 document.querySelectorAll('img[data-place-img]').forEach(el=>ready(imgUrl(placeArt(+el.dataset.placeImg)),u=>el.src=u))
 document.querySelectorAll('[data-theme-img]').forEach(el=>ready(imgUrl(el.dataset.themeImg+now),u=>el.src=u))
}

/* ---------- Ses oynatıcı ---------- */
function player(file,track,label){
 return '<div class="player"><audio controls preload="none" data-track="'+track+'" src="'+asset(file)+'" aria-label="'+esc(label||'Ses kaydı')+'"></audio>'+
  '<div class="flex speeds" role="group" aria-label="Oynatma hızı">'+[.75,1,1.25,1.5].map(x=>btn('speed'+x,String(x).replace('.',',')+'×',x===1?'pill active':'pill',' aria-pressed="'+(x===1)+'"')).join('')+btn('stopAudio','Durdur','pill')+'</div></div>'
}

/* ---------- Dünya ve odalar ---------- */
const quietMotion=()=>!s.motion||matchMedia('(prefers-reduced-motion: reduce)').matches
function world(){
 document.title='DialoWorld • DialoPal'
 main.innerHTML='<section class="map"'+bgAttr(0)+'><h1 class="sr-only" tabindex="-1">DialoWorld adası</h1><div class="land"><div class="pan"><img class="island" data-place-img="0" src="'+imgUrl(placeArt(0))+'" alt="Yüzen ada: Lumi’nin evi, Lexi’nin kütüphanesi, Nino’nun stüdyosu, Kiki’nin kafesi ve Yuki’nin havalimanı">'+
  rooms.map((r,i)=>'<a class="pin'+((s.mapView||{}).sel===i?' sel':'')+'" data-i="'+i+'" href="#r'+i+'" style="--x:'+roomCenters[i][0]+'%;--y:'+roomCenters[i][1]+'%;--k:'+i+'">'+pic('m'+actors[i])+'<span>'+r+'</span></a>').join('')+
  '</div><div class="zoomCtl" role="group" aria-label="Harita görünümü">'+btn('zoomIn','+','',' aria-label="Yakınlaştır"')+btn('zoomOut','−','',' aria-label="Uzaklaştır"')+btn('zoomFit','Tüm adayı göster','')+'</div></div><div class="overlay">'+btn('clock','<span>Zaman · '+['Yerel saat','Gündüz','Gün batımı','Gece'][+s.time]+'</span> <span aria-hidden="true">⌄</span>','',' aria-haspopup="dialog" aria-label="Günün saati: '+['Yerel saat','Gündüz','Gün batımı','Gece'][+s.time]+'"')+link('challenge',(()=>{const st=streak();return st.todayDone?'✓ Seri '+st.current+' gün':'Meydan okuma · seri '+st.current})(),'streakChip')+'</div>'+
  '<div class="drift" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i></div>'+
  '<p class="mapError" role="status"></p><nav class="placeList" aria-label="Mekân listesi"><h2>Mekânlar</h2>'+rooms.map((r,i)=>'<a href="#r'+i+'">'+pic('m'+actors[i])+'<span><b>'+r+'</b><small>'+roomTask[i][0]+((s.mapView||{}).sel===i?' · son seçimin':'')+'</small></span></a>').join('')+'</nav><div id="sheet" class="sheet" role="region" aria-labelledby="sheetTitle" hidden></div>'+'<nav class="dock" aria-label="Kısayollar">'+link('course','Dersler','primary')+link('games','Oyunlar')+link('adventure','Macera')+link('review','Akıllı tekrar')+link('myroom','Odam')+link('passport','Pasaport')+'</nav></section>'
}
/* Harita görseli gelmezse düz zemin ve mekân listesi gösterilir. */
function mapArtCheck(){
 const im=main.querySelector('.island'),m=main.querySelector('.map');if(!im||!m)return
 const fail=()=>{m.classList.add('noart');const e=m.querySelector('.mapError');if(e)e.textContent='Ada görseli yüklenemedi. Mekânlara aşağıdaki listeden girebilirsin.'}
 if(im.complete&&!im.naturalWidth&&im.src)fail();else im.addEventListener('error',fail,{once:true})
}
/* Oda ev sahipleri: karaktere dokununca sıradaki selamı söyler (ses yalnızca dokununca ve sesli okuma açıksa). */
const hostLines=[
 [['Hi! Welcome to my home.','Merhaba! Evime hoş geldin.'],['Check your progress in the mirror.','Gelişimini aynada gör.'],['Let’s write in the diary today!','Bugün günlüğe yazalım!']],
 [['Welcome to my library!','Kütüphaneme hoş geldin!'],['Shh… the books are listening.','Şşş… kitaplar dinliyor.'],['Shall we play a word game?','Bir kelime oyunu oynayalım mı?']],
 [['Hey! Ready to record?','Selam! Kayda hazır mısın?'],['Listen first, then repeat.','Önce dinle, sonra tekrar et.'],['Your voice sounds great!','Sesin harika çıkıyor!']],
 [['Hello! A table for one?','Merhaba! Tek kişilik masa mı?'],['Our menu is fresh today.','Menümüz bugün taze.'],['Would you like a cup of tea?','Bir fincan çay ister misin?']],
 [['Welcome aboard!','Uçağa hoş geldin!'],['Don’t forget your passport.','Pasaportunu unutma.'],['Where shall we fly today?','Bugün nereye uçalım?']]
]
let hostIdx=0
function hostBubble(i){const [en,tr]=hostLines[i][hostIdx%3];return '<b lang="en">'+en+'</b><small>'+tr+'</small>'}
function room(i){
 document.title=rooms[i]+' • DialoWorld'
 hostIdx=0
 main.innerHTML='<section class="room"'+bgAttr(i+1)+'><h1 tabindex="-1">'+rooms[i]+'</h1>'+
  '<div class="host"><button type="button" class="hostBtn" data-a="host'+i+'" aria-label="'+names[actors[i]]+' ile selamlaş">'+puppet(actors[i])+'</button><p class="bubble" id="bubble" aria-live="polite">'+hostBubble(i)+'</p></div>'+
  '<nav class="tray" aria-label="'+esc(rooms[i])+' nesneleri">'+
  objects.slice(i*5,i*5+5).map((o,j)=>{const n=i*5+j;return '<a href="#'+targets[n]+'" style="--k:'+j+'">'+pic('o'+n)+'<span>'+o+'</span></a>'}).join('')+
  '</nav>'+(i===3?link('togo','Görev · Paket sipariş ver','primary roomQuest'):'')+(i===4?link('london','Görev · Londra’ya ilk yolculuk','primary roomQuest')+'<nav class="flex roomMore" aria-label="Londra rotasının devamı">'+link('hotel','Otel · anahtar kartı','pill')+link('metro','Metro · müze yolu','pill')+link('pair','Eşli görev','pill')+'</nav>':'')+affinityHtml(actors[i])+link('world','← Haritaya dön','pill back-map')+'<p class="roomState" role="status">Oda yükleniyor…</p></section>'
 roomArt(i)
}
/* Oda görseli önce arka planda yüklenir: yüklenirken kısa bir durum yazısı, gelmezse düz zemin. Nesneler her durumda çalışır. */
function roomArt(i){
 const sec=main.querySelector('.room'),st=main.querySelector('.roomState');if(!sec)return
 sec.classList.add('loading')
 const im=new Image()
 im.onload=()=>{sec.classList.remove('loading');if(st)st.textContent=''}
 im.onerror=()=>{sec.classList.remove('loading');sec.classList.add('noart');if(st)st.textContent='Oda görseli yüklenemedi. Odadaki işler aşağıda, hepsi çalışıyor.'}
 im.src=imgUrl(placeArt(i+1))
}
function hostSay(i){
 hostIdx++
 const el=$('#bubble');if(el){el.innerHTML=hostBubble(i);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
 react('win')
 if(s.mute)return
 const actor=$('.host .actor')
 M.speak(hostLines[i][hostIdx%3][0],{onStart:()=>actor&&actor.classList.add('talk'),onBoundary:()=>{if(actor)actor.beat=performance.now()},onEnd:()=>actor&&actor.classList.remove('talk')})
}
/* Haritadan odaya dalış: ada seçilen odaya doğru büyür, sonra oda açılır. Hareket kapalıysa doğrudan geçilir. */
document.addEventListener('click',e=>{
 const p=e.target.closest('.map .pin');if(!p||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 if(mapMobile()&&p.closest('.land')){e.preventDefault();if(!dragged||e.detail===0)openSheet(+p.dataset.i);dragged=false;return}
 if(quietMotion())return
 const land=p.closest('.land');if(!land||land.classList.contains('dive'))return
 e.preventDefault()
 land.style.transformOrigin=p.style.getPropertyValue('--x')+' '+p.style.getPropertyValue('--y')
 land.classList.add('dive');main.querySelector('.map').classList.add('diving')
 setTimeout(()=>{location.hash=p.getAttribute('href').slice(1)},520)
})
/* Ada fareyle hafifçe eğilir (yalnızca hareket açıkken). */
document.addEventListener('pointermove',e=>{
 if(route!=='world'||e.pointerType!=='mouse'||quietMotion())return
 const land=main.querySelector('.land');if(!land||land.classList.contains('dive'))return
 const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
 land.style.setProperty('--rx',(-y*4).toFixed(2)+'deg');land.style.setProperty('--ry',(x*5).toFixed(2)+'deg')
},{passive:true})

/* ---------- Mobil harita: sürükle, yakınlaştır, alt panel (Aşama 2) ----------
   Telefonda ada bir görüntü alanında açılır. Tek parmakla kaydırılır, iki parmakla veya +/− düğmeleriyle yakınlaştırılır.
   Bir binaya dokununca aşağıdan kısa bir panel açılır; geri tuşu önce paneli kapatır. Görünüm ve son seçim cihazda saklanır.
   Liste görünümü her zaman haritanın altında durur. Masaüstünde etiketli işaretler ve dalış davranışı değişmez. */
const roomTask=[['Gelişim aynası ve günlük','stats'],['Okuma ve yazma','read'],['Dinleme ve tekrar','listen'],['Paket sipariş','togo'],['Valiz, bilet ve kültür rotası','bag']]
const mapMobile=()=>matchMedia('(max-width:700px)').matches
let mv={x:0,y:0,z:1},drag=null,dragged=false,sheetOpen=null
function landBox(){const l=main.querySelector('.land');return l?[l.clientWidth||1,l.clientHeight||1]:[1,1]}
function applyView(){
 const p=main.querySelector('.pan'),l=main.querySelector('.land');if(!p||!l)return
 if(!mapMobile()){p.style.transform='';p.style.removeProperty('--z');l.removeAttribute('data-zoomed');return}
 p.style.transform='translate('+mv.x.toFixed(1)+'px,'+mv.y.toFixed(1)+'px) scale('+mv.z.toFixed(3)+')'
 p.style.setProperty('--z',mv.z.toFixed(3));l.toggleAttribute('data-zoomed',mv.z>=1.8)
}
function clampView(){const [w,h]=landBox();mv.z=Math.min(3,Math.max(1,mv.z));mv.x=Math.min(0,Math.max(w-w*mv.z,mv.x));mv.y=Math.min(0,Math.max(h-h*mv.z,mv.y))}
function saveView(){const [w,h]=landBox();s.mapView={fx:+(mv.x/w).toFixed(4),fy:+(mv.y/h).toFixed(4),z:+mv.z.toFixed(3),...(Number.isInteger((s.mapView||{}).sel)?{sel:s.mapView.sel}:{})};save()}
function loadView(){const v=s.mapView||{},[w,h]=landBox();mv={x:(v.fx||0)*w,y:(v.fy||0)*h,z:v.z||1};clampView();applyView()}
function zoomAt(f,cx,cy){const nz=Math.min(3,Math.max(1,mv.z*f));mv.x=cx-(cx-mv.x)*nz/mv.z;mv.y=cy-(cy-mv.y)*nz/mv.z;mv.z=nz;clampView();applyView();saveView()}
function mapControl(a){
 const [w,h]=landBox()
 if(a==='zoomIn')zoomAt(1.5,w/2,h/2)
 else if(a==='zoomOut')zoomAt(1/1.5,w/2,h/2)
 else{mv={x:0,y:0,z:1};applyView();saveView()}
}
document.addEventListener('pointerdown',e=>{
 const l=e.target.closest('.map .land');if(!l||!mapMobile()||route!=='world')return
 drag=drag||{pts:new Map()};drag.pts.set(e.pointerId,[e.clientX,e.clientY]);dragged=false
 drag.start={...mv};drag.first=[...drag.pts.values()].map(p=>[...p])
 if(drag.pts.size===2){const [a,b]=drag.first;drag.dist=Math.hypot(a[0]-b[0],a[1]-b[1]);const r=l.getBoundingClientRect();drag.mid=[(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top]}
})
document.addEventListener('pointermove',e=>{
 if(!drag||!drag.pts.has(e.pointerId))return
 drag.pts.set(e.pointerId,[e.clientX,e.clientY])
 const pts=[...drag.pts.values()]
 if(pts.length===1&&drag.first.length===1){
  const dx=pts[0][0]-drag.first[0][0],dy=pts[0][1]-drag.first[0][1]
  if(Math.abs(dx)+Math.abs(dy)>6)dragged=true
  if(!dragged)return
  mv.x=drag.start.x+dx;mv.y=drag.start.y+dy;clampView();applyView()
 }else if(pts.length===2&&drag.dist){
  dragged=true
  const f=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1])/drag.dist,nz=Math.min(3,Math.max(1,drag.start.z*f)),[cx,cy]=drag.mid
  mv.z=nz;mv.x=cx-(cx-drag.start.x)*nz/drag.start.z;mv.y=cy-(cy-drag.start.y)*nz/drag.start.z;clampView();applyView()
 }
},{passive:true})
function endDrag(e){if(!drag||!drag.pts.has(e.pointerId))return;drag.pts.delete(e.pointerId);if(!drag.pts.size){drag=null;saveView()}else{drag.start={...mv};drag.first=[...drag.pts.values()].map(p=>[...p]);drag.dist=0}}
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag)
addEventListener('resize',()=>{if(route==='world')loadView()})
function sheetHtml(i){
 const [task,r]=roomTask[i]
 return '<div class="sheetHead">'+pic('m'+actors[i],'','')+'<div><h2 id="sheetTitle" tabindex="-1">'+rooms[i]+'</h2><small>Ev sahibi: '+names[actors[i]]+'</small></div></div>'+
  '<dl class="sheetFacts"><dt>Yapılacak iş</dt><dd>'+task+'</dd><dt>Seviye</dt><dd>'+curLevel()+'</dd><dt>Süre</dt><dd>yaklaşık 3 dakika</dd></dl>'+
  flex(link('r'+i,'Gir','primary')+link(r,task,'pill')+btn('sheetClose','Kapat','pill'))
}
function openSheet(i){
 const el=main.querySelector('#sheet');if(!el)return
 el.innerHTML=sheetHtml(i);el.hidden=false;sheetOpen={i,from:document.activeElement}
 main.querySelectorAll('.pin').forEach(p=>p.classList.toggle('sel',+p.dataset.i===i))
 s.mapView={...(s.mapView||{}),sel:i};save()
 history.pushState({dwSheet:i},'',location.href)
 const t=el.querySelector('#sheetTitle');t&&t.focus({preventScroll:true})
}
function closeSheet(fromHistory){
 if(!sheetOpen)return
 const el=main.querySelector('#sheet'),back=sheetOpen.from;sheetOpen=null
 if(el){el.hidden=true;el.innerHTML=''}
 if(!fromHistory&&history.state&&history.state.dwSheet!==undefined)history.back()
 back&&back.isConnected&&back.focus({preventScroll:true})
}
addEventListener('popstate',()=>{if(sheetOpen)closeSheet(true)})
/* Paneldeki bağlantı panelin geçmiş kaydının yerine geçer; geri tuşu odadan doğrudan haritaya döner. */
document.addEventListener('click',e=>{
 const a=e.target.closest('#sheet a[href^="#"]');if(!a)return
 e.preventDefault();sheetOpen=null;location.replace(a.getAttribute('href'))
},true)

/* ---------- Seviye taraması ---------- */
let trial=[]
function placementPage(){
 const j=trial.length
 if(j===12){
  const r=R.placementResult(trial)
  s.suggest=r.level;save()
  const passed=levels.slice(0,r.rank).join(', ')
  const why=r.rank===0?'A1 ikilisinde en az bir yanlış olduğu için başlangıç noktası A1.':
   r.missedPair===null?'Tüm ikilileri doğru yanıtladın. En üst seçenek C2.':
   passed+' ikililerinin ikisini de doğru yanıtladın. '+levels[r.rank]+' ikilisinde en az bir yanlış olduğu için '+levels[r.rank]+' öneriyoruz.'
  return scene(2,'Başlangıç önerin','<h2>'+r.level+' · '+r.correct+' / 12 doğru</h2><p>'+why+'</p><p class="small">Bu kısa tarama yalnızca okuma ve dil bilgisi sorularına dayanır. Konuşma veya yazma başarısını ölçmez ve resmî bir yeterlilik sonucu değildir.</p>'+
   flex(btn('useRank',r.level+' derslerine git','primary')+btn('retryRank','Taramayı tekrarla','pill'))+'<hr><h3>Seviyeyi kendin seç</h3>'+flex(levels.map(l=>btn('pickLevel'+levels.indexOf(l),l,l===r.level?'pill active':'pill')).join('')))
 }
 const [q,yes,...opts]=placement[j],idx=position[j],shown=[...opts];shown.splice(idx,0,yes)
 scene(1,'Seviyemi bul','<div class="line"><b>Okuma ve dil bilgisi · '+levels[Math.floor(j/2)]+'</b><small>'+(j+1)+' / 12</small></div>'+bar(j+1,12,'Tarama ilerlemesi')+'<h2 lang="en">'+q+'</h2>'+shown.map((x,n)=>btn('trial'+n,'<span lang="en">'+x+'</span>')).join('')+link('course','Taramadan çık','pill'))
}

/* ---------- Ünite sınavları ---------- */
const levelOfUnit=u=>u<12?Math.floor(u/2):u-12
const unitLabel=u=>levels[levelOfUnit(u)]+' · '+(u<12?u%2+1:3)+'. ünite'
const passedUnit=u=>R.examPassed(s.exams&&s.exams[u])
let exam={unit:0,picks:[],perms:[]}
function unitBox(u){
 const r=s.exams&&s.exams[u],value=r?'En iyi '+r.best+'/4 · son '+(r.last??r.best)+'/4 · '+r.tries+' deneme':'4 soru · geçiş için 3 doğru'
 return '<article class="unit"><div><small>'+unitLabel(u)+'</small><h3>'+unitNames[u]+'</h3><span>'+(passedUnit(u)?'✓ Geçtin · ':'')+value+'</span></div>'+link('exam'+u,r?'Tekrar çöz':'Sınavı başlat','primary')+'</article>'
}
function examSummary(){
 const n=unitNames.filter((_,u)=>passedUnit(u)).length
 return '<section class="panel"><div class="line"><h2>Ünite sınavları</h2><b>'+n+' / '+unitNames.length+'</b></div>'+bar(n,unitNames.length,'Geçilen ünite sınavları')+
  '<ul class="units">'+unitNames.map((name,u)=>{const r=s.exams&&s.exams[u];return '<li><span>'+unitLabel(u)+' · '+name+'</span><b>'+(r?(passedUnit(u)?'✓ ':'')+'En iyi '+r.best+'/4 · '+r.tries+' deneme':'Henüz denenmedi')+'</b></li>'}).join('')+'</ul></section>'
}
function beginExam(u){
 exam={unit:u,picks:[],perms:Array.from({length:4},()=>R.shuffled(3,Math.random).map(x=>x+1))}
 s.level=levels[levelOfUnit(u)];save()
 showQuestion()
}
function showQuestion(){
 const u=exam.unit,i=exam.picks.length,q=bank[4*u+i]
 scene(1,unitNames[u],'<div class="line"><b>'+unitLabel(u)+'</b><span>Soru '+(i+1)+' / 4</span></div>'+bar(i+1,4,'Sınav ilerlemesi')+'<h2 lang="en">'+q[0]+'</h2>'+
  exam.perms[i].map((c,j)=>btn('choice'+j,'<span lang="en">'+q[c]+'</span>')).join('')+'<div id="explain" role="status"></div>'+link('course','Sınavdan çık','pill'))
}
function chooseExam(j){
 const u=exam.unit,i=exam.picks.length,field=$('#explain')
 if(!field||field.childElementCount||i>=4)return
 const q=bank[4*u+i],pick=exam.perms[i][j],ok=pick===1
 exam.picks.push(pick)
 main.querySelectorAll('[data-a^=choice]').forEach((el,k)=>{el.disabled=true;if(exam.perms[i][k]===1){el.classList.add('rightAnswer');el.insertAdjacentHTML('afterbegin','<b class="mark">✓ Doğru yanıt · </b>')}else if(k===j){el.classList.add('myError');el.insertAdjacentHTML('afterbegin','<b class="mark">✗ Senin seçimin · </b>')}})
 field.innerHTML='<div class="note"><b>'+(ok?'Doğru!':'Yanlış. Doğru yanıt: '+esc(q[1]))+'</b><p>'+q[4]+'</p></div>'+btn('advanceExam',i===3?'Sonucu gör':'Sonraki soru','primary')
 react(ok?'win':'try')
 field.querySelector('button').focus({preventScroll:true});field.scrollIntoView({block:'nearest'})
}
function endExam(){
 const u=exam.unit,result=exam.picks.filter(x=>x===1).length,passed=result>=3
 s.exams=s.exams||{};s.exams[u]=R.examRecord(s.exams[u],result)
 let wrong=''
 exam.picks.forEach((v,i)=>{
  if(v===1)return
  const k=sequence[u*4+i],q=bank[u*4+i]
  schedule(k,true)
  wrong+='<section class="missed"><b lang="en">'+q[0]+'</b><p>Yanıtın · '+esc(q[v])+'<br>Doğru yanıt · '+esc(q[1])+'</p><p>'+q[4]+'</p>'+link('lesson'+k,lessons[k][0]+' dersini aç','pill')+'</section>'
 })
 save()
 const l=levelOfUnit(u),ready=passedUnit(l*2)&&passedUnit(l*2+1),other=passedUnit(l*2)?l*2+1:l*2
 const action=ready?(l===5?link('stats','Gelişimimi gör','primary'):btn('jump'+(l+1),levels[l+1]+' derslerine geç','primary')):link('exam'+other,unitNames[other]+' sınavı','primary')
 scene(2,unitLabel(u),'<h2>'+result+' / 4 doğru</h2><p>'+(passed?'Bu denemede geçtin.':'Bu denemede geçiş için '+(3-result)+' doğru daha gerekiyordu.')+' En iyi sonucun '+s.exams[u].best+'/4, toplam '+s.exams[u].tries+' deneme.'+(s.exams[u].best>=3&&!passed?' Daha önce kazandığın geçiş korunuyor.':'')+'</p>'+
  (ready?'<div class="note">'+levels[l]+' seviyesinin iki ünite sınavını da geçtin.'+(l===5?' C2 sonuna ulaştın. Gelişimini inceleyebilirsin.':' Sonraki seviye: '+levels[l+1]+'.')+'</div>':'<p>Seviye geçiş önerisi için iki ünite sınavını da geç.</p>')+
  '<p class="small">Sınavlar XP kazandırmaz. Yanlış yanıtladığın konular 10 dakika sonra tekrar planına girer.</p>'+
  flex(action+btn('retryExam','Yeniden çöz','pill')+link('course','Derslere dön','pill'))+(wrong?'<hr><h3>Tekrar önerileri</h3>'+wrong:''))
 if(passed)react('win')
}

/* ---------- Tekrar planı ---------- */
function schedule(k,wrong){s.plan=s.plan||{};s.plan[k]=R.nextLessonReview(s.plan[k],wrong,nowMs());save()}
function queue(){
 const due=R.dueEntries(s.plan,nowMs()),next=R.nextEntry(s.plan)
 return '<div class="panel"><div class="line"><b>Tekrar planım</b>'+link('placement','Seviyemi bul','pill')+'</div>'+
  (due.length?'<p>Şimdi '+due.length+' ders seni bekliyor.</p>'+flex(due.map(([k])=>link('lesson'+k,lessons[k][0],'pill')).join('')):
   next?'<p>Sıradaki ders tekrarı · '+lessons[next[0]][0]+' · '+fmt(next[1].due)+'</p>':'<p>Bir ders bitir. Zorlandığın derslere 10 dakika sonra, başarılı olduklarına 1, 3, 7, 14 ve 30 gün aralıklarla döneriz.</p>')+
  voiceSummary()+(s.suggest?'<small>Son seviye taraması önerin · '+s.suggest+'</small>':'')+'</div><hr>'
}

/* ---------- Dersler ---------- */
const courseArt=[9,16,3,23,1,22,8,17,21,24,18,5,23,6,3,19,8,1,17,5,6,7,9,1]
function course(){
 const l=levels.includes(s.level)?s.level:'A1',base=levels.indexOf(l)*4
 const cards=offset=>grid(Array.from({length:4},(_,j)=>{
  const k=base+j+offset,r=lessons[k]
  return link('lesson'+k,pic(offset?'m'+r[13]:'o'+courseArt[k])+'<b>'+r[0]+'</b><small>'+(all().has('lesson'+k)?'✓ Tamamlandı':(offset===48?'Sahne':offset?(j%2?'Diyalog':'Hikâye'):'')+(offset?' · 4 adım':'3 alıştırma')+' · 20 XP')+'</small>','card')
 }).join(''))
 const count=sequence.filter(k=>levelOf(k)===l&&all().has('lesson'+k)).length
 page('İngilizce dersleri',queue()+'<div class="flex" role="group" aria-label="Seviye seç">'+levels.map(v=>btn('level'+v,v,v===l?'primary':'pill',' aria-pressed="'+(v===l)+'"')).join('')+'</div>'+
  '<hr><div class="line"><h2>Temel çalışmalar</h2><b>'+l+' · '+count+' / 12 ders</b></div>'+bar(count,12,l+' ders ilerlemesi')+cards(0)+unitBox(base/2)+
  '<hr><h2>Hikâyeler ve diyaloglar</h2><p>Oku, dinle ve kendi yanıtını yaz.</p>'+cards(24)+unitBox(base/2+1)+
  '<hr><h2>Gerçek hayattan sahneler</h2><p>Komşular, rezervasyonlar, provalar ve yolculuklar: her rehberle yeni bir sahne.</p>'+cards(48)+unitBox(12+base/4)+
  '<hr>'+flex(link('write','Yazma atölyesi','primary')+link('speak','Dinle ve tekrarla','pill')+link('chat','Kiki ile sohbet','pill')+link('games','Mini oyunlar','pill')+link('motion','Karakter hareketleri','pill'))+
  '<p class="small">Bu set 6 seviye, 18 ünite ve 72 örnek dersten oluşur. Resmî bir yeterlilik sınavı veya tam kapsamlı müfredat değildir.</p>')
}
let L={k:0,phase:0,wrong:false}
function lesson(k){
 const total=k>=24?4:3,row=lessons[k],[name,line,q,a,b,c,g,x,y,z]=row
 s.level=levelOf(k);save()
 const phase=L.phase
 let part
 if(phase<2){
  const opts=[[a,b,c],[x,y,z]][phase],pos=(k+phase+1)%3,order=[1,2];order.splice(pos,0,0)
  part='<div class="note" lang="en">'+(phase?g:line)+'</div><h2>'+(phase?'Boşluğu tamamla':'<span lang="en">'+q+'</span>')+'</h2>'+order.map(o=>btn('answer'+o,'<span lang="en">'+opts[o]+'</span>')).join('')
 }else if(phase===2){
  part='<h2>Duyduğunu yaz</h2><p>İlk cümleyi dinle ve İngilizce yaz. Büyük/küçük harf ve noktalama önemli değil, kelime sırası önemli.</p>'+(hasRecording(k)?player('voice/'+k+'.mp3',k,name+' ders kaydı'):'<div class="player">'+flex(btn('speakLine','Cümleyi dinle','primary')+btn('speakSlow','Yavaş dinle','pill')+btn('stopAudio','Durdur','pill'))+'<p class="small">Bu sahnede kayıt yerine cihazının İngilizce sesi kullanılır; ses yalnızca düğmeye bastığında çalar.</p></div>')+
   '<label for="dict">Dinlediğin cümle</label><textarea id="dict" lang="en" autocomplete="off" spellcheck="false"></textarea>'+flex(btn('submitDict','Kontrol et','primary')+btn('reveal','Cümleyi göster','pill'))
 }else{
  part='<h2>Kendi cümleni yaz</h2><p>'+row[11]+'</p><label for="own">İngilizce yanıtın</label><textarea id="own" lang="en" maxlength="700"></textarea>'+btn('compare','Örnekle karşılaştır','primary')+
   '<small>Bu bölüm öz değerlendirme içindir. Yanıtın puanlanmaz ve kaydedilmez.</small>'+mentorBox()
 }
 scene(phase===2?0:k>=24?+row[13]:1,name,'<div class="line">'+link('course','← Dersler')+'<b>'+levelOf(k)+' · '+(phase+1)+' / '+total+'</b></div>'+bar(phase+1,total,'Ders adımı')+part+'<div id="hint" role="status" aria-live="polite"></div>')
}
function lessonClick(action,n){
 const k=L.k,row=lessons[k],hint=$('#hint')
 if(!hint)return
 if(action.startsWith('answer')){
  const b=main.querySelector('[data-a=answer'+n+']')
  if(n!==0){
   L.wrong=true;schedule(k,true);react('try')
   b.disabled=true;b.classList.add('myError');b.insertAdjacentHTML('afterbegin','<b class="mark">✗ Olmadı · </b>')
   hint.innerHTML='<div class="note warn"><b>Bu seçenek uymuyor.</b> '+(L.phase?'İpucu: '+row[10]:'Metni tekrar oku ve farklı bir seçenek dene.')+'</div>'
   return
  }
  react('win');main.querySelectorAll('[data-a^=answer]').forEach(x=>x.disabled=true)
  b.classList.add('rightAnswer');b.insertAdjacentHTML('afterbegin','<b class="mark">✓ Doğru · </b>')
  hint.innerHTML='<div class="note"><b>Doğru!</b> '+(L.phase?row[10]:'Metinde bu bilgi açıkça geçiyor.')+'</div>'+btn('nextPart','Devam et','primary')
  hint.querySelector('button').focus({preventScroll:true})
 }else if(action==='nextPart'){L.phase++;lesson(k);focusTitle()}
 else if(action==='speakLine'||action==='speakSlow'){
  if(s.mute){hint.textContent='Sesli okuma ayarlardan kapatılmış. Cümleyi göster düğmesini kullanabilirsin.';return}
  const ok=M.speak(R.firstSentence(row[1])+'.',{rate:action==='speakSlow'?.6:.86,onError:()=>{hint.textContent='İngilizce sistem sesi kullanılamadı. Cümleyi göster düğmesini kullanabilirsin.'}})
  if(!ok)hint.textContent='Bu tarayıcı sesli okumayı desteklemiyor. Cümleyi göster düğmesini kullanabilirsin.'
 }
 else if(action==='reveal'){hint.innerHTML='<div class="note"><b>Cümle:</b> <span lang="en">'+esc(R.firstSentence(row[1]))+'.</span></div>'}
 else if(action==='submitDict'){
  const v=$('#dict').value
  if(!v.trim()){hint.textContent='Önce duyduğun cümleyi yaz.';return}
  if(!R.dictationMatches(v,R.firstSentence(row[1]))){L.wrong=true;schedule(k,true);react('try');hint.innerHTML='<div class="note warn"><b>Henüz eşleşmedi.</b> Kaydı yeniden dinle veya cümleyi göster.</div>';return}
  react('win')
  if(k>=24){L.phase=3;lesson(k);focusTitle();return}
  finishLesson(k)
 }else if(action==='compare'){
  const value=$('#own').value.trim()
  if(!/[a-z]/i.test(value)){hint.textContent='Önce İngilizce bir yanıt yaz.';return}
  hint.innerHTML='<div class="note"><b>Örnek yanıt</b><p lang="en">'+esc(row[12])+'</p>Senin cümlen de istenen bilgiyi veriyor mu? Farklı kelimeler kullanabilirsin; örnekle aynı olması gerekmez.</div>'+flex(btn('revise','Düzenle','pill')+btn('finish','Karşılaştırdım, bitir','primary'))
  $('#own').readOnly=true
 }else if(action==='revise'){hint.innerHTML='';$('#own').readOnly=false;$('#own').focus()}
 else if(action==='finish')finishLesson(k)
}
function finishLesson(k){
 const row=lessons[k],i=sequence.indexOf(k),next=studyOrder[studyOrder.indexOf(k)+1],gained=award('lesson'+k,true)
 schedule(k,false)
 const plan=s.plan[k]
 const reviewMsg=L.wrong?'Bu derste zorlandığın bir adım oldu. '+fmt(plan.due)+' itibarıyla tekrar listende.':'Sıradaki tekrar · '+fmt(plan.due)
 scene(2,'Ders tamamlandı','<h2>'+row[0]+'</h2><div class="note">'+(gained?'<b>+20 XP</b> kazandın.':'Bu dersten bugün XP aldın; tekrar bitirmek ek XP vermez.')+'<br>'+reviewMsg+'</div><p lang="en">'+row[1]+'</p>'+
  flex(((i+1)%4===0?link('exam'+Math.floor(i/4),'Ünite sınavı','primary'):'')+(next!==undefined?link('lesson'+next,'Sonraki ders',(i+1)%4===0?'pill':'primary'):link('stats','Gelişimim','pill'))+link('course','Dersler','pill')))
 react('win')
}

/* ---------- Konuşma tekrarı (Nino) ---------- */
let track=0
const voiceName=i=>names[voices[Math.floor(i/3)]]+' · '+(i%3+1)+'. cümle'
function dueVoice(){return R.dueEntries(s.voiceReview,nowMs()).map(([i])=>+i)}
function planVoice(i,hard){s.voiceReview=s.voiceReview||{};s.voiceReview[i]=R.nextVoiceReview(s.voiceReview[i],hard,nowMs());save()}
function voiceSummary(){
 const due=dueVoice()
 if(due.length)return '<div class="voiceSummary"><b>Konuşma tekrarı · '+due.length+'</b>'+btn('rehearse'+due[0],voiceName(due[0])+' →','pill')+'</div>'
 const next=R.nextEntry(s.voiceReview)
 return next?'<p class="voiceSummary">Sıradaki konuşma tekrarı · '+voiceName(+next[0])+' · '+fmt(next[1].due)+'</p>':''
}
function practice(){
 const idx=voices[Math.floor(track/3)],seen=s.practised||[],done=seen.includes(track),start=track-track%3,count=Math.min(3,examples.length-start)
 scene(idx,'Dinle ve tekrarla','<div class="cast" role="group" aria-label="Karakter seç">'+voices.map((v,j)=>'<button type="button" aria-pressed="'+(idx===v)+'" data-a="voice'+j+'">'+pic('m'+v)+'<span>'+names[v]+'</span></button>').join('')+'</div>'+
  '<div class="line"><b>Dinleyip değerlendirdiklerim</b><span>'+seen.length+' / 13</span></div>'+bar(seen.length,13,'Çalışılan cümleler')+
  '<div class="studio"><div class="flex" role="group" aria-label="Cümle seç">'+Array.from({length:count},(_,n)=>btn('sample'+(start+n),(seen.includes(start+n)?'✓ ':'')+'Cümle '+(n+1),track===start+n?'primary':'pill',' aria-pressed="'+(track===start+n)+'"')).join('')+'</div>'+
  '<p>'+(done?'Bu cümleyi çalıştın. Yeniden dinleyebilirsin.':'Önce dinle. Sonra aynı ritimle söyle.')+'</p>'+player('echo'+track+'.mp3','echo'+track,voiceName(track)+' örnek kaydı')+
  '<details><summary>Metni göster ve vurgu ipucu</summary><h2 lang="en">'+examples[track]+'</h2><p>'+focusTips[track]+'</p></details></div>'+
  flex(btn('rec','Kaydı başlat','primary')+btn('pronounce','Söyle ve kelimeleri kontrol et','pill'))+
  '<div id="analysis" role="status" aria-live="polite"></div><small>“Söyle ve kelimeleri kontrol et” tarayıcının konuşma tanıma hizmetini kullanır; bu hizmet sesi tarayıcı üreticisinin sunucusuna gönderebilir ve internet gerektirebilir. Sonuç bir telaffuz puanı değildir.</small>'+
  '<div id="voiceInfo">'+voiceSummary()+'</div><hr><div id="voiceHistory"></div><div id="playback">Ses kaydın yalnızca bu sayfada, tarayıcı belleğinde kalır; örnek değişince veya sayfadan ayrılınca silinir. En fazla 30 saniye kayıt yapabilirsin.</div>'+
  flex(link('listen','Nino ile dikte','pill')+link('chat','Kiki ile sohbet','pill')))
 voiceHistory()
}
function updateVoice(hard){planVoice(track,hard);const info=$('#voiceInfo');if(info)info.innerHTML=voiceSummary()}
function pronunciation(){
 const el=$('#analysis')
 if(!M.canRecognize()){el.textContent='Bu tarayıcıda konuşma tanıma yok. Kaydını örnekle karşılaştırabilir veya metni okuyabilirsin.';return}
 if(M.isRecording()){toast('Önce devam eden kaydı bitir.');return}
 el.textContent='Dinliyorum… İngilizce cümleyi söyle.'
 M.recognize({
  onResult(raw){if(!el.isConnected)return;const r=R.compareWords(examples[track],raw);el.textContent='Sırayla eşleşen kelimeler · '+r.matched+' / '+r.total+(r.missing.length?'\nDuyulmayanlar · '+r.missing.join(', '):'')+(r.extra.length?'\nEk duyulanlar · '+r.extra.join(', '):'')+'\nDuyulan cümle · '+raw;updateVoice(!r.exact);el.textContent+=r.exact?'\nTam eşleşme. Tekrar planın güncellendi.':'\nKelime uyuşmazlığı var. 10 dakika sonra tekrar önerildi.'},
  onError(kind){if(!el.isConnected)return;el.textContent=kind==='not-allowed'||kind==='service-not-allowed'?'Mikrofon izni verilmedi. Bu bir yanlış cevap sayılmadı; kaydı başlatarak ya da metni okuyarak devam edebilirsin.':kind==='no-speech'?'Ses duyulmadı. Mikrofona yaklaşıp yeniden dene. Planın değişmedi.':kind==='network'?'Konuşma tanıma hizmetine ulaşılamadı. Planın değişmedi.':'Ses tanınamadı. Planın değişmedi; kayıtla çalışabilirsin.'},
  onEnd(){if(el.isConnected&&el.textContent.startsWith('Dinliyorum'))el.textContent='Ses alınamadı. Bir kez daha dene.'}
 })
}
/* Ses kayıtlarını saklama (isteğe bağlı): yalnızca bu cihazda, IndexedDB'de. Sunucuya gönderilmez.
   Saklama kapalıyken kayıt yalnızca sayfa belleğinde kalır. Her kayıt ayrı silinebilir. */
const vstore={
 db:null,
 open(){if(this.db)return Promise.resolve(this.db);return new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('none'));const r=indexedDB.open('dialoworld-voice',1);r.onupgradeneeded=()=>{const st=r.result.createObjectStore('clips',{keyPath:'id',autoIncrement:true});st.createIndex('track','track')};r.onsuccess=()=>{this.db=r.result;ok(this.db)};r.onerror=()=>no(r.error)})},
 tx(mode,fn){return this.open().then(db=>new Promise((ok,no)=>{const t=db.transaction('clips',mode),st=t.objectStore('clips');const out=fn(st);t.oncomplete=()=>ok(out&&out.result!==undefined?out.result:undefined);t.onerror=()=>no(t.error)}))},
 put(track,blob){return this.tx('readwrite',st=>st.add({track,at:Date.now(),blob}))},
 list(track){return this.tx('readonly',st=>st.index('track').getAll(track))},
 all(){return this.tx('readonly',st=>st.getAll())},
 del(id){return this.tx('readwrite',st=>st.delete(id))},
 clear(){return this.tx('readwrite',st=>st.clear())}
}
let voiceUrls=[]
function voiceHistory(){
 const el=$('#voiceHistory');if(!el)return
 voiceUrls.forEach(u=>URL.revokeObjectURL(u));voiceUrls=[]
 const head='<h3>Kayıt saklama</h3><p class="small">Kayıtların yalnızca bu cihazda saklanır, sunucuya gönderilmez. Aynı cümlenin eski ve yeni kaydını tarihleriyle dinleyebilirsin.</p>'+
  flex(btn('keepVoice',s.keepVoice?'Saklama açık · kapat':'Kayıtlarımı bu cihazda sakla',s.keepVoice?'primary':'pill',' aria-pressed="'+!!s.keepVoice+'"'))
 vstore.list(track).then(list=>{
  if(!el.isConnected)return
  el.innerHTML=head+(list.length?'<ul class="vlist">'+list.sort((a,b)=>b.at-a.at).map(c=>{const u=URL.createObjectURL(c.blob);voiceUrls.push(u);return '<li><small>'+esc(fmt(c.at))+'</small><audio controls src="'+u+'" aria-label="'+esc(fmt(c.at))+' tarihli kaydın"></audio>'+btn('vdel'+c.id,'Sil','pill')+'</li>'}).join('')+'</ul>'+btn('vclear','Bu cihazdaki tüm kayıtlarımı sil','pill'):s.keepVoice?'<p class="small">Bu cümle için saklanmış kayıt yok.</p>':'')
 }).catch(()=>{if(el.isConnected)el.innerHTML=head+'<p class="small">Bu tarayıcıda kayıt saklanamıyor. Kayıtların yalnızca sayfa açıkken durur.</p>'})
}
function micIntro(b){
 openModal('<h2>Mikrofon neden gerekli?</h2><p>Kendi sesini kaydedip örnekle karşılaştırman için. Mikrofon yalnızca düğmeye bastığında açılır, en fazla 30 saniye kaydeder ve sayfadan ayrılınca kapanır.</p><p>Kayıt sunucuya gönderilmez. Saklamayı açmazsan sayfa kapanınca silinir.</p>'+
  flex(btn('micGo','İzin iste ve kaydet','primary',' data-first')+link('write','Yazarak devam et','pill')+btn('close','Vazgeç','pill')),'Mikrofon izni')
}
function recordToggle(b){
 if(M.isRecording()){M.stopRecording();return}
 if(!s.micInfo){micIntro(b);return}
 if(M.isRecognizing()){toast('Önce kelime kontrolünün bitmesini bekle.');return}
 const holder=$('#playback'),id=track
 b.disabled=true
 M.startRecording({maxMs:30000,cancelled:()=>!holder.isConnected,
  onStart(){b.disabled=false;b.textContent='Durdur';holder.textContent='Kayıt sürüyor… 30 sn'},
  onTick(sec){if(holder.isConnected&&M.isRecording())holder.textContent='Kayıt sürüyor… '+sec+' sn kaldı'},
  onStop(clip,url){
   if(s.keepVoice&&clip)vstore.put(id,clip).then(voiceHistory).catch(()=>toast('Kayıt bu cihazda saklanamadı.'))
   if(!holder.isConnected)return
   b.textContent='Tekrar kaydet'
   holder.innerHTML='<b>Senin kaydın</b><audio controls src="'+url+'" aria-label="Senin kaydın"></audio>'+flex(btn('compareSound','Önce örneği, sonra kaydımı dinle','primary')+btn('deleteClip','Kaydı sil','pill')+btn('difficult','Zorlandım','pill')+btn('heard','Rahat söyledim','pill'))+'<div class="rhythm9" role="status">Süre ölçülüyor…</div>'
   const slotEl=holder.querySelector('.rhythm9')
   M.analyse(clip,references[id]).then(({mine,ref})=>{
    if(!slotEl.isConnected)return
    if(!mine||!ref){slotEl.textContent='Net bir ses aralığı bulamadım (kayıt sessiz olabilir). Mikrofona yaklaşarak tekrar dene.';return}
    const max=Math.max(ref.duration,mine.duration)
    const tip=mine.pauses>ref.pauses?'Fazladan durakladığın bölümleri dinle. Önce sözcükleri ikişerli gruplar hâlinde söyle.':mine.duration<ref.duration*.75?'Cümlen örnekten kısa. Kelime sonlarını dinleyerek tekrar dene.':mine.duration>ref.duration*1.3?'Cümlen örnekten uzun. Sözcükler arasındaki geçişlere dikkat et.':'Süreler birbirine yakın. Bu kez vurgulu kelimeleri dinle.'
    slotEl.innerHTML='<h3>Konuşma ritmi</h3>'+wave('Örnek (normal hız)',ref,max,'#008477')+wave('Sen',mine,max,'#8650bd')+'<p>'+tip+'</p><small>Çizgi uzunluğu ilk ve son belirgin ses arasındaki süreyi gösterir. En az 0,30 saniyelik düşük ses aralıkları duraklama sayılır. Gürültü ölçümü etkileyebilir; bu bir aksan veya telaffuz notu değildir.</small>'
   }).catch(()=>{if(slotEl.isConnected)slotEl.textContent='Bu tarayıcıda süre analizi yapılamadı. İki kaydı dinleyerek karşılaştırabilirsin.'})
  },
  onError(kind){
   b.disabled=false;b.textContent='Kaydı başlat'
   if(!holder.isConnected)return
   if(kind==='denied'){holder.innerHTML='<p>Mikrofon izni verilmedi. Bu yanlış cevap sayılmadı.</p>'+flex(link('write','Yazarak devam et','pill')+btn('rec','Tekrar izin iste','pill'));return}
   holder.textContent=kind==='denied'?'':kind==='nodevice'?'Mikrofon bulunamadı. Örneği dinleyip metni okuyarak çalışabilirsin.':kind==='unsupported'?'Bu tarayıcı ses kaydını desteklemiyor veya bağlantı güvenli değil (HTTPS/localhost gerekir).':'Kayıt başlatılamadı. Sayfayı yenileyip tekrar dene.'
  }
 })
}
function wave(label,r,max,colour){
 const w=300*r.duration/max,n=Math.min(95,r.values.length)
 const path=Array.from({length:n},(_,i)=>{
  const p=Math.floor(i*r.values.length/n),end=Math.max(p+1,Math.floor((i+1)*r.values.length/n))
  const y=17*Math.sqrt(Math.max(...r.values.slice(p,end))/r.peak)
  return 'M'+((i+.5)*w/n).toFixed(2)+' '+(20-y).toFixed(1)+'v'+(2*y).toFixed(1)
 }).join('')
 return '<div class="measure"><b>'+label+'</b><span>'+r.duration.toFixed(2).replace('.',',')+' sn · '+r.pauses+' duraklama</span></div><svg aria-hidden="true" viewBox="0 0 300 40"><path stroke="'+colour+'" stroke-width="2" stroke-linecap="round" d="'+path+'"/></svg>'
}

/* ---------- Kiki ile sohbet ---------- */
let topic=0,live=false,dialogue=[]
const tutorNote='Yapay zekâya gönderilen metin sunucu üzerinden OpenAI hizmetine iletilir ve ücretli olabilir. Kişisel bilgi yazma.'
function chat(draft){
 const [name,goal,...steps]=sessions[topic],n=dialogue.length/2,end=!live&&n>=3
 scene(3,name,'<div class="flex" role="group" aria-label="Seviye ve senaryo">'+levels.map((v,i)=>btn('topic'+i,v,i===topic?'primary':'pill',' aria-pressed="'+(i===topic)+'"')).join('')+'</div>'+
  '<p class="brief"><b>'+levels[topic]+' · '+name+'</b><br>'+goal+'</p><div class="line"><b>'+(live?'Serbest sohbet (yapay zekâ)':'Rehberli pratik · '+Math.min(n,3)+' / 3')+'</b>'+btn('modeSwitch',live?'Rehberli moda dön':'Modu değiştir','pill')+'</div>'+
  (live?'<small>'+tutorNote+'</small>':bar(Math.min(n,3),3,'Sohbet ilerlemesi'))+
  '<div id="history" aria-live="polite" tabindex="0" aria-label="Sohbet geçmişi">'+[steps[0][0],...dialogue].map((v,i)=>'<div class="'+(i%2?'reply':'note')+'"><small>'+(i%2?'Sen':'Kiki')+'</small><br><span lang="en">'+esc(v)+'</span></div>').join('')+'</div>'+
  (end?'<div class="note">Üç konuşma turunu tamamladın.</div>'+btn('topic'+((topic+1)%6),topic<5?'Sonraki senaryo':'İlk senaryoya dön','primary'):
   '<form id="talk" novalidate><label for="msg">İngilizce yanıtın</label><input id="msg" type="text" lang="en" maxlength="300" autocomplete="off" placeholder="İngilizce yanıtını yaz"><div id="guide" role="status" aria-live="polite"></div>'+flex('<button class="primary">Gönder</button>'+btn('dictate','Sesle yaz','pill'))+'</form>'+
   (!live?'<details><summary>Örnek yanıt</summary><p lang="en">'+steps[n][1]+'</p></details><small>Rehberli mod yanıttaki anahtar kelimeleri kontrol eder; anlamı veya telaffuzu değerlendirmez. Farklı doğru ifadeleri tanımayabilir.</small>':''))+
  flex(btn('say','Kiki’yi dinle','pill')+btn('stopAudio','Sesi durdur','pill')+btn('reset','Baştan başla','pill')+link('write','Yazma atölyesi','pill'))+
  '<small>Senaryoyu veya modu değiştirmek bu sohbeti sıfırlar; sıfırlamadan önce onay istenir. Sesle yazma tarayıcının konuşma hizmetini kullanabilir.</small>')
 const h=$('#history');h.scrollTop=h.scrollHeight
 if(draft&&$('#msg'))$('#msg').value=draft
}
function changeChat(fn,what){
 if(!dialogue.length)return fn()
 askConfirm(what+' Kiki ile şu ana kadarki '+dialogue.length/2+' turluk sohbet sıfırlanacak.','Sıfırla ve devam et',fn)
}
async function sendChat(form){
 const input=$('#msg'),guide=$('#guide')
 if(!input||input.readOnly)return
 const t=input.value.trim(),n=dialogue.length/2,steps=sessions[topic].slice(2)
 if(!t){guide.textContent='Önce İngilizce bir yanıt yaz.';input.focus();return}
 if(!R.hasEnglish(t)){guide.textContent='İngilizce bir yanıt yaz.';return}
 let res
 if(!live){
  if(!R.chatAccepts(steps[n][2],t)){react('try');guide.innerHTML='Bu yanıtı soruyla eşleştiremedim. İpucu: örnek yanıta göz at veya soruya doğrudan yanıt ver. Sıra ilerlemedi.';return}
  res=n===2?steps[3]:steps[n+1][0]
 }else{
  input.readOnly=true;guide.textContent='Kiki düşünüyor…';react('think',24000)
  try{res=await DW.api.tutor({kind:'chat',level:levels[topic],opening:steps[0][0],turns:[...dialogue,t].slice(-9)})}
  catch(e){if(!form.isConnected)return;input.readOnly=false;guide.innerHTML=esc(e.message)+' Taslağın korunuyor. '+btn('offline','Rehberli moda dön','pill');return}
  input.readOnly=false
 }
 if(!form.isConnected)return
 dialogue.push(t,res);chat()
 if(n===2)award(topic?'chat'+topic:'chat')
 $('#msg')&&$('#msg').focus()
}

/* ---------- Yazma ---------- */
function mentorBox(){
 return '<section class="mentor"><h3>Lexi’nin önerileri</h3><small>'+(A.online?'Yerel kontrol cihazında çalışır. “Yapay zekâya gönder” yalnızca sen bastığında metni, yönergeyi ve seviyeyi gönderir. '+tutorNote:'Bu dosyada yerel kontrol çalışır. Yapay zekâ yorumu için sunuculu sürüm gerekir.')+'</small>'+
  flex(btn('localTips','Yerel kontrol','pill')+(A.online?btn('askLexi','Yapay zekâya gönder','pill'):''))+'<div id="mentorResult" role="status" aria-live="polite"></div></section>'
}
async function writingAdvice(ai){
 const field=$('#own')||$('#writing'),out=$('#mentorResult'),t=field.value.trim()
 if(!t){out.textContent='Önce bir cümle yaz.';return}
 const story=field.id==='own',k=L.k
 if(!ai){const issues=R.writingIssues(t);out.textContent=issues.length?issues.join('\n'):'Temel kurallarda uyarı yok. Bu kontrol anlamı ve tüm dil bilgisi hatalarını değerlendirmez. '+(story?'Yanıtını görevde istenen bilgiyle karşılaştır.':'Yer, etkinlik ve duygu ayrıntılarını kontrol et.');return}
 const token=out.dataset.job=String(performance.now())
 out.textContent='Lexi metni inceliyor…'
 try{
  const reply=await DW.api.tutor({kind:'write',level:story?levelOf(k):s.level||'A1',task:story?lessons[k][11]:'Describe your perfect holiday in at least three sentences.',text:t})
  if(out.isConnected&&out.dataset.job===token&&field.value.trim()===t)out.textContent=reply
 }catch(e){if(out.isConnected&&out.dataset.job===token)out.textContent=e.message+' Yerel kontrol sonucu: '+(R.writingIssues(t).join(' ')||'Temel kurallarda uyarı yok.')}
}
function writePage(){
 scene(1,'Yazma atölyesi','<h2 lang="en">Describe your perfect holiday.</h2><p>Hayalindeki tatili en az üç İngilizce cümleyle anlat. Nereye giderdin? Ne yapardın? Nasıl hissederdin?</p><label for="writing">Metnin</label><textarea id="writing" lang="en" maxlength="500" placeholder="I would like to visit…">'+esc(s.draft||'')+'</textarea><div id="count" class="small">'+(s.draft||'').length+' / 500</div>'+
  btn('check','Yazımı kontrol et','primary')+'<p id="response" role="status" aria-live="polite"></p>'+mentorBox()+(M.canRecognize()?'':'<small>Bu tarayıcıda sesle yazma yok; klavyeyle yazabilirsin.</small>'))
}
function feedback(t){
 const issues=R.writingIssues(t),count=R.sentenceCount(t),out=$('#response')
 out.textContent=count+' tamamlanmış cümle. '+(count<3?'En az üç cümle yaz. ':'')+(issues.length?'Kontrol et: '+issues.join(' '):count>=3?'Temel kurallarda uyarı yok. Bu kontrol anlamı ve tüm dil bilgisi hatalarını değerlendirmez.':'')
 if(count>=3&&!issues.length)award('write')
}

/* ---------- Kelimeler ---------- */
let filtered=false,quiz=null,reviewIdx=0,chosen=null
const matched=new Set()
function book(){
 page('Kelime defterim',(A.memberId?'<p class="note">Görevlerde kaydettiğin kelimeler DialoPal defterinde. '+link('wreview','Kelime tekrarı ve zor kelimeler','pill')+'</p>':'')+flex(link('review','Akıllı tekrar','primary')+link('games','Mini oyunlar','pill')+link('match','Kelime oyunu','pill')+btn('filter',filtered?'Tüm kelimeler':'Kaydettiklerim','pill',' aria-pressed="'+filtered+'"'))+
  '<hr><label for="search">Türkçe veya İngilizce ara</label><input type="search" id="search" autocomplete="off" placeholder="ör. köprü veya bridge"><div id="list" aria-live="polite"></div>')
 listWords()
}
function listWords(){
 const q=$('#search').value
 const items=vocab.map((w,i)=>[w,i]).filter(([w,i])=>(!filtered||s.words.includes(i))&&R.wordMatches(w,q))
 $('#list').innerHTML=items.length?grid(items.map(([[w,t],i])=>'<div class="card"><h2 lang="en">'+w+'</h2>'+t+'<hr>'+flex(btn('mark'+i,s.words.includes(i)?'★ Kayıtlı':'☆ Kaydet','pill',' aria-pressed="'+s.words.includes(i)+'" aria-label="'+w+' '+(s.words.includes(i)?'kaydını kaldır':'kaydet')+'"')+link('word'+i,'Çalış','pill'))+'</div>').join('')):
  '<div class="empty">'+(filtered&&!s.words.length?'Henüz kaydettiğin kelime yok. Bir kartta “Kaydet” seç.':'Eşleşen kelime yok. Aramayı kısaltmayı dene.')+'</div>'
}
function word(i){
 const j=(i+1)%3,answers=[vocab[(i+5)%vocab.length][1],vocab[(i+7)%vocab.length][1]];answers.splice(j,0,vocab[i][1])
 choices([1,route==='review'?'Akıllı tekrar':'Kelime çalışması','<span lang="en">'+vocab[i][0]+'</span> kelimesinin Türkçesi nedir?',answers,j,vocab[i].join(' • '),i])
}
function match(){
 scene(1,'Kelime eşleştirme','<p>Önce İngilizce kelimeyi, sonra Türkçe karşılığını seç.</p><div class="pairs">'+[0,2,1,0,2,3,3,1].map((n,i)=>'<button type="button" class="option'+(chosen===n&&i%2===0?' active':'')+'" data-a="pair'+i+'" '+(matched.has(n)?'disabled aria-label="'+vocab[n][i%2]+', eşleşti"':'aria-pressed="'+(chosen===n&&i%2===0)+'"')+(i%2?'':' lang="en"')+'>'+(matched.has(n)?'✓ ':'')+vocab[n][i%2]+'</button>').join('')+'</div>'+
  bar(matched.size,4,'Eşleşen çiftler')+'<div id="feedback" role="status" aria-live="polite"></div>'+(matched.size===4?link('book','Deftere dön','primary'):''))
}

/* ---------- Çoktan seçmeli görevler ---------- */
function choices(q,art){
 quiz={q,first:true}
 const audioFile=route==='cave'?'key.mp3':['listen','audio'].includes(route)?'city.mp3':null
 scene(q[0],q[1],'<div class="label">Doğru yanıtı seç</div>'+(audioFile?player(audioFile,audioFile.slice(0,-4),q[1]+' kaydı'):'')+'<div class="question">'+q[2]+'</div>'+q[3].map((x,i)=>btn('pick'+i,'<span class="letter">'+'ABCD'[i]+'</span> '+x)).join('')+'<div id="feedback" role="status" aria-live="polite"></div>'+
  (route==='listen'?'<hr><label for="dictation">Duyduğun ilk cümleyi yaz</label><input type="text" id="dictation" lang="en" autocomplete="off">'+flex(btn('dict','Yazdığımı kontrol et','pill')+link('speak','Nino ile dinle ve tekrarla','pill'))+'<div id="dictresult" role="status" aria-live="polite"></div>':''),art)
}
function pick(n,b){
 const q=quiz.q,ok=n===q[4],i=q[6],wordRoute=route==='review'||/^word\d/.test(route)
 if(!ok){
  react('try');quiz.first=false
  if(Number.isInteger(i)&&!s.miss.includes(i)){s.miss.push(i);save()}
  b.disabled=true;b.classList.add('myError');b.insertAdjacentHTML('afterbegin','<b class="mark">✗</b> ')
  $('#feedback').innerHTML='<div class="note warn"><b>Olmadı, tekrar dene.</b> İpucu: '+q[5]+'</div>';return
 }
 if(wordRoute&&quiz.first)s.miss=s.miss.filter(j=>j!==i)
 if(route==='review')reviewIdx++
 save()
 const id=route.startsWith('land')||route.startsWith('word')||Object.hasOwn(test,route)||route==='review'?route:null
 if(id)award(id)
 const idx=stages.indexOf(route)
 if(idx>=0){scene(q[0],idx===4?'Büyük Keşif':'Bölüm tamamlandı',stageResult(idx),idx<4?'a'+idx:'01');react('win');focusTitle();return}
 main.querySelectorAll('[data-a^=pick]').forEach(x=>x.disabled=true)
 b.classList.add('rightAnswer');b.insertAdjacentHTML('afterbegin','<b class="mark">✓</b> ')
 const next=route==='review'?btn('again','Sıradaki kelime','primary'):route.startsWith('land')?link('passport','Damgayı gör','primary'):route.startsWith('word')?link('book','Deftere dön','primary'):link('world','Dünyaya dön','primary')
 $('#feedback').innerHTML='<div class="note"><b>Doğru!</b> '+q[5]+(wordRoute&&!quiz.first?'<br>Bu kelime tekrar listende kalıyor.':'')+'</div>'+flex(next)
 react('win')
 $('#feedback').querySelector('a,button').focus({preventScroll:true})
}
function stageResult(i){
 const n=stages.filter(r=>all().has(r)).length
 if(i===4)return '<div class="label">'+title.final+'</div><h2>Altın anahtar bulundu!</h2><p>'+quiz.q[5]+'</p>'+bar(5,5,'Macera ilerlemesi')+'<p>Macerayı tamamladın. İstediğin zaman yeniden oynayabilirsin.</p>'+flex(link('world','Dünyaya dön','primary')+link('forest','Yeniden oyna','pill')+link('rewards','Başarılarım','pill'))
 return '<div class="label">'+title[stages[i]]+'</div><h2>'+quiz.q[5]+'</h2>'+bar(n,5,'Macera ilerlemesi')+'<p>Bu ipucunu buldun. '+n+' / 5 bölüm tamam.</p>'+flex(link(stages[i+1],'Sonraki bölüm','primary')+link('adventure','Macera haritası','pill'))
}

/* ---------- Diğer sayfalar ---------- */
function adventure(){
 page('Macera haritası','<section class="phrase lifeCard"><div class="label">Yeni · DialoLife</div><h2>Londra’ya ilk yolculuğum</h2><p>Altı sahne: valiz, bilet, kafe, kapı değişikliği, havalimanı, otel.</p>'+link('london','Yolculuğa git','primary')+'<p class="small">Devamı: '+link('hotel','Otel · anahtar kartı','go')+' · '+link('metro','Metro · müze yolu','go')+' · '+link('pair','Arkadaşla eşli görev','go')+'</p></section>'+soonHtml()+'<h2>Altın anahtar</h2><p>Altın anahtarın izini sür. Her bölümde bir İngilizce ipucunu çöz.</p>'+grid(stages.map((r,i)=>link(r,pic(i<4?'a'+i:'01','art')+'<b>'+title[r]+'</b><small>'+(all().has(r)?'✓ Tamamlandı':'Bölüm '+(i+1)+(i===4&&!stages.slice(0,4).every(x=>all().has(x))?' · dört ipucu gerekli':''))+'</small>','card')).join(''))+
  '<hr>'+bar(stages.filter(x=>all().has(x)).length,5,'Macera ilerlemesi')+link('final','Büyük Keşif','primary'))
}
function finalLocked(){
 const missing=stages.slice(0,4).filter(x=>!all().has(x))
 scene(2,'Büyük Keşif','<h2>Önce dört ipucunu topla</h2><p>Eksik bölümler: '+missing.length+'. Bir bölümü açmak için seç.</p>'+stages.slice(0,4).map(r=>link(r,title[r]+(all().has(r)?' ✓ tamamlandı':' → eksik'),'option')).join('')+link('adventure','Macera haritası','pill'),'01')
}
function tasks(){
 const weekly=route==='weekly',days=R.weekDays(s.done,new Date(nowMs()))
 const count=weekly?days.length:R.dailyCount(s.done,daily,today())
 scene(2,'Görevlerim','<nav class="flex" aria-label="Görev türü">'+['daily','weekly','events'].map((r,i)=>link(r,['Bugün','Bu hafta','Etkinlikler'][i],route===r?'pill active':'pill')).join('')+'</nav><hr>'+challengeBanner()+
  (route==='events'?grid(card('event','o21','Origami atölyesi')+card('adventure','o23','Altın anahtar macerası')):
   '<h2>'+count+(weekly?' / 7 gün':' / 5 görev')+'</h2>'+bar(count,weekly?7:5,weekly?'Haftalık çalışma':'Günlük görevler')+(weekly?'<p class="small">Hafta pazartesi başlar. Her görev için bu hafta çalışılan gün sayısı:</p>':'<p class="small">Her farklı etkinlik günde bir kez 20 XP kazandırır. Herhangi bir kafe senaryosu konuşma görevini karşılar.</p>')+
   daily.map((r,i)=>{const n=weekly?days.filter(x=>R.activityDone(s.done[x],r)).length:+R.activityDone(day(),r);return '<div class="item">'+pic('o'+[16,5,11,6,24][i])+'<div><b>'+title[r]+'</b><br><small>'+(weekly?n+' gün':n?'✓ Tamamlandı':'+20 XP')+'</small></div>'+link(r,n?'Tekrar':'Başla','pill')+'</div>'}).join('')))
}
function profile(){
 const av=s.avatar??2
 page('Profilim','<article class="panel">'+flex(pic('m'+av,'avatar')+'<div><h2>'+esc(s.name)+'</h2>'+xp()+' XP · '+Object.keys(s.done).length+' çalışma günü</div>')+'<hr>'+
  '<label for="name">Görünen ad</label><input type="text" id="name" '+(A.memberId?'readonly aria-describedby="nameNote"':'')+' maxlength="24" value="'+esc(s.name)+'">'+(A.memberId?'<small id="nameNote">Ad DialoPal hesabından gelir.</small>':'')+
  '<h3>Avatar</h3><div class="flex" role="group" aria-label="Avatar seç">'+names.map((n,i)=>btn('avatar'+i,pic('m'+i)+n,av===i?'portrait selected':'portrait',' aria-pressed="'+(av===i)+'"')).join('')+'</div><hr>'+
  flex((A.memberId?'':btn('save','Kaydet','primary'))+link('settings','Ayarlar','pill')+link('club','Arkadaşlar','pill')+link('ranking','Yerel sıralama','pill')+link('rewards','Başarılar','pill')+link('myroom','Odam','pill')+link('stats','Gelişim','pill')+link('motion','Karakterler','pill'))+'</article>')
}
function stats(){
 const due=R.dueEntries(s.plan,nowMs()).length+dueVoice().length,days=Object.keys(s.done).length
 const nextL=R.nextEntry(s.plan),skills=[['lesson','Dersler'],['read','Okuma'],['listen','Dinleme'],['write','Yazma'],['chat','Konuşma (kafe)'],['speak','Sesli tekrar']]
 const empty=!days&&!s.exams&&!s.plan
 page('Gelişimim',reportHtml()+(empty?'<div class="panel first"><h2>Henüz bir çalışma kaydın yok</h2><p>İlk adım için haritadan bir oda seç ya da kısa seviye taramasını yap.</p>'+flex(link('placement','Seviyemi bul','primary')+link('world','Haritaya git','pill')+link('daily','Bugünkü görevler','pill'))+'</div><hr>':'')+
  grid([['Toplam XP',xp()],['Çalışılan gün',days],['Farklı etkinlik',all().size],['Kelime yanlışları',s.miss.length],['Bekleyen tekrar',due]].map(([t,v])=>'<div class="card stat"><small>'+t+'</small><b class="big">'+v+'</b></div>').join(''))+
  (nextL?'<p class="small">Sıradaki ders tekrarı · '+lessons[nextL[0]][0]+' · '+fmt(nextL[1].due)+'</p>':'')+voiceSummary()+'<hr>'+examSummary()+
  '<hr><div class="panel"><h2>Beceriye göre çalışma günleri</h2>'+skills.map(([r,t])=>{const n=Object.values(s.done).filter(a=>r==='lesson'?a.some(x=>/^lesson\d/.test(x)):R.activityDone(a,r)).length;return '<div class="skill"><span>'+t+'</span><b>'+n+' gün</b>'+bar(n,days||1,t+' çalışma günü')+'</div>'}).join('')+
  '<p class="small">Sayılar yalnızca tamamladığın etkinliklerden hesaplanır; tahmini başarı yüzdesi gösterilmez.</p>'+flex(link('course','Dersler','primary')+link('weekly','Haftalık görevler','pill')+link('rewards','Rozetler','pill'))+'</div>')
}
function settings(){
 page('Ayarlar','<div class="panel"><h2>Görünüm ve ses</h2>'+flex(btn('clock','Zaman · '+['Yerel saat','Gündüz','Gün batımı','Gece'][+s.time],'pill',' aria-haspopup="dialog"')+'<a class="pill" href="giris.html">Tanıtımı izle</a>'+btn('motion','Hareketler '+(s.motion?'açık':'kapalı'),'pill',' aria-pressed="'+s.motion+'"')+btn('sound','Sesli okuma '+(s.mute?'kapalı':'açık'),'pill',' aria-pressed="'+!s.mute+'"'))+
  '<p class="small">Hareketler kapalıyken karakterler sabit görselle gösterilir. İşletim sisteminde “hareketi azalt” açıksa animasyonlar otomatik durur.</p><hr><h2>Konuşma modu</h2><p>Rehberli alıştırma cihazda çalışır. Yapay zekâ modu sunucu bağlantısı ve sunucuda tanımlı anahtar gerektirir; açıldığında açılış sorusu, seviye ve son dokuz mesaj OpenAI hizmetine iletilir ve ücret oluşabilir. Modu değiştirmek sohbeti sıfırlar. Sayfa yenilenince rehberli moda dönülür.</p>'+
  flex(link('chat','Sohbete dön','pill')+btn('modeSwitch',live?'Rehberli moda dön':'Yapay zekâ modunu aç','pill'))+
  '<hr><h2>Kayıt</h2><p>'+(A.memberId?'İlerlemen bu tarayıcıda ve tamamlanan etkinlikler DialoPal hesabınla eşitlenir. Notlar, kişisel kelimeler, sınav ayrıntıları ve tekrar planları bu tarayıcıda kalır.':'İlerleme bu tarayıcıda, bu adres için tutulur. Dosyayı başka bir klasörden açmak ayrı bir kayıt alanı açabilir.')+' Ses kayıtları hiçbir yerde saklanmaz.</p>'+flex(btn('exportData','İlerlememi dışa aktar','pill')+link('profile','Profilime dön','primary'))+'</div>')
}
function ranking(){
 page('Yerel sıralama',link('club','Arkadaşlar','pill')+'<p>Bu liste yalnızca bu cihazda tutulur ve elle girilen puanlardan oluşur. Gerçek kullanıcı sıralaması değildir; karşılıklı puan paylaşımı için Arkadaşlar bölümünü kullan.</p>'+
  [...s.friends,[s.name+' (sen)',xp()]].sort((a,b)=>b[1]-a[1]).map(([n,v],i)=>'<div class="item"><b>'+(i+1)+'</b><div>'+esc(n)+'</div>'+(+v)+' XP</div>').join('')+
  '<h2>Elle ekle</h2>'+flex('<label class="sr-only" for="friend">Arkadaş adı</label><input id="friend" maxlength="24" placeholder="Arkadaş adı"><label class="sr-only" for="points">XP</label><input id="points" type="number" inputmode="numeric" min="0" max="999999" placeholder="XP">'+btn('friend','Ekle','primary')+btn('clear','Listeyi temizle','pill')))
}
function alerts(){
 page('Bildirimler','<h2>Bugünkü görevler · '+R.dailyCount(s.done,daily,today())+' / 5</h2>'+daily.map(r=>link(r,(R.activityDone(day(),r)?'✓ ':'○ ')+title[r],'option')).join('')+'<hr><h2>Son etkinlikler</h2>'+
  (s.notes.length?s.notes.slice(0,25).map(([d,t])=>'<div class="item"><small>'+esc(d)+'</small><div>'+esc(t)+'</div>+20 XP</div>').join(''):'<div class="empty">Henüz bir etkinlik bitirmedin. Bir görev tamamladığında burada görünür.</div>'))
}
function rewards(){
 const blist=R.badgesFor(s,today()),bn=blist.filter(b=>b.earned).length
 page('Başarılarım','<div class="line"><h2>Rozet duvarı</h2><b>'+bn+' / '+blist.length+' rozet</b></div>'+bar(bn,blist.length,'Kazanılan rozetler')+challengeBanner()+'<div class="badges">'+blist.map(badgeCard).join('')+'</div><hr><h2>XP ödülleri</h2>'+'<div class="grid xpRewards">'+(R.rewardsFor(xp()).map(r=>'<div class="card">'+pic('o4')+'<h2>'+r.title+'</h2><span>'+(r.earned?'✓ Kazanıldı':r.need+' XP gerekli')+'</span>'+bar(Math.min(xp(),r.need),r.need,r.title+' ilerlemesi')+'</div>').join('')+'</div>')+flex(link('myroom','Odamı düzenle','primary')+link('stats','Gelişim','pill')))
}
function myroom(){
 const th=s.theme??1,dc=s.decor??5
 scene(s.avatar??2,'Odam','<h2>Manzaranı seç</h2><div class="grid" role="group" aria-label="Manzara">'+['Ada','Ev','Kütüphane','Stüdyo','Kafe','Terminal'].map((n,i)=>'<button type="button" data-a="theme'+i+'" class="card'+(th===i?' selected':'')+'" aria-pressed="'+(th===i)+'"><img class="art" data-theme-img="'+i+'" src="'+imgUrl(i+String(slot()))+'" alt=""><span>'+(th===i?'✓ ':'')+n+'</span></button>').join('')+'</div>'+
  '<hr><h2>Masana bir eşya ekle</h2><div class="flex" role="group" aria-label="Masa eşyası">'+[4,5,12,16,24].map(n=>btn('decor'+n,pic('o'+n)+'<small>'+(dc===n?'✓ ':'')+objects[n]+'</small>',dc===n?'card selected':'card',' aria-pressed="'+(dc===n)+'"')).join('')+'</div>'+
  '<h3>Önizleme</h3><div class="preview">'+pic('o'+dc,'display','')+'</div><p class="small">Dekorasyon ücretsizdir; seçimlerin ve zaman tercihin kaydedilir.</p>',th)
}
function motionPage(){
 const a=s.actor??2
 page('Karakter hareketleri','<div class="panel"><div class="flex" role="group" aria-label="Karakter">'+names.map((n,i)=>btn('actor'+i,n,a===i?'pill active':'pill',' aria-pressed="'+(a===i)+'"')).join('')+'</div><div class="stage">'+puppet(a,true)+'</div>'+
  '<div class="flex" role="group" aria-label="Hareket">'+['Bekleme','Konuşma','Yürüme','Selamlama','Kutlama','Tekrar dene','Göz kırp'].map((n,i)=>btn('move'+i,n,'pill')).join('')+'</div>'+
  '<p class="small">Hareketler ses ritmini izler; fonem düzeyinde dudak eşleşmesi değildir. Hareketler kapalıysa sabit görsel gösterilir.</p>'+
  (s.motion?btn('intro','Hazır tanıtım animasyonunu göster','pill'):'')+'</div>')
}
function club(action='view',extra={}){
 if(!A.online)return page('Arkadaşlar','<div class="panel"><p>Karşılıklı puan paylaşımı sunuculu sürümde açılır. Bu dosyada yerel karşılaştırma listesini kullanabilirsin.</p>'+link('ranking','Cihazdaki liste','primary')+'</div>')
 const key=S.keyName('dwKey'),idKey=S.keyName('dwId')
 if(!A.memberId&&!S.ls.get(key)&&action==='view')return page('Arkadaşlar','<div class="panel"><h2>Puanlarını eşitle</h2><p>Profil adın ve tamamladığın etkinlikler bu sunucuda saklanır. Karşılıklı eklediğin arkadaşların adını ve toplam XP değerini görür. Notların, kişisel kelimelerin ve tekrar planların tarayıcıda kalır.</p>'+btn('register','Bu cihaz için hesap aç','primary')+'<hr><label for="secret">Gizli giriş anahtarın</label><input type="password" id="secret" autocomplete="off">'+btn('connect','Bağlan','pill')+'<small>Bağlanınca cihazda görüntülenen ilerleme seçilen hesapla değişir. Bu deneme hesabı üretim kimlik doğrulaması değildir.</small><div id="clubMsg" role="status"></div></div>')
 page('Arkadaşlar','<div class="panel" aria-busy="true"><p>Bağlanıyor…</p></div>')
 ;(async()=>{
  try{
   if(action==='create'){
    const x=await A.account('create',{name:s.name})
    S.ls.put(key,x.secret);S.ls.put(idKey,x.id)
    const old=db;db=S.baseDB+'.'+x.id;save()
    const raw=S.ls.get(old);if(raw!==null){S.ls.put(old+'.yedek.hesap.'+x.id,raw);S.ls.del(old)}
    action='sync'
   }
   if(action==='login'){
    const x=await A.account('view',{key:extra.key})
    S.ls.put(key,extra.key);S.ls.put(idKey,x.code)
    const target=S.baseDB+'.'+x.code,old=S.read(target)||{}
    S.write(target,{...old,done:R.mergeDone(x.history,old.done),name:x.name})
    return location.reload()
   }
   const x=await A.account(action,{done:action==='sync'?R.cleanHistory(s.done,nowMs()):undefined,name:A.memberId?undefined:s.name,...extra})
   if(action==='sync'||A.memberId){s.done=R.mergeDone(s.done,x.history);if(A.memberId)s.name=x.name;save();header()}
   if(route!=='club')return
   const list=[{name:s.name+' (sen)',xp:xp()},...x.friends].sort((a,b)=>b.xp-a.xp)
   page('Arkadaşlar','<div class="panel"><h2>Arkadaş kodun · <code>'+esc(x.code)+'</code></h2><p>Yalnızca bu 10 karakterli kodu paylaş. Puanlar ancak ikiniz de birbirinizi eklediğinizde görünür; tek taraflı istek puan göstermez.</p>'+
    flex('<label class="sr-only" for="code">Arkadaş kodu</label><input id="code" maxlength="10" placeholder="Arkadaş kodu" autocomplete="off">'+btn('invite','Ekle','primary')+btn('sync','İlerlemeyi eşitle','pill'))+'<div id="clubMsg" role="status"></div><hr>'+
    (x.requests.length?'<h3>Gelen istekler</h3>'+x.requests.map(t=>btn('accept'+esc(t.owner),esc(t.owner)+' isteğini kabul et','option')).join(''):'')+
    (x.pending.length?'<h3>Gönderdiğin istekler</h3>'+x.pending.map(t=>btn('remove'+esc(t.friend),esc(t.friend)+' · isteği geri çek','option')).join(''):'')+
    '<h3>Karşılıklı arkadaşlar</h3>'+list.map((u,i)=>'<div class="item">'+(i+1)+'. <div>'+esc(u.name)+'</div>'+(+u.xp)+' XP'+(u.code?btn('remove'+esc(u.code),'Bağlantıyı kaldır','pill'):'')+'</div>').join('')+
    '<small>Eşitleme yalnızca tamamlanan etkinlikleri hesap ve tarih bazında birleştirir; aynı kayıt iki kez puanlanmaz.</small><hr>'+
    (A.memberId?'<p>DialoPal hesabına bağlı. Çıkış için ana siteyi kullan.</p>':'<details><summary>Gizli giriş anahtarım</summary><p>Başka bir cihazdan bağlanmak için güvenli bir yerde sakla. Kimseyle paylaşma; bu anahtarı bilen hesaba erişebilir.</p><code>'+esc(S.ls.get(key))+'</code></details>'+btn('disconnect','Bu cihazdan çık','pill'))+'</div>')
  }catch(e){
   toast(e.message)
   if(route!=='club')return
   page('Arkadaşlar','<div class="panel"><h2>Sunucuya ulaşılamadı</h2><p>'+esc(e.message)+'</p><p>Yerel ilerlemen etkilenmedi. Yerel karşılaştırma listesini kullanabilir veya daha sonra tekrar deneyebilirsin.</p>'+flex(btn('retryClub','Tekrar dene','primary')+link('ranking','Cihazdaki liste','pill')+(A.memberId?'':btn('disconnect','Yerel kullanıma dön','pill')))+'</div>')
  }
 })()
}
function notFound(){
 scene(2,'Bu bağlantı bulunamadı','<p>“'+esc(route)+'” adında bir bölüm yok. Bağlantı eski veya hatalı olabilir; ilerlemen etkilenmedi.</p>'+flex(link('world','Haritaya dön','primary')+link('course','Dersler','pill')+link('daily','Bugünkü görevler','pill')))
}



/* ---------- Günlük meydan okuma ve seri ---------- */
let C=null
const curLevel=()=>levels.includes(s.level)?s.level:'A1'
const streak=()=>R.streakInfo(s.done,today())
const kindLabel={word:'Kelime',meaning:'Anlam',read:'Okuma',blank:'Dil bilgisi',exam:'Ünite sorusu'}
function weekStrip(st){
 const dn=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']
 return '<ol class="week" aria-label="Son 7 gün">'+st.week.map(w=>{const d=new Date(w.day+'T12:00:00'),label=dn[(d.getDay()+6)%7];return '<li class="'+(w.done?'on':w.bridged?'kept':'')+(w.day===today()?' today':'')+'"><small>'+label+'</small><b aria-hidden="true">'+(w.done?'✓':w.bridged?'~':'')+'</b><span class="sr-only">'+label+': '+(w.done?'tamamlandı':w.bridged?'affedildi, seri korundu':'yapılmadı')+'</span></li>'}).join('')+'</ol>'
}
function streakBox(st){
 return '<div class="streak"><div><small>Serin</small><b class="big">'+st.current+' gün</b><small>En iyi: '+st.best+' gün</small></div>'+weekStrip(st)+'</div>'+
  '<p class="small">'+(st.todayDone?'Bugünkü meydan okumayı tamamladın. Yarın yeni sorular seni bekliyor.':st.atRisk?'<b>Bugün tamamla, serin devam etsin.</b>':'Bugün başla, yeni bir seri aç.')+' Tek bir günü kaçırırsan haftada bir kez affedilir (~ işareti); arka arkaya iki gün kaçarsa seri sıfırlanır.</p>'
}
function challengeBanner(){
 const st=streak(),sc=(s.challenges||{})[today()]
 return '<section class="challengeBanner">'+pic('o3')+'<div><b>Günlük meydan okuma</b><small>'+(st.todayDone?'✓ Bugün '+sc+' / 5 · seri '+st.current+' gün':'5 soru · seri '+st.current+' gün'+(st.atRisk?' · bugün tamamla!':''))+'</small></div>'+link('challenge',st.todayDone?'Sonucu gör':'Başla','primary')+'</section>'
}
function challenge(){
 C=null
 const st=streak(),sc=(s.challenges||{})[today()]
 if(st.todayDone&&sc!==undefined)return scene(2,'Günlük meydan okuma','<h2>Bugün '+sc+' / 5</h2>'+streakBox(st)+flex(btn('practiceChallenge','Pratik için yeniden çöz','pill')+link('rewards','Rozetlerim','primary')+link('world','Haritaya dön','pill'))+'<p class="small">Pratik turu sonucu ve seriyi değiştirmez.</p>')
 scene(2,'Günlük meydan okuma','<p>Her gün 5 karışık soru: kelime, anlam, okuma, dil bilgisi ve bir ünite sorusu. Sorular '+curLevel()+' seviyesinden gelir ve gün boyunca aynı kalır.</p>'+streakBox(st)+flex(btn('startChallenge','Başla','primary')+link('daily','Görevler','pill')))
}
function beginChallenge(practice){C={set:R.challengeSet(today(),curLevel(),D),i:0,score:0,practice:!!practice,answered:false};challengeQ()}
function challengeQ(){
 const q=C.set[C.i]
 const head=q.kind==='word'?'<h2><span lang="en">'+esc(q.q)+'</span> kelimesinin Türkçesi nedir?</h2>':
  q.kind==='meaning'?'<h2>“'+esc(q.q)+'” İngilizcede hangisi?</h2>':
  q.kind==='read'?'<div class="note" lang="en">'+esc(q.text)+'</div><h2 lang="en">'+esc(q.q)+'</h2>':
  '<h2 lang="en">'+esc(q.q)+'</h2>'
 scene(2,'Günlük meydan okuma','<div class="line"><b>'+kindLabel[q.kind]+(C.practice?' · pratik':'')+'</b><span>Soru '+(C.i+1)+' / 5 · '+C.score+' doğru</span></div>'+bar(C.i+1,5,'Meydan okuma ilerlemesi')+head+
  q.options.map((o,j)=>btn('cpick'+j,'<span'+(q.optLang==='en'?' lang="en"':'')+'>'+esc(o)+'</span>')).join('')+'<div id="explain" role="status" aria-live="polite"></div>')
}
function challengePick(j){
 if(!C||C.answered)return
 C.answered=true
 const q=C.set[C.i],ok=j===q.answer
 if(ok)C.score++
 main.querySelectorAll('[data-a^=cpick]').forEach((b,k)=>{b.disabled=true;if(k===q.answer){b.classList.add('rightAnswer');b.insertAdjacentHTML('afterbegin','<b class="mark">✓ Doğru yanıt · </b>')}else if(k===j){b.classList.add('myError');b.insertAdjacentHTML('afterbegin','<b class="mark">✗ Senin seçimin · </b>')}})
 const f=$('#explain')
 f.innerHTML='<div class="note'+(ok?'':' warn')+'"><b>'+(ok?'Doğru!':'Bu sefer olmadı.')+'</b> '+esc(q.explain)+'</div>'+btn('nextChallenge',C.i===4?'Sonucu gör':'Sonraki soru','primary')
 react(ok?'win':'try')
 f.querySelector('button').focus({preventScroll:true})
}
function challengeNext(){
 if(!C)return
 if(C.i<4){C.i++;C.answered=false;challengeQ();focusTitle();return}
 const before=earnedBadges()
 let gained=false
 if(!C.practice&&(s.challenges||{})[today()]===undefined){
  s.challenges={...(s.challenges||{}),[today()]:C.score}
  gained=award('challenge',true)
  if(!gained)save()
 }
 const st=streak(),fresh=R.badgesFor(s,today()).filter(b=>b.earned&&!before.has(b.id))
 checkBadges()
 scene(2,'Meydan okuma bitti','<div class="gameover"><h2>'+C.score+' / 5</h2><p>'+(C.practice?'Pratik turu; sonuç ve seri değişmedi.':C.score===5?'Kusursuz! Bugün hiç hata yapmadın.':C.score>=3?'Güzel iş! Yarın yine gel.':'Her gün biraz daha iyi. Yarın yeni sorular var.')+'</p>'+
  (C.practice?'':'<div class="note">'+(gained?'<b>+20 XP</b> kazandın. ':'')+'Serin artık <b>'+st.current+' gün</b>.</div>')+
  (fresh.length?'<div class="newBadges"><h3>Yeni rozet!</h3>'+fresh.map(badgeCard).join('')+'</div>':'')+
  streakBox(st)+flex(link('rewards','Rozetlerim','primary')+link('world','Haritaya dön','pill')+link('games','Mini oyunlar','pill'))+'</div>')
 if(!C.practice)react('win')
 C=null
}

/* ---------- Rozet duvarı ---------- */
const earnedBadges=()=>new Set(R.badgesFor(s,today()).filter(b=>b.earned).map(b=>b.id))
function noteBadges(list){
 if(!list.length)return
 s.badgesSeen=[...new Set([...(s.badgesSeen||[]),...list.map(b=>b.id)])];save()
 toast('Yeni rozet: '+list.map(b=>b.title).join(', '))
}
function checkBadges(){
 const seen=new Set(s.badgesSeen||[]),fresh=R.badgesFor(s,today()).filter(b=>b.earned&&!seen.has(b.id))
 if(fresh.length&&s.badgesSeen)noteBadges(fresh)
 else if(!s.badgesSeen){s.badgesSeen=fresh.map(b=>b.id);save()}
}
function badgeCard(b){
 return '<div class="badge'+(b.earned?' earned':'')+'"><div class="medal">'+pic(b.img,'','')+'</div><h3>'+b.title+'</h3><p>'+b.desc+'</p>'+
  (b.earned?'<span class="got">✓ Rozet kazanıldı</span>':bar(b.have,b.need,b.title+' ilerlemesi')+'<small>'+b.have+' / '+b.need+'</small>')+'</div>'
}

/* ---------- Mini oyunlar ---------- */
let G=null
function stopGame(){if(G&&G.timer)clearTimeout(G.timer);if(G)G.timer=null}
function gameCard(r,n,t,d){return link(r,pic('o'+n)+'<b>'+t+'</b><small>'+d+(day().includes(r)?' · ✓ Bugün XP alındı':' · 20 XP')+'</small>','card')}
function gamesHub(){
 const l=levels.includes(s.level)?s.level:'A1'
 page('Mini oyunlar','<p>Kısa ve eğlenceli turlar. Her oyun günde bir kez 20 XP kazandırır; tekrar oynamak her zaman serbest.</p>'+grid(
  gameCard('rain',7,'Kelime yağmuru','Türkçesi verilen kelimeyi düşmeden yakala · 10 tur')+
  gameCard('build',6,'Cümle kurma','Karışık kelimelerden '+l+' cümleleri kur · 5 cümle')+
  gameCard('memory',9,'Hafıza kartları','İngilizce ve Türkçe eşleri bul · 6 çift'))+
  '<hr>'+flex(link('book','Kelime defteri','pill')+link('match','Kelime eşleştirme','pill')+link('course','Dersler','pill'))+
  '<p class="small">Kelime yağmurunda kelimeler yavaşça düşer. Hareketi azalt seçeneği açıksa kelimeler sabit durur ve süre sınırı olmaz. Seçenekleri 1, 2 ve 3 tuşlarıyla da seçebilirsin.</p>')
}
function gameEnd(kind,score,total,extra){
 const pass=R.gamePassed(kind,score),got=pass&&award(kind,true)
 scene({rain:2,build:1,memory:3}[kind],title[kind],'<div class="gameover"><h2>'+score+' / '+total+'</h2><p>'+extra+'</p><div class="note">'+(pass?(got?'<b>+20 XP</b> kazandın. Harika bir tur!':'Harika bir tur! Bu oyundan bugün XP aldın; yine de oynamaya devam edebilirsin.'):'XP için en az '+R.GAME_PASS[kind]+' gerekiyor. Bir tur daha dene!')+'</div>'+
  flex(btn('replay','Tekrar oyna','primary')+link('games','Diğer oyunlar','pill')+link('world','Haritaya dön','pill'))+'</div>')
 if(pass)react('win')
 const b=main.querySelector('[data-a=replay]');b&&b.focus({preventScroll:true})
}

/* Kelime yağmuru */
function startRain(){stopGame();G={kind:'rain',rounds:R.rainRounds(vocab.length,Math.random),i:0,score:0,locked:false,timer:null};rainPage()}
function rainPage(){
 const r=G.rounds[G.i],dur=Math.max(3.4,7-G.i*.35).toFixed(2),quiet=quietMotion()
 scene(2,'Kelime yağmuru','<div class="line"><b>Tur '+(G.i+1)+' / 10</b><span>Puan '+G.score+'</span></div>'+bar(G.i+1,10,'Oyun ilerlemesi')+
  '<p class="rain-ask">Hangisi <b>“'+vocab[r.target][1]+'”</b>?</p>'+
  '<div class="rain'+(quiet?' calm':'')+'" id="rain" style="--dur:'+dur+'s">'+r.options.map((w,k)=>'<button type="button" class="drop" data-a="drop'+k+'" lang="en" style="--lane:'+k+'"><small aria-hidden="true">'+(k+1)+'</small>'+vocab[w][0]+'</button>').join('')+'<div class="ground" aria-hidden="true"></div></div>'+
  '<div id="gameMsg" role="status" aria-live="polite"></div>')
 const box=$('#rain')
 if(!quiet)box.addEventListener('animationend',e=>{if(e.target.dataset.a==='drop'+r.answer&&G&&G.kind==='rain'&&!G.locked)rainAnswer(-1)})
}
function rainAnswer(k){
 if(!G||G.kind!=='rain'||G.locked)return
 G.locked=true
 const r=G.rounds[G.i],box=$('#rain'),msg=$('#gameMsg'),ok=k===r.answer
 box.classList.add('stop')
 box.querySelectorAll('.drop').forEach((b,j)=>{b.disabled=true;if(j===r.answer)b.classList.add('rightAnswer');else if(j===k)b.classList.add('myError')})
 if(ok){G.score++;box.querySelector('[data-a=drop'+k+']').classList.add('caught')}
 react(ok?'win':'try')
 msg.innerHTML='<div class="note'+(ok?'':' warn')+'"><b>'+(ok?'Yakaladın!':k<0?'Kelime yere düştü.':'Bu değil.')+'</b> <span lang="en">'+vocab[r.target][0]+'</span> = '+vocab[r.target][1]+'</div>'+btn('nextGame',G.i===9?'Sonucu gör':'Sonraki tur','primary')
 msg.querySelector('button').focus({preventScroll:true})
 if(!quietMotion())G.timer=setTimeout(()=>{if(G&&G.kind==='rain'&&route==='rain')gameNext()},1700)
}

/* Cümle kurma */
function buildPool(){
 const l=levels.includes(s.level)?s.level:'A1'
 const ids=studyOrder.filter(k=>levelOf(k)===l).filter(k=>{const n=R.firstSentence(lessons[k][1]).split(/\s+/).length;return n>=3&&n<=11})
 return R.pickDistinct(Math.min(5,ids.length),ids.length,Math.random).map(i=>ids[i])
}
function startBuild(){stopGame();G={kind:'build',list:buildPool(),i:0,score:0,timer:null};buildSetup()}
function buildSetup(){
 const k=G.list[G.i],sentence=R.firstSentence(lessons[k][1])
 Object.assign(G,{sentence,tiles:R.buildTiles(sentence,Math.random),picked:[],wrong:0,done:false})
 buildPage()
}
function buildPage(){
 const k=G.list[G.i],total=G.list.length
 scene(1,'Cümle kurma','<div class="line"><b>Cümle '+(G.i+1)+' / '+total+'</b><span>Puan '+G.score+'</span></div>'+bar(G.i+1,total,'Oyun ilerlemesi')+
  '<p>Kelimelere sırayla dokun ve <b>'+lessons[k][0]+'</b> dersindeki cümleyi kur. Yanlış kelimeye dokunduysan cümleden geri alabilirsin.</p>'+
  '<div class="slots" id="slots" aria-label="Kurduğun cümle" lang="en">'+(G.picked.length?G.picked.map((t,j)=>btn('unpick'+j,esc(G.tiles[t]),'tile in',G.done?' disabled':' aria-label="'+esc(G.tiles[t])+', geri al"')).join(''):'<span class="hint">Cümlen burada oluşacak</span>')+'</div>'+
  '<div class="tiles" lang="en">'+G.tiles.map((w,t)=>G.picked.includes(t)?'':btn('tile'+t,esc(w),'tile',G.done?' disabled':'')).join('')+'</div>'+
  '<div id="gameMsg" role="status" aria-live="polite"></div>'+
  (G.done?'':flex(btn('checkBuild','Kontrol et','primary')+btn('hearBuild','Cümleyi dinle','pill')+btn('clearBuild','Temizle','pill')+(G.wrong>=2?btn('showBuild','Cümleyi göster','pill'):''))))
}
function buildClick(a,n){
 if(G.done&&a!=='nextGame')return
 if(a.startsWith('tile')){if(!G.picked.includes(n))G.picked.push(n);buildPage();const nx=main.querySelector('.tiles .tile')||main.querySelector('[data-a=checkBuild]');nx&&nx.focus({preventScroll:true});return}
 if(a.startsWith('unpick')){G.picked.splice(n,1);buildPage();const nx=main.querySelector('.tiles .tile');nx&&nx.focus({preventScroll:true});return}
 if(a==='clearBuild'){G.picked=[];buildPage();return}
 if(a==='hearBuild'){if(s.mute)return toast('Sesli okuma ayarlardan kapatılmış.');if(!M.speak(G.sentence+'.',{onError:()=>toast('İngilizce sistem sesi kullanılamadı.')}))toast('Bu tarayıcı sesli okumayı desteklemiyor.');return}
 const msg=()=>$('#gameMsg')
 if(a==='showBuild'){G.done=true;G.picked=orderFor(G.sentence,G.tiles);buildPage();msg().innerHTML='<div class="note warn"><b>Doğru cümle:</b> <span lang="en">'+esc(G.sentence)+'.</span> Bu cümle puana sayılmadı.</div>'+btn('nextGame',G.i===G.list.length-1?'Sonucu gör':'Sonraki cümle','primary');msg().querySelector('button').focus({preventScroll:true});return}
 if(a==='checkBuild'){
  const words=G.picked.map(t=>G.tiles[t])
  if(words.length<G.tiles.length){msg().innerHTML='<div class="note warn">Önce kelimelerin hepsini kullan. '+(G.tiles.length-words.length)+' kelime kaldı.</div>';return}
  if(R.buildCorrect(words,G.sentence)){
   if(!G.wrong)G.score++
   G.done=true;buildPage();react('win')
   msg().innerHTML='<div class="note"><b>'+(G.wrong?'Doğru! (İlk denemede olmadığı için puan yok.)':'Mükemmel! +1 puan')+'</b></div>'+btn('nextGame',G.i===G.list.length-1?'Sonucu gör':'Sonraki cümle','primary')
   msg().querySelector('button').focus({preventScroll:true})
  }else{
   G.wrong++;react('try')
   const p=R.buildPrefix(words,G.sentence)
   buildPage()
   msg().innerHTML='<div class="note warn"><b>Henüz değil.</b> '+(p?'İlk '+p+' kelime doğru sırada.':'İlk kelimeden başlayarak yeniden dene.')+'</div>'
  }
 }
}
function orderFor(sentence,tiles){const used=new Set();return sentence.split(/\s+/).map(w=>{const t=tiles.findIndex((x,j)=>x===w&&!used.has(j));used.add(t);return t})}

/* Hafıza kartları */
function startMemory(){stopGame();const words=R.pickDistinct(6,vocab.length,Math.random);G={kind:'memory',deck:R.memoryDeck(words,Math.random),open:[],found:new Set(),moves:0,timer:null};memoryPage()}
function memLabel(c,j,shown){return shown?(c.side?vocab[c.w][1]+' (Türkçe)':vocab[c.w][0]+' (İngilizce)')+(G.found.has(j)?', eşleşti':''):'Kart '+(j+1)+', kapalı'}
function memoryPage(){
 scene(3,'Hafıza kartları','<div class="line"><b>'+G.found.size/2+' / 6 çift</b><span>'+G.moves+' hamle</span></div>'+bar(G.found.size/2,6,'Bulunan çiftler')+
  '<p>İki kart aç. İngilizce kelime ile Türkçe karşılığı eşleşirse açık kalır.</p><div class="memory">'+G.deck.map((c,j)=>{const shown=G.found.has(j)||G.open.includes(j);return '<button type="button" class="mem'+(shown?' open':'')+(G.found.has(j)?' found':'')+'" data-a="card'+j+'" aria-label="'+esc(memLabel(c,j,shown))+'"'+(G.found.has(j)?' disabled':'')+'><span class="face back" aria-hidden="true">'+pic('m2')+'</span><span class="face front"'+(c.side?'':' lang="en"')+' aria-hidden="true"><small>'+(c.side?'TR':'EN')+'</small>'+(c.side?vocab[c.w][1]:vocab[c.w][0])+'</span></button>'}).join('')+'</div>'+
  '<div id="gameMsg" role="status" aria-live="polite"></div>')
}
function memSync(){
 main.querySelectorAll('.mem').forEach((b,j)=>{const shown=G.found.has(j)||G.open.includes(j);b.classList.toggle('open',shown);b.classList.toggle('found',G.found.has(j));b.disabled=G.found.has(j);b.setAttribute('aria-label',memLabel(G.deck[j],j,shown))})
 const head=main.querySelector('.panel .line');if(head)head.innerHTML='<b>'+G.found.size/2+' / 6 çift</b><span>'+G.moves+' hamle</span>'
 const p=main.querySelector('.panel progress');if(p)p.value=G.found.size/2
}
function memoryClick(j){
 if(G.found.has(j)||G.open.includes(j))return
 if(G.open.length===2){clearTimeout(G.timer);G.open=[]}
 G.open.push(j);memSync()
 const msg=$('#gameMsg')
 if(G.open.length<2){msg.textContent=memLabel(G.deck[j],j,true)+' açıldı.';return}
 G.moves++
 const [x,y]=G.open
 if(R.memoryPair(G.deck[x],G.deck[y])){
  G.found.add(x);G.found.add(y);G.open=[];memSync();react('win')
  msg.textContent='Eşleşti: '+vocab[G.deck[x].w].join(' = ')+'.'
  if(G.found.size===12)G.timer=setTimeout(()=>{if(G&&G.kind==='memory'&&route==='memory')gameEnd('memory',6,6,G.moves+' hamlede altı çiftin hepsini buldun.')},quietMotion()?0:900)
 }else{
  memSync();react('try')
  msg.textContent='Eşleşmedi. Kartlar kapanacak; yerlerini hatırla.'
  G.timer=setTimeout(()=>{if(G&&G.kind==='memory'){G.open=[];memSync()}},1100)
 }
}

function gameNext(){
 if(!G)return
 stopGame()
 if(G.kind==='rain'){if(G.i>=9)return gameEnd('rain',G.score,10,'On kelimeden '+G.score+' tanesini yakaladın.');G.i++;G.locked=false;rainPage();const b=main.querySelector('.drop');b&&b.focus({preventScroll:true});return}
 if(G.kind==='build'){if(G.i>=G.list.length-1)return gameEnd('build',G.score,G.list.length,G.list.length+' cümleden '+G.score+' tanesini ilk denemede kurdun.');G.i++;buildSetup();const b=main.querySelector('.tiles .tile');b&&b.focus({preventScroll:true})}
}
function gameClick(a,n){
 if(a==='replay'){const k=G?G.kind:route;return ({rain:startRain,build:startBuild,memory:startMemory}[k]||gamesHub)()}
 if(!G)return
 if(a==='nextGame')return gameNext()
 if(G.kind==='rain'&&a.startsWith('drop'))return rainAnswer(n)
 if(G.kind==='memory'&&a.startsWith('card'))return memoryClick(n)
 if(G.kind==='build')return buildClick(a,n)
}
document.addEventListener('keydown',e=>{
 if(route!=='rain'||!G||G.locked||e.altKey||e.ctrlKey||e.metaKey||/input|textarea/i.test(e.target.tagName))return
 const k=['1','2','3'].indexOf(e.key);if(k<0)return
 e.preventDefault();rainAnswer(k)
})

/* ---------- DialoLife · Kiki ile paket sipariş ----------
   Turlar yerel kayıtta (s.order) tutulur; sayfa yenilense de ürün ve konuşma sırası korunur.
   Sipariş tamamlanınca turlar sunucuya gider; sunucu aynı kurallarla yeniden değerlendirir, XP'yi günde bir kez DialoPal hesabına yazar.
   "to go" ifadesi DialoPal kelime defterine ve tekrar listesine eklenir. Sunucusuz kullanımda bu adımlar yapılmaz ve açıkça söylenir. */
const mainLevel=(()=>{const el=document.querySelector('meta[name="dialopal-level"]'),v=el?el.content:'';return levels.includes(v)?v:''})()
let life=null,lifeBusy=false,orderSending=false
/* Yapay zekâ modu (isteğe bağlı): yalnızca Kiki'nin cümlesini yazar; sipariş bilgisi ve ödül uygulamanın kurallarından gelir.
   Geç gelen yanıt (sıra numarası tutmuyorsa) yeni tura eklenmez. Kesintide rehberli moda geçilir, sipariş korunur. */
let aiMode=false,aiLines={},aiState='',aiSeq=0
function aiAsk(k){
 const o=orderState(),seq=++aiSeq,{slots}=orderDialogue(o.turns),ask=R.orderAsk(slots)
 aiState='wait';react('think',20000)
 A.tutor({kind:'togo',level:mainLevel||curLevel(),last:o.turns[k],ask,slots:{item:slots.item||null,drink:slots.drink||null,service:slots.service||null}}).then(reply=>{
  if(seq!==aiSeq||orderState().turns.length!==k+1||!aiMode)return
  aiLines[k]=reply;aiState='';react('win',600)
 }).catch(e=>{
  if(seq!==aiSeq)return
  if(e.kind==='off'){aiState='off';aiMode=false}else aiState='down'
  react('try')
 }).finally(()=>{if(seq===aiSeq&&route==='togo')orderPage($('#orderMsg')?$('#orderMsg').value:'')})
}
const ORDER_Q={item:'What can I get you?',drink:'Would you like anything to drink?',service:'For here or to go?'}
const ORDER_TR={item:'Ne alırsın?',drink:'İçecek bir şey ister misin?',service:'Burada mı, paket mi?'}
const ORDER_HINT={item:['Menüden bir ürün söyle. Sonuna “please” ekleyebilirsin.','A cheese sandwich, please.'],drink:['Bir içecek söyle; istemiyorsan teşekkür et.','Just water, please.'],service:['Paket için “to go”, burada yemek için “for here” de.','To go, please.']}
const ORDER_A1={item:['A cheese sandwich, please.','A muffin, please.','A croissant, please.'],drink:['Just water, please.','A tea, please.','No, thanks.'],service:['To go, please.','For here, please.','Could you repeat that?']}
const ORDER_A2={item:['A … , please.','Can I have a … ?'],drink:['Just … , please.','No, thanks.'],service:['… , please.','Could I get this … ?']}
const SUPPORT={A1:'A1 · hazır yanıtlar',A2:'A2 · cümle başlangıçları',B1:'B1 ve üstü · serbest yanıt'}
function orderState(){
 if(!s.order||!Array.isArray(s.order.turns))s.order={turns:[],hints:0,ready:0}
 return s.order
}
function supportLevel(){const o=orderState();if(o.support)return o.support;const l=mainLevel||curLevel();return l==='A1'||l==='A2'?l:'B1'}
const enName=(list,w)=>(R.ORDER_MENU[list].find(x=>x[0]===w)||[w])[0]
const capWord=w=>w.charAt(0).toUpperCase()+w.slice(1)
const trName=(list,w)=>(R.ORDER_MENU[list].find(x=>x[0]===w)||[w,w])[1]
function orderSummary(sl){
 const parts=[]
 if(sl.item&&sl.item!=='none')parts.push('one '+enName('items',sl.item))
 if(sl.drink&&sl.drink!=='none')parts.push((sl.drink==='water'?'a ':'one ')+enName('drinks',sl.drink))
 return parts.join(' and ')
}
/* Kiki'nin yanıtları turlardan yeniden üretilir; böylece yenilemede aynı konuşma geri gelir. */
function orderDialogue(turns){
 const out=[['kiki','Hi! '+ORDER_Q.item,ORDER_TR.item]]
 let slots={}
 for(const t of turns){
  const r=R.orderParse(t,slots),next=R.orderAsk(r.slots)
  slots=r.slots
  out.push(['me',t])
  const q=next==='item'&&slots.drink&&slots.drink!=='none'?['Would you like anything to eat?','Yiyecek bir şey ister misin?']:[ORDER_Q[next],ORDER_TR[next]]
  if(r.kind==='repeat')out.push(['kiki','Of course. '+(next==='done'?'Your order is ready.':q[0]),next==='done'?'Siparişin hazır.':q[1]])
  else if(r.kind==='clarify')out.push(['kiki','We have cheese and tuna. Which one would you like?','Peynirli ve ton balıklı var. Hangisini istersin?'])
  else if(r.kind==='unsure')out.push(['kiki','Our cheese sandwich and our muffin are popular today.','Bugün peynirli sandviç ve muffin çok seviliyor.'])
  else if(r.kind==='unknown')out.push(['kiki','Sorry, I didn’t catch that. '+(next==='done'?'Anything else?':q[0]),'Anlayamadım. '+(next==='done'?'Başka bir şey?':q[1])])
  else if(next!=='done')out.push(['kiki','OK. '+q[0],q[1]])
  else if(slots.service==='togo')out.push(['kiki','Great! '+orderSummary(slots).replace(/^./,c=>c.toUpperCase())+' to go. Here you are!','Harika! Paketin hazır.'])
  else out.push(['kiki','Sure, enjoy it here! '+orderSummary(slots).replace(/^./,c=>c.toUpperCase())+'.','Elbette, burada afiyet olsun!'])
 }
 return {out,slots}
}
function receipt(sl){
 const rows=[]
 if(sl.item&&sl.item!=='none')rows.push(['Ürün','<span lang="en">'+esc(capWord(enName('items',sl.item)))+'</span> · '+esc(trName('items',sl.item))])
 if(sl.drink&&sl.drink!=='none')rows.push(['İçecek','<span lang="en">'+esc(capWord(enName('drinks',sl.drink)))+'</span> · '+esc(trName('drinks',sl.drink))])
 if(sl.service)rows.push(['Servis',sl.service==='togo'?'<span lang="en">To go</span> · paket':'<span lang="en">For here</span> · burada'])
 return '<aside class="receipt" aria-label="Sipariş fişi"><b>Kiki’nin Kafesi · fiş</b>'+(rows.length?'<dl>'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>':'<p>Henüz sipariş yok.</p>')+'<small>Fiyatlar bu alıştırmada gösterilmez.</small></aside>'
}
function lifeLoad(){
 if(!A.memberId||life||lifeBusy)return
 lifeBusy=true
 A.life('status').then(x=>{life=x}).catch(()=>{life={error:true}}).finally(()=>{lifeBusy=false;if(route==='togo')orderPage($('#orderMsg')?$('#orderMsg').value:'')})
}
/* Taslak eşitleme: sunucu rev'i yerelden yeniyse (başka cihaz ilerlemiş) sunucudaki hâl alınır; yerel yazım eski rev'le gelirse sunucu reddeder. */
let draftChecked=false
function adoptDraft(d,why){
 const o=orderState(),keep=o.support
 if(d.status==='open'&&d.data&&Array.isArray(d.data.turns))s.order={turns:d.data.turns.slice(0,12),hints:d.data.hints|0,ready:d.data.ready|0,rev:d.rev,...(keep?{support:keep}:{})}
 else s.order={turns:[],hints:0,ready:0,rev:d.rev,...(keep?{support:keep}:{})}
 save();if(why)toast(why)
}
function draftLoad(){
 if(!A.memberId||draftChecked)return
 draftChecked=true
 A.life('draft_get',{story:'kiki.togo'}).then(d=>{
  const o=orderState()
  if(o.unsynced&&d.rev===(o.rev||0))return draftPush()
  if(d.rev>(o.rev||0)){
   const local=o.turns.length&&!R.orderReplay(o.turns).complete
   adoptDraft(d,d.status==='open'&&d.data&&d.data.turns.length?'Başka bir cihazda başladığın sipariş yüklendi.':local?'Bu sipariş başka bir cihazda tamamlanmış; yeni sipariş açıldı.':'')
   if(route==='togo')orderPage($('#orderMsg')?$('#orderMsg').value:'')
  }
 }).catch(()=>{})
}
/* Aynı cihazdaki yazımlar sıraya girer: her gönderim bir öncekinin döndürdüğü rev ile ve o anki turlarla yapılır
   (yoksa yavaş bağlantıda kendi önceki yazımımız "başka cihaz" sanılırdı). */
let draftChain=Promise.resolve()
function draftPush(){
 if(!A.memberId)return
 orderState().unsynced=true;save()
 draftChain=draftChain.then(()=>{
  const o=orderState()
  if(!o.unsynced)return
  return A.life('draft_put',{story:'kiki.togo',rev:o.rev||0,scene:R.orderAsk(R.orderReplay(o.turns).slots),data:{turns:o.turns,hints:o.hints|0,ready:o.ready|0}}).then(r=>{
   if(r.conflict){adoptDraft(r,'Başka bir cihazda daha yeni bir kayıt vardı; o kayıt yüklendi.');if(route==='togo')orderPage();return}
   const x=orderState(),sent=JSON.stringify(o.turns);x.rev=r.rev;if(JSON.stringify(x.turns)===sent)delete x.unsynced;save()
   if(x.unsynced)return draftPushNow()
  })
 }).catch(()=>{})
}
function draftPushNow(){const o=orderState();return A.life('draft_put',{story:'kiki.togo',rev:o.rev||0,scene:R.orderAsk(R.orderReplay(o.turns).slots),data:{turns:o.turns,hints:o.hints|0,ready:o.ready|0}}).then(r=>{if(r.conflict)return adoptDraft(r,'');const x=orderState();x.rev=r.rev;delete x.unsynced;save()})}
function orderResult(o,sl){
 const helped=o.hints+o.ready,lines=[]
 lines.push(helped?'Paket siparişini tamamladın. '+(o.hints?o.hints+' kez ipucu':'')+(o.hints&&o.ready?', ':'')+(o.ready?o.ready+' kez hazır yanıt':'')+' kullandın.':'Paket siparişini yardımsız verdin.')
 const reps=R.orderReplay(o.turns).kinds.filter(k=>k==='repeat').length
 if(reps)lines.push('Kiki’den '+reps+' kez tekrar istedin. Bu da bir iletişim becerisi.')
 const r=o.result,saved=life&&life.saved&&life.saved['to go']
 let reward=''
 if(!A.memberId)reward='<div class="note warn">Bu sürüm DialoPal hesabına bağlı değil. XP ve kelime defteri için DialoPal’a giriş yapıp DialoWorld’ü oradan aç.</div>'
 else if(!r)reward='<div class="note">Sipariş sunucuya gönderiliyor…</div>'
 else if(r.error)reward='<div class="note warn">'+esc(r.error)+' Turların bu cihazda duruyor. '+btn('orderSend','Tekrar gönder','pill')+'</div>'
 else if(r.capped)reward='<div class="note">Bugünkü DialoWorld XP sınırına (60) ulaşıldığı için bu görev hesabına '+(r.xp?'yalnızca +'+r.xp+' XP ekledi':'XP eklemedi')+'. Görev kaydedildi.</div>'
 else reward='<div class="note"><b>'+(r.already?'Bugün bu görevin XP’sini almıştın.':'+'+r.xp+' XP · DialoPal hesabına işlendi')+'</b>'+(r.rewards&&r.rewards.length?'<br>'+r.rewards.map(esc).join('<br>'):'')+'</div>'
 const card='<section class="phrase"><div class="label">Yeni ifade</div><p class="big" lang="en">to go</p><p>paket (götürmek üzere)</p><p><span lang="en">“Could I get this to go?”</span> · Bunu paket alabilir miyim?</p>'+
  flex(btn('sayTogo','Dinle','pill')+(!A.memberId?'':saved?'<span class="pill done">✓ Defterde</span><a class="pill" href="../review.php">Tekrar listesinde gör</a>':btn('saveTogo','Defterime kaydet','primary')))+
  (saved?'<small>Tekrar listende bugün seni bekliyor. Yarın aynı ifadeyi yeni bir bağlamda göreceksin.</small>':'')+'</section>'
 return '<div class="result"><h2>Sipariş tamam</h2>'+lines.map(t=>'<p>'+esc(t)+'</p>').join('')+reward+card+
  flex((A.memberId?'<a class="primary" href="'+esc(A.home)+'">Ana sayfaya dön</a>':link('world','Haritaya dön','primary'))+btn('orderNew','Yeni sipariş','pill'))+'</div>'
}
function orderPage(draft){
 const o=orderState(),{out,slots}=orderDialogue(o.turns),ask=R.orderAsk(slots),rep=R.orderReplay(o.turns),sup=supportLevel()
 lifeLoad();draftLoad()
 const lvl=mainLevel?'<b>Seviyen: '+mainLevel+'</b> · DialoPal profilinden':'<b>Seviye</b> · '+curLevel()
 const head='<p class="brief"><b>Görev:</b> Kiki’nin kafesinden bir şey al ve <b>paket</b> olarak iste.<br><small>'+lvl+'. Destek düzeyini değiştirmek profil seviyeni değiştirmez.</small></p>'+
  '<div class="flex" role="group" aria-label="Destek düzeyi">'+Object.entries(SUPPORT).map(([k,t])=>btn('osupport'+k,t,k===sup?'primary':'pill',' aria-pressed="'+(k===sup)+'"')).join('')+'</div>'
 let meN=-1
 out.forEach(l=>{if(l[0]==='me')meN++;else if(meN>=0&&aiLines[meN]){l[1]=aiLines[meN];l[2]='(yapay zekâ yanıtı)'}})
 const aiBox=!A.memberId||rep.complete?'':'<div class="flex aiRow">'+btn('oai',aiMode?'Yapay zekâ modu açık':'Kiki yapay zekâyla yanıtlasın',aiMode?'primary':'pill',' aria-pressed="'+aiMode+'"')+'</div>'+
  (aiState==='wait'?'<p class="small" role="status">Yanıt hazırlanıyor…</p>':aiState==='down'?'<div class="note warn" role="status">Yapay zekâ şu an yanıt veremiyor. Siparişin korunuyor. '+btn('oguided','Rehberli konuşmaya geç','primary')+'</div>':aiState==='off'?'<div class="note" role="status">Yapay zekâ bu sunucuda kapalı. Rehberli konuşma aynı siparişle devam ediyor.</div>':'')
 const history='<div id="history" class="orderChat" aria-live="polite" tabindex="0" aria-label="Sipariş konuşması">'+out.map(([who,en,tr])=>'<div class="'+(who==='me'?'reply':'note')+'"><small>'+(who==='me'?'Sen':'Kiki')+'</small><br><span lang="en">'+(who==='me'?esc(en):gloss(en))+'</span>'+(tr?'<br><small>'+esc(tr)+'</small>':'')+'</div>').join('')+'</div>'
 let body
 if(rep.complete)body=orderResult(o,slots)
 else if(o.turns.length>=12)body='<div class="note warn">Bu sipariş çok uzadı. Yeni bir siparişle baştan deneyebilirsin; önceki ödüllerin silinmez.</div>'+flex(btn('orderNew','Yeni sipariş','primary'))
 else{
  const help=sup==='A1'?'<div class="label">Hazır yanıtlar</div>'+ORDER_A1[ask==='done'?'service':ask].map((t,i)=>btn('oready'+i,'<span lang="en">'+esc(t)+'</span>')).join(''):
   sup==='A2'?'<div class="label">Cümle başlangıcı seç, boşluğu doldur</div>'+flex(ORDER_A2[ask==='done'?'service':ask].map((t,i)=>btn('ostart'+i,'<span lang="en">'+esc(t)+'</span>','pill')).join('')):''
  body=(ask==='done'?'<div class="note warn">Kiki siparişini aldı. Bugünkü hedef paket sipariş: “to go” diyerek kararını değiştirebilirsin.</div>':'')+help+
   '<form id="orderForm" novalidate><label for="orderMsg">İngilizce yanıtın</label><input id="orderMsg" type="text" lang="en" maxlength="200" autocomplete="off" placeholder="İngilizce yaz"><div id="orderGuide" role="status" aria-live="polite"></div>'+
   flex('<button class="primary">Gönder</button>'+btn('ohint','İpucu','pill')+btn('orepeat','<span lang="en">Could you repeat that?</span>','pill')+btn('osay','Kiki’yi dinle','pill'))+'</form>'+
   (o.turns.length?flex(btn('orderNew','Baştan başla','pill')):'')
 }
 scene(3,'Kiki ile paket sipariş',head+aiBox+'<div class="orderGrid"><div>'+history+body+'</div>'+receipt(slots)+'</div><small>Rehberli mod yanıttaki ürün, içecek ve paket bilgisini arar; telaffuzu değerlendirmez. Söylediğin bilgiyi Kiki tekrar sormaz.</small>')
 const h=$('#history');if(h)h.scrollTop=h.scrollHeight
 if(draft&&$('#orderMsg'))$('#orderMsg').value=draft
 if(rep.complete&&A.memberId&&!o.result)orderSubmit()
}
function orderSay(text){
 const o=orderState(),t=String(text||'').trim(),g=$('#orderGuide')
 if(!t){if(g)g.textContent='Önce İngilizce bir yanıt yaz.';$('#orderMsg')&&$('#orderMsg').focus();return}
 if(t.includes('…')){if(g)g.textContent='“…” yerine bir ürün ya da içecek yaz.';return}
 if(!R.hasEnglish(t)){if(g)g.textContent='İngilizce bir yanıt yaz.';return}
 o.turns.push(t.slice(0,200));delete o.result;save()
 const r=R.orderReplay(o.turns)
 if(!r.complete)draftPush()
 if(aiMode&&!r.complete)aiAsk(o.turns.length-1)
 react(r.kinds[r.kinds.length-1]==='info'?'win':'try')
 orderPage()
 $('#orderMsg')?$('#orderMsg').focus({preventScroll:true}):focusTitle()
}
async function orderSubmit(){
 const o=orderState()
 if(orderSending)return
 orderSending=true;react('think',20000)
 try{o.result=await A.life('order',{turns:o.turns,helped:(o.hints|0)+(o.ready|0)>0});A.life('draft_get',{story:'kiki.togo'}).then(d=>{orderState().rev=d.rev;delete orderState().unsynced;save()}).catch(()=>{})}
 catch(e){o.result={error:e.kind==='missing'?'Bu sunucuda DialoLife bağlantısı yok.':e.message||'Sipariş gönderilemedi.'}}
 orderSending=false;save()
 if(route==='togo'){orderPage();react(o.result.error?'try':'win')}
}
async function orderClick(a,n){
 const o=orderState(),ask=R.orderAsk(orderDialogue(o.turns).slots),key=ask==='done'?'service':ask
 if(a.startsWith('osupport')){o.support=a.slice(8);save();orderPage($('#orderMsg')?$('#orderMsg').value:'');const b=$('[data-a='+a+']');b&&b.focus({preventScroll:true});return}
 if(a.startsWith('oready')){o.ready=(o.ready||0)+1;return orderSay(ORDER_A1[key][n])}
 if(a.startsWith('ostart')){const i=$('#orderMsg');i.value=ORDER_A2[key][n];i.focus();const p=i.value.indexOf('…');if(p>=0)i.setSelectionRange(p,p+1);return}
 if(a==='ohint'){o.hints=(o.hints||0)+1;save();const [tr,en]=ORDER_HINT[key];$('#orderGuide').innerHTML=esc(tr)+' Başlangıç: <span lang="en">'+esc(en)+'</span>';react('blink');return}
 if(a==='orepeat')return orderSay('Could you repeat that?')
 if(a==='osay'){if(s.mute)return toast('Sesli okuma kapalı.');const d=orderDialogue(o.turns).out.filter(x=>x[0]==='kiki');return M.speak(d[d.length-1][1],{rate:.9})}
 if(a==='sayTogo'){if(s.mute)return toast('Sesli okuma kapalı.');return M.speak('to go. Could I get this to go?',{rate:.85})}
 if(a==='orderSend'){delete o.result;return orderSubmit()}
 if(a==='oai'){aiMode=!aiMode;aiState='';aiSeq++;orderPage($('#orderMsg')?$('#orderMsg').value:'');toast(aiMode?'Kiki’nin cümlelerini yapay zekâ yazacak. Sipariş ve XP kararlarını uygulama verir.':'Rehberli konuşmaya dönüldü.');return}
 if(a==='oguided'){aiMode=false;aiState='';aiSeq++;orderPage($('#orderMsg')?$('#orderMsg').value:'');toast('Rehberli konuşmaya geçildi; siparişin aynen duruyor.');return}
 if(a==='orderNew'){const go=()=>{aiLines={};aiSeq++;aiState='';s.order={turns:[],hints:0,ready:0,support:o.support,rev:o.rev||0};save();draftPush();orderPage();focusTitle()};return o.turns.length&&!R.orderReplay(o.turns).complete?askConfirm('Bu siparişteki '+o.turns.length+' tur silinecek. Kazandığın ödüller silinmez.','Baştan başla',go):go()}
 if(a==='saveTogo'){
  const b=$('[data-a=saveTogo]');if(b){b.disabled=true;b.textContent='Kaydediliyor…'}
  try{const r=await A.life('save',{phrase:'to go'});life=life&&!life.error?life:{saved:{}};life.saved={...(life.saved||{}),'to go':true};toast(r.already?'Bu ifade zaten defterindeydi.':'“to go” defterine ve tekrar listene eklendi.'+(r.rewards&&r.rewards.length?' '+r.rewards.join(' '):''))}
  catch(e){toast(e.message||'Kaydedilemedi. Tekrar dene.')}
  if(route==='togo')orderPage()
 }
}

/* ---------- Aşama 4 · kelime kartı, tekrar kuyruğu, gelişim raporu ---------- */
const GL=DW.glossary
let wq=null,wqBusy=false,wqIdx=0,wqFeedback=null,wqHint=false,wqMsg='',rep=null,repRange='week',repBusy=false
/* Görev metnindeki sözlük kelimeleri dokunulabilir düğme olur (tek kelime ya da "to go" gibi kalıp). */
function gloss(text){return GL.mark(text).map(([t,k])=>k?'<button type="button" class="w" data-a="wcard" data-w="'+esc(k)+'" aria-label="'+esc(t)+' · kelime kartı">'+esc(t)+'</button>':esc(t)).join('')}
const savedKey=k=>!!(wq&&wq.saved&&wq.saved.includes(k))
function wordCard(k){
 const g=GL.data[k];if(!g)return
 if(A.memberId&&!wq&&!wqBusy)wqLoad(()=>{if(modal.open&&$('#wcard')&&$('#wcard').dataset.k===k)wordCard(k)})
 const saved=savedKey(k)
 openModal('<div id="wcard" data-k="'+esc(k)+'"><div class="label">'+esc(g.pos)+'</div><h2 lang="en">'+esc(g.word)+'</h2><p class="big">'+esc(g.tr)+'</p>'+
  '<p><span lang="en">“'+esc(g.ex)+'”</span><br><small>'+esc(g.exTr)+'</small></p>'+
  flex(btn('wsay','Dinle','pill',' data-first')+(!A.memberId?'<span class="small">Deftere kaydetmek için DialoPal’dan gir.</span>':saved?'<span class="pill done">✓ Defterde</span>':btn('wsave','Defterime kaydet','primary')))+
  '<p id="wstate" role="status" class="small"></p>'+
  '<details><summary>Ayrıntı</summary>'+
  (g.similar?'<p>Benzer: <span lang="en">'+esc(g.similar)+'</span></p>':'')+(g.opposite?'<p>Karşıt (bu bağlamda): <span lang="en">'+esc(g.opposite)+'</span></p>':'')+
  '<form id="wblank" novalidate><label for="wblankIn">Boşluğu doldur: <span lang="en">'+esc(g.blank)+'</span></label><input id="wblankIn" lang="en" maxlength="60" autocomplete="off"><button class="pill">Kontrol et</button><span id="wblankOut" role="status"></span></form>'+
  (A.memberId?'<form id="wown" novalidate><label for="wownIn">Kendi cümleni yaz (deftere örnek olarak eklenir)</label><input id="wownIn" lang="en" maxlength="200" autocomplete="off"><button class="pill">Ekle</button></form>':'')+
  '<small>Ses tarayıcının İngilizce sesiyle okunur. Ses yoksa bunu açıkça söyleriz; kayıtlı bir ses dosyası yok.</small></details>'+
  flex(btn('close','Kapat','pill'))+'</div>',g.word+' · kelime kartı')
}
function wqLoad(after){
 if(!A.memberId||wqBusy)return
 wqBusy=true
 A.life('queue').then(x=>{wq=x;wqIdx=0;wqFeedback=null}).catch(e=>{wqMsg=e.kind==='network'?'Sunucuya ulaşılamadı. Tekrar listen yerinde duruyor.':(e.message||'Tekrar listesi alınamadı.')}).finally(()=>{wqBusy=false;after&&after()})
}
async function wordSave(k,own){
 const st=$('#wstate')
 try{
  const r=await A.life('word_save',{key:k,...(own?{own}:{})})
  wq=wq||{saved:[]};wq.saved=[...new Set([...(wq.saved||[]),k])]
  const msg=own?(r.own?'Cümlen bu kelimenin kartına eklendi.':'Bu cümle zaten kartta vardı.'):r.already?'Bu anlam zaten defterindeydi; bağlam cümlesi karta eklendi.':'Defterine ve tekrar listene eklendi. İlk tekrar 10 dakika sonra.'
  if(st)st.textContent=msg+(r.rewards&&r.rewards.length?' '+r.rewards.join(' '):'')
  if(!own&&$('[data-a=wsave]'))$('[data-a=wsave]').outerHTML='<span class="pill done">✓ Defterde</span>'
  if(route==='wreview')wqLoad(()=>route==='wreview'&&wreview())
 }catch(e){if(st)st.textContent=e.message||'Kaydedilemedi.'}
}
function wreview(){
 if(!A.memberId){page('Kelime tekrarı','<p>Bu bölüm DialoPal hesabındaki kelime defterini kullanır. DialoPal’a giriş yapıp DialoWorld’ü oradan aç.</p>'+link('book','Bu cihazdaki kelimeler','pill'));return}
 if(!wq){page('Kelime tekrarı','<p role="status">'+(wqMsg?esc(wqMsg):'Tekrar listen yükleniyor…')+'</p>'+(wqMsg?btn('wqReload','Yeniden dene','pill'):''));if(!wqBusy&&!wqMsg)wqLoad(()=>route==='wreview'&&wreview());return}
 const it=wq.items[wqIdx],names={recognize:'Tanıma',listen:'Dinleyerek anlama',use:'Cümlede kullanma'}
 let drill
 if(wqFeedback)drill='<div class="note '+(wqFeedback.ok?'':'warn')+'" role="status"><b>'+(wqFeedback.result==='ok'?'Doğru. Sonraki tekrar '+waitText(wqFeedback.wait)+' sonra.':wqFeedback.result==='hint'?'İpucuyla doğru. Aynı basamakta kaldı; '+waitText(wqFeedback.wait)+' sonra yeni bir örnekle gelecek.':'Bu sefer olmadı. 10 dakika sonra yeniden sorulacak.')+'</b>'+(wqFeedback.explain?'<br><span lang="en">'+esc(wqFeedback.explain)+'</span>':'')+'</div>'+flex(btn('wqNext',wqIdx+1<wq.items.length?'Sonraki kart':'Bitir','primary'))
 else if(it){
  const q=it.q
  drill='<div class="card drill"><div class="label">'+(wqIdx+1)+' / '+wq.items.length+' · '+names[it.skill]+'</div>'+
   (q.type==='choice'?'<p class="big" lang="en">'+esc(q.prompt)+'</p><p>Anlamı hangisi?</p><div class="grid choices">'+q.options.map((o,i)=>btn('wqOpt'+i,esc(o))).join('')+'</div>':
    q.type==='listen'?'<p>Dinle ve duyduğun kelimeyi seç.</p>'+flex(btn('wqSay','Dinle','pill'))+'<div class="grid choices">'+q.options.map((o,i)=>btn('wqOpt'+i,'<span lang="en">'+esc(o)+'</span>')).join('')+'</div>':
    '<p class="big" lang="en">'+esc(q.prompt)+'</p><p class="small">'+esc(q.tr)+'</p><form id="wqForm" novalidate><label for="wqIn">Boşluğa gelen kelime(ler)</label><input id="wqIn" lang="en" maxlength="60" autocomplete="off"><button class="primary">Gönder</button></form>')+
   (wqHint?'<p class="hint">İpucu: '+esc(q.type==='blank'?'Türkçesine bak ve ilk harften başla.':'Örnek cümleyi düşün.')+'</p>':flex(btn('wqHint','İpucu','pill')))+'</div>'
 }else drill='<div class="note"><b>Şimdilik tekrar edilecek kart yok.</b>'+(wq.next?'<br>Sıradaki kart: '+esc(fmt(Date.parse(wq.next.replace(' ','T'))))+'.':'')+'</div>'
 const hard=wq.hard.filter(h=>!h.archived),arch=wq.hard.filter(h=>h.archived)
 page('Kelime tekrarı',(wqMsg?'<div class="note warn" role="status">'+esc(wqMsg)+'</div>':'')+
  '<p>Her kelime üç ayrı kayıtla izlenir: <b>tanıma</b>, <b>dinleyerek anlama</b>, <b>cümlede kullanma</b>. Basamaklar: 10 dakika, 1, 3, 7, 14 ve 30 gün. İpucusuz doğru bir basamak ilerletir; bağlantı hatası yanlış sayılmaz.</p>'+drill+
  '<h2>Zor kelimeler</h2>'+(hard.length?'<ul class="hardList">'+hard.map(h=>'<li><b lang="en">'+esc(h.word)+'</b> · '+esc(h.tr)+'<br><small>Neden: '+esc(h.why||'—')+'</small>'+(h.note?'<br><small>Notun: '+esc(h.note)+'</small>':'')+
   flex(btn('wqPost'+h.word_id,'Ertele (1 gün)','pill')+btn('wqEdit'+h.word_id,'Not düzenle','pill')+btn('wqArch'+h.word_id,'Arşivle','pill'))+'</li>').join('')+'</ul>':'<p>Şimdilik zor kelime yok.</p>')+
  (wq.suggest.length?'<h2>Görevlerden önerilen kelimeler</h2><ul class="hardList">'+wq.suggest.map(x=>'<li><b lang="en">'+esc(x.word)+'</b> · '+esc(x.tr)+'<br><small>Neden: '+esc(x.why)+'</small>'+flex(btn('wqAdd','Defterime ekle','pill',' data-w="'+esc(x.key)+'"'))+'</li>').join('')+'</ul>':'')+
  (arch.length?'<details><summary>Arşiv ('+arch.length+')</summary><ul class="hardList">'+arch.map(h=>'<li><b lang="en">'+esc(h.word)+'</b> · '+esc(h.tr)+flex(btn('wqUnarch'+h.word_id,'Geri al','pill'))+'</li>').join('')+'</ul></details>':'')+
  '<hr>'+flex('<a class="pill" href="../review.php">DialoPal tekrar listesi</a>'+link('stats','Gelişimim','pill')))
}
function wordSubmit(f){
 if(f.id==='wblank'){const g=GL.data[$('#wcard').dataset.k],v=($('#wblankIn').value||'').trim(),o=$('#wblankOut');o.textContent=!v?'Önce yaz.':LR.norm(v)===LR.norm(g.ans)?' ✓ Doğru.':' Olmadı. Doğrusu: '+g.ans;return}
 if(f.id==='wown'){const v=($('#wownIn').value||'').trim();if(v.length<3)return;if(!R.hasEnglish(v)){$('#wstate').textContent='İngilizce bir cümle yaz.';return}return wordSave($('#wcard').dataset.k,v)}
 if(f.id==='wqForm'){const v=($('#wqIn').value||'').trim();if(!v)return;return wqAnswer(v)}
 if(f.id==='wnote'){const id=+f.dataset.id,v=$('#wnoteIn').value;A.life('word_note',{word_id:id,note:v}).then(r=>{wq.hard=r.hard;closeModal();toast('Not kaydedildi.');wreview()}).catch(e=>toast(e.message||'Kaydedilemedi.'));return}
}
const waitText=sec=>sec<3600?Math.round(sec/60)+' dakika':Math.round(sec/86400)+' gün'
async function wqAnswer(answer){
 const it=wq.items[wqIdx];if(!it||wqBusy)return
 wqBusy=true;react('think',8000)
 try{wqFeedback=await A.life('queue_answer',{word_id:it.word_id,skill:it.skill,answer:String(answer),hint:wqHint});wqMsg='';react(wqFeedback.ok?'win':'try')}
 catch(e){wqMsg=e.kind==='network'?'Bağlantı yok. Cevabın sayılmadı; kart yerinde duruyor, bağlantı gelince yeniden dene.':(e.message||'Cevap gönderilemedi.');react('try')}
 wqBusy=false;wreview()
}
async function wqClick(a,n,b){
 if(a==='wqReload'){wqMsg='';wq=null;return wreview()}
 if(a==='wqNext'){wqFeedback=null;wqHint=false;wqIdx++;if(wqIdx>=wq.items.length){wq=null;return wqLoad(()=>route==='wreview'&&wreview())}return wreview()}
 if(a==='wqHint'){wqHint=true;return wreview()}
 if(a==='wqSay'){const it=wq.items[wqIdx];return s.mute?toast('Sesli okuma kapalı.'):(M.speak(it.q.say,{rate:.85,onError:()=>toast('İngilizce sistem sesi kullanılamadı.')})||toast('Bu tarayıcı sesli okumayı desteklemiyor.'))}
 if(a.startsWith('wqOpt')){const it=wq.items[wqIdx];return wqAnswer(it.q.options[n])}
 if(a==='wqAdd')return wordSave(b.dataset.w)
 const op={wqPost:'word_postpone',wqArch:'word_archive',wqUnarch:'word_unarchive'}[a.replace(/\d+$/,'')]
 if(op){try{const r=await A.life(op,{word_id:n});wq.hard=r.hard;toast(op==='word_postpone'?'Kart bir gün ertelendi.':op==='word_archive'?'Kart arşivlendi; tekrar listesinde çıkmaz.':'Kart arşivden çıkarıldı.')}catch(e){toast(e.message||'İşlem yapılamadı.')}return wreview()}
 if(a.startsWith('wqEdit')){const h=wq.hard.find(x=>x.word_id===n);openModal('<h2>Not düzenle · <span lang="en">'+esc(h.word)+'</span></h2><form id="wnote" data-id="'+n+'" novalidate><label for="wnoteIn">Kendi notun (en fazla 200 karakter)</label><input id="wnoteIn" maxlength="200" value="'+esc(h.note||'')+'" data-first><button class="primary">Kaydet</button></form>'+flex(btn('close','Vazgeç','pill')),'Not düzenle');return}
}
/* Gelişim (hesaptan): beceri kartları, haftalık gözlem, koç önerisi, seviye önerisi. XP yüzdeye çevrilmez. */
function repLoad(){
 if(!A.memberId||repBusy)return
 repBusy=true
 A.life('report',{range:repRange}).then(x=>{rep=x}).catch(e=>{rep={error:e.message||'Gelişim raporu alınamadı.'}}).finally(()=>{repBusy=false;if(route==='stats')stats()})
}
function reportHtml(){
 if(!A.memberId)return '<section class="panel"><h2>Görev gelişimi</h2><p>Bu bölüm DialoPal hesabındaki görev denemelerinden hesaplanır. Hesaba bağlı değilsin; aşağıdaki bilgiler yalnızca bu cihazdaki çalışmalarındır.</p></section>'
 if(!rep||rep.range!==repRange){repLoad();return '<section class="panel"><h2>Görev gelişimi</h2><p role="status">Yükleniyor…</p></section>'}
 if(rep.error)return '<section class="panel"><h2>Görev gelişimi</h2><div class="note warn">'+esc(rep.error)+'</div></section>'
 const f=[['week','Bu hafta'],['month','Bu ay'],['all','Tüm zamanlar']]
 const coach=rep.coach.items.length?rep.coach.items.map(c=>'<li><b>'+esc(c.title)+'</b><br><small>Neden: '+esc(c.why)+'</small><br>'+esc(c.do)+' '+link(c.link,esc(c.label)+' →','')+'</li>').join(''):'<li>'+(rep.coach.enough?'Şu an öne çıkan bir zorluk yok. Kaldığın yerden devam et.':'Henüz yeterli örnek yok. Birkaç görev daha yapınca öneri çıkacak.')+'</li>'
 return '<section class="panel report"><h2>Görev gelişimi</h2><div class="flex" role="group" aria-label="Zaman aralığı">'+f.map(([k,t])=>btn('rep_'+k,t,k===repRange?'primary':'pill',' aria-pressed="'+(k===repRange)+'"')).join('')+'</div>'+
  '<div class="grid skills">'+rep.skills.map(x=>'<details class="card skill"><summary><b>'+esc(x.name)+'</b><span class="big">'+esc(x.rate)+'</span><small>'+x.attempts+' deneme · '+esc(x.support)+'</small></summary>'+
   (x.recent.length?'<p><b>Son örnekler</b></p><ul>'+x.recent.map(r=>'<li>'+esc(r.what)+' · '+(r.ok&&!r.helped?'yardımsız doğru':r.helped?'ipucuyla':'ilk denemede olmadı')+' · '+esc(r.on)+'</li>').join('')+'</ul>':'<p>Bu aralıkta deneme yok.</p>')+
   (x.hard.length?'<p>Zorlandığın konular: '+x.hard.map(esc).join(', ')+'</p>':'')+link(x.link,'Şimdi çalış','pill')+'</details>').join('')+'</div>'+
  '<p class="small">Oran: ilk denemede yardımsız doğru tamamlanan görevler / tüm ilk denemeler. Bağlantı hataları sayılmaz. XP bir yeterlilik yüzdesi değildir.</p>'+
  (rep.facts.length?'<h3>Bu hafta</h3><ul>'+rep.facts.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+
  '<h3>Lumi’nin önerisi</h3><ul class="coach">'+coach+'</ul>'+
  (rep.levelSuggest?'<div class="note"><b>Seviye önerisi: '+esc(rep.levelSuggest.from)+' → '+esc(rep.levelSuggest.to)+'</b><br><small>Dayanak: '+esc(rep.levelSuggest.basis)+'</small>'+flex(btn('levelAccept','Kabul et','primary')+btn('levelDefer','İki hafta ertele','pill'))+'</div>':'')+'</section>'
}
async function repClick(a){
 if(a.startsWith('rep_')){repRange=a.slice(4);rep=null;return stats()}
 if(a==='levelDefer'){try{await A.life('level_defer');toast('Seviye önerisi iki hafta ertelendi.');rep=null}catch(e){toast(e.message||'Ertelenemedi.')}return stats()}
 if(a==='levelAccept'){const to=rep.levelSuggest.to;return askConfirm('DialoPal profil seviyen '+to+' olacak. İstediğin zaman profilden değiştirebilirsin.','Kabul et',async()=>{try{await A.life('level_accept',{to});s.level=to;save();toast('Seviyen '+to+' olarak güncellendi.');rep=null}catch(e){toast(e.message||'Güncellenemedi.')}stats()})}
}

/* ---------- DialoLife pilotu · Londra’ya ilk yolculuğum ----------
   Hesaba bağlıyken her cevap sunucuda değerlendirilir ve sahne oradan gelir. Bağlantı koparsa cevap cihazda bekler, tekrar gönderilir.
   Hesapsız sürümde aynı kurallar cihazda çalışır; XP verilmez. */
const LD=DW.london,LR=LD.rules
const LSTEP={
 's1.pack':['Lumi ne söyledi? Pasaport, ceket ve kulaklık; şemsiye evde kalacak.','Leave … at home = … evde bırak'],
 's2.boarding':['“Boarding” biniş saatidir; “Departure” kalkış saatidir.','Boarding starts at …'],
 's2.gate':['Bilette “Gate” satırına bak. Anons henüz yapılmadı.','The gate is …'],
 's3.order':['Bir ürün ve içecek söyle; sonunda paket iste.','Could I get this to go?'],
 's4.what':['Anons “Your gate has changed” diyor.',''],
 's4.gate':['“from A3 to B7”: eskisi A3, yenisi B7.','Gate …'],
 's5.pass':['Görevli biniş kartını istiyor. Uzatırken ne denir?','Here you are.'],
 's5.colour':['Valizin mavi.','It’s …'],
 's5h.ask':['Yardım iste ve uçuşunu söyle.','I’m looking for flight DW204. Could you help me?'],
 's5h.route':['Önce düz git, sonra kafeden sonra sola dön, en son kapı sağda.',''],
 's5l.lost':['Kaybettiğini ve yardım istediğini söyle.','I lost my ticket. Could you help me?'],
 's5l.code':['Uçuş numarası DW ile başlar.','DW…'],
 's6.res':['Evet de ve soyadını söyle: Green.','Yes, under …'],
 's6.nights':['İki gece kalacaksın.','… nights.'],
 'next.platform':['“instead of platform four”: dört eskisi, altı yenisi.','Platform …']
}
const LWHY={
 leave:'Lumi yeniden söylüyor: “Leave the umbrella at home.” Şemsiye evde kalacak.',missing:'Bir eşya eksik. Lumi’nin cümlesini yeniden dinle.',extra:'Lumi’nin saymadığı bir şeyi de aldın.',
 departure:'Bu kalkış saati (Departure). Soru biniş saatini (Boarding) soruyor.',notYet:'Bu kapı henüz biletinde yazmıyor. Bilette basılı olan kapıyı yaz.',
 oldGate:'İlk kapı: A3 biletindeki kapıydı. Anons kapının değiştiğini söyledi.',colour:'Valizinin rengini yeniden düşün.',number:'Rezervasyonuna bak: kaç gece?',
 oldPlatform:'Dört eski peron. Anons yeni peronu söyledi.',order:'Sıra doğru değil. Tarifi yeniden dinle.',choice:'Bu değil. Yeniden dinle ya da ipucu al.',
 unknown:'Bunu bu sahnede değerlendiremedim. Soruyu yeniden oku ya da ipucu al.',empty:'Önce bir yanıt yaz.'
}
const LNAME={'s1.pack':'Valiz','s2.boarding':'Biniş saati','s2.gate':'Bilet kapısı','s3.order':'Kafe siparişi','s4.what':'Anons','s4.gate':'Yeni kapı','s5h.ask':'Yardım isteme','s5h.route':'Tarif','s5l.lost':'Kayıp bilet','s5l.code':'Uçuş numarası','s5.pass':'Biniş kartı','s5.colour':'Valiz rengi','s6.res':'Rezervasyon','s6.nights':'Gece sayısı'}
const LCHAR=[2,1,3,0,4,2],LART=[1,2,4,3,5,1]
const lIt=()=>LD.steps['s1.pack'].items
let lBox=null,lBusy=false,lMsg='',lPick=[],lOrder=[],lLoaded=false
function lSnap(){return s.london&&s.london.snap||null}
function lSet(snap){s.london={...(s.london||{}),snap};save()}
function lLocal(){if(!s.london)s.london={};if(!s.london.box)s.london.box={};return s.london.box}
async function lCall(action,body={}){
 if(!A.memberId){
  const [st,out]=LR.engine(lLocal(),action,body,today(),curLevel());save()
  if(st!==200){const e=new Error(out.message);e.kind='server';throw e}
  return out
 }
 return A.life(action,body)
}
async function lSend(action,body={}){
 if(lBusy)return
 lBusy=true;react('think',15000);delete s.london?.pending
 let out=null
 try{out=await lCall(action,body);if(out&&out.rev!==undefined)lSet(out)}
 catch(e){
  if(e.kind==='network'){s.london={...(s.london||{}),pending:{action,body}};save();lMsg='Bağlantı koptu. Cevabın bu cihazda saklandı; bağlantı gelince otomatik gönderilir ya da “Tekrar gönder”e bas.'}
  else lMsg=e.message||'İşlem tamamlanamadı.'
  out={error:true}
 }
 lBusy=false
 if(out&&!out.error&&'ok' in out)react(out.ok?'win':'try');else if(out&&out.error)react('try');else react('blink',300)
 return out
}
function lLoad(){
 if(lLoaded)return
 lLoaded=true
 const p=s.london&&s.london.pending
 if(p)return lSend(p.action,p.body).then(()=>route==='london'&&london())
 lCall('london_get').then(x=>{lSet(x);if(route==='london')london()}).catch(e=>{lMsg=e.kind==='network'?'Sunucuya ulaşılamadı. Son kaydedilen hâl gösteriliyor.':(e.message||'');if(route==='london')london()})
}
window.addEventListener('online',()=>{const p=s.london&&s.london.pending;if(p&&route==='london')lSend(p.action,p.body).then(()=>{lMsg='Bağlantı geldi; saklanan cevabın gönderildi.';london()})})
function ticket(sn){
 const changed=sn&&sn.answers['s4.gate']&&sn.answers['s4.gate'].ok
 return '<aside class="ticket" aria-label="Biniş kartı (kurmaca)"><small>BOARDING PASS · örnek</small><dl lang="en"><dt>Flight</dt><dd>DW204</dd><dt>To</dt><dd>London</dd><dt>Gate</dt><dd>'+(changed?'<s>A3</s> <b>B7</b>':'A3')+'</dd><dt>Boarding</dt><dd>14:00</dd><dt>Departure</dt><dd>14:30</dd></dl><small>Bagaj: mavi valiz + 1 kabin çantası</small></aside>'
}
const lsay=t=>s.mute?toast('Sesli okuma ayarlardan kapalı.'):(M.speak(t,{rate:.86,onError:()=>toast('İngilizce sistem sesi kullanılamadı. Metni gösterebilirsin.')})||toast('Bu tarayıcı sesli okumayı desteklemiyor.'))
function lAsk(id,lvl){
 const st=LR.step(id,lvl),a=(lSnap().answers||{})[id]||{},hint=a.hint?'<p class="hint"><b>İpucu:</b> '+esc(LSTEP[id][0])+(LSTEP[id][1]?' · <span lang="en">'+esc(LSTEP[id][1])+'</span>':'')+'</p>':''
 const tries=a.tries?'<small>'+a.tries+'. deneme'+(a.last&&LWHY[a.last]?'':'')+'</small>':''
 const why=a.tries&&!a.ok&&a.last?'<div class="note warn" role="status">'+(a.last==='oldGate'?'<span class="tag">İlk kapı</span> ':'')+esc(LWHY[a.last]||(a.last.startsWith('group')?'Cümlende bir parça eksik. İpucu alabilirsin.':LWHY.unknown))+'</div>':''
 const tools=flex(btn('lhint','İpucu','pill')+(st.type!=='kiki'?btn('lrep','<span lang="en">Could you repeat that?</span>','pill'):''))
 let body=''
 if(st.type==='multi')body='<div class="flex pack" role="group" aria-label="Masadaki eşyalar">'+st.items.map(([k,tr],i)=>btn('lpick'+i,'<span lang="en">'+k+'</span><small>'+tr+'</small>',lPick.includes(k)?'option on':'option',' aria-pressed="'+lPick.includes(k)+'"')).join('')+'</div>'+flex(btn('lpack','Valizi kapat','primary'))
 else if(st.type==='choice')body='<div class="grid choices">'+st.options.map((o,i)=>btn('lch'+i,'<span lang="'+(/[ğüşıöç]/i.test(o)?'tr':'en')+'">'+esc(o)+'</span>')).join('')+'</div>'
 else if(st.type==='order'){
  const shown=[1,2,0],marked=(a.tries|0)>=2
  body='<p>Tarifi sırayla seç'+(marked?' · <b>rota işaretlendi</b>':'')+'</p><div class="grid choices">'+shown.map(i=>btn('lord'+i,(lOrder.includes(i)?(lOrder.indexOf(i)+1)+'. ':'')+'<span lang="en">'+esc(st.items[i])+'</span>'+(marked?'<small>'+(i+1)+'. adım</small>':''),lOrder.includes(i)?'option on':'option',' aria-pressed="'+lOrder.includes(i)+'"')).join('')+'</div>'+flex(btn('lordgo','Kontrol et','primary')+btn('lordclr','Temizle','pill'))
 }
 else if(st.type==='kiki'){
  const k=s.london.kiki||[],{out,slots}=orderDialogue(k)
  body='<div class="orderGrid"><div><div id="history" class="orderChat" aria-live="polite">'+out.map(([who,en])=>'<div class="'+(who==='me'?'reply':'note')+'"><small>'+(who==='me'?'Sen':'Kiki')+'</small><br><span lang="en">'+(who==='me'?esc(en):gloss(en))+'</span></div>').join('')+'</div>'+
   '<form id="lform" data-step="'+id+'" novalidate><label for="lmsg">Kiki’ye İngilizce yanıtın</label><input id="lmsg" type="text" lang="en" maxlength="200" autocomplete="off"><button class="primary">Gönder</button></form></div>'+receipt(slots)+'</div>'
 }
 else body='<form id="lform" data-step="'+id+'" novalidate><label for="lmsg">İngilizce yanıtın</label><input id="lmsg" type="text" lang="en" maxlength="300" autocomplete="off"><button class="primary">Gönder</button></form>'
 return '<div class="ask"><p class="big" lang="'+(st.type==='order'||/[ğüşıöç]/i.test(st.prompt)?'tr':'en')+'">'+(st.type==='order'?'Yuki tarif ediyor. Dinle ve adımları sırala.':/[ğüşıöç]/i.test(st.prompt)?esc(st.prompt):gloss(st.prompt))+'</p>'+tries+body+why+hint+tools+'</div>'
}
function lIntro(sn){
 const lv=mainLevel||s.level||'A2',done=sn&&sn.status==='done'
 const steps=LD.scenes.map(x=>'<li>'+x.n+'. '+esc(x.title)+'</li>').join('')
 return '<p class="brief"><b>Görev:</b> İlk kez Londra’ya uçuyorsun. Valizi hazırla, biletini oku, kapı değişikliğini yakala ve otele yerleş.<br><small>Uçuş, bilet ve otel kurmacadır. Saatler oyun içi bilgidir; süre sınırı yok. Seviyen: <b>'+lv+'</b> · kapı sahnesi seviyene göre uyarlanır.</small></p>'+
  '<div class="orderGrid"><ol class="sceneList">'+steps+'</ol>'+ticket(null)+'</div>'+
  (done&&sn.trips?'<p>Bu yolculuğu '+sn.trips+' kez tamamladın. Yeni yolculuk XP vermez; pratik içindir.</p>':'')+
  flex(btn('lstart',done?'Yeni yolculuk':'Yolculuğa başla','primary')+link('r4','Yuki’nin havalimanına dön','pill')+link('adventure','Macera görevleri','pill'))
}
function lResult(sn){
 const rows=sn.required.map(id=>{const a=sn.answers[id]||{},who=!a.hint&&(a.tries|0)<=1?'Yalnız':a.hint?'İpucuyla':'Birkaç denemede';return '<tr><td>'+esc(LNAME[id])+'</td><td lang="'+(/[ğüşıöç]/i.test(LR.step(id,sn.level).prompt)?'tr':'en')+'">'+esc(LR.step(id,sn.level).prompt)+'</td><td>'+who+'</td></tr>'}).join('')
 const alone=sn.required.filter(id=>{const a=sn.answers[id]||{};return !a.hint&&(a.tries|0)<=1}).length
 const r=s.london.finish||{}
 const reward=!A.memberId?'<div class="note warn">Bu sürüm DialoPal hesabına bağlı değil; damga bu cihazda saklandı, XP verilmez.</div>':
  r.error?'<div class="note warn">'+esc(lMsg)+' '+btn('lfinish','Tekrar gönder','pill')+'</div>':
  r.capped?'<div class="note">Bugünkü DialoWorld XP sınırına (60) ulaşıldığı için bu görev hesabına '+(r.xp?'yalnızca +'+r.xp+' XP ekledi':'XP eklemedi')+'. Görev kaydedildi.</div>':'<div class="note"><b>'+(r.xp?'+'+r.xp+' XP · DialoPal hesabına işlendi':'Bu yolculuk için XP daha önce alındı.')+'</b>'+(r.rewards&&r.rewards.length?'<br>'+r.rewards.map(esc).join('<br>'):'')+'</div>'
 const rv=sn.review
 const review=sn.reviewDue?lReview(sn):rv&&rv.ok?'<div class="note">✓ Ertesi gün tekrarı tamam'+(rv.hint?' (metni görerek)':'')+'.</div>':
  '<section class="phrase"><div class="label">Yarın · tekrar kartı</div><p>'+esc(sn.reviewOn||'')+' tarihinde kısa bir anons dinleyeceksin: bu kez bir tren peronu değişecek.</p></section>'
 return '<div class="result"><div class="stamp" aria-label="Londra damgası"><b>LONDON</b><small>DW204 · '+esc(sn.doneOn||'')+'</small></div><h2>Londra’ya vardın</h2>'+
  '<p>'+sn.required.length+' adımdan '+alone+' tanesini yardımsız ve ilk denemede yaptın.'+(sn.path==='help'?' Kapı değişikliğini kaçırdın ama yardım isteyip yolu buldun.':'')+'</p>'+reward+
  '<table class="steps"><caption>Yolculuk özeti</caption><thead><tr><th>Adım</th><th>Soru</th><th>Nasıl</th></tr></thead><tbody>'+rows+'</tbody></table>'+review+
  '<p>Sıradaki görev: '+link('hotel','Otelde anahtar kartın çalışmıyor','go')+' · '+link('metro','Metroyla müzeye git','go')+'</p>'+flex(link('r4','Havalimanına dön','primary')+btn('lstart','Yeni yolculuk','pill')+(A.memberId?'<a class="pill" href="'+esc(A.home)+'">Ana sayfa</a>':''))+'</div>'
}
function lReview(sn){
 const st=LD.steps['next.platform'],rv=sn.review||{}
 return '<section class="phrase" aria-labelledby="revT"><div class="label">Ertesi gün · tekrar kartı</div><h3 id="revT">Oxford treni</h3><p>Anonsu dinle ve soruyu yanıtla.</p>'+
  flex(btn('lrevsay','Anonsu dinle','pill')+btn('lrevtxt','Metni göster','pill'))+'<p id="revTxt" lang="en" hidden>'+gloss(st.transcript)+'</p>'+
  '<form id="lrev" novalidate><label for="lrevmsg" lang="en">'+esc(st.prompt)+'</label><input id="lrevmsg" type="text" lang="en" maxlength="100" autocomplete="off"><button class="primary">Gönder</button></form>'+
  (rv.tries&&!rv.ok?'<div class="note warn">'+esc(LWHY.oldPlatform)+'</div>':'')+'</section>'
}
function london(){
 lLoad()
 const sn=lSnap(),pend=s.london&&s.london.pending
 const msg=(lMsg?'<div class="note warn" role="status">'+esc(lMsg)+(pend?' '+btn('lretry','Tekrar gönder','pill'):'')+'</div>':'')
 if(!sn||sn.status!=='open'){
  if(sn&&sn.status==='done')return scene(4,'Londra’ya ilk yolculuğum',msg+lResult(sn),5)
  return scene(4,'Londra’ya ilk yolculuğum',msg+(sn||!A.memberId?lIntro(sn):'<p>Yolculuk yükleniyor…</p>'),5)
 }
 if(sn.scene===7){
  if(!s.london.finish&&!lBusy)lSend('london_finish').then(r=>{s.london.finish=r&&!r.error?{xp:r.xp,capped:!!r.capped,rewards:r.rewards}:{error:true};save();if(route==='london')london()})
  return scene(4,'Londra’ya ilk yolculuğum',msg+'<p>Yolculuk kaydediliyor…</p>',5)
 }
 const i=sn.scene-1,sc=LD.scenes[i],id=sn.required.find(x=>!(sn.answers[x]&&sn.answers[x].ok))
 const prog='<p class="sceneNo">Sahne '+sn.scene+' / 6 · '+esc(sc.title)+'</p>'+bar(sn.scene-1,6,'Yolculuk ilerlemesi')
 let lead=''
 if(sn.scene===1)lead='<p>Lumi valizin başında: <span lang="en">“'+gloss('Pack your passport, a jacket and your headphones. Leave the umbrella at home.')+'”</span></p>'+flex(btn('lsay1','Lumi’yi dinle','pill'))
 if(sn.scene===2)lead='<p>Lexi biletine bakmanı istiyor.</p>'
 if(sn.scene===3)lead='<p>Uçuştan önce Kiki’nin kafesinden bir şey al ve paket iste.</p>'
 if(sn.scene===4)lead='<p>Nino’nun stüdyosundan havalimanı anonsu geliyor.</p>'+flex(btn('lsay4','Anonsu dinle','pill')+btn('ltxt4','Metni göster','pill'))+'<p id="annTxt" lang="en" hidden>'+gloss('Attention, passengers on flight DW204 to London. Your gate has changed from A3 to B7. Boarding starts at two p.m.')+'</p>'
 if(sn.scene===5){
  if(id&&id.startsWith('s5h'))lead='<div class="board" lang="en"><span class="tag">İlk kapı</span> Gate A3 · <b>Gate closed</b></div><p>A3 kapısı kapalı. Yuki’nin danışma masasına git.</p>'+(id==='s5h.route'?flex(btn('lsay5','Tarifi dinle','pill')+btn('ltxt5','Metni göster','pill'))+'<p id="routeTxt" lang="en" class="small" hidden>'+esc(LD.steps['s5h.route'].prompt)+'</p>':'')
  else if(id&&id.startsWith('s5l'))lead='<p>Yuki yardım ediyor. Yeni biniş kartı için önce durumu anlat, sonra uçuş numaranı söyle.</p>'
  else lead='<p>B7 kapısındasın. Yuki biniş kartını kontrol ediyor.</p>'+(sn.lost&&sn.answers['s5l.code']&&sn.answers['s5l.code'].ok?'<p class="small">Yeni biniş kartın yazdırıldı.</p>':'')
  if(!sn.lost&&id==='s5.pass')lead+=flex(btn('llost','Biletimi kaybettim','pill'))
 }
 if(sn.scene===6)lead='<p>Akşam oldu. Otel resepsiyonundasın. Rezervasyon <b>Green</b> soyadına, iki gece.</p>'
 const side=[2,4,5].includes(sn.scene)?ticket(sn):''
 scene(LCHAR[i],'Londra · '+sc.title,msg+prog+lead+(side?'<div class="orderGrid"><div>'+lAsk(id,sn.level)+'</div>'+side+'</div>':lAsk(id,sn.level))+
  '<small>Rehberli mod: yanıtındaki anahtar bilgiyi arar, telaffuzu değerlendirmez. İstediğin an çıkabilirsin; kaldığın sahne kaydedilir.</small>',LART[i])
 const f=$('#lmsg');if(f&&navigated===false&&document.activeElement===document.body)f.focus({preventScroll:true})
}
async function lStep(id,answer){
 lMsg=''
 const r=await lSend('london_step',{step:id,answer})
 if(r&&!r.error&&r.ok){lPick=[];lOrder=[];if(id==='s3.order')delete s.london.kiki;save()}
 if(route==='london'){london();const t=$('#lmsg');t?t.focus({preventScroll:true}):focusTitle()}
}
async function londonClick(a,n){
 const sn=lSnap(),id=sn&&sn.required&&sn.required.find(x=>!(sn.answers[x]&&sn.answers[x].ok))
 if(a==='lstart'){lMsg='';delete s.london?.finish;s.london={...(s.london||{}),kiki:[]};await lSend('london_start',{level:mainLevel||s.level||'A2'});return london()}
 if(a==='lretry'){const p=s.london.pending;if(p){lMsg='';await lSend(p.action,p.body)}return london()}
 if(a==='lfinish'){delete s.london.finish;return london()}
 if(a==='lhint'){await lSend('london_hint',{step:id});return london()}
 if(a==='lrep'){const st=LR.step(id,sn.level);return lsay(id==='s4.gate'||id==='s4.what'?'Attention, passengers on flight DW204 to London. Your gate has changed from A3 to B7. Boarding starts at two p.m.':st.prompt)}
 if(a==='lsay1')return lsay(LD.steps['s1.pack'].prompt)
 if(a==='lsay4')return lsay('Attention, passengers on flight DW204 to London. Your gate has changed from A3 to B7. Boarding starts at two p.m.')
 if(a==='lsay5')return lsay(LD.steps['s5h.route'].prompt)
 if(a==='ltxt4'||a==='ltxt5'){const p=$(a==='ltxt4'?'#annTxt':'#routeTxt');if(p&&p.hidden){p.hidden=false;lCall('london_hint',{step:id}).then(x=>{lSet(x)}).catch(()=>{})}return} // metni görmek yardım sayılır
 if(a==='llost'){await lSend('london_lost');return london()}
 if(a.startsWith('lpick')){const k=lIt()[n][0];lPick=lPick.includes(k)?lPick.filter(x=>x!==k):[...lPick,k];london();const b=$('[data-a='+a+']');b&&b.focus({preventScroll:true});return}
 if(a==='lpack')return lStep(id,lPick)
 if(a.startsWith('lch'))return lStep(id,n)
 if(a.startsWith('lord')&&a!=='lordgo'&&a!=='lordclr'){lOrder=lOrder.includes(n)?lOrder.filter(x=>x!==n):[...lOrder,n];london();const b=$('[data-a='+a+']');b&&b.focus({preventScroll:true});return}
 if(a==='lordclr'){lOrder=[];return london()}
 if(a==='lordgo'){if(lOrder.length<3){lMsg='Üç adımın hepsini sırayla seç.';return london()}const o=lOrder;lOrder=[];return lStep(id,o)}
 if(a==='lrevsay')return lsay(LD.steps['next.platform'].transcript)
 if(a==='lrevtxt'){const p=$('#revTxt');if(p){p.hidden=false;s.london.revTxt=true;save()}return}
}
function londonSubmit(form){
 const sn=lSnap(),v=($('#'+(form.id==='lrev'?'lrevmsg':'lmsg'))||{}).value||''
 if(form.id==='lrev'){if(!v.trim())return;lMsg='';return lSend('london_review',{answer:v,transcript:!!s.london.revTxt}).then(()=>london())}
 const id=form.dataset.step
 if(!v.trim()){lMsg=LWHY.empty;return london()}
 if(id==='s3.order'){
  if(!R.hasEnglish(v)){lMsg='İngilizce bir yanıt yaz.';return london()}
  lMsg='';const k=s.london.kiki=(s.london.kiki||[]).concat(v.slice(0,200)).slice(-12);save()
  if(R.orderReplay(k).complete)return lStep(id,k)
  react(R.orderReplay(k).kinds.slice(-1)[0]==='info'?'win':'try');london();const t=$('#lmsg');t&&t.focus({preventScroll:true});return
 }
 return lStep(id,v)
}

/* ---------- Yönlendirme ---------- */
function focusTitle(){const h=main.querySelector('h1');if(h)h.focus({preventScroll:true})}
function render(){
 M.release();closeModal();stopGame();sheetOpen=null
 route=decodeURIComponent(location.hash.slice(1))||'world'
 header();notices()
 window.scrollTo(0,0)
 view()
 if(navigated)focusTitle()
 navigated=false
}
/* ---------- Aşama 5 · Otel, Metro, pasaport kartları, mekân ilgisi, yakınlık, eşli görev ---------- */
const PL=DW.places
let pSnap={},pMsg='',pBusy=false,pOrder=[],pFin={},passCards=null,passRedraw=false,interest=null,aff=null,pairData=null,pairMsg=''
const REPORTS=[['taciz','Taciz veya zorbalık'],['uygunsuz_icerik','Uygunsuz içerik'],['spam','Spam veya reklam'],['sahte_profil','Sahte profil / bot'],['yas','18 yaşından küçük olabilir'],['diger','Diğer']]
const POSTCARD={0:['Nino','I saved a quiet seat for you in the studio. Come and listen with me again soon!','Stüdyoda sana sessiz bir köşe ayırdım. Yakında yine birlikte dinleyelim!'],1:['Lexi','I found a new word for you today: “journey”. Every page you read is part of yours.','Bugün sana yeni bir kelime buldum: “journey”. Okuduğun her sayfa senin yolculuğunun parçası.'],2:['Lumi','Thank you for packing so carefully. I’m proud of every small step you take.','Valizi özenle hazırladığın için teşekkürler. Attığın her küçük adımla gurur duyuyorum.'],3:['Kiki','Your usual is ready: one smile, to go! See you at the café.','Her zamankin hazır: bir gülümseme, paket! Kafede görüşürüz.'],4:['Yuki','Next stop: anywhere you like. You know how to ask for help now.','Sıradaki durak: nereyi istersen. Artık nasıl yardım isteyeceğini biliyorsun.']}
/* Hesapsız sürümde aynı kurallar cihazda çalışır; XP ve pasaport kartı verilmez. */
function pLocal(key,action,body){
 const p=PL[key];s.places=s.places||{};const d=s.places[key]=s.places[key]||{answers:{},status:'none'}
 const cur=()=>{for(const st of p.steps)if(!(d.answers[st.id]&&d.answers[st.id].ok))return st.id;return null}
 const pub=()=>({status:d.status,current:cur(),answers:d.answers,doneOn:d.doneOn||null,trips:d.trips|0})
 if(action==='place_start'){if(d.status!=='open'){d.answers={};d.status='open'}save();return pub()}
 if(action==='place_get')return pub()
 if(action==='place_finish'){if(cur()===null){d.status='done';d.doneOn=today();d.trips=(d.trips|0)+1;save()}return {...pub(),xp:0,rewards:[]}}
 const st=p.steps.find(x=>x.id===body.step),a=d.answers[body.step]||{ok:false,tries:0,hint:0}
 if(action==='place_hint'){a.hint++;d.answers[body.step]=a;save();return pub()}
 const r=LR.check(st,body.answer);a.tries++;a.ok=r.ok;if(!r.ok)a.last=r.why;d.answers[body.step]=a
 if(r.ok)for(const nx of p.steps)if(nx.skipIf&&nx.skipIf.step===st.id&&nx.skipIf.any.some(w=>(' '+LR.norm(body.answer)+' ').includes(' '+LR.norm(w)+' ')))d.answers[nx.id]={ok:true,tries:0,hint:0,auto:true}
 save();return {ok:r.ok,why:r.why,...pub()}
}
async function pCall(key,action,body={}){
 if(!A.memberId)return pLocal(key,action,body)
 return A.life(action,{place:key,...body})
}
async function pSend(key,action,body={}){
 if(pBusy)return null
 pBusy=true;react('think',12000);let out=null
 try{out=await pCall(key,action,body);pSnap[key]=out;pMsg=''}
 catch(e){pMsg=e.kind==='network'?'Bağlantı yok. Cevabın sayılmadı; bağlantı gelince yeniden gönder.':(e.message||'İşlem yapılamadı.');out={error:true}}
 pBusy=false
 react(out&&'ok' in out?(out.ok?'win':'try'):out&&out.error?'try':'blink',600)
 return out
}
function metroMap(){
 return '<figure class="metroMap"><svg viewBox="0 0 320 150" role="img" aria-labelledby="mapT"><title id="mapT">Kırmızı hat Riverside’dan Central’a, mavi hat Central’dan Museum’a, yeşil hat Central’dan Park’a gider.</title>'+
  '<line x1="30" y1="75" x2="160" y2="75" stroke="#c8402e" stroke-width="8" stroke-linecap="round"/><line x1="160" y1="75" x2="290" y2="30" stroke="#2f6fd0" stroke-width="8" stroke-linecap="round"/><line x1="160" y1="75" x2="290" y2="120" stroke="#2e9a54" stroke-width="8" stroke-linecap="round"/>'+
  [[30,75,'Riverside'],[160,75,'Central'],[290,30,'Museum'],[290,120,'Park']].map(([x,y,t])=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="#fff" stroke="#1e2a36" stroke-width="3"/><text x="'+x+'" y="'+(y<75?y-16:y+26)+'" text-anchor="middle" font-size="13" font-weight="700" fill="#1e2a36">'+t+'</text>').join('')+'</svg>'+
  '<figcaption>Metin güzergâh: Riverside → (kırmızı hat) → Central → aktarma → (mavi hat) → Museum. Yeşil hat Central’dan Park’a gider.</figcaption></figure>'
}
function pAsk(key,id){
 const p=PL[key],st=p.steps.find(x=>x.id===id),a=((pSnap[key]||{}).answers||{})[id]||{}
 const enP=/[ğüşıöç]/i.test(st.prompt)?esc(st.prompt):gloss(st.prompt)
 let body
 if(st.type==='choice')body='<div class="grid choices">'+st.options.map((o,i)=>btn('pch'+i,'<span lang="en">'+esc(o)+'</span>')).join('')+'</div>'
 else if(st.type==='order'){const marked=(a.tries|0)>=2;body='<p>Tarifi sırayla seç'+(marked?' · <b>rota işaretlendi</b>':'')+'</p><div class="grid choices">'+[1,2,0].map(i=>btn('pord'+i,(pOrder.includes(i)?(pOrder.indexOf(i)+1)+'. ':'')+'<span lang="en">'+esc(st.items[i])+'</span>'+(marked?'<small>'+(i+1)+'. adım</small>':''),pOrder.includes(i)?'option on':'option',' aria-pressed="'+pOrder.includes(i)+'"')).join('')+'</div>'+flex(btn('pordgo','Kontrol et','primary')+btn('pordclr','Temizle','pill'))}
 else body='<form id="pform" data-step="'+id+'" novalidate><label for="pmsg">İngilizce yanıtın</label><input id="pmsg" lang="en" maxlength="300" autocomplete="off"><button class="primary">Gönder</button></form>'
 const why=a.tries&&!a.ok&&a.last?'<div class="note warn" role="status">'+esc(p.whys[a.last]||LWHY[a.last]||'Bunu bu adımda değerlendiremedim. Soruyu yeniden oku ya da ipucu al.')+'</div>':''
 const hint=a.hint?'<p class="hint"><b>İpucu:</b> '+esc(st.hint[0])+(st.hint[1]?' · <span lang="en">'+esc(st.hint[1])+'</span>':'')+'</p>':''
 const listen=st.type==='order'?flex(btn('psay','Tarifi dinle','pill')+btn('ptxt','Metni göster','pill'))+'<p id="pTxt" lang="en" class="small" hidden>'+esc(st.prompt)+'</p>':st.transcript?flex(btn('psay','Anonsu dinle','pill')+btn('ptxt','Metni göster','pill'))+'<p id="pTxt" lang="en" hidden>'+gloss(st.transcript)+'</p>':''
 return '<div class="ask">'+listen+'<p class="big" lang="'+(st.type==='order'?'tr':'en')+'">'+(st.type==='order'?'Görevli tarif ediyor. Dinle ve adımları sırala.':enP)+'</p>'+(a.tries?'<small>'+a.tries+'. deneme</small>':'')+body+why+hint+flex(btn('phint','İpucu','pill'))+'</div>'
}
function placePage(key){
 const p=PL[key],sn=pSnap[key]
 if(!sn){pCall(key,'place_get').then(x=>{pSnap[key]=x}).catch(e=>{pMsg=e.message||'Görev yüklenemedi.';pSnap[key]={status:'none',answers:{}}}).finally(()=>route===key&&placePage(key));return scene(p.char,p.title,'<p role="status">Görev yükleniyor…</p>',p.art)}
 const msg=pMsg?'<div class="note warn" role="status">'+esc(pMsg)+'</div>':''
 const londonNote=key==='hotel'?'<p class="small">Bu görev Londra yolculuğunun devamıdır. '+link('london','Londra yolculuğu','go')+'</p>':'<p class="small">Londra’daki kapı değişikliği burada peron değişikliği olarak tekrar ediyor.</p>'
 if(sn.status!=='open'){
  const done=sn.status==='done',f=pFin[key]
  return scene(p.char,p.title,msg+(done?'<div class="result"><div class="stamp"><b>'+(p.reward.kind==='key'?'KEY CARD':'CITY CARD')+'</b><small>'+esc(p.reward.title)+' · '+esc(sn.doneOn||'')+'</small></div><h2>Görev tamam</h2>'+
   '<p>'+p.steps.filter(x=>{const a=sn.answers[x.id]||{};return a.ok&&!a.hint&&(a.tries|0)<=1}).length+' / '+p.steps.length+' adımı yardımsız ve ilk denemede yaptın.'+(Object.values(sn.answers).some(a=>a.auto)?' Oda numarasını ilk cümlende söylediğin için resepsiyon yeniden sormadı.':'')+'</p>'+
   (!A.memberId?'<div class="note warn">Hesaba bağlı değilsin: kart bu cihazda gösterilir, XP verilmez.</div>':f&&f.capped?(r=>'<div class="note">Bugünkü DialoWorld XP sınırına (60) ulaşıldığı için bu görev hesabına '+(r.xp?'yalnızca +'+r.xp+' XP ekledi':'XP eklemedi')+'. Görev kaydedildi.</div>')(f):f&&f.xp?'<div class="note"><b>+'+f.xp+' XP · DialoPal hesabına işlendi</b>'+(f.rewards&&f.rewards.length?'<br>'+f.rewards.map(esc).join('<br>'):'')+'</div>':'<div class="note">Kart pasaportunda. Tekrar oynamak yeni deneme kaydeder; kartı ve XP’yi çoğaltmaz.</div>')+
   '<p>Öğrendiğin ifadeler: '+p.reward.phrases.map(x=>'<span lang="en">“'+gloss(x)+'”</span>').join(' · ')+'</p></div>':'<p class="brief">'+esc(p.intro)+'</p>'+londonNote+(key==='metro'?metroMap():''))+
    flex(btn('pstart',done?'Yeniden oyna':'Göreve başla','primary')+link('passport','Pasaportum','pill')+link('r4','Havalimanına dön','pill')),p.art)
 }
 if(sn.current===null){
  if(!pFin[key]&&!pBusy)pSend(key,'place_finish').then(r=>{pFin[key]=r&&!r.error?{xp:r.xp,capped:!!r.capped,rewards:r.rewards}:{};passCards=null;aff=null;route===key&&placePage(key)})
  return scene(p.char,p.title,msg+'<p role="status">Kaydediliyor…</p>',p.art)
 }
 const n=p.steps.findIndex(x=>x.id===sn.current)
 scene(p.char,p.title,msg+'<p class="sceneNo">Adım '+(n+1)+' / '+p.steps.length+'</p>'+bar(n,p.steps.length,'Görev ilerlemesi')+(key==='metro'&&n>=1?metroMap():'')+(key==='hotel'?'<p class="small">Kartın kılıfı: <b>Room 214</b> · Rezervasyon: Green, 2 gece</p>':'')+pAsk(key,sn.current)+
  '<small>Rehberli mod: yanıtındaki anahtar bilgiyi arar, telaffuzu değerlendirmez.</small>',p.art)
}
async function placeClick(key,a,n){
 const sn=pSnap[key]||{},id=sn.current,p=PL[key],st=id&&p.steps.find(x=>x.id===id)
 if(a==='pstart'){delete pFin[key];pOrder=[];await pSend(key,'place_start');return placePage(key)}
 if(a==='phint'){await pSend(key,'place_hint',{step:id});return placePage(key)}
 if(a==='psay')return lsay(st.transcript||st.prompt)
 if(a==='ptxt'){const t=$('#pTxt');if(t&&t.hidden){t.hidden=false;pCall(key,'place_hint',{step:id}).then(x=>{pSnap[key]=x}).catch(()=>{})}return}
 if(a.startsWith('pch')){await pSend(key,'place_step',{step:id,answer:n});return placePage(key)}
 if(a==='pordclr'){pOrder=[];return placePage(key)}
 if(a==='pordgo'){if(pOrder.length<3){pMsg='Üç adımın hepsini sırayla seç.';return placePage(key)}const o=pOrder;pOrder=[];await pSend(key,'place_step',{step:id,answer:o});return placePage(key)}
 if(a.startsWith('pord')){pOrder=pOrder.includes(n)?pOrder.filter(x=>x!==n):[...pOrder,n];placePage(key);const b=$('[data-a='+a+']');b&&b.focus({preventScroll:true});return}
}
/* Pasaport (hesaptan): görev kartları. Dokununca şehir, tarih, öğrenilen ifadeler ve tekrar bağlantısı açılır. */
function passportCards(){
 if(!A.memberId)return ''
 if(!passCards){A.life('passport').then(x=>{passCards=x.cards}).catch(()=>{passCards=[]}).finally(()=>{if(route==='passport'){passRedraw=true;view()}});return '<p role="status">Görev kartları yükleniyor…</p>'}
 if(!passCards.length)return '<p>Henüz görev kartın yok. '+link('london','Londra yolculuğuyla başla','go')+'</p>'
 return '<h2>Görev kartlarım</h2><div class="passCards">'+passCards.map(c=>'<details class="card passCard"><summary><b>'+esc(c.title)+'</b><small>'+esc(c.city)+' · '+esc(c.date)+(c.trips>1?' · '+c.trips+' deneme':'')+'</small></summary><p>Öğrendiğin ifadeler:</p><ul>'+c.phrases.map(x=>'<li lang="en">'+gloss(x)+'</li>').join('')+'</ul>'+flex(link('wreview','Tekrar et','pill')+link(c.link,'Görevi aç','pill'))+'</details>').join('')+'</div><hr>'
}
/* Hazırlanan mekânlar: sıralama ilgi verisine göre (eşitlikte yönergedeki sıra). */
function soonHtml(){
 if(interest&&interest.error)return ''
 if(!A.memberId)return '<h2>Hazırlanan mekânlar</h2><p class="small">'+PL.soon.map(x=>esc(x[1])).join(' · ')+'</p>'
 if(!interest){A.life('interest').then(x=>{interest=x}).catch(()=>{interest={soon:[],error:true}}).finally(()=>{if(route==='adventure')adventure()});return ''}
 return '<h2>Hazırlanan mekânlar</h2><p class="small">Sıradaki mekânı birlikte seçelim: en çok istenen önce hazırlanır. Şu ana kadar '+interest.total+' istek.</p><ul class="soonList">'+interest.soon.map(x=>'<li><b>'+esc(x.title)+'</b><small>'+esc(x.goal)+' · '+x.votes+' istek</small>'+btn('want_'+x.key,x.mine?'✓ İstedin':'Bunu isterim',x.mine?'pill done':'pill',' aria-pressed="'+x.mine+'"')+'</li>').join('')+'</ul>'
}
/* Yakınlık: odada ev sahibi karakterle. İçeriği hazır olmayan basamak gösterilmez. */
function affinityHtml(c){
 if(!A.memberId)return ''
 if(!aff){A.life('affinity').then(x=>{aff=x.chars}).catch(()=>{aff={}}).finally(()=>{const el=$('#affinity');if(el&&aff[c])el.outerHTML=affinityHtml(c)});return '<div id="affinity"></div>'}
 const x=aff[c];if(!x)return '<div id="affinity"></div>'
 return '<div id="affinity" class="affinity"><b>'+names[c]+' ile yakınlık: '+esc(x.name)+'</b> · '+x.tasks+' farklı görev'+(x.next?' · '+esc(x.next.name)+' için '+x.next.need:' · sonraki basamak henüz yayımlanmadı')+
  (x.level>=1?'<details><summary>'+['Nino’dan','Lexi’den','Lumi’den','Kiki’den','Yuki’den'][c]+' kartpostal</summary><p lang="en">'+esc(POSTCARD[c][1])+'</p><p><small>'+esc(POSTCARD[c][2])+'</small></p></details>':'')+'</div>'
}
/* Davetli eşli görev: yalnızca kabul edilmiş arkadaşlarla. Sorular menüden seçilir, cevaplar kısa ve süzgeçlidir. */
function pairLoad(){A.life('pair_list').then(x=>{pairData=x}).catch(e=>{pairData={error:e.message||'Eşli görevler alınamadı.'}}).finally(()=>route==='pair'&&pairPage())}
function pairTask(t){
 const P=PL.pair,role=P.roles[t.me],qs=P.questions[t.me]
 if(t.status==='invited')return t.inviter?'<p>'+esc(t.partner)+' davetini henüz yanıtlamadı.</p>'+flex(btn('pleave'+t.id,'Daveti geri al','pill')):'<p><b>'+esc(t.partner)+'</b> seni Edinburgh uçuşu eşli görevine davet etti.</p>'+flex(btn('pyes'+t.id,'Kabul et','primary')+btn('pno'+t.id,'Reddet','pill')+btn('prep'+t.id,'Şikâyet et','pill'))
 if(t.status==='done')return '<div class="note"><b>✓ Birlikte tamamlandı'+(t.solo?' (son bölümü Yuki üstlendi)':'')+'.</b> Kart pasaportunda.</div>'
 if(t.status==='left')return t.leftByPartner?'<div class="note warn">'+esc(t.partner)+' görevden ayrıldı. Yaptıkların kayıtlı.</div>'+flex(btn('psolo'+t.id,'Yuki ile tamamla','primary')):'<p>Bu görevden ayrıldın.</p>'
 const theirAns=t.theirAnswer?'<p>'+esc(t.partner)+' cevapladı: <span lang="en">“'+esc(t.theirAnswer.text)+'”</span>'+(t.theirAnswer.ok?' ✓':' · cevap soruyu karşılamıyor')+'</p>'+(!t.theirAnswer.ok?flex(btn('pspell'+t.id,'<span lang="en">Could you spell that?</span>','pill')):''):''
 return '<div class="pairRole"><div class="label">Senin gördüğün</div><p class="big" lang="en">'+esc(role.see)+'</p><small>'+esc(role.tr)+'</small></div>'+
  '<h3>1 · Sor</h3>'+(t.myQ?'<p>Sorun: <span lang="en">“'+esc(t.myQ)+'”</span></p>'+(theirAns||'<p class="small">Cevap bekleniyor. Arkadaşın çevrimdışıysa sonra tamamlayabilir.</p>'):'<div class="grid choices">'+qs.map(([k,q])=>btn('pask'+t.id+'_'+k,'<span lang="en">'+esc(q)+'</span>','option',' data-q="'+k+'"')).join('')+'</div>')+
  '<h3>2 · Yanıtla</h3>'+(t.theirQ?'<p>'+esc(t.partner)+' soruyor: <span lang="en">“'+esc(t.theirQ)+'”</span></p>'+(t.spellAsked?'<p class="hint">'+esc(t.partner)+': <span lang="en">“Could you spell that?”</span> Cevabını daha açık yaz.</p>':'')+
   (t.myAnswer&&t.myAnswer.ok?'<p>Cevabın: <span lang="en">“'+esc(t.myAnswer.text)+'”</span> ✓</p>':'<form class="pairForm" data-id="'+t.id+'" novalidate><label for="pa'+t.id+'">Kısa İngilizce cevap (en fazla 120 karakter; bağlantı, e-posta, numara paylaşma)</label><input id="pa'+t.id+'" lang="en" maxlength="120" autocomplete="off"><button class="primary">Gönder</button></form>'+(t.myAnswer?'<p class="small">Önceki cevabın soruyu tam karşılamadı. Gördüğün bilgiye yeniden bak.</p>':'')):'<p class="small">Arkadaşının sorusu bekleniyor.</p>')+
  '<hr>'+flex(btn('pleave'+t.id,'Görevden ayrıl','pill')+btn('prep'+t.id,'Şikâyet et','pill'))
}
function pairPage(){
 if(!A.memberId){page('Eşli görev','<p>Eşli görev DialoPal hesabındaki arkadaşlarınla yapılır. DialoPal’a giriş yapıp DialoWorld’ü oradan aç.</p>');return}
 if(!pairData){page('Eşli görev','<p role="status">Yükleniyor…</p>');pairLoad();return}
 if(pairData.error){page('Eşli görev','<div class="note warn">'+esc(pairData.error)+'</div>'+btn('pairRefresh','Yeniden dene','pill'));return}
 const open=pairData.tasks.filter(t=>['invited','active','left'].includes(t.status)),busy=new Set(open.map(t=>t.partner))
 page('Eşli görev · Edinburgh uçuşu',(pairMsg?'<div class="note warn" role="status">'+esc(pairMsg)+'</div>':'')+
  '<p>Biriniz uçuş bilgisini, diğeriniz terminal haritasını görür. İkiniz de bir soru sorup arkadaşınızın sorusunu yanıtlarsınız. Yalnızca kabul edilmiş arkadaşlarınla oynanır; arkadaşın odanı, günlüğünü, ses kayıtlarını veya gelişim verilerini göremez.</p>'+
  flex(btn('pairRefresh','Yenile','pill')+'<a class="pill" href="../friends.php">Arkadaşlarım</a>')+
  (pairData.tasks.length?pairData.tasks.map(t=>'<section class="card pairCard" aria-label="'+esc(t.partner)+' ile eşli görev"><h2>'+esc(t.partner)+' ile</h2>'+pairTask(t)+'</section>').join(''):'')+
  '<h2>Arkadaşını davet et</h2>'+(pairData.friends.length?'<ul class="soonList">'+pairData.friends.map(f=>'<li><b>'+esc(f.name)+'</b>'+(busy.has(f.name)?'<small>Açık bir görevin var</small>':btn('pinv'+f.id,'Davet et','pill'))+'</li>').join('')+'</ul>':'<p>Henüz kabul edilmiş bir arkadaşın yok. Arkadaşlar sayfasından ekleyebilirsin; yabancılarla eşleşme bu görevde yok.</p>'))
}
async function pairAct(action,body,ok){
 try{const r=await A.life(action,body);pairMsg='';aff=null;passCards=null;if(ok)toast(ok);if(r&&r.friends)pairData=r;else{pairData=null}}
 catch(e){pairMsg=e.message||'İşlem yapılamadı.'}
 return pairData?pairPage():pairLoad()
}
async function pairClick(a,n,b){
 if(a==='pairRefresh'){pairData=null;pairMsg='';return pairPage()}
 if(a.startsWith('pinv'))return pairAct('pair_invite',{friend:n},'Davet gönderildi.')
 if(a.startsWith('pyes'))return pairAct('pair_respond',{id:n,accept:true},'Davet kabul edildi.')
 if(a.startsWith('pno'))return pairAct('pair_respond',{id:n,accept:false},'Davet reddedildi.')
 if(a.startsWith('pask')){const id=+a.slice(4).split('_')[0];return pairAct('pair_ask',{id,q:b.dataset.q},'Sorun gönderildi.')}
 if(a.startsWith('pspell'))return pairAct('pair_spell',{id:n},'“Could you spell that?” gönderildi.')
 if(a.startsWith('psolo'))return pairAct('pair_solo',{id:n},'Kalan bölümü Yuki üstlendi.')
 if(a.startsWith('pleave'))return askConfirm('Görevden ayrılacaksın. Arkadaşın kalan bölümü Yuki ile tamamlayabilir.','Ayrıl',()=>pairAct('pair_leave',{id:n},'Görevden ayrıldın.'))
 if(a.startsWith('prep')){openModal('<h2>Şikâyet et</h2><form id="pairRep" data-id="'+n+'" novalidate><fieldset><legend>Neden</legend>'+REPORTS.map(([k,t],i)=>'<label><input type="radio" name="r" value="'+k+'"'+(i?'':' data-first')+'> '+t+'</label>').join('<br>')+'</fieldset><label><input type="checkbox" name="block"> Bu kişiyi engelle</label><p class="small">Şikâyet moderatöre gider. Görev kapanır.</p><button class="primary">Gönder</button></form>'+flex(btn('close','Vazgeç','pill')),'Şikâyet');return}
}
function pairSubmit(f){
 if(f.classList.contains('pairForm')){const id=+f.dataset.id,v=($('#pa'+id)||{}).value||'';if(!v.trim())return;return pairAct('pair_answer',{id,text:v})}
 if(f.id==='pairRep'){const r=f.querySelector('input[name=r]:checked');if(!r){toast('Bir neden seç.');return}const id=+f.dataset.id;closeModal();return pairAct('pair_report',{id,reason:r.value,block:f.querySelector('input[name=block]').checked},'Şikâyetin alındı.')}
}

function view(){
 let m
 if(route==='placement'){trial=[];return placementPage()}
 if((m=route.match(/^exam([0-9]|1[0-7])$/)))return beginExam(+m[1])
 if((m=route.match(/^lesson([0-9]|[1-6][0-9]|7[01])$/))){L={k:+m[1],phase:0,wrong:false};return lesson(L.k)}
 if((m=route.match(/^r([0-4])$/)))return room(+m[1])
 if(route==='final'&&!stages.slice(0,4).every(x=>all().has(x)))return finalLocked()
 if(Object.hasOwn(test,route))return choices(test[route],stages.includes(route)?(route==='final'?'01':'a'+stages.indexOf(route)):null)
 if((m=route.match(/^word([0-9]|[1-3][0-9]|4[0-7])$/)))return word(+m[1])
 if((m=route.match(/^land([0-4])$/))){const i=+m[1];return choices([4,country[i],flags[i]+'　<span lang="en">Which city is the capital of '+['Japan','France','Italy','the United Kingdom','Spain'][i]+'?</span>',places,i,places[i]+' • '+country[i]+' başkenti',null])}
 switch(route){
  case 'world':world();mapArtCheck();requestAnimationFrame(loadView);return
  case 'games':G=null;return gamesHub()
  case 'challenge':return challenge()
  case 'rain':return startRain()
  case 'build':return startBuild()
  case 'memory':return startMemory()
  case 'course':return course()
  case 'club':return club()
  case 'adventure':interest=null;return adventure()
  case 'daily':case 'weekly':case 'events':return tasks()
  case 'stats':return stats()
  case 'profile':return profile()
  case 'settings':return settings()
  case 'book':filtered=false;return book()
  case 'wreview':wq=null;wqMsg='';wqFeedback=null;wqHint=false;return wreview()
  case 'review':return word(R.reviewPick(s.miss,s.words,reviewIdx,vocab.length))
  case 'match':chosen=null;matched.clear();return match()
  case 'chat':return chat()
  case 'togo':draftChecked=false;return orderPage()
  case 'london':lLoaded=false;lMsg='';return london()
  case 'hotel':case 'metro':pSnap={};pMsg='';pOrder=[];return placePage(route)
  case 'pair':pairData=null;pairMsg='';return pairPage()
  case 'speak':return practice()
  case 'write':return writePage()
  case 'passport':case 'culture':if(route==='passport'&&!passRedraw)passCards=null;passRedraw=false;return scene(4,route==='passport'?'Pasaportum':'Kültür rotası',(route==='passport'?passportCards()+'<h2>Ülke damgaları</h2>':'')+'<p>Başkent sorularını çözerek ülke damgalarını kazan. Damgalar kalıcıdır.</p><p><b>'+country.filter((_,i)=>all().has('land'+i)).length+' / 5 damga</b></p>'+country.map((c,i)=>link('land'+i,flags[i]+'　'+c+(all().has('land'+i)?'　✓ Damga kazanıldı':'　→'),'option')).join('')+link('event','Japonya · Origami atölyesi','primary'))
  case 'ranking':return ranking()
  case 'alerts':return alerts()
  case 'rewards':return rewards()
  case 'myroom':return myroom()
  case 'motion':return motionPage()
  default:return notFound()
 }
}

/* ---------- Ödül ---------- */
function award(id,quiet){
 const r=R.award(s.done,id,today())
 if(!r.added){if(!quiet)toast('Bugün bu etkinlikten XP aldın. Tekrar çalışmak serbest.');return false}
 s.done=r.done;s.notes.unshift([today(),title[id]||id]);s.notes=s.notes.slice(0,200)
 if(!save())return false
 header()
 if(A.memberId)A.account('sync',{done:R.cleanHistory(s.done,nowMs())}).then(x=>{s.done=R.mergeDone(s.done,x.history);save();header()}).catch(e=>{if(e.kind!=='session')toast('İlerleme bu cihazda kaydedildi; sunucuyla sonra eşitlenecek.')})
 toast('Tamamlandı! +20 XP')
 checkBadges()
 react('win')
 return true
}

/* ---------- Olaylar ---------- */
document.addEventListener('input',e=>{
 const id=e.target.id
 if(['writing','own'].includes(id)&&$('#mentorResult')){delete $('#mentorResult').dataset.job;$('#mentorResult').textContent=''}
 if(id==='search')listWords()
 if((id==='orderMsg'||id==='msg'||id==='lmsg'||id==='lrevmsg')&&e.target.value)react('listen',1600)
 if(id==='writing'){s.draft=e.target.value;save();$('#count').textContent=s.draft.length+' / 500'}
})
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='talk')sendChat(e.target);if(e.target.id==='orderForm'){const i=$('#orderMsg');orderSay(i?i.value:'')}if(e.target.id==='lform'||e.target.id==='lrev')londonSubmit(e.target);if(e.target.id==='pform'&&(route==='hotel'||route==='metro')){const v=($('#pmsg')||{}).value||'';if(v.trim())pSend(route,'place_step',{step:e.target.dataset.step,answer:v}).then(()=>{placePage(route);const t=$('#pmsg');t?t.focus({preventScroll:true}):focusTitle()})}if(route==='pair'||e.target.id==='pairRep')pairSubmit(e.target);wordSubmit(e.target)})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return
 if(!b.closest('dialog'))trigger=b
 const a=b.dataset.a,n=Number((a.match(/[0-9.]+$/)||[])[0])
 if(a==='close')return closeModal()
 if(a==='modalYes'){const f=modalYes;modalYes=null;closeModal();return f&&f()}
 if(a==='reload')return location.reload()
 if(a==='startChallenge'||a==='practiceChallenge')return beginChallenge(a==='practiceChallenge')
 if(a.startsWith('cpick'))return challengePick(n)
 if(a==='nextChallenge')return challengeNext()
 if(a.startsWith('host'))return hostSay(n)
 if(['zoomIn','zoomOut','zoomFit'].includes(a))return mapControl(a)
 if(a==='sheetClose')return closeSheet()
 if(a==='wcard')return wordCard(b.dataset.w)
 if(a==='wsay'){const g=GL.data[$('#wcard').dataset.k];return s.mute?toast('Sesli okuma kapalı.'):(M.speak(g.word.replace(' (v.)','')+'. '+g.ex,{rate:.85,onError:()=>{const x=$('#wstate');if(x)x.textContent='İngilizce sistem sesi yüklenemedi; ses çalınamadı.'}})||(($('#wstate')||{}).textContent='Bu tarayıcıda sesli okuma yok.'))}
 if(a==='wsave')return wordSave($('#wcard').dataset.k)
 if(/^wq[A-Z]/.test(a))return wqClick(a,n,b)
 if(a.startsWith('rep_')||a==='levelAccept'||a==='levelDefer')return repClick(a)
 if(route==='london'&&/^l(start|retry|finish|hint|rep|say|txt|lost|pick|pack|ch\d|ord|rev)/.test(a))return londonClick(a,n)
 if((route==='hotel'||route==='metro')&&/^p(start|hint|say|txt|ch\d|ord)/.test(a))return placeClick(route,a,n)
 if(route==='pair'&&/^(pairRefresh|pinv|pyes|pno|pask|pspell|psolo|pleave|prep)/.test(a))return pairClick(a,n,b)
 if(a.startsWith('want_')){const k=a.slice(5);return A.life('interest',{toggle:k}).then(x=>{interest=x;adventure();const el=$('[data-a='+a+']');el&&el.focus({preventScroll:true})}).catch(e=>toast(e.message||'Kaydedilemedi.'))}
 if(route==='togo'&&(/^(osupport|oready|ostart)/.test(a)||['ohint','orepeat','osay','sayTogo','orderSend','orderNew','saveTogo','oai','oguided'].includes(a)))return orderClick(a,n)
 if(['games','rain','build','memory'].includes(route)&&(/^(drop|tile|unpick|card)\d/.test(a)||['checkBuild','clearBuild','showBuild','hearBuild','nextGame','replay'].includes(a)))return gameClick(a,n)
 if(a==='downloadBackup'){const raw=S.ls.get(opened.info.corrupt)||'';download('dialoworld-bozuk-kayit.json',raw);return}
 if(a==='exportData')return download('dialoworld-ilerleme-'+today()+'.json',JSON.stringify(s,null,1))
 if(a.startsWith('level')){s.level=a.slice(5);save();course();const el=$('[data-a=level'+s.level+']');el&&el.focus({preventScroll:true});return}
 if(a.startsWith('topic')){const t=+a.slice(5);if(t===topic&&dialogue.length)return;return changeChat(()=>{topic=t;dialogue=[];M.stopPlayback();chat()},'Senaryo değişecek.')}
 if(a==='modeSwitch'){
  if(!A.online&&!live)return toast('Yapay zekâ modu sunuculu sürümde çalışır.')
  const go=()=>{live=!live;dialogue=[];if(route==='chat')chat();else location.hash='chat'}
  if(!live)return askConfirm('Yapay zekâ modunda açılış sorusu, seviye ve son dokuz mesajın sunucu üzerinden OpenAI hizmetine gönderilir; ücret oluşabilir. Mikrofon kaydı gönderilmez.'+(dialogue.length?' Mevcut sohbet sıfırlanacak.':''),'Yapay zekâ modunu aç',go)
  return changeChat(go,'Rehberli moda dönülecek.')
 }
 if(a==='askLexi'||a==='localTips'){delete $('#mentorResult').dataset.job;return writingAdvice(a==='askLexi')}
 if(a==='offline'){const v=$('#msg').value;live=false;dialogue=[];chat(v);return}
 if(a.startsWith('choice'))return chooseExam(n)
 if(a==='advanceExam'){exam.picks.length===4?endExam():showQuestion();focusTitle();return}
 if(a==='retryExam')return beginExam(exam.unit)
 if(a.startsWith('jump')){s.level=levels[n];save();location.hash='course';return}
 if(a.startsWith('trial')){trial.push(n===position[trial.length]);placementPage();focusTitle();return}
 if(a==='retryRank'){trial=[];return placementPage()}
 if(a==='useRank'){s.level=s.suggest;save();location.hash='course';return}
 if(a.startsWith('pickLevel')){s.level=levels[n];save();location.hash='course';return}
 if(a.startsWith('answer')||['nextPart','submitDict','reveal','compare','revise','finish','speakLine','speakSlow'].includes(a))return lessonClick(a,n)
 if(a.startsWith('voice')){track=3*n;M.release();return practice()}
 if(a.startsWith('rehearse')){track=n;if(route==='speak'){M.release();return practice()}location.hash='speak';return}
 if(a.startsWith('sample')){track=n;M.release();practice();const t=$('[data-a=sample'+n+']');t&&t.focus({preventScroll:true});return}
 if(a==='pronounce')return pronunciation()
 if(a==='rec')return recordToggle($('[data-a=rec]')||b)
 if(a==='micGo'){s.micInfo=true;save();closeModal();const r=$('[data-a=rec]');return r&&recordToggle(r)}
 if(a==='keepVoice'){s.keepVoice=!s.keepVoice;save();toast(s.keepVoice?'Bundan sonraki kayıtların bu cihazda saklanacak.':'Saklama kapandı. Mevcut kayıtlar silinmedi; istersen tek tek ya da hepsini silebilirsin.');return voiceHistory()}
 if(/^vdel\d+$/.test(a)){return vstore.del(n).then(()=>{toast('Kayıt silindi.');voiceHistory()})}
 if(a==='vclear')return askConfirm('Bu cihazda saklanan tüm ses kayıtların silinecek. Bu geri alınamaz.','Hepsini sil',()=>vstore.clear().then(()=>{toast('Tüm kayıtlar silindi.');voiceHistory()}))
 if(a==='deleteClip'){M.deleteClip();$('#playback').textContent='Kaydın silindi.';const r=$('[data-a=rec]');if(r)r.textContent='Kaydı başlat';return}
 if(a==='register')return club('create')
 if(a==='connect'){const k=$('#secret').value.trim();if(!/^[a-f0-9]{48}$/.test(k)){$('#clubMsg').textContent='Anahtar 48 karakterlik bir koddur. Kontrol edip tekrar dene.';return}return club('login',{key:k})}
 if(a==='retryClub')return club()
 if(a==='sync')return club('sync')
 if(a==='invite'){const c=$('#code').value.trim().toLowerCase();if(!/^[0-9a-f]{10}$/.test(c)){$('#clubMsg').textContent='Arkadaş kodu 10 karakterdir (0-9, a-f).';return}return club('link',{code:c})}
 if(a.startsWith('accept'))return club('link',{code:a.slice(6)})
 if(a.startsWith('remove'))return club('unlink',{code:a.slice(6)})
 if(a==='disconnect'){S.ls.del(S.keyName('dwKey'));S.ls.del(S.keyName('dwId'));return location.reload()}
 if(a.startsWith('pick'))return pick(n,b)
 if(a.startsWith('pair')){
  const k=[0,2,1,0,2,3,3,1][n],fb=()=>$('#feedback')
  if(n%2===0){chosen=k;match();const el=main.querySelectorAll('.pairs button')[n];el&&el.focus();fb().textContent=vocab[k][0]+' seçildi. Şimdi Türkçe karşılığını seç.'}
  else if(chosen===null)fb().textContent='Önce İngilizce kelimeyi seç.'
  else if(chosen===k){matched.add(k);chosen=null;match();fb().textContent='Doğru eşleşme: '+vocab[k].join(' = ');if(matched.size===4)award('match');else{const el=main.querySelector('.pairs button:not(:disabled)');el&&el.focus()}}
  else{react('try');fb().textContent='Bu çift eşleşmedi. '+vocab[chosen][0]+' için başka bir karşılık dene.'}
  return
 }
 if(a.startsWith('speed')){const au=$('audio[data-track]');if(au)au.playbackRate=n;document.querySelectorAll('[data-a^=speed]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)});return}
 if(a==='stopAudio')return M.stopPlayback()
 if(a.startsWith('mark')){s.words=s.words.includes(n)?s.words.filter(x=>x!==n):[...s.words,n];save();listWords();const el=$('[data-a=mark'+n+']');el&&el.focus();return}
 if(a.startsWith('move')){const el=$('.actor');if(!el)return;el.className='actor display';el.until=0;if(n>=4)react(['win','try','blink'][n-4],n===6?600:1800);else if(n)el.classList.add(['','talk','walk','wave'][n]);return}
 if(a==='intro'){const st=$('.stage');if(st){st.innerHTML='<img class="introAnim" src="'+asset('animations/'+names[s.actor??2].toLowerCase()+'.webp')+'" alt="'+names[s.actor??2]+' tanıtım animasyonu">'+btn('backPuppet','Canlı karaktere dön','pill')}return}
 if(a==='backPuppet')return motionPage()
 if(a.startsWith('time')){s.time=n;save();closeModal();lastSlot=-1;refreshArt();header();const label=['Yerel saat','Gündüz','Gün batımı','Gece'][n]
  // Haritada sayfa baştan çizilmez: yalnızca düğme yazısı değişir, resim yüklenince refreshArt değiştirir.
  if(route==='world'){const c=$('[data-a=clock]');if(c){c.firstElementChild.textContent='Zaman · '+label;c.setAttribute('aria-label','Günün saati: '+label);c.focus({preventScroll:true})}}
  else if(route==='settings'){view();const c=$('[data-a=clock]');c&&c.focus({preventScroll:true})}toast('Zaman: '+['Yerel saat','Gündüz','Gün batımı','Gece'][n]);return}
 for(const p of ['avatar','actor','theme','decor'])if(a.startsWith(p)){s[p]=n;if(p==='avatar'&&!A.memberId)s.name=$('#name').value.trim()||s.name;save();view();const el=$('[data-a='+a+']');el&&el.focus({preventScroll:true});return}
 switch(a){
  case 'dict':{const v=$('#dictation').value,key='On Monday I take the train to the city.';$('#dictresult').innerHTML=!v.trim()?'Önce duyduğun cümleyi yaz.':R.dictationMatches(v,key)?'<b>✓ Doğru yazdın!</b>':'<b>Henüz eşleşmedi.</b> Örnek yanıt: <span lang="en">'+key+'</span>';return}
  case 'again':return view()
  case 'filter':filtered=!filtered;b.textContent=filtered?'Tüm kelimeler':'Kaydettiklerim';b.setAttribute('aria-pressed',filtered);return listWords()
  case 'clock':return openModal('<h2>Günün saati</h2><p class="small">Yerel saat: 06.00–17.59 gündüz, 18.00–20.59 gün batımı, 21.00–05.59 gece.</p>'+['Yerel saat','Gündüz','Gün batımı','Gece'].map((t,i)=>btn('time'+i,(+s.time===i?'✓ ':'')+t,'option',' aria-pressed="'+(+s.time===i)+'"'+(+s.time===i?' data-first':''))).join('')+btn('close','Kapat','pill'),'Günün saati')
  case 'save':{const v=$('#name').value.trim();if(!v){toast('Görünen ad boş olamaz.');return}s.name=v.slice(0,24);save();header();toast('Profil kaydedildi.');return view()}
  case 'motion':s.motion=!s.motion;save();header();return view()
  case 'sound':s.mute=!s.mute;save();return view()
  case 'friend':{const f=$('#friend').value.trim(),p=$('#points');if(!f||!p.value||!p.checkValidity()){toast('Ad ve 0–999999 arasında bir XP değeri gir.');return}s.friends.push([f.slice(0,24),+p.value]);save();return view()}
  case 'clear':return askConfirm('Elle eklediğin arkadaş puanları bu cihazdan silinecek.','Listeyi temizle',()=>{s.friends=[];save();view()})
  case 'check':return feedback($('#writing').value)
  case 'say':{if(s.mute)return toast('Sesli okuma ayarlardan kapatılmış.');const el=$('.actor');const ok=M.speak(dialogue.at(-1)||sessions[topic][2][0],{onStart:()=>el&&el.classList.add('talk'),onBoundary:()=>{if(el)el.beat=performance.now()},onEnd:()=>el&&el.classList.remove('talk'),onError:()=>toast('İngilizce sistem sesi kullanılamadı. Metni okuyabilirsin.')});if(!ok)toast('Tarayıcı sesli okumayı desteklemiyor.');return}
  case 'reset':return changeChat(()=>{dialogue=[];chat()},'Sohbet baştan başlayacak.')
  case 'dictate':{
   if(!M.canRecognize())return toast('Sesle yazma bu tarayıcıda desteklenmiyor. Klavyeyi kullanabilirsin.')
   const g=$('#guide');g.textContent='Dinliyorum…'
   M.recognize({onResult:x=>{if($('#msg')&&!$('#msg').readOnly){$('#msg').value=x;g.textContent='Metni kontrol edip gönder.'}},onError:k=>{g.textContent=k==='not-allowed'?'Mikrofon izni verilmedi. Klavyeyle yazabilirsin.':'Ses alınamadı. Klavyeyle yazabilirsin.'},onEnd:()=>{if(g.textContent==='Dinliyorum…')g.textContent=''}})
   return
  }
  case 'compareSound':{
   const ex=$('audio[data-track]'),mine=$('#playback audio')
   if(!ex||!mine)return
   M.stopPlayback();ex.playbackRate=1;ex.currentTime=0;mine.currentTime=0
   ex.onended=()=>{ex.onended=null;mine.play().catch(()=>toast('Kaydını oynatıcıdan başlat.'))}
   ex.play().catch(()=>toast('Örneği oynatıcıdan başlat.'))
   return
  }
  case 'difficult':case 'heard':{
   updateVoice(a==='difficult')
   b.parentElement.querySelectorAll('button').forEach(v=>{if(!['compareSound','deleteClip'].includes(v.dataset.a))v.disabled=true})
   s.practised=[...new Set([...(s.practised||[]),track])];save();award('speak',true)
   b.textContent='✓ İşaretlendi'
   const count=s.practised.length,prog=$('main progress');if(prog){prog.value=count;prog.previousElementSibling.lastElementChild.textContent=count+' / 13'}
   const tab=$('[data-a=sample'+track+']');if(tab&&!tab.textContent.startsWith('✓'))tab.textContent='✓ '+tab.textContent
   const next=dueVoice().find(i=>i!==track)??examples.map((_,i)=>(track+1+i)%13).find(i=>!s.practised.includes(i))
   b.insertAdjacentHTML('afterend',next===undefined?'<p>Tüm cümleleri çalıştın!</p>':btn('sample'+next,'Sıradaki cümle','pill'))
   return
  }
 }
})
function download(name,text){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}

/* Eksik görsel: boş ekran yerine yer tutucu; eksik ses: açıklama. */
const missingImg='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" rx="14" fill="#FFFAF0" stroke="#A6C9C5" stroke-dasharray="6 5"/><path d="M52 78l18-22 14 16 10-11 16 17z" fill="#D9F4EC" stroke="#00796F" stroke-width="3" stroke-linejoin="round"/><circle cx="104" cy="44" r="8" fill="#F1C66A"/></svg>')
document.addEventListener('error',e=>{
 const t=e.target
 if(t.tagName==='IMG'&&!t.dataset.missing){t.dataset.missing='1';t.src=missingImg;t.classList.add('missing');if(!t.alt&&!t.closest('a,button'))t.alt='Görsel yüklenemedi'}
 if(t.tagName==='AUDIO'&&!t.dataset.missing){t.dataset.missing='1';t.insertAdjacentHTML('afterend','<p class="note warn" role="status">Ses dosyası yüklenemedi. Metni göster seçeneğiyle devam edebilirsin.</p>')}
},true)

/* Gezinme */
window.addEventListener('hashchange',()=>{navigated=true;render()})
window.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a)return
 if(a.classList.contains('skip')){e.preventDefault();const h=main.querySelector('h1');(h||main).focus();return}
 if(a.hash===location.hash){navigated=true;render()}
})
window.addEventListener('storage',e=>{
 if(!A.memberId&&e.key===S.keyName('dwId'))return location.reload()
 if(e.key===db&&e.newValue&&!A.isLost()){const other=S.read(db);if(other){s={...S.sanitize(other,A.memberId).state,done:R.mergeDone(other.done,s.done)};header()}}
})
window.addEventListener('pagehide',()=>M.release())
A.onLost(()=>{notices();toast('Oturum değişti. Bu sekme artık kayıt yapmıyor.')})
if(A.memberId)document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!A.isLost())A.account('view').then(x=>{s.done=R.mergeDone(s.done,x.history);save();header()}).catch(()=>{})})

// DialoPal profilinde seviye varsa DialoWorld onu kullanır; ikinci seviye testi istenmez.
if(A.memberId&&mainLevel&&!s.level){s.level=mainLevel;save()}
if(!s.badgesSeen){s.badgesSeen=R.badgesFor(s,today()).filter(b=>b.earned).map(b=>b.id);save()}
render()
if(opened.info.migrated||(opened.info.fixed.length&&!opened.info.corrupt))save()
if(A.memberId)A.account('view').then(x=>{
 s.done=R.mergeDone(s.done,x.history);s.name=x.name;save();header()
 if(['profile','stats','course','daily','weekly','alerts','rewards'].includes(route))view()
}).catch(e=>{if(e.kind!=='session')toast(e.message)})
setInterval(refreshArt,30000)
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshArt()})
})()
