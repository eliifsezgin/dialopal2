/* DialoWorld alıştırma ve ilerleme kuralları.
   Bu dosya DOM kullanmaz; tarayıcıda DW.rules, Node'da require('./rules.js') ile çalışır.
   Tüm zaman hesapları dışarıdan verilen "now" (ms) ve yerel tarih ile yapılır ki test edilebilsin. */
(function(root){
'use strict'
const MIN=60000,DAY=86400000
const LESSON_STEPS=[10*MIN,1*DAY,3*DAY,7*DAY,14*DAY,30*DAY]
const VOICE_STEPS=[10*MIN,1*DAY,3*DAY,7*DAY,14*DAY]
const XP_PER_ACTIVITY=20
const LEVELS=['A1','A2','B1','B2','C1','C2']
const REWARD_STEPS=[['İlk adım',20],['Kaşif',100],['Dil gezgini',200],['Usta',400]]

// Ders kimliklerinin sırası: her seviyede 4 temel ders (0-23) ardından 2 hikâye + 2 diyalog (24-47).
// v13 ek dersleri (48-71, seviye başına 4) sona eklenir; böylece eski ünite numaraları (0-11) değişmez, yeni üniteler 12-17 olur.
const sequence=[...LEVELS.flatMap((_,i)=>[0,1,2,3,24,25,26,27].map(k=>k+4*i)),...LEVELS.flatMap((_,i)=>[48,49,50,51].map(k=>k+4*i))]
const levelOfLesson=k=>LEVELS[Math.floor((k%24)/4)]
const unitOfLesson=k=>Math.floor(sequence.indexOf(k)/4)

// Etkinlik kimlikleri: sunucu eşitlemesi ile aynı liste (accounts.mjs / api/lib.php).
const ACTIVITY=/^(?:lesson(?:[0-9]|[1-6][0-9]|7[01])|word(?:[0-9]|[1-3][0-9]|4[0-7])|land[0-4]|chat[1-5]?|match|rain|build|memory|challenge|speak|write|review|forest|temple|city|cave|final|read|listen|menu|order|phone|pay|bag|ticket|audio|event)$/

const pad=n=>String(n).padStart(2,'0')
function dateKey(d){d=d instanceof Date?d:new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}

/* Zaman dilimi: 1 gündüz 06.00-17.59, 2 gün batımı 18.00-20.59, 3 gece 21.00-05.59 */
function timeSlot(d){const h=(d instanceof Date?d:new Date(d)).getHours();return h<6||h>=21?3:h>=18?2:1}
function effectiveSlot(pref,d){pref=+pref;return pref>=1&&pref<=3?pref:timeSlot(d)}

/* Dikte: büyük/küçük harf, noktalama ve fazla boşluk yok sayılır; kelime sırası korunur. */
function normalizeText(t){return String(t??'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
function firstSentence(text){return String(text).split(/[.!?]/)[0].trim()}
function dictationMatches(input,expected){const a=normalizeText(input);return a.length>0&&a===normalizeText(expected)}

/* Tekrar planı. Yanlışta 10 dk; başarılı ve zamanı gelmiş tekrarda 1,3,7,14,30 gün.
   Zamanı gelmemiş (erken) başarılı tekrar planı değiştirmez. */
function nextLessonReview(old,wrong,now){
 if(!wrong&&old&&old.due>now)return old
 const step=wrong?0:Math.min((old?old.step||0:0)+1,LESSON_STEPS.length-1)
 return {step,due:now+LESSON_STEPS[step]}
}
/* Konuşma: zorlanma/uyuşmazlık 10 dk; rahat söyleme/tam eşleşme 1,3,7,14 gün (son basamak 14). */
function nextVoiceReview(old,hard,now){
 if(!hard&&old&&old.due>now)return old
 const stage=hard?0:Math.min((old?old.stage||0:0)+1,VOICE_STEPS.length-1)
 return {stage,due:now+VOICE_STEPS[stage]}
}
function dueEntries(plan,now){return Object.entries(plan||{}).filter(([,x])=>x&&x.due<=now).sort((a,b)=>a[1].due-b[1].due)}
function nextEntry(plan){return Object.entries(plan||{}).sort((a,b)=>a[1].due-b[1].due)[0]||null}

/* Seviye taraması: her seviyeden iki soru. İlk eksik ikilinin seviyesi önerilir; tümü doğruysa C2. */
function placementResult(trial){
 let rank=0
 while(rank<5&&trial[rank*2]&&trial[rank*2+1])rank++
 const missedPair=rank<5||!(trial[10]&&trial[11])?rank:null
 return {level:LEVELS[rank],rank,correct:trial.filter(Boolean).length,missedPair}
}

/* Ünite sınavı: 4 soru, en az 3 doğru geçer. Daha düşük puanlı tekrar kazanılmış geçişi silmez. */
function examRecord(prev,correct){return {best:Math.max(correct,prev?prev.best||0:0),tries:(prev?prev.tries||0:0)+1,last:correct}}
const examPassed=r=>(r?r.best||0:0)>=3
function shuffled(n,rand){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* XP: her farklı etkinlik kimliği gün başına bir kez 20 XP. */
function award(done,id,day){
 const list=done[day]||[]
 if(list.includes(id))return {done,added:false}
 return {done:{...done,[day]:[...list,id]},added:true}
}
const xpOf=done=>Object.values(done||{}).reduce((n,v)=>n+(Array.isArray(v)?v.length:0),0)*XP_PER_ACTIVITY
const allActivities=done=>new Set(Object.values(done||{}).flat())
/* Günlük konuşma hedefi: herhangi bir kafe senaryosu (chat, chat1..chat5) yeterli. */
function activityDone(list,r){list=list||[];return r==='chat'?list.some(x=>/^chat[1-5]?$/.test(x)):list.includes(r)}
function weekStartKey(d){d=new Date(d instanceof Date?d.getTime():d);d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return dateKey(d)}
function weekDays(done,d){const start=weekStartKey(d),end=dateKey(d);return Object.keys(done||{}).filter(x=>x>=start&&x<=end&&(done[x]||[]).length)}
function dailyCount(done,daily,day){return daily.filter(r=>activityDone((done||{})[day],r)).length}
function mergeDone(a,b){
 const out={...(a||{})}
 for(const [d,ids] of Object.entries(b||{}))if(Array.isArray(ids))out[d]=[...new Set([...(out[d]||[]),...ids.filter(x=>typeof x==='string')])]
 return out
}

/* Kelime araması: çevre boşlukları atılır; Türkçe (İ/ı) ve İngilizce (I/i) büyük harf farkı denenir. */
function searchForms(q){
 q=String(q??'').trim()
 const strip=s=>s.replace(/\u0307/g,'')
 return [...new Set([strip(q.toLowerCase()),strip(q.toLocaleLowerCase('tr')),strip(q.toLocaleLowerCase('tr')).replace(/ı/g,'i')])]
}
function wordMatches([en,tr],q){
 const forms=searchForms(q);if(!forms[0])return true
 const e=en.toLowerCase(),t=tr.toLocaleLowerCase('tr')
 return forms.some(f=>e.includes(f)||t.includes(f))
}
/* Akıllı tekrar sırası: önce hatalılar, sonra kaydedilenler, sonra genel liste. */
function reviewPick(miss,words,idx,total){
 if(miss&&miss.length)return miss[0]
 if(words&&words.length)return words[idx%words.length]
 return idx%total
}

/* Rehberli sohbet: beklenen kelime grubundan biri geçmeli. */
const hasEnglish=t=>/[a-z]/i.test(t)||/^\d/.test(String(t).trim())
function chatAccepts(pattern,text){const t=String(text??'').trim();return t.length>0&&hasEnglish(t)&&pattern.test(t.toLowerCase())}

/* Konuşma tanıma: hedef cümlenin kelimelerini sırayla karşılaştırır (en uzun ortak alt dizi). */
function compareWords(expected,raw){
 const a=normalizeText(expected).split(' ').filter(Boolean),b=normalizeText(raw).split(' ').filter(Boolean)
 const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0))
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1])
 let i=a.length,j=b.length;const missing=[],extra=[]
 while(i||j){
  if(i&&j&&a[i-1]===b[j-1]){i--;j--}
  else if(i&&(!j||d[i-1][j]>=d[i][j-1]))missing.unshift(a[--i])
  else extra.unshift(b[--j])
 }
 return {matched:a.length-missing.length,total:a.length,missing,extra,exact:missing.length===0&&extra.length===0}
}

/* Yazma: sınırlı yerel kurallar. Uyarı olmaması metnin doğru olduğu anlamına gelmez. */
const WRITING_RULES=[
 [/\bi\b/,'İngilizcede “I” zamirini büyük yaz.'],
 [/\b(i is|i are|he are|she are|they is|we is|you is)\b/i,'Özneyle fiili eşleştir. “I am”, “she is”, “they are” biçimlerini kontrol et.'],
 [/\b(she|he|it) (go|like|want|have|do|play|work)\b/i,'Üçüncü tekil şahıs için “goes”, “likes” veya “has” gibi çekimleri kontrol et.'],
 [/\b(did|didn.t) (went|saw|had|visited|played)\b/i,'Did sonrasında fiilin yalın hâli gelir. Örneğin “did go”.'],
 [/\b(would|can|will|could) (to |goes|likes|visited|went|going|travelling|visiting)\b/i,'Yardımcı fiilden sonra yalın fiil kullan. Örneğin “would go”.'],
 [/\b(a (apple|egg|island|orange|umbrella)|an (hotel|trip|beach|city))\b/i,'A ve an seçimini sonraki kelimenin ilk sesine göre kontrol et.'],
 [/(^|[.!?]\s+)\s*[a-z]/,'Cümlelere büyük harfle başla.'],
 [/[^.!?]$/,'Son cümlenin noktalamasını kontrol et.']
]
function writingIssues(t){t=String(t??'').trim();return t?WRITING_RULES.filter(([r])=>r.test(t)).map(r=>r[1]):[]}
function sentenceCount(t){return (String(t??'').match(/[^.!?]+[.!?]+/g)||[]).filter(v=>(v.match(/[a-z]+/gi)||[]).length>=2).length}

/* Ses ritmi ölçümü: 25 ms kutular, en az 0,30 sn (12 kutu) düşük ses aralığı duraklama sayılır. */
function energy(samples,rate){
 const width=Math.max(1,Math.round(rate*.025)),bins=[]
 for(let i=0;i<samples.length;i+=width){
  let sum=0;const end=Math.min(samples.length,i+width)
  for(let j=i;j<end;j++)sum+=samples[j]*samples[j]
  bins.push(Math.round(10000*Math.sqrt(sum/(end-i))))
 }
 return bins
}
function rhythm(bins){
 if(!bins||!bins.length)return null
 const peak=Math.max(...bins),floor=Math.max(12,peak*.055)
 const active=bins.map((n,i)=>n>=floor&&(bins[i-1]>=floor||bins[i+1]>=floor))
 const left=active.indexOf(true),right=active.lastIndexOf(true)
 if(left<0||right-left<8||active.filter(Boolean).length<7)return null
 const values=bins.slice(left,right+1)
 let gap=0,pauses=0
 for(const flag of active.slice(left,right+1)){if(!flag)gap++;else{if(gap>=12)pauses++;gap=0}}
 return {values,pauses,duration:values.length*.025,peak}
}

function rewardsFor(xp){return REWARD_STEPS.map(([t,n])=>({title:t,need:n,earned:xp>=n}))}

/* Eşitleme: yalnızca bilinen etkinlik kimlikleri ve geçerli tarihler. */
function cleanHistory(done,now){
 const out={}
 for(const [date,items] of Object.entries(done||{})){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Array.isArray(items))continue
  const t=Date.parse(date+'T00:00:00Z')
  if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||t>now+DAY||t<Date.UTC(2020,0,1))continue
  const list=[...new Set(items.filter(x=>typeof x==='string'&&ACTIVITY.test(x)))]
  if(list.length)out[date]=list.slice(0,100)
 }
 return out
}

/* Mini oyunlar: kelime yağmuru, cümle kurma, hafıza kartları. Rastgelelik dışarıdan verilir ki test edilebilsin. */
const GAME_PASS={rain:7,build:4,memory:6}
const GAME_ROUNDS={rain:10,build:5,memory:6}
function pickDistinct(n,total,rand,avoid=[]){
 const pool=shuffled(total,rand).filter(i=>!avoid.includes(i))
 return pool.slice(0,n)
}
/* Yağmur turu: hedef kelime ve üç seçenek (hedef dahil). Hedefler tur boyunca tekrar etmez. */
function rainRounds(total,rand,rounds=GAME_ROUNDS.rain){
 return pickDistinct(rounds,total,rand).map(target=>{
  const opts=[target,...pickDistinct(2,total,rand,[target])]
  const order=shuffled(3,rand).map(i=>opts[i])
  return {target,options:order,answer:order.indexOf(target)}
 })
}
/* Cümle kurma: kelimeler karıştırılır; birden fazla kelime varsa karışık hâl asıl sırayla aynı olmaz. */
function buildTiles(sentence,rand){
 const words=String(sentence).trim().split(/\s+/).filter(Boolean)
 if(words.length<2)return words
 for(let k=0;k<12;k++){const order=shuffled(words.length,rand).map(i=>words[i]);if(order.join(' ')!==words.join(' '))return order}
 return [...words.slice(1),words[0]]
}
function buildCorrect(picked,sentence){return normalizeText(picked.join(' '))===normalizeText(sentence)&&normalizeText(sentence).length>0}
/* Baştan kaç kelimenin doğru sırada olduğu (ipucu için). */
function buildPrefix(picked,sentence){
 const a=picked.map(normalizeText),b=String(sentence).trim().split(/\s+/).map(normalizeText)
 let n=0;while(n<a.length&&n<b.length&&a[n]===b[n])n++
 return n
}
/* Hafıza destesi: her kelime için İngilizce (side 0) ve Türkçe (side 1) kart. */
function memoryDeck(words,rand){
 const cards=words.flatMap(w=>[{w,side:0},{w,side:1}])
 return shuffled(cards.length,rand).map(i=>cards[i])
}
const memoryPair=(a,b)=>!!a&&!!b&&a.w===b.w&&a.side!==b.side
const gamePassed=(kind,score)=>score>=(GAME_PASS[kind]??Infinity)

/* Günlük meydan okuma: aynı gün ve seviye için herkes aynı 5 soruyu görür (tarih + seviyeden türetilen tohum). */
function seeded(text){
 let a=2166136261>>>0
 for(const ch of String(text))a=Math.imul(a^ch.charCodeAt(0),16777619)>>>0
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
function mixOptions(list,answer,rand){const order=shuffled(list.length,rand);return {options:order.map(i=>list[i]),answer:order.indexOf(answer)}}
function challengeSet(day,level,{vocab,lessons,bank}){
 const li=Math.max(0,LEVELS.indexOf(level)),lv=LEVELS[li],rand=seeded(day+'|'+lv)
 const own=sequence.filter(k=>levelOfLesson(k)===lv)
 const units=[2*li,2*li+1,12+li].filter(u=>bank[4*u])
 const [w1,w2]=pickDistinct(2,vocab.length,rand)
 const others=w=>pickDistinct(2,vocab.length,rand,[w])
 const [o1,o2]=[others(w1),others(w2)]
 const [k1,k2]=pickDistinct(2,own.length,rand).map(i=>own[i])
 const u=units[Math.floor(rand()*units.length)],b=4*u+Math.floor(rand()*4),q=bank[b]
 const lr=lessons[k1],lb=lessons[k2]
 return [
  {kind:'word',word:w1,q:vocab[w1][0],lang:'en',...mixOptions([vocab[w1][1],...o1.map(w=>vocab[w][1])],0,rand),optLang:'tr',explain:vocab[w1].join(' = ')},
  {kind:'meaning',word:w2,q:vocab[w2][1],lang:'tr',...mixOptions([vocab[w2][0],...o2.map(w=>vocab[w][0])],0,rand),optLang:'en',explain:vocab[w2].join(' = ')},
  {kind:'read',lesson:k1,text:lr[1],q:lr[2],lang:'en',...mixOptions([lr[3],lr[4],lr[5]],0,rand),optLang:'en',explain:'Metinde bu bilgi açıkça geçiyor.'},
  {kind:'blank',lesson:k2,q:lb[6],lang:'en',...mixOptions([lb[7],lb[8],lb[9]],0,rand),optLang:'en',explain:lb[10]},
  {kind:'exam',unit:u,q:q[0],lang:'en',...mixOptions([q[1],q[2],q[3]],0,rand),optLang:'en',explain:q[4]}
 ]
}

/* Seri: meydan okumanın tamamlandığı art arda günler. Tek bir atlanan gün, son 7 gün içinde başka gün affedilmediyse seriyi bozmaz
   (affedilen gün sayıya eklenmez). Arka arkaya iki gün atlanırsa seri biter. Değerler yalnızca kayıtlı geçmişten hesaplanır. */
function shiftDay(key,n){const [y,m,d]=String(key).split('-').map(Number);return dateKey(new Date(y,m-1,d+n,12))}
function streakEnding(days,end){
 let count=0,i=0,lastBridge=null,cur=end
 const bridges=[]
 while(i<4000){
  if(days.has(cur))count++
  else if(count>0&&days.has(shiftDay(cur,-1))&&(lastBridge===null||i-lastBridge>=7)){lastBridge=i;bridges.push(cur)}
  else break
  cur=shiftDay(cur,-1);i++
 }
 return {count,bridges}
}
const challengeDays=done=>new Set(Object.keys(done||{}).filter(d=>Array.isArray(done[d])&&done[d].includes('challenge')))
function streakInfo(done,today){
 const days=challengeDays(done),todayDone=days.has(today)
 const live=streakEnding(new Set([...days,today]),today)
 const current=live.count-(todayDone?0:1)
 let best=current
 for(const d of days)if(d<=today)best=Math.max(best,streakEnding(days,d).count)
 const week=Array.from({length:7},(_,j)=>{const d=shiftDay(today,j-6);return {day:d,done:days.has(d),bridged:live.bridges.includes(d)}})
 return {current,best,todayDone,atRisk:!todayDone&&current>0,bridges:live.bridges,week,total:days.size}
}

/* Rozetler: hepsi kayıtlı geçmişten hesaplanır; ayrı bir "kazanıldı" bayrağı saklanmaz. */
function badgesFor(st,today){
 const done=st&&st.done||{},acts=allActivities(done)
 const daysWith=id=>Object.values(done).filter(l=>Array.isArray(l)&&l.includes(id)).length
 const lessonsIn=l=>sequence.filter(k=>levelOfLesson(k)===l&&acts.has('lesson'+k)).length
 const scores=Object.values(st&&st.challenges||{})
 const exams=Object.values(st&&st.exams||{}).filter(examPassed).length
 const sk=streakInfo(done,today)
 const studyDays=Object.values(done).filter(l=>Array.isArray(l)&&l.length).length
 const has=list=>list.filter(x=>acts.has(x)).length
 const defs=[
  ['first','İlk meydan okuma','Günlük meydan okumayı ilk kez bitir.','o3',sk.total,1],
  ['streak3','Üç günlük seri','Meydan okumayı 3 gün üst üste tamamla.','o8',sk.best,3],
  ['streak7','Bir hafta durmadan','7 günlük seriye ulaş.','o23',sk.best,7],
  ['streak30','Ayın yıldızı','30 günlük seriye ulaş.','o4',sk.best,30],
  ['perfect','Kusursuz gün','Meydan okumada 5 sorunun hepsini doğru yanıtla.','o0',scores.filter(x=>x===5).length,1],
  ['games','Oyun ustası','Üç mini oyunun her birinden XP kazan.','o7',has(['rain','build','memory']),3],
  ['memory','Hafıza şampiyonu','Hafıza kartlarını 3 farklı günde bitir.','o9',daysWith('memory'),3],
  ['words','Kelime koleksiyoncusu','Kelime defterine 10 kelime kaydet.','o1',(st&&st.words||[]).length,10],
  ['cafe','Kafe müdavimi','Kiki’nin 6 kafe senaryosunun hepsini tamamla.','o16',has(['chat','chat1','chat2','chat3','chat4','chat5']),6],
  ['passport','Dünya gezgini','Pasaportuna 5 ülke damgasını topla.','o21',has(['land0','land1','land2','land3','land4']),5],
  ['quest','Altın anahtar','Macera yolunun beş durağını bitir.','o20',has(['forest','temple','city','cave','final']),5],
  ['a1','A1 tamamlandı','A1 seviyesinin 12 dersini bitir.','o5',lessonsIn('A1'),12],
  ['c2','C2 zirvesi','C2 seviyesinin 12 dersini bitir.','o24',lessonsIn('C2'),12],
  ['exam','Ünite avcısı','6 ünite sınavını geç.','o12',exams,6],
  ['writer','Kalem ustası','Yazma atölyesini 5 farklı günde tamamla.','o6',daysWith('write'),5],
  ['voice','Ses sanatçısı','Dinle ve tekrarla çalışmasını 5 farklı günde yap.','o10',daysWith('speak'),5],
  ['loyal','Sadık gezgin','30 farklı günde çalış.','o11',studyDays,30]
 ]
 return defs.map(([id,title,desc,img,have,need])=>({id,title,desc,img,have:Math.min(have,need),need,earned:have>=need}))
}

/* ---------- DialoLife · Kiki ile paket sipariş ----------
   Aynı kurallar sunucuda api/life_lib.php içinde tekrar çalışır (tests/order_cases.json iki tarafta da denenir).
   Sipariş üç alandan oluşur: ürün (item), içecek (drink: ürün adı ya da "none"), servis (service: "togo" | "here"). */
const ORDER_MENU={
 items:[['cheese sandwich','Peynirli sandviç'],['tuna sandwich','Ton balıklı sandviç'],['muffin','Muffin'],['croissant','Kruvasan']],
 drinks:[['orange juice','Portakal suyu'],['water','Su'],['tea','Çay'],['coffee','Kahve']]
}
const ORDER_WORDS={
 togo:['to go','take away','takeaway','take out','takeout'],
 here:['for here','eat here','eat in','have it here','stay here','in here'],
 none:['no thanks','no thank you','nothing','no drink','nothing to drink','thats all','that is all','nothing else','im fine','i am fine','im good','i am good'],
 repeat:['repeat','pardon','say that again','come again','one more time','sorry what','what did you say'],
 unsure:['dont know','do not know','not sure','recommend','what do you have','whats good','what is good','the menu','any ideas']
}
function orderNorm(t){
 return ' '+String(t||'').toLowerCase().replace(/[’‘`]/g,"'").replace(/'/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' '
}
const orderHas=(t,w)=>t.includes(' '+w+' ')
const orderNeg=(t,w)=>['no','without','not','dont want','do not want','no more'].some(p=>orderHas(t,p+' '+w))
function orderFind(t,list){for(const [w] of list)if(orderHas(t,w)&&!orderNeg(t,w))return w;return null}
function orderAsk(slots){return !slots.item?'item':!slots.drink?'drink':!slots.service?'service':'done'}
/* Bir öğrenci cümlesini işler. Bilinen alanlar korunur; yeni söylenen alan kararı değiştirir. */
function orderParse(text,prev){
 const t=orderNorm(text),slots={...prev},ask=orderAsk(prev)
 let found=0
 const item=orderFind(t,ORDER_MENU.items)
 if(item){slots.item=item;found++}
 const drink=orderFind(t,ORDER_MENU.drinks)
 if(drink){slots.drink=drink;found++}
 const togo=ORDER_WORDS.togo.some(w=>orderHas(t,w)&&!orderNeg(t,w)),here=ORDER_WORDS.here.some(w=>orderHas(t,w))||(ask==='service'&&!togo&&orderHas(t,'here'))
 if(togo){slots.service='togo';found++}else if(here){slots.service='here';found++}
 if(!drink&&(ask==='drink'||(found&&!slots.drink))&&(ORDER_WORDS.none.some(w=>orderHas(t,w))||t===' no '||(ask==='drink'&&t.startsWith(' no ')))){slots.drink='none';found++}
 const noneSaid=ORDER_WORDS.none.some(w=>orderHas(t,w))||t===' no '||t.startsWith(' no ')
 if(!found&&ask==='item'&&slots.drink&&slots.drink!=='none'&&noneSaid){slots.item='none';found++}
 if(found)return {kind:'info',slots}
 if(ORDER_WORDS.repeat.some(w=>orderHas(t,w)))return {kind:'repeat',slots}
 if(ask==='item'&&orderHas(t,'sandwich'))return {kind:'clarify',slots}
 if(ask==='item'&&ORDER_WORDS.unsure.some(w=>orderHas(t,w)))return {kind:'unsure',slots}
 return {kind:'unknown',slots}
}
/* Tüm turları baştan oynatır. "repeat" turu sırayı tüketmez. En fazla 12 tur. */
function orderReplay(turns){
 let slots={}
 const kinds=[]
 for(const t of (Array.isArray(turns)?turns:[]).slice(0,12)){const r=orderParse(t,slots);slots=r.slots;kinds.push(r.kind)}
 const ask=orderAsk(slots)
 return {slots,kinds,ask,complete:ask==='done'&&slots.service==='togo'}
}

const rules={ORDER_MENU,ORDER_WORDS,orderNorm,orderAsk,orderParse,orderReplay,seeded,challengeSet,shiftDay,streakEnding,streakInfo,badgesFor,GAME_PASS,GAME_ROUNDS,pickDistinct,rainRounds,buildTiles,buildCorrect,buildPrefix,memoryDeck,memoryPair,gamePassed,MIN,DAY,LESSON_STEPS,VOICE_STEPS,XP_PER_ACTIVITY,LEVELS,REWARD_STEPS,ACTIVITY,sequence,levelOfLesson,unitOfLesson,dateKey,timeSlot,effectiveSlot,normalizeText,firstSentence,dictationMatches,nextLessonReview,nextVoiceReview,dueEntries,nextEntry,placementResult,examRecord,examPassed,shuffled,award,xpOf,allActivities,activityDone,weekStartKey,weekDays,dailyCount,mergeDone,searchForms,wordMatches,reviewPick,hasEnglish,chatAccepts,compareWords,writingIssues,sentenceCount,energy,rhythm,rewardsFor,cleanHistory}
root.DW=root.DW||{}
root.DW.rules=rules
if(typeof module!=='undefined'&&module.exports)module.exports=rules
})(typeof window!=='undefined'?window:globalThis)
