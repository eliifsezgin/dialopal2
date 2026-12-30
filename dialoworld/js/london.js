/* DialoLife pilotu · Londra’ya ilk yolculuğum (içerik sürümü 1).
   İşaretler arasındaki blok saf JSON'dur: sunucu (api/life_lib.php) aynı dosyayı okuyup cevapları kendisi değerlendirir.
   Uçuş, bilet, otel ve kişiler kurmacadır. Saatler oyun içi bilgidir; gerçek zaman sınırı yoktur. */
(function(root){
const data=/*LONDON-JSON*/{
 "id": "london",
 "version": 1,
 "story": {"flight": "DW204", "city": "London", "printedGate": "A3", "newGate": "B7", "boarding": "14:00", "departure": "14:30", "suitcase": "blue", "guest": "Green", "nights": 2},
 "required": ["s1.pack", "s2.boarding", "s2.gate", "s3.order", "s4.what", "s4.gate", "s5.pass", "s5.colour", "s6.res", "s6.nights"],
 "scenes": [
  {"n": 1, "title": "Lumi ile valiz", "char": 2, "steps": ["s1.pack"]},
  {"n": 2, "title": "Lexi ile bilet okuma", "char": 1, "steps": ["s2.boarding", "s2.gate"]},
  {"n": 3, "title": "Kiki ile paket sipariş", "char": 3, "steps": ["s3.order"]},
  {"n": 4, "title": "Nino ile kapı değişikliği", "char": 0, "steps": ["s4.what", "s4.gate"]},
  {"n": 5, "title": "Yuki ile kapıya giden yol", "char": 4, "steps": ["s5.pass", "s5.colour"]},
  {"n": 6, "title": "Otel ve değerlendirme", "char": 2, "steps": ["s6.res", "s6.nights"]}
 ],
 "steps": {
  "s1.pack": {"type": "multi", "skill": "listening",
   "prompt": "Pack your passport, a jacket and your headphones. Leave the umbrella at home.",
   "items": [["passport", "Pasaport"], ["jacket", "Ceket"], ["headphones", "Kulaklık"], ["umbrella", "Şemsiye"], ["book", "Kitap"]],
   "required": ["passport", "jacket", "headphones"], "forbidden": ["umbrella"]},
  "s2.boarding": {"type": "text", "skill": "reading", "prompt": "What time does boarding start?",
   "accepted": ["14:00", "14 00", "1400", "2 pm", "2pm", "2:00 pm", "two pm", "2 o clock", "two o clock"],
   "wrong": {"14:30": "departure", "1430": "departure", "2:30": "departure", "two thirty": "departure", "half past two": "departure"}},
  "s2.gate": {"type": "text", "skill": "reading", "prompt": "Which gate is printed on your ticket?",
   "accepted": ["a3", "a 3", "a three"], "wrong": {"b7": "notYet", "b 7": "notYet"}},
  "s3.order": {"type": "kiki", "skill": "speaking", "prompt": "What can I get you?"},
  "s4.what": {"type": "choice", "skill": "listening", "prompt": "Ne değişti?", "options": ["Kapı", "Kalkış saati", "Uçuş numarası"], "correct": 0},
  "s4.gate": {"type": "text", "skill": "listening", "prompt": "Which gate should you go to now?",
   "accepted": ["b7", "b 7", "b seven", "bee seven"], "wrong": {"a3": "oldGate", "a 3": "oldGate", "a three": "oldGate"},
   "byLevel": {
    "A1": {"type": "choice", "prompt": "Listen: which sign shows your gate?", "options": ["Gate A3", "Gate B7"], "correct": 1, "wrongKeys": ["oldGate"]},
    "B1": {"type": "keywords", "prompt": "Another passenger asks you about flight DW204. Tell them what changed.", "groups": [["dw204", "dw 204", "flight", "our flight", "your flight"], ["b7", "b 7", "b seven"]]},
    "B2": {"type": "keywords", "prompt": "Your ticket says A3 but the screen says B7. Explain the problem to the staff and ask them to confirm.", "groups": [["a3", "a 3", "ticket"], ["b7", "b 7", "screen"], ["confirm", "check", "sure", "correct", "right"]]},
    "C1": {"type": "keywords", "prompt": "Boarding is delayed and you have a connecting flight in London. Ask for a solution.", "groups": [["connect", "connecting", "connection"], ["delay", "delayed", "late", "miss"], ["could", "would", "alternative", "another", "rebook", "option"]]},
    "C2": {"type": "keywords", "prompt": "Rephrase the announcement for an anxious older passenger. Separate what is certain from what is not.", "groups": [["b7", "b 7", "b seven"], ["may", "might", "probably", "not sure", "not yet", "likely"], ["dont worry", "do not worry", "plenty of time", "no rush", "take your time", "help you"]]}
   }},
  "s5.pass": {"type": "choice", "skill": "speaking", "prompt": "May I see your boarding pass?", "options": ["Here you are.", "No, thank you.", "I’m fine, thanks."], "correct": 0},
  "s5.colour": {"type": "text", "skill": "speaking", "prompt": "What colour is your suitcase?",
   "accepted": ["blue"], "wrong": {"red": "colour", "black": "colour", "green": "colour", "yellow": "colour", "white": "colour", "grey": "colour", "gray": "colour", "brown": "colour", "pink": "colour", "purple": "colour", "orange": "colour"}},
  "s5h.ask": {"type": "keywords", "skill": "speaking", "prompt": "Ask the help desk for help with your flight.",
   "groups": [["help", "looking for", "where", "which gate"], ["dw204", "dw 204", "flight", "gate"]]},
  "s5h.route": {"type": "order", "skill": "listening", "prompt": "Go straight and turn left after the café. Gate B7 is on your right.",
   "items": ["Go straight.", "Turn left after the café.", "Gate B7 is on your right."]},
  "s5l.lost": {"type": "keywords", "skill": "speaking", "prompt": "Tell the staff that you lost your ticket and ask for help.",
   "groups": [["lost", "cant find", "cannot find", "dont have", "do not have"], ["ticket", "boarding pass", "card"]]},
  "s5l.code": {"type": "text", "skill": "reading", "prompt": "What is your flight number?", "accepted": ["dw204", "dw 204"]},
  "s6.res": {"type": "keywords", "skill": "speaking", "prompt": "Good evening. Do you have a reservation?", "groups": [["yes", "i do", "i have", "we have"], ["green"]]},
  "s6.nights": {"type": "text", "skill": "speaking", "prompt": "How many nights are you staying?",
   "accepted": ["two", "2"], "wrong": {"one": "number", "1": "number", "three": "number", "3": "number", "four": "number", "4": "number", "five": "number", "5": "number", "a week": "number"}},
  "next.platform": {"type": "text", "skill": "listening", "prompt": "Which platform does the Oxford train leave from now?",
   "transcript": "The train to Oxford now leaves from platform six instead of platform four.",
   "accepted": ["6", "six"], "wrong": {"4": "oldPlatform", "four": "oldPlatform"}}
 }
}/*LONDON-JSON*/
/* Yerel değerlendirme: api/london_lib.php ile aynı kurallar. Hesaba bağlı sürümde karar sunucudadır;
   bu kopya yalnızca bağımsız (hesapsız) sürümde ve eşlik testlerinde kullanılır. */
const norm=t=>String(t).toLowerCase().replace(/(\d)\.(\d)/g,'$1:$2').replace(/[’'.]/g,'').replace(/[^a-z0-9: ]+/g,' ').replace(/(?<!\d):|:(?!\d)/g,' ').replace(/\s+/g,' ').trim()
const has=(n,p)=>(' '+n+' ').includes(' '+norm(p)+' ')
function step(id,level){
 const st=data.steps[id];if(!st)return null
 const out={...st,...((st.byLevel||{})[level]||{})};delete out.byLevel;return out
}
function check(st,a){
 switch(st.type){
  case 'multi':{
   if(!Array.isArray(a)||a.length>10)return {ok:false,why:'invalid'}
   const x=[...new Set(a.filter(v=>typeof v==='string'))]
   if(x.some(v=>st.forbidden.includes(v)))return {ok:false,why:'leave'}
   const miss=st.required.filter(v=>!x.includes(v)),extra=x.filter(v=>!st.required.includes(v))
   return miss.length||extra.length?{ok:false,why:miss.length?'missing':'extra'}:{ok:true,why:null}}
  case 'choice':
   if(!Number.isInteger(a))return {ok:false,why:'invalid'}
   return a===st.correct?{ok:true,why:null}:{ok:false,why:(st.wrongKeys||[])[0]||'choice'}
  case 'order':
   if(!Array.isArray(a)||a.length!==st.items.length)return {ok:false,why:'invalid'}
   {const ok=a.every((v,i)=>v===i);return {ok,why:ok?null:'order'}}
  case 'kiki':
   if(!Array.isArray(a)||!a.length||a.length>12||a.some(t=>typeof t!=='string'||t.length>200))return {ok:false,why:'invalid'}
   return root.DW.rules&&root.DW.rules.orderReplay(a).complete?{ok:true,why:null}:{ok:false,why:'order'}
  case 'text':case 'keywords':{
   if(typeof a!=='string'||a.length>300)return {ok:false,why:'invalid'}
   const n=norm(a);if(!n)return {ok:false,why:'empty'}
   if(st.type==='keywords'){for(let i=0;i<st.groups.length;i++)if(!st.groups[i].some(p=>has(n,p)))return {ok:false,why:'group'+i};return {ok:true,why:null}}
   if(st.accepted.some(p=>has(n,p)))return {ok:true,why:null}
   for(const [p,why] of Object.entries(st.wrong||{}))if(has(n,p))return {ok:false,why}
   return {ok:false,why:'unknown'}}
 }
 return {ok:false,why:'invalid'}
}
function required(d){
 const req=data.required.slice(),at=req.indexOf('s5.pass'),extra=[]
 if(d.path==='help')extra.push('s5h.ask','s5h.route')
 if(d.lost)extra.push('s5l.lost','s5l.code')
 req.splice(at,0,...extra);return req
}
function sceneOf(d){
 const map={};data.scenes.forEach(sc=>sc.steps.forEach(x=>map[x]=sc.n))
 for(const x of required(d))if(!(d.answers[x]&&d.answers[x].ok))return map[x]||5
 return 7
}
const addDay=(k,n)=>{const t=new Date(k+'T12:00:00');t.setDate(t.getDate()+n);return t.toISOString().slice(0,10)}
function pub(d,rev,status,today){
 return {rev,status,scene:sceneOf(d),path:d.path,lost:!!d.lost,level:d.level,answers:d.answers,required:required(d),doneOn:d.doneOn||null,reviewOn:d.reviewOn||null,
  reviewDue:!!d.reviewOn&&!(d.review&&d.review.ok)&&d.reviewOn<=today,review:d.review||null,trips:d.trips|0}
}
/* Sunucu işlemlerinin yerel karşılığı. d: saklı veri (null olabilir). Dönüş: [durum, yanıt, yeni veri, yeni durum]. */
function engine(box,action,body,today,profileLevel){
 let d=box.d||{answers:{},path:'gate',lost:false,level:null,trips:0},status=box.status||'none',rev=box.rev|0
 const keep=(st)=>{rev++;status=st;box.d=d;box.rev=rev;box.status=status}
 const P=()=>pub(d,rev,status,today)
 if(action==='london_get')return [200,P()]
 if(action==='london_start'){
  if(status==='open'&&Object.keys(d.answers).length)return [200,P()]
  const lv=body.level||profileLevel
  d={answers:{},path:'gate',lost:false,level:['A1','A2','B1','B2','C1','C2'].includes(lv)?lv:'A2',trips:d.trips|0,lastDone:d.doneOn||d.lastDone||null}
  keep('open');return [200,P()]
 }
 if(['london_step','london_hint','london_lost'].includes(action)){
  const id=body.step
  if(status!=='open')return [422,{message:'Önce yolculuğu başlat.'}]
  if(action==='london_lost'){if(sceneOf(d)!==5)return [422,{message:'Bu seçenek havalimanı sahnesinde açılır.'}];d.lost=true;keep('open');return [200,P()]}
  if(typeof id!=='string'||!required(d).includes(id))return [400,{message:'Bu adım bu yolculukta yok.'}]
  if(d.answers[id]&&d.answers[id].ok)return [200,{ok:true,already:true,...P()}]
  const a=d.answers[id]||{ok:false,tries:0,hint:0}
  if(action==='london_hint'){a.hint=(a.hint|0)+1;d.answers[id]=a;keep('open');return [200,P()]}
  const r=check(step(id,d.level),body.answer)
  if(r.why==='invalid')return [400,{message:'Yanıt biçimi geçersiz.'}]
  a.tries=(a.tries|0)+1;a.ok=r.ok;if(!r.ok)a.last=r.why
  if(id==='s4.gate'&&r.why==='oldGate'&&a.tries===1){d.path='help';d.firstGate=true}
  d.answers[id]=a;keep('open')
  return [200,{ok:r.ok,why:r.why,tries:a.tries,...P()}]
 }
 if(action==='london_finish'){
  if(status==='done')return [200,{already:true,xp:0,rewards:[],...P()}]
  if(status!=='open'||sceneOf(d)!==7)return [422,{message:'Yolculuğun tüm sahneleri henüz tamamlanmadı.',scene:sceneOf(d)}]
  d.doneOn=today;d.reviewOn=addDay(today,1);d.trips=(d.trips|0)+1;delete d.review
  keep('done');return [200,{already:false,xp:0,rewards:[],...P()}]
 }
 if(action==='london_review'){
  if(!d.reviewOn||d.reviewOn>today)return [422,{message:'Tekrar kartı yolculuktan sonraki gün açılır.',reviewOn:d.reviewOn||null}]
  if(d.review&&d.review.ok)return [200,{ok:true,already:true,...P()}]
  const r=check(step('next.platform','A2'),body.answer)
  if(r.why==='invalid')return [400,{message:'Yanıt biçimi geçersiz.'}]
  const rv=d.review||{tries:0}
  d.review={ok:r.ok,tries:(rv.tries|0)+1,on:today,hint:(rv.hint|0)+(body.transcript?1:0)};keep(status)
  return [200,{ok:r.ok,why:r.why,rewards:[],...P()}]
 }
 return [400,{message:'Bilinmeyen işlem.'}]
}
data.rules={norm,check,step,required,sceneOf,engine}
root.DW=root.DW||{}
root.DW.london=data
if(typeof module!=='undefined'&&module.exports)module.exports=data
})(typeof window!=='undefined'?window:globalThis)
