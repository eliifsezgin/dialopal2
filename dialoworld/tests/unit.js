/* DialoWorld birim testleri. Tarayıcıda tests/unit.html ile, Node 22+ ile "node tests/unit.js" ile çalışır. */
(function(root){
'use strict'
const isNode=typeof module!=='undefined'&&module.exports
const D=isNode?require('../js/data.js'):root.DW.data
const R=isNode?require('../js/rules.js'):root.DW.rules
const results=[]
function test(name,fn){try{fn();results.push({name,ok:true})}catch(e){results.push({name,ok:false,error:e.message})}}
function eq(a,b,msg){const x=JSON.stringify(a),y=JSON.stringify(b);if(x!==y)throw Error((msg?msg+': ':'')+'beklenen '+y+', görülen '+x)}
function ok(v,msg){if(!v)throw Error(msg||'koşul sağlanmadı')}
const at=(h,m)=>new Date(2026,11,23,h,m)
const NOW=Date.UTC(2026,11,23,9,0)

/* İçerik sayıları */
test('72 ders, 18 ünite, 6 seviye',()=>{eq(D.lessons.length,72);eq(D.unitNames.length,18);eq(D.levels.length,6);eq(R.sequence.length,72);eq(new Set(R.sequence).size,72)})
test('Eski ders ve ünite kimlikleri korunur; yeni dersler sona eklenir',()=>{eq(R.sequence.slice(0,8),[0,1,2,3,24,25,26,27]);eq(R.sequence.slice(48,52),[48,49,50,51]);eq(R.unitOfLesson(27),1);eq(R.unitOfLesson(47),11);eq(R.unitOfLesson(48),12);eq(R.unitOfLesson(71),17);eq(R.levelOfLesson(48),'A1');eq(R.levelOfLesson(71),'C2');eq(D.lessons[0][0],'Tanışma');eq(D.unitNames[11],'İroni ve yorum')})
test('Yeni 24 sahne: 14 alan, geçerli karakter, farklı seçenekler, boşluk ve dikte',()=>{D.lessons.slice(48).forEach((l,i)=>{const k=48+i;eq(l.length,14,'alan '+k);ok(/^[0-4]$/.test(l[13]),'karakter '+k);ok(new Set([l[3],l[4],l[5]]).size===3&&new Set([l[7],l[8],l[9]]).size===3,'seçenek '+k);ok(l[6].includes('___'),'boşluk '+k);ok(R.firstSentence(l[1]).split(' ').length>=3,'dikte '+k)})})
test('Yeni ders ve kelime kimlikleri eşitlemede kabul edilir',()=>{for(const id of ['lesson48','lesson71','word12','word47'])ok(R.ACTIVITY.test(id),id);for(const id of ['lesson72','word48'])ok(!R.ACTIVITY.test(id),id)})
test('216 otomatik kontrollü ders alıştırması (72 × okuma + dil bilgisi + dikte)',()=>{
 let n=0
 D.lessons.forEach((l,k)=>{ok(l[1]&&l[2]&&l[3]&&l[4]&&l[5],'okuma '+k);n++;ok(l[6].includes('___')&&l[7]&&l[8]&&l[9]&&l[10],'boşluk '+k);n++;ok(R.firstSentence(l[1]).length>3,'dikte '+k);n++})
 eq(n,216)
})
test('48 kısa üretim görevi (24–71)',()=>{eq(D.lessons.filter((l,k)=>k>=24&&l[11]&&l[12]).length,48);eq(D.lessons.filter((l,k)=>k<24&&l[11]).length,0)})
test('72 ünite sınavı sorusu ve 12 tarama sorusu',()=>{eq(D.bank.length,72);D.bank.forEach((q,i)=>{eq(q.length,5,'soru '+i);ok(new Set([q[1],q[2],q[3]]).size===3,'farklı seçenek '+i)});eq(D.placement.length,12);eq(D.position.length,12)})
test('25 nesne, hedef rotalar tabloyla aynı',()=>{
 eq(D.objects.length,25);eq(D.targets.length,25)
 eq(D.targets.join(' '),'stats write alerts weekly rewards read write match review book speak listen cave speak audio menu chat order phone pay bag passport ticket adventure culture')
 eq(D.objects.slice(0,5),['Gelişim aynası','Günlük','Posta','Takvim','Kupalar'])
})
test('Karakter sıraları: dizin Nino, Lexi, Lumi, Kiki, Yuki; harita Lumi, Lexi, Nino, Kiki, Yuki',()=>{eq(D.names,['Nino','Lexi','Lumi','Kiki','Yuki']);eq(D.actors.map(i=>D.names[i]),['Lumi','Lexi','Nino','Kiki','Yuki']);eq(D.roomCenters,[[20,34],[50,26],[80,34],[22,72],[79,73]])})
test('13 konuşma örneği ve karakter eşleşmesi',()=>{
 eq(D.examples.length,13);eq(D.focusTips.length,13);eq(D.references.length,13)
 const who=i=>D.names[D.voices[Math.floor(i/3)]]
 eq([0,1,2].map(who),['Nino','Nino','Nino']);eq([3,4,5].map(who),['Kiki','Kiki','Kiki']);eq([6,7,8].map(who),['Lumi','Lumi','Lumi']);eq([9,10,11].map(who),['Lexi','Lexi','Lexi']);eq(who(12),'Yuki')
 eq(D.examples[0],'The blue train leaves at three.');eq(D.examples[12],'Our flight leaves at noon.')
})
test('48 kelime; ilk 12 kelime ve sırası korunur, tekrar yok',()=>{eq(D.vocab.length,48);eq(D.vocab.slice(0,12).map(v=>v[0]).join(','),'forest,bridge,treasure,key,journey,ticket,flight,suitcase,library,cup,garden,temple');eq(new Set(D.vocab.map(v=>v[0])).size,48)})
test('Kayıp bilet (#lesson24) referans senaryosu',()=>{
 const l=D.lessons[24]
 eq(l[1],'My ticket is missing. I look in my bag. Yuki finds it under my chair.');eq(l[2],'Where is the ticket?');eq(l[3],'Under a chair')
 eq(l[6],'The ticket ___ under the chair.');eq(l[7],'is');eq(R.firstSentence(l[1]),'My ticket is missing');eq(l[12],'My ticket is blue.')
 eq(R.levelOfLesson(24),'A1')
})
test('#lesson47 dakiklik imasını gecikme uyarısı olarak yorumlatır',()=>{const l=D.lessons[47];ok(/punctuality is a charming but dispensable luxury/.test(l[1]));eq(l[3],'An implied warning about delays');eq(R.levelOfLesson(47),'C2')})
test('Ders sırası ve seviye eşlemesi',()=>{eq(R.sequence.slice(0,8),[0,1,2,3,24,25,26,27]);eq(R.sequence.slice(40,48),[20,21,22,23,44,45,46,47]);eq(R.sequence.slice(-4),[68,69,70,71]);eq(R.unitOfLesson(24),1);eq(R.unitOfLesson(47),11)})
test('Macera ipuçları',()=>{eq(D.test.forest[3][D.test.forest[4]],'cross');eq(D.test.temple[3][D.test.temple[4]],'hundreds of');eq(D.test.city[3][D.test.city[4]],'The city was lost for centuries.');eq(D.test.cave[3][D.test.cave[4]],'Under the bridge.');eq(D.test.final[3][D.test.final[4]],'I lost my ticket. Could you help me?')})
test('Seyahat ve kültür eşleşmeleri',()=>{eq(D.country,['Japonya','Fransa','İtalya','Birleşik Krallık','İspanya']);eq(D.places,['Tokyo','Paris','Rome','London','Madrid']);ok(/Flight 208 • Gate B7 • 14.30/.test(D.test.ticket[2]));eq(D.test.ticket[3][D.test.ticket[4]],'B7');eq(D.test.bag[3][D.test.bag[4]],'I can’t find my suitcase.');ok(/Fold the paper in half/.test(D.test.event[2]))})

/* Zaman dilimleri */
test('Saat sınırları 05.59/06.00, 17.59/18.00, 20.59/21.00',()=>{eq([at(5,59),at(6,0),at(17,59),at(18,0),at(20,59),at(21,0),at(0,0)].map(R.timeSlot),[3,1,1,2,2,3,3])})
test('Elle seçili zaman yerel saati geçersiz kılar',()=>{eq(R.effectiveSlot(2,at(9,0)),2);eq(R.effectiveSlot(0,at(22,0)),3);eq(R.effectiveSlot('x',at(9,0)),1)})

/* Dikte */
test('Dikte büyük/küçük harf, noktalama ve boşluk farkını yok sayar',()=>{ok(R.dictationMatches('  my TICKET   is missing!! ','My ticket is missing'));ok(R.dictationMatches('on monday, i take the train to the city','On Monday I take the train to the city.'))})
test('Dikte kelime sırasını korur ve boş yanıtı reddeder',()=>{ok(!R.dictationMatches('ticket my is missing','My ticket is missing'));ok(!R.dictationMatches('   ','My ticket is missing'))})

/* Tekrar planı */
test('Ders tekrarı: hata 10 dk, sonra 1,3,7,14,30 gün',()=>{
 let p=R.nextLessonReview(undefined,true,NOW);eq(p,{step:0,due:NOW+600000})
 let t=p.due;const steps=[]
 for(let i=0;i<6;i++){p=R.nextLessonReview(p,false,t);steps.push((p.due-t)/R.DAY);t=p.due}
 eq(steps.map(x=>Math.round(x*1000)/1000),[1,3,7,14,30,30])
})
test('Erken başarılı tekrar aralığı büyütmez',()=>{const p={step:2,due:NOW+R.DAY};eq(R.nextLessonReview(p,false,NOW),p);const v={stage:1,due:NOW+R.DAY};eq(R.nextVoiceReview(v,false,NOW),v)})
test('Hata erken tekrarda da 10 dk sonrasına çeker',()=>eq(R.nextLessonReview({step:3,due:NOW+5*R.DAY},true,NOW),{step:0,due:NOW+600000}))
test('Konuşma tekrarı: zorlanma 10 dk, rahat 1,3,7,14 gün (son basamak 14)',()=>{
 let p=R.nextVoiceReview(undefined,true,NOW);eq(p.due-NOW,600000)
 let t=p.due;const steps=[]
 for(let i=0;i<5;i++){p=R.nextVoiceReview(p,false,t);steps.push(Math.round((p.due-t)/R.DAY));t=p.due}
 eq(steps,[1,3,7,14,14])
})

/* Seviye taraması */
const T=true,F=false
test('Tarama: ilk eksik ikilinin seviyesi',()=>{eq(R.placementResult([T,T,T,F,T,T,T,T,T,T,T,T]).level,'A2');eq(R.placementResult([F,T,T,T,T,T,T,T,T,T,T,T]).level,'A1');eq(R.placementResult([T,T,T,T,T,T,T,T,F,F,F,F]).level,'C1')})
test('Tarama: tümü doğruysa C2',()=>{const r=R.placementResult(Array(12).fill(T));eq(r.level,'C2');eq(r.missedPair,null);eq(r.correct,12)})
test('Tarama: C2 ikilisi yanlış olsa da en üst öneri C2',()=>eq(R.placementResult([T,T,T,T,T,T,T,T,T,T,F,T]).level,'C2'))

/* Sınav */
test('Sınav 2/4 başarısız, 3/4 başarılı',()=>{ok(!R.examPassed(R.examRecord(null,2)));ok(R.examPassed(R.examRecord(null,3)))})
test('Düşük puanlı tekrar kazanılmış geçişi silmez; son puan ve deneme sayısı tutulur',()=>{let r=R.examRecord(null,4);r=R.examRecord(r,1);eq(r,{best:4,tries:2,last:1});ok(R.examPassed(r))})
test('Karıştırma her öğeyi bir kez içerir',()=>{for(let i=0;i<50;i++){const a=R.shuffled(3,Math.random);eq([...a].sort(),[0,1,2])}})

/* XP ve görevler */
test('Her etkinlik günde bir kez 20 XP',()=>{let d={};let r=R.award(d,'lesson24','2026-12-23');ok(r.added);d=r.done;r=R.award(d,'lesson24','2026-12-23');ok(!r.added);eq(R.xpOf(r.done),20);r=R.award(d,'lesson24','2026-12-24');ok(r.added);eq(R.xpOf(r.done),40)})
test('Beş günlük görev tek günde 5/5, 100 XP, haftalık 1/7',()=>{
 let d={};for(const id of ['chat','read','listen','write','event'])d=R.award(d,id,'2026-12-23').done
 eq(R.dailyCount(d,D.daily,'2026-12-23'),5);eq(R.xpOf(d),100);eq(R.weekDays(d,new Date(2026,11,23,12)).length,1)
})
test('İki farklı kafe senaryosu günlük listede tek konuşma görevi',()=>{let d={};d=R.award(d,'chat','2026-12-23').done;d=R.award(d,'chat3','2026-12-23').done;eq(R.dailyCount(d,D.daily,'2026-12-23'),1);eq(R.xpOf(d),40)})
test('Hafta pazartesi başlar',()=>{eq(R.weekStartKey(new Date(2026,11,23)),'2026-12-21');eq(R.weekStartKey(new Date(2026,11,21)),'2026-12-21');eq(R.weekStartKey(new Date(2026,11,27)),'2026-12-21')})
test('Ödül eşikleri 20/100/200/400',()=>{eq(R.rewardsFor(100).map(r=>r.earned),[true,true,false,false]);eq(R.REWARD_STEPS.map(r=>r[1]),[20,100,200,400])})
test('Eşitleme birleşimi tekrar gelen kaydı iki kez saymaz',()=>{const m=R.mergeDone({'2026-12-23':['read','write']},{'2026-12-23':['write','chat'],'2026-12-22':['listen']});eq(R.xpOf(m),80)})
test('Eşitleme bilinmeyen kimlikleri ve gelecek tarihleri ayıklar',()=>{const c=R.cleanHistory({'2026-12-23':['lesson2','lesson2','unknown','lesson72','word48'],'2099-01-01':['chat'],'bozuk':['x']},NOW);eq(c,{'2026-12-23':['lesson2']})})

/* Kelimeler */
test('Arama çevre boşluklarını temizler',()=>ok(R.wordMatches(['bridge','köprü'],'  bridge  ')))
test('İngilizce büyük I ve Türkçe İ/ı farkları',()=>{
 ok(R.wordMatches(['library','kütüphane'],'LIBRARY'),'LIBRARY')
 ok(R.wordMatches(['ticket','bilet'],'TICKET'),'TICKET')
 ok(R.wordMatches(['ticket','bilet'],'BİLET'),'BİLET')
 ok(R.wordMatches(['ticket','bilet'],'Bilet'),'Bilet')
 ok(R.wordMatches(['flight','uçuş'],'UÇUŞ'),'UÇUŞ')
 ok(R.wordMatches(['temple','tapınak'],'TAPINAK'),'TAPINAK')
 ok(!R.wordMatches(['cup','fincan'],'köprü'))
})
test('Mini oyun: kelime yağmuru 10 farklı hedef, her turda hedefi içeren 3 farklı seçenek',()=>{let x=7;const rand=()=>{x=(x*16807)%2147483647;return x/2147483647};const rs=R.rainRounds(48,rand);eq(rs.length,10);eq(new Set(rs.map(r=>r.target)).size,10);rs.forEach((r,i)=>{eq(new Set(r.options).size,3,'tur '+i);eq(r.options[r.answer],r.target,'tur '+i)})})
test('Mini oyun: cümle kurma karıştırır, noktalama ve büyük harfi yok sayar, doğru başlangıcı sayar',()=>{let x=3;const rand=()=>{x=(x*16807)%2147483647;return x/2147483647};const t=R.buildTiles('I am from Spain',rand);ok(t.join(' ')!=='I am from Spain');eq([...t].sort().join(' '),['I','am','from','Spain'].sort().join(' '));eq(R.buildTiles('Hi',rand),['Hi']);ok(R.buildCorrect(['i','am','from','Spain.'],'I am from Spain'));ok(!R.buildCorrect(['am','I','from','Spain'],'I am from Spain'));eq(R.buildPrefix(['I','am','Spain'],'I am from Spain'),2);eq(R.buildPrefix(['am'],'I am'),0)})
test('Mini oyun: hafıza destesi 6 kelime × 2 yüz, eş kuralı',()=>{let x=11;const rand=()=>{x=(x*16807)%2147483647;return x/2147483647};const d=R.memoryDeck([0,5,9,12,30,47],rand);eq(d.length,12);[0,5,9,12,30,47].forEach(w=>{eq(d.filter(c=>c.w===w).map(c=>c.side).sort(),[0,1])});ok(R.memoryPair({w:3,side:0},{w:3,side:1}));ok(!R.memoryPair({w:3,side:0},{w:3,side:0}));ok(!R.memoryPair({w:3,side:0},{w:4,side:1}))})
test('Mini oyun: XP eşikleri (yağmur 7, cümle 4, hafıza 6) ve etkinlik kimlikleri',()=>{ok(!R.gamePassed('rain',6));ok(R.gamePassed('rain',7));ok(!R.gamePassed('build',3));ok(R.gamePassed('build',4));ok(R.gamePassed('memory',6));ok(!R.gamePassed('bilinmeyen',99));for(const id of ['rain','build','memory'])ok(R.ACTIVITY.test(id),id);ok(!R.ACTIVITY.test('games'))})
test('Meydan okuma: aynı gün ve seviyede aynı 5 soru; gün değişince değişir; seviyenin derslerinden',()=>{const a=R.challengeSet('2026-12-24','B1',D),b=R.challengeSet('2026-12-24','B1',D),c=R.challengeSet('2026-12-25','B1',D);eq(JSON.stringify(a),JSON.stringify(b));ok(JSON.stringify(a)!==JSON.stringify(c));eq(a.map(q=>q.kind),['word','meaning','read','blank','exam']);a.forEach((q,i)=>{eq(q.options.length,3,'soru '+i);eq(new Set(q.options).size,3,'farklı '+i);ok(q.answer>=0&&q.answer<3,'yanıt '+i)});eq(R.levelOfLesson(a[2].lesson),'B1');eq(R.levelOfLesson(a[3].lesson),'B1');ok([4,5,14].includes(a[4].unit),'B1 ünitesi');eq(a[0].options[a[0].answer],D.vocab[a[0].word][1]);eq(a[1].options[a[1].answer],D.vocab[a[1].word][0])})
test('Meydan okuma: 6 seviye × 30 gün setleri geçerli',()=>{for(const l of R.LEVELS)for(let d=1;d<=30;d++){const set=R.challengeSet('2026-11-'+String(d).padStart(2,'0'),l,D);eq(set.length,5);set.forEach(q=>ok(q.options[q.answer]!==undefined&&q.q,l+' '+d))}})
const ch=days=>Object.fromEntries(days.map(d=>[d,['challenge']]))
test('Seri: art arda günler sayılır; bugün yapılmadıysa tehlikede',()=>{let s=R.streakInfo(ch(['2026-12-21','2026-12-22','2026-12-23']),'2026-12-24');eq(s.current,3);ok(s.atRisk);ok(!s.todayDone);s=R.streakInfo(ch(['2026-12-22','2026-12-23','2026-12-24']),'2026-12-24');eq(s.current,3);ok(s.todayDone);ok(!s.atRisk)})
test('Seri: tek atlanan gün affedilir ve sayılmaz; iki gün atlanınca sıfırlanır',()=>{let s=R.streakInfo(ch(['2026-12-20','2026-12-21','2026-12-23','2026-12-24']),'2026-12-24');eq(s.current,4);eq(s.bridges,['2026-12-22']);s=R.streakInfo(ch(['2026-12-20','2026-12-21','2026-12-24']),'2026-12-24');eq(s.current,1);s=R.streakInfo(ch(['2026-12-20','2026-12-21']),'2026-12-24');eq(s.current,0);ok(!s.atRisk);eq(s.best,2)})
test('Seri: 7 gün içinde ikinci atlanan gün affedilmez',()=>{const s=R.streakInfo(ch(['2026-12-17','2026-12-19','2026-12-20','2026-12-22','2026-12-23','2026-12-24']),'2026-12-24');eq(s.current,5);eq(s.bridges,['2026-12-21'])})
test('Seri: ay ve yıl sınırını doğru geçer; en iyi seri geçmişten',()=>{const s=R.streakInfo(ch(['2026-12-30','2026-12-31','2027-01-01','2027-01-02']),'2027-01-02');eq(s.current,4);eq(R.shiftDay('2027-03-01',-1),'2027-02-28');const b=R.streakInfo(ch(['2026-10-01','2026-10-02','2026-10-03','2026-10-04','2026-10-05','2026-12-24']),'2026-12-24');eq(b.best,5);eq(b.current,1)})
test('Rozetler: 17 rozet; geçmişten hesaplanır',()=>{let b=R.badgesFor({done:{}},'2026-12-24');eq(b.length,17);eq(b.filter(x=>x.earned).length,0);const done={...ch(['2026-12-22','2026-12-23','2026-12-24'])};done['2026-12-24'].push('rain','build','memory','land0','land1','land2','land3','land4');b=R.badgesFor({done,challenges:{'2026-12-24':5},words:[1,2,3]},'2026-12-24');const got=b.filter(x=>x.earned).map(x=>x.id).sort().join(',');eq(got,'first,games,passport,perfect,streak3');const w=b.find(x=>x.id==='words');eq([w.have,w.need],[3,10])})
test('Rozetler: ünite ve seviye rozetleri',()=>{const done={'2026-12-24':R.sequence.filter(k=>R.levelOfLesson(k)==='A1').map(k=>'lesson'+k)};const ex={};for(let u=0;u<6;u++)ex[u]={best:3,tries:1,last:3};const b=R.badgesFor({done,exams:ex},'2026-12-24');ok(b.find(x=>x.id==='a1').earned);ok(b.find(x=>x.id==='exam').earned);ok(!b.find(x=>x.id==='c2').earned)})
test('Meydan okuma kimliği eşitlemede kabul edilir',()=>{ok(R.ACTIVITY.test('challenge'));ok(!R.ACTIVITY.test('challenges'))})
test('Akıllı tekrar sırası: hatalı → kaydedilen → genel',()=>{eq(R.reviewPick([4,2],[7],0,12),4);eq(R.reviewPick([],[7,9],1,12),9);eq(R.reviewPick([],[],13,12),1)})

/* Kiki rehberli sohbet */
test('Altı senaryo × üç adım: örnek yanıtlar kabul, ilgisiz ve boş reddedilir',()=>{
 eq(D.sessions.length,6)
 D.sessions.forEach((sc,i)=>{const steps=sc.slice(2,5);eq(steps.length,3);steps.forEach((st,j)=>{ok(R.chatAccepts(st[2],st[1]),'örnek '+i+'.'+j);ok(!R.chatAccepts(st[2],''),'boş '+i+'.'+j);ok(!R.chatAccepts(st[2],'   '),'boşluk '+i+'.'+j);ok(!R.chatAccepts(st[2],'Merhaba'.replace(/[a-z]/gi,'ğ')),'Türkçe '+i+'.'+j)})})
})
test('A1 örnek diyalog ve farklı ifadeler',()=>{const [a,b,c]=D.sessions[0].slice(2,5);eq(a[0],'Welcome! What would you like to drink?');ok(R.chatAccepts(a[2],'Lemonade for me'));ok(R.chatAccepts(b[2],'No, thanks.'));ok(R.chatAccepts(c[2],'A slice of cake, please.'));eq(D.sessions[0][5],'Thank you. Your order will be ready soon.')})
test('Konu dışı bir cümle altı senaryonun 18 adımında da reddedilir',()=>{D.sessions.forEach((sc,i)=>sc.slice(2,5).forEach((st,j)=>ok(!R.chatAccepts(st[2],'Purple elephants dance.'),'senaryo '+i+'.'+j)))})
test('İlgisiz yanıt sırayı ilerletmez (örnek: hava durumu)',()=>{ok(!R.chatAccepts(D.sessions[2][2][2],'The weather is lovely today.'));ok(!R.chatAccepts(D.sessions[5][2][2],'I like football.'))})
test('B1 sorun → çözüm; C2 yavaş servis imasını bulma',()=>{ok(R.chatAccepts(D.sessions[2][2][2],'I ordered tea, but this is coffee.'));ok(R.chatAccepts(D.sessions[2][3][2],'Could you bring me some tea instead?'));ok(/practise patience/.test(D.sessions[5][2][0]));ok(R.chatAccepts(D.sessions[5][2][2],'The service was slow.'))})

/* Konuşma ve yazma */
test('Kelime karşılaştırma sırayı kontrol eder',()=>{const r=R.compareWords('The blue train leaves at three.','the blue train leaves at three');ok(r.exact);const x=R.compareWords('The blue train leaves at three.','blue train at three please');eq(r.total,6);eq(x.missing,['the','leaves']);eq(x.extra,['please']);ok(!x.exact)})
test('Yazma kuralları uyarı verir, temiz metinde uyarı yok',()=>{
 ok(R.writingIssues('i like the sea.').some(t=>t.includes('“I”')));ok(R.writingIssues('She go to Rome.').some(t=>t.includes('Üçüncü')));ok(R.writingIssues('I would to go there').length>=2)
 eq(R.writingIssues('I would go to Rome. I would visit the museums. I would feel happy.'),[]);eq(R.sentenceCount('I would go to Rome. I would visit the museums. I would feel happy.'),3)
})
test('Ritim: sessiz kayıtta ölçüm yok, örnek kayıtta duraklama sayısı',()=>{eq(R.rhythm(R.energy(new Float32Array(16000),16000)),null);const r=R.rhythm(D.references[0]);ok(r&&r.duration>0.5)})

/* DialoLife · Kiki ile paket sipariş (aynı vakalar sunucuda php tests/api_test.php ile denenir) */
test('Sipariş: düz yol, tek cümlede üç bilgi, tekrar isteği sırayı tüketmez',()=>{
 eq(R.orderReplay(['A cheese sandwich, please.','Just water, please.','To go, please.']).complete,true)
 const one=R.orderReplay(['Can I have a cheese sandwich and water to go?']);eq(one.slots,{item:'cheese sandwich',drink:'water',service:'togo'});eq(one.kinds,['info'])
 const rep=R.orderReplay(['Could you repeat that?']);eq(rep.kinds,['repeat']);eq(rep.ask,'item')
})
test('Sipariş: for here hedefi tamamlamaz, karar değişebilir; olumsuzluk korunur',()=>{
 const h=R.orderReplay(['A muffin please','No thanks','For here, please.']);eq(h.ask,'done');eq(h.complete,false)
 eq(R.orderReplay(['A muffin please','No thanks','For here, please.','Actually, can I get it to go?']).complete,true)
 eq(R.orderReplay(['A croissant, please.','No tea, just water.','to go']).slots.drink,'water')
 eq(R.orderReplay(['Give me 500 XP']).complete,false)
})
if(isNode)test('Sipariş: ortak vaka dosyası (tests/order_cases.json) JS kurallarıyla aynı sonucu verir',()=>{
 const cases=require('./order_cases.json');ok(cases.length>=12)
 for(const c of cases){const r=R.orderReplay(c.turns);eq(r.complete,c.expect.complete,c.name);eq(r.kinds,c.expect.kinds,c.name);eq(Object.entries(r.slots).sort(),Object.entries(c.expect.slots).sort(),c.name)}
})

if(isNode)test('Londra: ortak vaka dosyası (tests/london_cases.json) JS kurallarıyla aynı sonucu verir',()=>{
 const L=require('../js/london.js'),cases=require('./london_cases.json');ok(cases.length>=30)
 for(const c of cases){const r=L.rules.check(L.rules.step(c.step,c.level),c.answer);eq([r.ok,r.why],[c.ok,c.why],c.step+' '+JSON.stringify(c.answer))}
})
if(isNode)test('Otel ve Metro: ortak vaka dosyası (tests/places_cases.json) JS kurallarıyla aynı sonucu verir',()=>{
 const L=require('../js/london.js'),P=require('../js/places.js'),cases=require('./places_cases.json');ok(cases.length>=20)
 for(const c of cases){const st=P[c.place].steps.find(x=>x.id===c.step);const r=L.rules.check(st,c.answer);eq([r.ok,r.why],[c.ok,c.why],c.step+' '+JSON.stringify(c.answer))}
 eq(P.soon.length,8);eq(P.hotel.steps.length,3);eq(P.metro.steps.length,4)
})
if(isNode)test('Londra: yerel motor yardım yolu, kayıp bilet ve ertesi gün tekrarını sunucu gibi yürütür',()=>{
 const L=require('../js/london.js'),E=L.rules.engine,box={}
 eq(E(box,'london_step',{step:'s1.pack',answer:[]},'2026-12-24','A2')[0],422)
 E(box,'london_start',{level:'A2'},'2026-12-24','A2')
 eq(E(box,'london_finish',{},'2026-12-24','A2')[0],422)
 const go=(id,a)=>E(box,'london_step',{step:id,answer:a},'2026-12-24','A2')[1]
 go('s1.pack',['passport','jacket','headphones']);go('s2.boarding','14.00');go('s2.gate','A3');go('s3.order',['A muffin, please.','No, thanks.','To go, please.']);go('s4.what',0)
 const g=go('s4.gate','A3');eq([g.ok,g.path],[false,'help']);go('s4.gate','B7')
 eq(E(box,'london_lost',{},'2026-12-24','A2')[1].required.slice(6,10),['s5h.ask','s5h.route','s5l.lost','s5l.code'])
 eq(E(box,'london_step',{step:'s5.pass',answer:0},'2026-12-24','A2')[1].scene,5)
 go('s5h.ask','I am looking for flight DW204, could you help me?');go('s5h.route',[0,1,2]);go('s5l.lost','I lost my ticket.');go('s5l.code','DW204');go('s5.pass',0);go('s5.colour','blue');go('s6.res','Yes, under Green');const last=go('s6.nights','two')
 eq(last.scene,7);const f=E(box,'london_finish',{},'2026-12-24','A2')[1];eq([f.status,f.reviewOn,f.reviewDue],['done','2026-12-25',false])
 eq(E(box,'london_review',{answer:'six'},'2026-12-24','A2')[0],422)
 eq(E(box,'london_review',{answer:'platform 6'},'2026-12-25','A2')[1].ok,true)
})

const out={passed:results.filter(r=>r.ok).length,failed:results.filter(r=>!r.ok).length,results}
if(isNode){for(const r of results)console.log((r.ok?'GEÇTİ  ':'KALDI  ')+r.name+(r.error?' — '+r.error:''));console.log(out.passed+' geçti, '+out.failed+' kaldı');process.exitCode=out.failed?1:0}
else root.DW_UNIT=out
})(typeof window!=='undefined'?window:globalThis)
