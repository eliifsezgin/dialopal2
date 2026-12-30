/* DialoWorld sunucu bağlantısı. Yalnızca aynı kökendeki /dialoworld/api/account ve /dialoworld/api/dialog uçlarını çağırır.
   PHP köprüsü uç adlarını <meta name="dialoworld-api" content="api/{name}.php"> ile bildirir; Node sunucusu "api/{name}" kullanır. */
(function(root){
'use strict'
const meta=n=>{const el=document.querySelector('meta[name="'+n+'"]');return el?el.content:''}
const memberId=meta('dialopal-member')
const template=meta('dialoworld-api')||'api/{name}'
const home=meta('dialopal-home')||'/'
const online=root.location.protocol.startsWith('http')
const url=name=>'./'+template.replace('{name}',name)
let lost=false
const lostHandlers=[]

class ApiError extends Error{constructor(message,status,kind){super(message);this.status=status;this.kind=kind}}

function headers(){const h={'Content-Type':'application/json'};if(memberId)h['X-DW-Member']=memberId;return h}
function markLost(){if(lost)return;lost=true;lostHandlers.forEach(f=>{try{f()}catch{}})}

async function call(name,body,timeout){
 if(lost)throw new ApiError('Oturum değişti. Sayfayı yenile.',409,'session')
 let r
 try{r=await fetch(url(name),{method:'POST',headers:headers(),credentials:'same-origin',body:JSON.stringify(body),signal:AbortSignal.timeout?AbortSignal.timeout(timeout):undefined})}
 catch(e){throw new ApiError(e&&e.name==='TimeoutError'?'Sunucu zamanında yanıt vermedi.':'Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.',0,'network')}
 if(r.status===409||(r.status===401&&memberId)){markLost();throw new ApiError('Oturum değişti veya kapandı. DialoPal üzerinden yeniden giriş yapıp sayfayı yenile.',r.status,'session')}
 if(!r.ok&&r.status!==404){let m='';try{m=(await r.clone().json()).message||''}catch{}if(m&&r.status!==401&&r.status!==429)throw new ApiError(m,r.status,r.status===503?'off':'server')}
 if(r.status===401)throw new ApiError('Giriş anahtarı geçersiz.',401,'auth')
 if(r.status===429)throw new ApiError('Çok fazla istek gönderildi. Bir dakika sonra tekrar dene.',429,'limit')
 if(r.status===404)throw new ApiError('Bu adreste sunucu özellikleri yok. Sunuculu sürümü kullan.',404,'missing')
 if(r.status===503)throw new ApiError('Yapay zekâ hizmeti bu sunucuda kapalı.',503,'off')
 if(!r.ok)throw new ApiError('Sunucu isteği kabul etmedi ('+r.status+').',r.status,'server')
 let out
 try{out=await r.json()}catch{throw new ApiError('Sunucudan geçersiz yanıt geldi.',r.status,'invalid')}
 return out
}
const account=(action,extra={})=>call('account',{action,key:memberId?undefined:root.localStorage.getItem(DW.store.keyName('dwKey'))||undefined,...extra},15000)
const life=(action,extra={})=>call('life',{action,...extra},15000)
async function tutor(data){
 const out=await call('dialog',data,24000)
 if(!out||typeof out.reply!=='string'||!out.reply.trim())throw new ApiError('Yapay zekâdan geçerli yanıt gelmedi.',200,'invalid')
 return out.reply.trim().slice(0,1500)
}

root.DW=root.DW||{}
root.DW.api={memberId,online,home,url,account,life,tutor,ApiError,isLost:()=>lost,markLost,onLost:f=>lostHandlers.push(f)}
})(window)
