/* DialoWorld ses işlemleri: oynatma, kayıt, ritim ölçümü, konuşma tanıma ve sesli okuma.
   Kayıt yalnızca tarayıcı belleğinde tutulur, hiçbir yere gönderilmez. Sayfa değişince release() her şeyi kapatır. */
(function(root){
'use strict'
const R=DW.rules
let recorder=null,stream=null,blobUrl=null,recognition=null,limitTimer=null,tickTimer=null

function stopPlayback(){
 document.querySelectorAll('audio').forEach(a=>{a.onended=null;try{a.pause()}catch{}})
 try{root.speechSynthesis&&root.speechSynthesis.cancel()}catch{}
}
function clearClip(){if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null}}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function abortRecognition(){if(recognition){const r=recognition;recognition=null;try{r.abort()}catch{}}}

/* Ekran değişiminde: oynatmayı durdur, kaydı bırak, mikrofonu kapat, kaydı bellekten sil. */
function release(){
 const r=recorder;recorder=null
 clearTimeout(limitTimer);clearInterval(tickTimer)
 if(r){try{if(r.state!=='inactive')r.stop()}catch{}}
 stopStream();clearClip();abortRecognition();stopPlayback()
}

const canRecord=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&root.MediaRecorder)
/* opts: maxMs, onStart, onTick(saniye), onStop(blob,url), onError(tür) */
async function startRecording(opts){
 if(!canRecord())return opts.onError('unsupported')
 if(recorder)return
 abortRecognition();stopPlayback()
 let local
 try{local=await navigator.mediaDevices.getUserMedia({audio:true})}
 catch(e){return opts.onError(e&&(e.name==='NotAllowedError'||e.name==='SecurityError')?'denied':e&&e.name==='NotFoundError'?'nodevice':'failed')}
 if(opts.cancelled&&opts.cancelled()){local.getTracks().forEach(t=>t.stop());return}
 stopStream();stream=local
 const chunks=[];let rec
 try{rec=new MediaRecorder(local)}catch{stopStream();return opts.onError('failed')}
 recorder=rec
 rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)}
 rec.onstop=()=>{
  clearTimeout(limitTimer);clearInterval(tickTimer)
  local.getTracks().forEach(t=>t.stop());if(stream===local)stream=null
  if(recorder!==rec)return
  recorder=null
  const clip=new Blob(chunks,{type:rec.mimeType||'audio/webm'})
  clearClip();blobUrl=URL.createObjectURL(clip)
  opts.onStop(clip,blobUrl)
 }
 const started=Date.now(),max=opts.maxMs||30000
 rec.start()
 opts.onStart&&opts.onStart()
 tickTimer=setInterval(()=>opts.onTick&&opts.onTick(Math.max(0,Math.ceil((max-(Date.now()-started))/1000))),500)
 limitTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},max)
}
function stopRecording(){if(recorder&&recorder.state==='recording')recorder.stop()}
const isRecording=()=>!!recorder
function deleteClip(){clearClip()}

/* Kaydın ritmini örnek kaydın (normal hız) 25 ms enerji verisiyle karşılaştırır. */
async function analyse(clip,referenceBins){
 const Ctx=root.OfflineAudioContext||root.webkitOfflineAudioContext
 if(!Ctx)throw Error('unsupported')
 const ctx=new Ctx(1,1,16000)
 const decoded=await ctx.decodeAudioData(await clip.arrayBuffer())
 return {mine:R.rhythm(R.energy(decoded.getChannelData(0),decoded.sampleRate)),ref:R.rhythm(referenceBins)}
}

const Recognition=()=>root.SpeechRecognition||root.webkitSpeechRecognition
const canRecognize=()=>!!Recognition()
/* opts: onResult(metin), onError(tür), onEnd() */
function recognize(opts){
 const C=Recognition()
 if(!C)return false
 abortRecognition();stopPlayback()
 const rec=recognition=new C()
 rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=1
 let got=false
 rec.onresult=e=>{got=true;if(recognition===rec)opts.onResult(e.results[0][0].transcript)}
 rec.onerror=e=>{if(recognition===rec)opts.onError(e&&e.error||'failed')}
 rec.onend=()=>{if(recognition===rec){recognition=null;if(!got)opts.onEnd&&opts.onEnd()}}
 try{rec.start()}catch{recognition=null;opts.onError('failed')}
 return true
}
const isRecognizing=()=>!!recognition

/* Tarayıcı sesli okuması (yalnızca kullanıcı bir düğmeye bastığında). */
function speak(text,{onStart,onEnd,onBoundary,onError,rate}={}){
 if(!root.speechSynthesis||!root.SpeechSynthesisUtterance){onError&&onError('unsupported');return false}
 const u=new SpeechSynthesisUtterance(text)
 u.lang='en-US';u.rate=rate||.86
 u.onstart=()=>onStart&&onStart()
 u.onboundary=()=>onBoundary&&onBoundary()
 u.onend=()=>onEnd&&onEnd()
 u.onerror=e=>{onEnd&&onEnd();if(!['canceled','interrupted'].includes(e.error))onError&&onError(e.error)}
 root.speechSynthesis.cancel();root.speechSynthesis.speak(u)
 return true
}

root.DW=root.DW||{}
root.DW.media={stopPlayback,release,canRecord,startRecording,stopRecording,isRecording,deleteClip,analyse,canRecognize,recognize,isRecognizing,speak}
})(window)
