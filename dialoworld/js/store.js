/* DialoWorld yerel kayıt katmanı.
   Anahtarlar (v12 ile aynı):
     dialoworld.v1                 bağımsız kullanım (kimliksiz cihaz profili)
     dialoworld.v1.<hesapKodu>     bağımsız sunucu hesabı (#club ile açılan)
     dialoworld.v1.member.<kod>    DialoPal ortak oturumu (sunucunun verdiği üye kodu)
   Bu üç kapsam birbirine karıştırılmaz. Sürüm taşımasından önce ham kayıt ".yedek.v12" anahtarına kopyalanır.
   Bozuk kayıt silinmez; ".bozuk.<zaman>" anahtarına taşınır ve kullanıcıya bildirilir. */
(function(root){
'use strict'
const VERSION=13
const params=new URLSearchParams(root.location?root.location.search:'')
const testMode=params.get('test')==='1'
const prefix=testMode?'dialoworld-test':'dialoworld'
const baseDB=prefix+'.v1'
const keyName=k=>testMode?'dwtest.'+k:k

let mem={}
let storage=null
try{storage=root.localStorage;const probe='__dw_probe';storage.setItem(probe,'1');storage.removeItem(probe)}catch{storage=null}
const ls={
 get:k=>storage?storage.getItem(k):(k in mem?mem[k]:null),
 put(k,v){if(storage)storage.setItem(k,v);else mem[k]=String(v)},
 del(k){if(storage)storage.removeItem(k);else delete mem[k]},
 keys(){return storage?Object.keys(storage):Object.keys(mem)}
}

function defaults(memberId){
 return {v:VERSION,name:memberId?'Gezgin':'Elif',time:0,done:{},words:[],miss:[],friends:[],motion:true,notes:[]}
}
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v)
const intList=(v,max)=>Array.isArray(v)?[...new Set(v.filter(n=>Number.isInteger(n)&&n>=0&&n<max))]:[]

/* Alanları tek tek doğrular; geçersiz alan varsayılana döner, geri kalan ilerleme korunur. */
function sanitize(raw,memberId){
 const d=defaults(memberId),s={...d,...(isObj(raw)?raw:{})},fixed=[]
 const fix=(k,v)=>{fixed.push(k);s[k]=v}
 if(!isObj(s.done))fix('done',{})
 else for(const [day,list] of Object.entries(s.done)){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Array.isArray(list)){fixed.push('done.'+day);delete s.done[day]}else s.done[day]=list.filter(x=>typeof x==='string')}
 if(!Array.isArray(s.words))fix('words',[]);else s.words=intList(s.words,48)
 if(!Array.isArray(s.miss))fix('miss',[]);else s.miss=intList(s.miss,48)
 if(!Array.isArray(s.friends))fix('friends',[]);else s.friends=s.friends.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isFinite(+x[1]))
 if(!Array.isArray(s.notes))fix('notes',[]);else s.notes=s.notes.filter(x=>Array.isArray(x)).slice(0,200)
 if(typeof s.name!=='string'||!s.name.trim())fix('name',d.name);else s.name=s.name.slice(0,24)
 if(![0,1,2,3].includes(+s.time))fix('time',0);else s.time=+s.time
 if(typeof s.motion!=='boolean')fix('motion',true)
 for(const k of ['plan','voiceReview','exams'])if(k in s&&!isObj(s[k]))fix(k,{})
 if('practised' in s)s.practised=intList(s.practised,13)
 for(const [k,max] of [['avatar',5],['actor',5],['theme',6]])if(k in s&&!(Number.isInteger(s[k])&&s[k]>=0&&s[k]<max))delete s[k]
 if('decor' in s&&![4,5,12,16,24].includes(s.decor))delete s.decor
 if('challenges' in s){if(!isObj(s.challenges))fix('challenges',{});else s.challenges=Object.fromEntries(Object.entries(s.challenges).filter(([d,v])=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isInteger(v)&&v>=0&&v<=5).slice(-400))}
 if('badgesSeen' in s)s.badgesSeen=Array.isArray(s.badgesSeen)?[...new Set(s.badgesSeen.filter(x=>typeof x==='string'))].slice(0,100):[]
 if('order' in s){const o=s.order;if(!isObj(o)||!Array.isArray(o.turns))delete s.order;else s.order={turns:o.turns.filter(t=>typeof t==='string').map(t=>t.slice(0,200)).slice(0,12),hints:Number.isInteger(o.hints)&&o.hints>=0?o.hints:0,ready:Number.isInteger(o.ready)&&o.ready>=0?o.ready:0,...(['A1','A2','B1'].includes(o.support)?{support:o.support}:{}),...(isObj(o.result)?{result:o.result}:{}),...(Number.isInteger(o.rev)&&o.rev>=0?{rev:o.rev}:{}),...(o.unsynced===true?{unsynced:true}:{})}}
 if('mapView' in s){const v=s.mapView;if(!isObj(v))delete s.mapView;else s.mapView={fx:Number.isFinite(v.fx)?Math.max(-2,Math.min(0,v.fx)):0,fy:Number.isFinite(v.fy)?Math.max(-2,Math.min(0,v.fy)):0,z:Number.isFinite(v.z)?Math.max(1,Math.min(3,v.z)):1,...(Number.isInteger(v.sel)&&v.sel>=0&&v.sel<5?{sel:v.sel}:{})}}
 for(const k of ['keepVoice','micInfo'])if(k in s&&typeof s[k]!=='boolean')delete s[k]
 if('london' in s){const l=s.london;if(!isObj(l))delete s.london;else{if('pending' in l&&!(isObj(l.pending)&&typeof l.pending.action==='string'&&/^london_/.test(l.pending.action)&&isObj(l.pending.body)))delete l.pending;if('kiki' in l)l.kiki=Array.isArray(l.kiki)?l.kiki.filter(t=>typeof t==='string').map(t=>t.slice(0,200)).slice(0,12):[];for(const k of ['snap','box','finish'])if(k in l&&!isObj(l[k]))delete l[k]}}
 if('places' in s){const p=s.places;if(!isObj(p))delete s.places;else for(const k of Object.keys(p))if(!['hotel','metro'].includes(k)||!isObj(p[k])||!isObj(p[k].answers))delete p[k]}
 if('level' in s&&!['A1','A2','B1','B2','C1','C2'].includes(s.level))delete s.level
 s.v=VERSION
 return {state:s,fixed}
}

function stamp(){return new Date().toISOString().replace(/[:.]/g,'-')}

function open(memberId){
 const db=memberId?baseDB+'.member.'+memberId:baseDB+(ls.get(keyName('dwId'))?'.'+ls.get(keyName('dwId')):'')
 const info={db,memberId,testMode,persistent:!!storage,corrupt:null,migrated:false,fixed:[]}
 const raw=ls.get(db)
 let parsed=null
 if(raw!==null){
  try{parsed=JSON.parse(raw);if(!isObj(parsed))throw Error('nesne değil')}
  catch{info.corrupt=db+'.bozuk.'+stamp();try{ls.put(info.corrupt,raw)}catch{};parsed=null}
 }
 if(parsed&&!(parsed.v>=VERSION)){
  const backup=db+'.yedek.v12'
  try{if(ls.get(backup)===null)ls.put(backup,raw)}catch{}
  info.migrated=true;info.backup=backup
 }
 const {state,fixed}=sanitize(parsed,memberId)
 info.fixed=fixed
 if(fixed.length&&parsed&&!info.migrated){try{const b=db+'.yedek.'+stamp();ls.put(b,raw);info.backup=b}catch{}}
 return {state,info}
}

function write(db,state){
 try{ls.put(db,JSON.stringify(state));return true}catch{return false}
}
function read(db){const raw=ls.get(db);if(raw===null)return null;try{const p=JSON.parse(raw);return isObj(p)?p:null}catch{return null}}

root.DW=root.DW||{}
root.DW.store={VERSION,baseDB,testMode,keyName,ls,defaults,sanitize,open,write,read,persistent:()=>!!storage}
})(typeof window!=='undefined'?window:globalThis)
