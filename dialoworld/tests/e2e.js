/* DialoWorld uçtan uca testleri. tests/e2e.html uygulamayı aynı kökenden bir çerçevede "?test=1" ile açar;
   bu kipte kayıtlar "dialoworld-test.*" anahtarlarına yazılır, gerçek ilerleme etkilenmez. */
'use strict'
const frame=document.getElementById('app')
const rows=[]
let loads=0
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const W=()=>frame.contentWindow,doc=()=>frame.contentDocument
const $=q=>doc().querySelector(q),$$=q=>[...doc().querySelectorAll(q)]
const mainText=()=>doc().querySelector('main').innerText
function record(area,name,expected,observed,pass){rows.push({area,name,expected,observed:String(observed),status:pass===null?'denenmedi':pass?'geçti':'kaldı'});draw()}
async function check(area,name,expected,fn){try{const [pass,observed]=await fn();record(area,name,expected,observed,pass)}catch(e){record(area,name,expected,'Hata: '+e.message,false)}}
function draw(){
 const p=rows.filter(r=>r.status==='geçti').length,f=rows.filter(r=>r.status==='kaldı').length,n=rows.filter(r=>r.status==='denenmedi').length
 document.getElementById('sum').textContent=p+' geçti, '+f+' kaldı, '+n+' denenmedi'
 document.getElementById('rows').innerHTML=rows.map(r=>'<tr class="'+(r.status==='geçti'?'ok':r.status==='kaldı'?'no':'skip')+'"><td>'+r.area+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.expected)+'</td><td>'+esc(r.observed)+'</td><td>'+r.status+'</td></tr>').join('')
}
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;')
async function load(hash='world',w=1280,h=800){
 frame.style.width=w+'px';frame.style.height=h+'px'
 await new Promise(res=>{frame.onload=res;frame.src='../index.html?test=1&n='+(++loads)+'#'+hash})
 await sleep(120)
}
async function go(hash){if(W().location.hash==='#'+hash){W().location.hash=hash==='world'?'course':'world';await sleep(40)}W().location.hash=hash;await sleep(60)}
async function click(sel){const el=typeof sel==='string'?$(sel):sel;if(!el)throw Error('bulunamadı: '+sel);el.click();await sleep(40)}
function clearStore(){const ls=frame.contentWindow?frame.contentWindow.localStorage:localStorage;Object.keys(ls).filter(k=>k.startsWith('dialoworld-test')||k.startsWith('dwtest.')).forEach(k=>ls.removeItem(k));sessionStorage.removeItem('dwOffset')}
const state=()=>W().DW.state()
const key='dialoworld-test.v1'
async function setOffset(ms){W().sessionStorage.setItem('dwOffset',String(ms))}
function buttonWithText(t,sel='main button'){return $$(sel).find(b=>b.textContent.replace(/^[✓✗]\s*/,'').includes(t))}
async function submitChat(text){const i=$('#msg');i.value=text;$('#talk').requestSubmit();await sleep(60)}

async function run(){
 const D=window.DW_DATA
 clearStore();await load()
 clearStore();await load()

 /* Harita ve odalar */
 await check('Harita','5 yer işareti doğru sırada','Lumi’nin Evi, Lexi’nin Kütüphanesi, Nino’nun Stüdyosu, Kiki’nin Kafesi, Yuki’nin Havalimanı',async()=>{const t=$$('.pin span').map(x=>x.textContent).join(', ');return [t==='Lumi’nin Evi, Lexi’nin Kütüphanesi, Nino’nun Stüdyosu, Kiki’nin Kafesi, Yuki’nin Havalimanı',t]})
 await check('Harita','Pin karakterleri m2,m1,m0,m3,m4','m2,m1,m0,m3,m4',async()=>{const t=$$('.pin img').map(x=>x.getAttribute('src').match(/m\d/)[0]).join(',');return [t==='m2,m1,m0,m3,m4',t]})
 await check('Harita','Kısayollar','Dersler, Oyunlar, Macera, Akıllı tekrar, Odam, Pasaport',async()=>{const t=$$('.dock a').map(a=>a.textContent).join(', ');return [t==='Dersler, Oyunlar, Macera, Akıllı tekrar, Odam, Pasaport',t]})
 await check('Harita','Üst menü rotaları','#world #adventure #daily #book #stats',async()=>{const t=$$('header nav a').map(a=>a.getAttribute('href')).join(' ');return [t==='#world #adventure #daily #book #stats',t]})
 let scenes=new Set(),bad=[]
 for(const t of [1,2,3]){
  W().DW.state().time=t
  await go('world');await go('r0');await go('world');W().dispatchEvent(new Event('hashchange'));await sleep(60)
  const src=$('.island').getAttribute('src').match(/(\d\d)\.webp/)[1];scenes.add(src);if(src!=='0'+t)bad.push('world '+src)
  for(let i=0;i<5;i++){await go('r'+i);const bg=$('.room').style.getPropertyValue('--bg').match(/(\d\d)\.webp/)[1];scenes.add(bg);if(bg!==(i+1)+''+t)bad.push('r'+i+' '+bg)}
 }
 await check('Harita','3 zaman × 6 yer = 18 farklı sahne doğru yerde','18 sahne, hata yok',async()=>[scenes.size===18&&!bad.length,scenes.size+' sahne'+(bad.length?' · hatalı: '+bad.join(', '):'')])
 await go('world');await click('[data-a=clock]');await click('[data-a=time2]')
 await load('world')
 await check('Harita','Saat seçimi yenilemede korunuyor','Gün batımı (02)',async()=>{const s=$('.island').getAttribute('src');return [/02\.webp/.test(s)&&state().time===2,s]})
await check('Harita','Saat değişince harita boş kalmaz; yeni resim yüklenince değişir','aynı öğe, boşluk yok, 03',async()=>{const before=$('.island');await click('[data-a=clock]');await click('[data-a=time3]');let blank=0;for(let i=0;i<40;i++){const im=$('.island');if(!im||!im.complete||!im.naturalWidth)blank++;if(/03\.webp/.test(im.getAttribute('src'))&&im.complete)break;await sleep(50)}const im=$('.island');const same=im===before;const label=$('[data-a=clock]').textContent;return [same&&!blank&&/03\.webp/.test(im.getAttribute('src'))&&/Gece/.test(label),(same?'aynı öğe':'yeniden çizildi')+' · boş kare '+blank+' · '+im.getAttribute('src').match(/\d\d\.webp/)[0]+' · '+label.trim()]})
 await check('Erişilebilirlik','Zaman diyaloğu kapanınca odak açan düğmeye döner','odak: clock',async()=>{await click('[data-a=clock]');const d=$('dialog');const open=d.open;$('dialog [data-a=close]').click();await sleep(40);const f=doc().activeElement;return [open&&f&&f.dataset.a==='clock',(open?'açıldı':'açılmadı')+' · odak '+(f&&(f.dataset.a||f.tagName))]})
 W().DW.state().time=0
 const table=D.targets,labels=D.objects
 let objBad=[]
 for(let i=0;i<5;i++){await go('r'+i);$$('.tray a').forEach((a,j)=>{const n=i*5+j;if(a.getAttribute('href')!=='#'+table[n]||a.textContent.trim()!==labels[n])objBad.push(n)})}
 await check('Odalar','25 nesnenin etiketi ve hedefi tabloyla aynı','25 / 25',async()=>[!objBad.length,(25-objBad.length)+' / 25'+(objBad.length?' hatalı: '+objBad:'')])
 let notFound=[]
 for(const r of new Set(table)){await go(r);if(/bulunamadı/.test(mainText())||!$('main h1'))notFound.push(r)}
 await check('Odalar','Her hedef rota bir ekran açıyor','boş ekran yok',async()=>[!notFound.length,notFound.length?notFound.join(','):'tümü açıldı'])

 /* Varlıklar */
 const imgs=['01','02','03','11','12','13','21','22','23','31','32','33','41','42','43','51','52','53','a0','a1','a2','a3','m0','m1','m2','m3','m4',...Array.from({length:25},(_,i)=>'o'+i)]
 const imgRes=await Promise.all(imgs.map(n=>fetch('../img/'+n+'.webp',{method:'HEAD'}).then(r=>r.ok)))
 await check('Varlıklar','52 etkin WebP yükleniyor','52 / 52',async()=>{const n=imgRes.filter(Boolean).length;return [n===52&&imgs.length===52,n+' / '+imgs.length]})
 const sounds=[...Array.from({length:48},(_,i)=>'voice/'+i+'.mp3'),'city.mp3','key.mp3',...Array.from({length:13},(_,i)=>'echo'+i+'.mp3')]
 const sndRes=await Promise.all(sounds.map(f=>fetch('../'+f,{method:'HEAD'}).then(r=>r.ok)))
 await check('Varlıklar','63 MP3 erişilebilir','63 / 63',async()=>{const n=sndRes.filter(Boolean).length;return [n===63,n+' / 63']})
 const anim=await Promise.all(['lumi','lexi','nino','kiki','yuki'].map(n=>fetch('../animations/'+n+'.webp',{method:'HEAD'}).then(r=>r.ok)))
 await check('Varlıklar','5 isteğe bağlı tanıtım animasyonu','5 / 5',async()=>[anim.every(Boolean),anim.filter(Boolean).length+' / 5'])
 await go('r0')
 await check('Hata durumu','Hatalı görsel yolunda yer tutucu, boş ekran yok','yer tutucu görünür',async()=>{const img=$('.tray img');img.src='../img/yok.webp';await sleep(300);return [img.classList.contains('missing')&&$('.tray').children.length===5,img.classList.contains('missing')?'yer tutucu':'işaretlenmedi']})
 await go('lesson0');await click('[data-a=nextPart]').catch(()=>{})
 await check('Hata durumu','Geçersiz rota Türkçe açıklama ve çıkış yolu gösterir','“bulunamadı” + harita bağlantısı',async()=>{await go('olmayan-sayfa');return [/bulunamadı/.test(mainText())&&!!$('main a[href="#world"]'),$('main h1').textContent]})
 await check('Erişilebilirlik','Gezinmede odak sayfa başlığına taşınır','odak H1',async()=>{await go('course');return [doc().activeElement.tagName==='H1',doc().activeElement.tagName]})

 /* Karakterler */
 await go('motion')
 await check('Karakterler','5 karakter ve 7 hareket düğmesi','5 + 7',async()=>{const a=$$('[data-a^=actor]').length,m=$$('[data-a^=move]').length;return [a===5&&m===7,a+' + '+m]})
 let rigs=[]
 for(let i=0;i<5;i++){await click('[data-a=actor'+i+']');rigs.push($('.actor').dataset.rig+':'+$('.actor img').getAttribute('src').match(/m\d/)[0])}
 await check('Karakterler','Her karakter kendi çizimiyle (m0–m4)','0:m0 … 4:m4',async()=>[rigs.join(' ')==='0:m0 1:m1 2:m2 3:m3 4:m4',rigs.join(' ')])
 let classes=[]
 for(let i=0;i<7;i++){await click('[data-a=move'+i+']');classes.push($('.actor').className.replace('actor display','').trim()||'bekleme')}
 await check('Karakterler','Yedi hareket sınıfı uygulanır','bekleme talk walk wave win try blink',async()=>[classes.join(' ')==='bekleme talk walk wave win try blink',classes.join(' ')])

 /* Ses */
 await go('speak')
 await check('Ses','Sesler kullanıcı başlatmadan çalmaz ve önceden indirilmez','preload=none, duraklatılmış',async()=>{const a=$('audio[data-track]');return [a.paused&&a.preload==='none',a.preload+', '+(a.paused?'duraklatılmış':'çalıyor')]})
 await check('Ses','Her oynatıcıda dört hız ve Durdur','0,75× 1× 1,25× 1,5× Durdur',async()=>{const t=$$('.speeds button').map(b=>b.textContent).join(' ');return [t==='0,75× 1× 1,25× 1,5× Durdur',t]})
 let echoBad=[]
 for(let i=0;i<13;i++){W().DW.state();await go('world');await go('speak');const b=$('[data-a=sample'+i+']');if(!b){await click('[data-a=voice'+Math.floor(i/3)+']');}await click('[data-a=sample'+i+']');const src=$('audio[data-track]').getAttribute('src');const name=$('.cast [aria-pressed=true] span').textContent;if(src!=='echo'+i+'.mp3')echoBad.push(i+':'+src);rigs[i]=name}
 await check('Ses','13 örnek doğru dosya ve karakterle','echo0–echo12 sırası',async()=>[!echoBad.length&&rigs.slice(0,13).join(',')==='Nino,Nino,Nino,Kiki,Kiki,Kiki,Lumi,Lumi,Lumi,Lexi,Lexi,Lexi,Yuki',echoBad.length?echoBad.join(' '):rigs.slice(0,13).join(',')])
 await check('Ses','Ekran değişince ses durur','duraklatılmış',async()=>{const a=$('audio[data-track]');a.muted=true;try{await a.play()}catch{};const before=!a.paused;await go('world');return [a.paused,(before?'çalıyordu → ':'otomatik çalma engellendi → ')+(a.paused?'durdu':'çalıyor')]})

 /* Ders akışı: Kayıp bilet */
 clearStore();await load('lesson24')
 await check('Ders','#lesson24 başlığı ve metni','Kayıp bilet',async()=>[$('main h1').textContent==='Kayıp bilet'&&/My ticket is missing/.test(mainText()),$('main h1').textContent])
 await click('[data-a=answer1]')
 await check('Ders','Yanlış yanıtta ipucu ve 10 dk tekrar planı','ipucu + plan 10 dk',async()=>{const p=state().plan&&state().plan[24];return [/uymuyor/.test($('#hint').textContent)&&p&&p.step===0,$('#hint').textContent.slice(0,40)+' · plan '+(p?Math.round((p.due-Date.now())/60000)+' dk':'yok')]})
 await click('[data-a=answer0]')
 await check('Ders','Doğru yanıt konumdan bağımsız doğrulanır (Under a chair)','Doğru + Devam et',async()=>{const b=$('[data-a=answer0]');return [b.textContent.includes('Under a chair')&&!!$('[data-a=nextPart]'),b.textContent]})
 await click('[data-a=nextPart]');await click('[data-a=answer2]');await click('[data-a=answer0]')
 await check('Ders','Boşluk doldurma: is, Türkçe açıklama','Tek bir biletten…',async()=>[/Tek bir biletten/.test($('#hint').textContent),$('#hint').textContent.slice(0,60)])
 await click('[data-a=nextPart]')
 await check('Ders','Dikte adımı voice/24.mp3 kullanır','voice/24.mp3',async()=>{const s=$('audio[data-track]').getAttribute('src');return [s==='voice/24.mp3',s]})
 $('#dict').value='my ticket missing';await click('[data-a=submitDict]')
 await check('Ders','Hatalı dikte geçmez','Henüz eşleşmedi',async()=>[/eşleşmedi/.test($('#hint').textContent),$('#hint').textContent])
 await click('[data-a=reveal]')
 await check('Ders','Cümleyi göster','My ticket is missing.',async()=>[/My ticket is missing\./.test($('#hint').textContent),$('#hint').textContent])
 $('#dict').value='  MY ticket, is missing ';await click('[data-a=submitDict]')
 await check('Ders','Dikte noktalama/büyük harf farkını yok sayar ve yazma adımına geçer','4 / 4',async()=>[/4 \/ 4/.test(mainText())&&!!$('#own'),mainText().match(/\d \/ 4/)?.[0]])
 $('#own').value='My ticket is red.';await click('[data-a=compare]')
 await check('Ders','Örnek yanıt gösterilir, düzenleme açık','My ticket is blue.',async()=>[/My ticket is blue\./.test($('#hint').textContent)&&!!$('[data-a=revise]'),$('#hint').textContent.slice(0,40)])
 await click('[data-a=revise]');$('#own').value='My ticket is green.';await click('[data-a=compare]');await click('[data-a=finish]')
 await check('Ders','Bitiş +20 XP, tekrar bilgisi, sonraki ders bağlantısı','+20 XP',async()=>{const t=mainText();return [/\+20 XP/.test(t)&&state().done[W().DW.rules.dateKey(new Date())].includes('lesson24')&&!!$('main a[href="#lesson25"]'),t.slice(0,120).replace(/\s+/g,' ')]})
 await check('Ders','Yazılan metin kalıcı saklanmaz','localStorage’da “green” yok',async()=>{const raw=W().localStorage.getItem(key)||'';return [!/green/.test(raw),/green/.test(raw)?'saklanmış':'yok']})
 await go('lesson24');await click('[data-a=answer0]');await click('[data-a=nextPart]');await click('[data-a=answer0]');await click('[data-a=nextPart]');$('#dict').value='My ticket is missing';await click('[data-a=submitDict]');$('#own').value='My ticket is blue.';await click('[data-a=compare]');await click('[data-a=finish]')
 await check('Ders','Aynı gün ikinci bitiriş ek XP vermez','XP 20',async()=>[W().DW.rules.xpOf(state().done)===20&&/XP aldın/.test(mainText()),W().DW.rules.xpOf(state().done)+' XP'])
 await go('course')
 await check('Ders','Tekrar 10 dakikadan önce bekleyen listede değil','sıradaki tekrar bilgisi',async()=>[!/Şimdi \d+ ders/.test(mainText())&&/Sıradaki ders tekrarı · Kayıp bilet/.test(mainText()),(mainText().match(/(Şimdi.*|Sıradaki ders.*)/)||[''])[0]])
 await setOffset(11*60000);await go('world');await go('course')
 await check('Ders','On dakika sonra tekrar görünür','Kayıp bilet bekliyor',async()=>[/Şimdi 1 ders/.test(mainText())&&!!$('main a[href="#lesson24"].pill'),(mainText().match(/Şimdi.*/)||['yok'])[0]])
 await setOffset(0)

 /* Tüm dersler sırayla ve doğru sesle */
 let lessonBad=[]
 for(const k of W().DW.rules.sequence){await go('lesson'+k);if($('main h1').textContent!==D.lessons[k][0])lessonBad.push(k+' başlık');await click('[data-a=answer0]');await click('[data-a=nextPart]');await click('[data-a=answer0]');await click('[data-a=nextPart]');const a=$('audio[data-track]');if(k<48?(!a||a.getAttribute('src')!=='voice/'+k+'.mp3'):(a||!$('[data-a=speakLine]')))lessonBad.push(k+' ses');$('#dict').value=W().DW.rules.firstSentence(D.lessons[k][1]);await click('[data-a=submitDict]');if(k>=24){if(!$('#own'))lessonBad.push(k+' üretim');$('#own').value='Test answer.';await click('[data-a=compare]');await click('[data-a=finish]')}if(!/Ders tamamlandı/.test(mainText()))lessonBad.push(k+' bitiş')}
 await check('Ders','72 ders sırayla doğru başlık, doğru ses (48 kayıt + 24 sesli okuma düğmesi) ve bitişle açıldı','72 / 72',async()=>[!lessonBad.length,(72-new Set(lessonBad.map(x=>x.split(' ')[0])).size)+' / 72'+(lessonBad.length?' · '+lessonBad.slice(0,6).join(', '):'')])

 /* Seviye taraması */
 async function placementRun(pattern){await go('world');await go('placement');for(let j=0;j<12;j++){const correct=D.position[j];const pickIdx=pattern[j]?correct:(correct+1)%3;await click('[data-a=trial'+pickIdx+']')}return $('main h2').textContent}
 await check('Tarama','Tümü doğru → C2','C2 · 12 / 12',async()=>{const t=await placementRun(Array(12).fill(true));return [/^C2 · 12 \/ 12/.test(t),t]})
 await check('Tarama','İlk ikili eksik → A1','A1',async()=>{const t=await placementRun([false,true,...Array(10).fill(true)]);return [/^A1/.test(t),t]})
 await check('Tarama','B1 ikilisi eksik → B1, gerekçe yazılı, elle seçim','B1 + açıklama',async()=>{const t=await placementRun([true,true,true,true,true,false,...Array(6).fill(true)]);const why=/A1, A2 ikililerinin/.test(mainText());await click('[data-a=pickLevel3]');return [/^B1/.test(t)&&why&&state().level==='B2'&&W().location.hash==='#course',t+' · gerekçe '+(why?'var':'yok')+' · elle '+state().level]})

 /* Sınavlar */
 async function examRun(u,correct){await go('world');await go('exam'+u);for(let i=0;i<4;i++){const q=D.bank[4*u+i];const btns=$$('[data-a^=choice]');const right=btns.find(b=>b.textContent===q[1]);const wrong=btns.find(b=>b!==right);await click(i<correct?right:wrong);await click('[data-a=advanceExam]')}return mainText()}
 await check('Sınav','2/4 başarısız','geçiş için 1 doğru daha',async()=>{const t=await examRun(0,2);return [/2 \/ 4 doğru/.test(t)&&/1 doğru daha/.test(t)&&!$$('.missed').length===false,t.match(/\d \/ 4 doğru/)[0]+' · tekrar önerisi '+$$('.missed').length]})
 await check('Sınav','Yanlış sorudan doğru derse bağlantı','#lesson2, #lesson3',async()=>{const h=$$('.missed a').map(a=>a.getAttribute('href')).join(', ');return [h==='#lesson2, #lesson3',h]})
 await check('Sınav','3/4 başarılı, deneme sayısı 2, sınav XP vermez','geçti · 2 deneme',async()=>{const before=W().DW.rules.xpOf(state().done);const t=await examRun(0,3);const r=state().exams[0];return [/Bu denemede geçtin/.test(t)&&r.tries===2&&r.best===3&&W().DW.rules.xpOf(state().done)===before,JSON.stringify(r)]})
 await check('Sınav','Düşük puanla tekrar geçişi silmez','best 3, last 1',async()=>{await examRun(0,1);const r=state().exams[0];return [r.best===3&&r.last===1&&/geçiş korunuyor/.test(mainText()),JSON.stringify(r)]})
 await check('Sınav','İki ünite geçilince sonraki seviye önerisi','A2 derslerine geç',async()=>{await examRun(1,4);return [!!$('[data-a=jump1]')&&/A2 derslerine geç/.test(mainText()),$('[data-a=jump1]')?.textContent||'yok']})
 await check('Sınav','C2 sonunda gelişime yönlendirme','Gelişimimi gör',async()=>{await examRun(10,3);await examRun(11,4);return [!!$('main a[href="#stats"].primary'),$('main a[href="#stats"]')?.textContent||'yok']})
 await check('Sınav','Seçenekler her denemede karıştırılır','farklı sıra görüldü',async()=>{const seen=new Set();for(let i=0;i<8;i++){await go('world');await go('exam5');seen.add($$('[data-a^=choice]').map(b=>b.textContent).join('|'))}return [seen.size>1,seen.size+' farklı sıra']})
 await check('Sınav','Yarım sınav yeni açılışta baştan başlar','Soru 1 / 4',async()=>{await go('exam4');await click('[data-a=choice0]');await click('[data-a=advanceExam]');await go('world');await go('exam4');return [/Soru 1 \/ 4/.test(mainText()),(mainText().match(/Soru \d \/ 4/)||[''])[0]]})
 let examQ=0;for(let u=0;u<18;u++)for(let i=0;i<4;i++)if(D.bank[4*u+i])examQ++
 await check('Sınav','18 sınavda 72 soru','72',async()=>[examQ===72,examQ])
 await check('Sınav','Yeni A1 3. ünite sınavı (exam12) 4/4 ile geçilir ve doğru etiketi gösterir','A1 · 3. ünite',async()=>{const t=await examRun(12,4);return [/4 \/ 4 doğru/.test(t)&&/A1 · 3\. ünite/.test(t),t.slice(0,60)]})
 await check('Ders','A1 ders sayfası 12 ders ve 3 ünite kutusu gösterir','12 kart · 3 ünite',async()=>{await go('course');await click('[data-a=levelA1]');const cards=$$('main a.card[href^="#lesson"]').length,units=$$('main .unit').length;return [cards===12&&units===3,cards+' kart · '+units+' ünite']})
 await check('Ders','Bir seviyenin son sahnesinden sonra bir üst seviyenin ilk dersine geçilir','#lesson4',async()=>{await go('lesson51');await click('[data-a=answer0]');await click('[data-a=nextPart]');await click('[data-a=answer0]');await click('[data-a=nextPart]');$('#dict').value=W().DW.rules.firstSentence(D.lessons[51][1]);await click('[data-a=submitDict]');$('#own').value='Test answer.';await click('[data-a=compare]');await click('[data-a=finish]');const n=$$('main a').find(x=>/Sonraki ders/.test(x.textContent));const h=n?n.getAttribute('href'):'yok';return [h==='#lesson4',h]})
 await check('Kelime','48 kelimenin hepsi defterde ve yeni kelime rotası açılıyor','48 · word47',async()=>{await go('book');const n=$$('main [data-a^=mark]').length;await go('word47');const ok2=/praise|critic/.test(mainText())||/eleştirmen/.test(mainText());return [n===48&&ok2,n+' · word47 '+(ok2?'açıldı':'açılmadı')]})

 /* Kiki */
 clearStore();await load('chat')
 let chatRes=[]
 for(let t=0;t<6;t++){
  await go('world');await go('chat');await click('[data-a=topic'+t+']');if($('dialog').open)await click('[data-a=modalYes]')
  await submitChat('');const empty=/Önce İngilizce/.test($('#guide').textContent)
  await submitChat('Purple elephants dance.');const irrelevant=/eşleştiremedim/.test($('#guide').textContent)&&/0 \/ 3/.test(mainText())
  const steps=D.sessions[t].slice(2,5)
  for(const st of steps)await submitChat(st[1])
  chatRes.push(levelsOf(t)+':'+(empty?'boş✓':'boş✗')+(irrelevant?' ilgisiz✓':' ilgisiz✗')+(/Üç konuşma turunu tamamladın/.test(mainText())?' tamam✓':' tamam✗'))
 }
 function levelsOf(t){return ['A1','A2','B1','B2','C1','C2'][t]}
 await check('Kiki','6 senaryoda boş, ilgisiz ve doğru yanıt','hepsi ✓',async()=>[chatRes.every(x=>!x.includes('✗')),chatRes.join(' · ')])
 await check('Kiki','6 senaryo ayrı puanlanır, günlük listede tek konuşma','XP 120, günlük konuşma 1',async()=>{const d=state().done[W().DW.rules.dateKey(new Date())];return [W().DW.rules.xpOf(state().done)===120&&W().DW.rules.dailyCount(state().done,D.daily,W().DW.rules.dateKey(new Date()))===1,W().DW.rules.xpOf(state().done)+' XP · '+d.join(',')]})
 await check('Kiki','Senaryo değişimi sohbeti sıfırlamadan önce onay ister','onay diyaloğu',async()=>{await go('world');await go('chat');await click('[data-a=topic0]');if($('dialog').open)await click('[data-a=modalYes]');await submitChat('A cup of tea, please.');await click('[data-a=topic1]');const asked=$('dialog').open&&/sıfırlanacak/.test($('dialog').textContent);await click('dialog [data-a=close]');const kept=/Rehberli pratik · 1 \/ 3/.test(mainText());return [asked&&kept,(asked?'soruldu':'sorulmadı')+' · vazgeçince '+(kept?'korundu':'silindi')]})
 await check('Kiki','Dosya modunda yapay zekâ kapalı, rehberli mod çalışır','rehberli',async()=>[/Rehberli pratik/.test(mainText()),W().DW.api.online?'sunucu kipi':'dosya kipi'])

 /* Günlük görevler ve 100 XP */
 clearStore();await load('world')
 await go('chat');for(const st of D.sessions[0].slice(2,5))await submitChat(st[1])
 await go('read');await click(buttonWithText('In the garden.'))
 await go('listen');await click(buttonWithText('To the city.'))
 $('#dictation').value='on monday i take the train to the city';await click('[data-a=dict]')
 const dictOk=/Doğru yazdın/.test($('#dictresult').textContent)
 await go('write');$('#writing').value='I would like to visit Japan. I would see the temples. I would feel very happy.';$('#writing').dispatchEvent(new Event('input',{bubbles:true}));await click('[data-a=check]')
 await go('event');await click(buttonWithText('Kâğıdı ikiye katla.'))
 await go('daily')
 await check('Görevler','Beş görev tek günde 5/5 ve 100 XP','5 / 5 · 100 XP',async()=>[/5 \/ 5 görev/.test(mainText())&&W().DW.rules.xpOf(state().done)===100,(mainText().match(/\d \/ 5 görev/)||[''])[0]+' · '+W().DW.rules.xpOf(state().done)+' XP'])
 await go('weekly')
 await check('Görevler','Haftalık çalışma 1/7','1 / 7 gün',async()=>[/1 \/ 7 gün/.test(mainText()),(mainText().match(/\d \/ 7 gün/)||[''])[0]])
 await check('Dinleme','Pazartesi dikte cümlesi kabul edilir','Doğru yazdın',async()=>[dictOk,dictOk?'kabul':'ret'])
 await go('read');await click(buttonWithText('In the garden.'))
 await check('Görevler','Aynı etkinliği tekrar bitirmek ek XP vermez','100 XP',async()=>[W().DW.rules.xpOf(state().done)===100,W().DW.rules.xpOf(state().done)+' XP'])
 await go('alerts')
 await check('Bildirimler','Son etkinlikler ve bugünkü görevler','5 kayıt',async()=>[$$('main .item').length===5&&/Bugünkü görevler · 5 \/ 5/.test(mainText()),$$('main .item').length+' kayıt'])

 /* Pasaport, macera, oda, kelimeler kalıcılık */
 for(let i=0;i<5;i++){await go('land'+i);await click(buttonWithText(D.places[i]))}
 await go('final')
 const lockedOk=/Önce dört ipucunu topla/.test(mainText())
 for(const r of ['forest','temple','city','cave']){await go(r);const q=D.test[r];await click('[data-a=pick'+q[4]+']')}
 await go('final');await click('[data-a=pick1]')
 const finalOk=/Altın anahtar bulundu/.test(mainText())&&!!$('main a[href="#world"]')&&!!$('main a[href="#forest"]')
 await go('myroom');await click('[data-a=theme4]');await click('[data-a=decor16]')
 await go('book');await click('[data-a=mark3]');await click('[data-a=mark8]');await click('[data-a=mark3]')
 await load('passport')
 await check('Pasaport','Beş ülke damgası yeniden açılınca duruyor','5 / 5 damga',async()=>[/5 \/ 5 damga/.test(mainText()),(mainText().match(/\d \/ 5 damga/)||[''])[0]])
 await check('Macera','Final dört ipucu öncesi kilitli, sonra açık; dönüş ve tekrar oyna','kilitli → açık',async()=>[lockedOk&&finalOk,(lockedOk?'kilitli':'kilitsiz')+' → '+(finalOk?'tamam':'hata')])
 await go('adventure')
 await check('Macera','Dört ipucu ve final kalıcı','5 tamamlandı',async()=>[(mainText().match(/✓ Tamamlandı/g)||[]).length===5,(mainText().match(/✓ Tamamlandı/g)||[]).length])
 await go('myroom')
 await check('Odam','Kafe manzarası ve kahve süsü kalıcı','theme 4, decor 16',async()=>[state().theme===4&&state().decor===16&&$('[data-a=theme4]').getAttribute('aria-pressed')==='true',state().theme+', '+state().decor])
 await check('Odam','6 manzara ve 5 masa eşyası (o4,o5,o12,o16,o24)','6 + 5',async()=>{const d=$$('[data-a^=decor]').map(b=>b.dataset.a.slice(5)).join(',');return [$$('[data-a^=theme]').length===6&&d==='4,5,12,16,24',$$('[data-a^=theme]').length+' + '+d]})
 await go('rewards')
 await check('Ödüller','Rozet eşikleri XP’ye göre','İlk adım ve Kaşif kazanıldı',async()=>{const x=W().DW.rules.xpOf(state().done);const n=(($('.xpRewards')||{}).innerText||'').split('✓ Kazanıldı').length-1;const exp=[20,100,200,400].filter(t=>x>=t).length;return [n===exp,x+' XP · '+n+' rozet']})
 await go('book')
 await check('Kelimeler','Kaydet / kaldır ve filtre kalıcı','yalnızca library',async()=>{await click('[data-a=filter]');const t=$$('#list h2').map(h=>h.textContent).join(',');return [t==='library'&&JSON.stringify(state().words)==='[8]',t]})
 await check('Kelimeler','Arama: “ LIBRARY ”, “BİLET”, “KÖPRÜ”','library, ticket, bridge',async()=>{await click('[data-a=filter]');const s=$('#search');const res=[];for(const q of [' LIBRARY ','BİLET','KÖPRÜ']){s.value=q;s.dispatchEvent(new Event('input',{bubbles:true}));await sleep(20);res.push($$('#list h2').map(h=>h.textContent).join('/'))}return [res.join(', ')==='library, ticket, bridge',res.join(', ')]})
 await check('Kelimeler','Boş liste açıklaması','Eşleşen kelime yok',async()=>{const s=$('#search');s.value='zzz';s.dispatchEvent(new Event('input',{bubbles:true}));await sleep(20);return [/Eşleşen kelime yok/.test(mainText()),$('#list').textContent.slice(0,40)]})
 await go('word2')
 await check('Kelimeler','Akıllı tekrar önce hatalı kelimeyi getirir ve düzeltilse de listede tutar','treasure',async()=>{const wrongBtn=$$('[data-a^=pick]').find(b=>!b.disabled&&!b.textContent.includes('hazine'));if(wrongBtn)await click(wrongBtn);await click(buttonWithText('hazine'));const kept=state().miss.includes(2);await go('review');return [kept&&/treasure/.test($('.question').textContent),'liste '+JSON.stringify(state().miss)+' · '+$('.question').textContent]})
 await go('match')
 await check('Kelimeler','Eşleştirme: hatalı çift tekrar erişilebilir, 4 çift tamamlanır','4 / 4',async()=>{await click('[data-a=pair0]');await click('[data-a=pair1]');const stillOpen=!$('[data-a=pair1]').disabled;for(const [e,t] of [[0,3],[2,7],[4,1],[6,5]]){await click('[data-a=pair'+e+']');await click('[data-a=pair'+t+']')}return [stillOpen&&$$('.pairs button:disabled').length===8,(stillOpen?'hatalı çift açık':'kilitlendi')+' · '+$$('.pairs button:disabled').length/2+' çift']})

 /* Kayıt güvenliği */
 W().localStorage.setItem(key,'{bozuk json');await load('world')
 await check('Kayıt','Bozuk veri silinmez, yedeklenir ve uyarı gösterilir','uyarı + .bozuk yedeği',async()=>{const b=Object.keys(W().localStorage).filter(k=>k.startsWith(key+'.bozuk.'));return [b.length>0&&/okunamadı/.test($('#notice').textContent)&&!!$('.pin'),b.length+' yedek · '+$('#notice').textContent.slice(0,40)]})
 clearStore();W().localStorage.setItem(key,JSON.stringify({name:'Eski',time:2,done:{'2026-12-01':['lesson0','read']},words:[1],miss:[],friends:[],motion:true,notes:[],exams:{0:{best:3,tries:1}}}));await load('stats')
 await check('Kayıt','v12 kaydı taşınır, önce yedeklenir, veri kaybı yok','40 XP, yedek var',async()=>{const backup=W().localStorage.getItem(key+'.yedek.v12');const st=state();return [!!backup&&st.v===13&&W().DW.rules.xpOf(st.done)===40&&st.name==='Eski'&&st.exams[0].best===3,'xp '+W().DW.rules.xpOf(st.done)+' · ad '+st.name+' · yedek '+(backup?'var':'yok')]})
 await check('Gelişim','Gelişim ekranı XP, gün, etkinlik, yanlış, tekrar ve ünite sonuçlarını gösterir','Toplam XP 40',async()=>{const t=mainText();return [/Toplam XP\s*40/.test(t)&&/Çalışılan gün\s*1/.test(t)&&/Kelime yanlışları/.test(t)&&/Bekleyen tekrar/.test(t)&&/En iyi 3\/4/.test(t),t.match(/Toplam XP\s*\d+/)[0]]})
 clearStore();await load('stats')
 await check('Gelişim','Verisi olmayan kullanıcıya ilk adım önerisi','Henüz bir çalışma kaydın yok',async()=>[/Henüz bir çalışma kaydın yok/.test(mainText()),$('main .first h2')?.textContent||'yok'])


 /* Mini oyunlar, canlı harita ve oda ev sahipleri */
 clearStore();await load('games')
 W().DW.state().motion=false
 const dropText=b=>b.textContent.replace(/^\d/,'').trim()
 await check('Oyunlar','Oyun merkezi üç oyunu gösterir; haritada Oyunlar kısayolu var','3 oyun · Oyunlar',async()=>{const n=$$('main a.card').map(a=>a.getAttribute('href')).join(',');await go('world');const dock=$$('.dock a').map(a=>a.textContent).join(',');return [n==='#rain,#build,#memory'&&/Oyunlar/.test(dock),n+' · '+dock]})
 async function rainPlay(correctAll){await go('rain');let wrongSeen=false;for(let i=0;i<10;i++){const tr=$('.rain-ask b').textContent.replace(/[“”]/g,'');const w=D.vocab.find(v=>v[1]===tr)[0];const btns=$$('.drop');const right=btns.find(b=>dropText(b)===w);await click(correctAll||i>0?right:btns.find(b=>b!==right));if(!correctAll&&i===0)wrongSeen=/Bu değil/.test($('#gameMsg').textContent)&&right.classList.contains('rightAnswer');await click('[data-a=nextGame]')}return wrongSeen}
 await check('Oyunlar','Kelime yağmuru: 10 tur doğru → 10 / 10 ve +20 XP (günde bir kez)','10 / 10 · rain',async()=>{await rainPlay(true);const t=mainText(),got=(state().done[W().DW.rules.dateKey(new Date())]||[]).includes('rain');return [/10 \/ 10/.test(t)&&/\+20 XP/.test(t)&&got,(t.match(/\d+ \/ 10/)||['?'])[0]+' · '+(got?'rain kaydedildi':'kayıt yok')]})
 await check('Oyunlar','Kelime yağmuru: yanlış seçimde doğru kelime gösterilir; ikinci tur aynı gün ek XP vermez','Bu değil · 9 / 10 · ek XP yok',async()=>{const seen=await rainPlay(false);const t=mainText();return [seen&&/9 \/ 10/.test(t)&&/bugün XP aldın/.test(t),(seen?'doğru gösterildi':'gösterilmedi')+' · '+(t.match(/\d+ \/ 10/)||['?'])[0]]})
 await check('Oyunlar','Kelime yağmuru: 1–3 tuşlarıyla seçilir','klavye',async()=>{await go('rain');doc().dispatchEvent(new (W().KeyboardEvent)('keydown',{key:'2',bubbles:true}));await sleep(40);return [$$('.drop')[1].disabled&&!!$('#gameMsg .note'),$('#gameMsg').textContent.slice(0,40)]})
 function buildSentence(){const t=$$('main p b').map(b=>b.textContent)[0];const k=D.lessons.findIndex(l=>l[0]===t);return W().DW.rules.firstSentence(D.lessons[k][1])}
 async function buildOrder(){const words=buildSentence().split(/\s+/);for(const w of words){const b=$$('.tiles .tile').find(x=>x.textContent===w);await click(b)}}
 await check('Oyunlar','Cümle kurma: yanlış sırada ipucu verilir, Temizle çalışır','ipucu + temizle',async()=>{await go('build');const tiles=$$('.tiles .tile');for(const b of [...tiles].reverse())await click($$('.tiles .tile').find(x=>x.textContent===b.textContent));await click('[data-a=checkBuild]');const hint=$('#gameMsg').textContent;await click('[data-a=clearBuild]');return [/Henüz değil/.test(hint)&&$$('.slots .tile').length===0,hint.slice(0,50)]})
 await check('Oyunlar','Cümle kurma: 5 cümle ilk denemede → 5 / 5 ve build kaydı','5 / 5 · build',async()=>{await go('build');for(let i=0;i<5;i++){await buildOrder();await click('[data-a=checkBuild]');if(!/Mükemmel/.test($('#gameMsg').textContent))return [false,'cümle '+(i+1)+': '+$('#gameMsg').textContent];await click('[data-a=nextGame]')}const t=mainText(),got=Object.values(state().done).flat().includes('build');return [/5 \/ 5/.test(t)&&got,(t.match(/\d \/ 5/)||['?'])[0]+' · '+(got?'build':'yok')]})
 await check('Oyunlar','Hafıza: eşleşmeyen kartlar kapanır; 6 çift bulununca sonuç ve memory kaydı','6 çift · memory',async()=>{
  await go('memory');const fronts=()=>$$('.mem').map(b=>b.querySelector('.front').textContent.replace(/^(EN|TR)/,''))
  const pairOf=j=>{const f=fronts(),w=D.vocab.find(v=>v[0]===f[j]||v[1]===f[j]);return f.findIndex((x,k)=>k!==j&&(x===w[0]||x===w[1]))}
  const other=pairOf(0)===1?2:1;await click('[data-a=card0]');await click('[data-a=card'+other+']');const shut0=$$('.mem.open').length===2;await sleep(1250);const closed=$$('.mem.open').length===0
  for(let j=0;j<12;j++){const el=$('[data-a=card'+j+']');if(!el)break;if(el.disabled)continue;await click('[data-a=card'+j+']');await click('[data-a=card'+pairOf(j)+']')}
  await sleep(150);const t=mainText(),got=Object.values(state().done).flat().includes('memory')
  return [shut0&&closed&&/6 \/ 6/.test(t)&&got,(closed?'kapandı':'kapanmadı')+' · '+(t.match(/\d \/ 6/)||['?'])[0]+' · '+(got?'memory':'yok')]})
 await check('Oda','Odada ev sahibi karakter selam verir; dokununca sıradaki cümle gelir','yeni selam',async()=>{await go('r1');const a=$('#bubble').textContent;await click('[data-a=host1]');const b=$('#bubble').textContent;return [!!$('.host .actor')&&a!==b&&/books/.test(b),a.slice(0,24)+' → '+b.slice(0,24)]})
 await check('Harita','Hareket kapalıyken odaya dokunmak geçişi beklemeden odayı açar','#r3',async()=>{await go('world');W().DW.state().motion=false;await click('.pin[href="#r3"]');await sleep(80);return [W().location.hash==='#r3',W().location.hash]})
 await check('Harita','Hareket açıkken odaya dalış geçişi oynar, ardından oda açılır','dive → #r2',async()=>{await go('world');W().DW.state().motion=true;const reduce=W().matchMedia('(prefers-reduced-motion: reduce)').matches;await click('.pin[href="#r2"]');const dive=!!$('.land.dive');await sleep(700);const h=W().location.hash;W().DW.state().motion=false;return [(reduce||dive)&&h==='#r2',(reduce?'azaltılmış hareket':dive?'dalış':'dalış yok')+' → '+h]})

 /* Günlük meydan okuma, seri ve rozetler */
 clearStore();await load('challenge')
 W().DW.state().motion=false
 const todayKey=()=>W().DW.rules.dateKey(new Date())
 await check('Meydan okuma','Giriş ekranında seri kutusu ve son 7 gün şeridi','0 gün · 7 kutu',async()=>{const t=$('.streak .big').textContent;return [t==='0 gün'&&$$('.week li').length===7&&!!$('.week li.today'),t+' · '+$$('.week li').length]})
 await check('Meydan okuma','5 soru doğru → 5 / 5, +20 XP, seri 1, yeni rozetler (İlk meydan okuma, Kusursuz gün)','5 / 5 · seri 1 · 2 rozet',async()=>{
  const set=W().DW.rules.challengeSet(todayKey(),state().level||'A1',D);await click('[data-a=startChallenge]')
  for(let i=0;i<5;i++){await click('[data-a=cpick'+set[i].answer+']');if(!/Doğru!/.test($('#explain').textContent))return [false,'soru '+(i+1)+' yanlış işaretlendi'];await click('[data-a=nextChallenge]')}
  const t=mainText(),nb=$$('.newBadges h3').slice(1).map(h=>h.textContent).join(', ')
  return [/5 \/ 5/.test(t)&&/\+20 XP/.test(t)&&/Serin artık 1 gün/.test(t)&&state().challenges[todayKey()]===5&&(state().done[todayKey()]||[]).includes('challenge')&&/İlk meydan okuma/.test(nb)&&/Kusursuz gün/.test(nb),(t.match(/\d \/ 5/)||['?'])[0]+' · '+nb]})
 await check('Meydan okuma','Aynı gün tekrar açınca sonuç gösterilir; pratik turu sonucu değiştirmez','5 / 5 korunur',async()=>{await go('challenge');const first=/Bugün 5 \/ 5/.test(mainText());const set=W().DW.rules.challengeSet(todayKey(),state().level||'A1',D);await click('[data-a=practiceChallenge]');for(let i=0;i<5;i++){await click('[data-a=cpick'+((set[i].answer+1)%3)+']');await click('[data-a=nextChallenge]')}const t=mainText();return [first&&/0 \/ 5/.test(t)&&/Pratik turu/.test(t)&&state().challenges[todayKey()]===5,(first?'sonuç görüldü':'yok')+' · pratik '+(t.match(/\d \/ 5/)||['?'])[0]+' · kayıt '+state().challenges[todayKey()]]})
 await check('Meydan okuma','Dün yapılmadı, önceki gün yapıldı: bugün tamamlanınca seri affedilen günle sürer','2 gün → 3 gün · ~',async()=>{const sh=n=>W().DW.rules.shiftDay(todayKey(),n);const st=state();st.done={[sh(-3)]:['challenge'],[sh(-2)]:['challenge']};st.challenges={};await go('challenge');const before=$('.streak .big').textContent;const set=W().DW.rules.challengeSet(todayKey(),st.level||'A1',D);await click('[data-a=startChallenge]');for(let i=0;i<5;i++){await click('[data-a=cpick'+set[i].answer+']');await click('[data-a=nextChallenge]')}const after=$('.streak .big').textContent;const kept=$$('.week li.kept').length;return [before==='2 gün'&&after==='3 gün'&&kept===1,before+' → '+after+' · affedilen '+kept]})
 await check('Görevler','Görevler sayfasında meydan okuma bandı ve haritada seri düğmesi','bant + düğme',async()=>{await go('daily');const band=!!$('.challengeBanner a[href="#challenge"]');await go('world');const chip=$('.overlay a.streakChip');return [band&&!!chip&&/Seri 3 gün/.test(chip.textContent),(band?'bant':'bant yok')+' · '+(chip?chip.textContent:'düğme yok')]})
 await check('Rozetler','Rozet duvarı 17 rozeti gösterir; kazanılanlar geçmişle aynı','17 · eşleşir',async()=>{await go('rewards');const cards=$$('.badges .badge').length,earned=$$('.badges .badge.earned').length,exp=W().DW.rules.badgesFor(state(),todayKey()).filter(b=>b.earned).length;return [cards===17&&earned===exp&&earned>=2&&/Rozet duvarı/.test(mainText()),cards+' rozet · '+earned+' kazanıldı (beklenen '+exp+')']})
 /* Ekran boyutları */
 const sizes=[[320,640],[390,844],[768,1024],[1440,900],[640,320],[844,390]]
 const routes=['world','r0','r1','r2','r3','r4','course','lesson44','lesson23','exam10','chat','speak','settings','stats','profile','book','myroom','passport','daily','placement','club','alerts','rewards','ranking','motion','adventure','write','match','games','rain','build','memory','challenge']
 for(const [w,h] of sizes){
  await load('world',w,h)
  W().DW.state().motion=false
  const over=[],small=[]
  for(const r of routes){
   await go(r)
   if(r==='chat'){await click('[data-a=topic5]');if($('dialog').open)await click('[data-a=modalYes]')}
   const de=doc().documentElement
   if(de.scrollWidth>de.clientWidth+1)over.push(r+'('+de.scrollWidth+')')
   for(const el of $$('main a, main button, header a, header button')){const b=el.getBoundingClientRect();if(!b.width)continue;if(b.right>de.clientWidth+1||b.left<-1)over.push(r+':'+(el.textContent.trim().slice(0,14)||el.getAttribute('aria-label')));if((b.height<43.5||b.width<43.5)&&!el.classList.contains('skip'))small.push(r+':'+(el.textContent.trim().slice(0,12)||el.getAttribute('aria-label'))+' '+Math.round(b.width)+'×'+Math.round(b.height))}
  }
  record('Ekran',w+' × '+h+': yatay taşma ve ekran dışı kontrol yok','0 sorun',over.length?over.slice(0,8).join(', '):'0 sorun',!over.length)
  record('Ekran',w+' × '+h+': 44 × 44 px altında dokunma alanı yok','0',small.length?small.length+' öğe: '+small.slice(0,6).join(', '):'0',!small.length)
  if(w<=700){await go('world');const land=$('.land').getBoundingClientRect(),items=$$('.placeList a').map(p=>p.getBoundingClientRect()),pins=$$('.pan .pin').map(p=>p.getBoundingClientRect());const inside=pins.length===5&&pins.every(p=>p.left>=land.left-30&&p.right<=land.right+30),below=items.length===5&&items.every(p=>p.top>=land.bottom-1),full=items.every(p=>Math.abs(p.width-items[0].width)<1&&p.width>=land.width*.9),ctl=!!$('.zoomCtl button');record('Ekran',w+' × '+h+': harita görünüm alanı, altında tam genişlik mekân listesi','evet',(inside?'işaretler haritada':'işaretler dışarıda')+', '+(below?'liste altta':'liste üstte')+', '+(full?'tam genişlik':'dar')+', '+(ctl?'yakınlaştırma var':'yakınlaştırma yok'),inside&&below&&full&&ctl)}
  await go('r3');const t=$$('.tray img').map(i=>{const b=i.getBoundingClientRect();return Math.round(b.width)+'×'+Math.round(b.height)});record('Ekran',w+' × '+h+': oda nesne kutusu 76 × 72','76×72',[...new Set(t)].join(','),t.every(x=>x==='76×72'))
 }
 clearStore()
 window.DW_E2E=rows
 document.title=(rows.some(r=>r.status==='kaldı')?'KALDI':'GEÇTİ')+' · DialoWorld uçtan uca'
}
run().catch(e=>{record('Çalıştırıcı','Beklenmeyen hata','-',e.stack||e.message,false);window.DW_E2E=rows})
