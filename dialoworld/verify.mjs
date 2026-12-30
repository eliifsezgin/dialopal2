import http from 'node:http'
import {strict as assert} from 'node:assert'
process.env.DIALO_DB=':memory:'
delete process.env.OPENAI_API_KEY
const {attachDialoWorld}=await import('./dialopal.mjs')
let current=null
const server=http.createServer(attachDialoWorld({readSession:async()=>current?{user:{id:current.id,displayName:current.name}}:null,handleSite:(_req,res)=>res.end('DialoPal')}))
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const origin='http://127.0.0.1:'+server.address().port
 const base=origin+'/dialoworld/'
 assert.equal(await (await fetch(origin)).text(),'DialoPal')
 const post=(code,body,route='account')=>fetch(base+'api/'+route,{method:'POST',headers:{origin,'Content-Type':'application/json','x-dw-member':code},body:JSON.stringify(body)})
 async function login(id){
 current={id,name:id}
 const r=await fetch(base)
 assert.equal(r.status,200)
 return (await r.text()).match(/name="dialopal-member" content="([a-f0-9]+)"/)[1]
 }
 assert.equal((await fetch(base)).status,401)
 const a=await login('Ada')
 const date=new Date().toISOString().slice(0,10)
 const sync=await post(a,{action:'sync',done:{[date]:['lesson2','lesson2','unknown','lesson72'],'2099-01-01':['chat']}})
 assert.equal((await sync.json()).xp,20)
 const b=await login('Bora')
 assert.notEqual(a,b)
 assert.equal((await post(a,{action:'sync'})).status,409)
 assert.equal((await (await post(b,{action:'view'})).json()).xp,0)
 assert.equal((await (await post(b,{action:'link',code:a})).json()).friends.length,0)
 assert.equal(await login('Ada'),a)
 assert.equal((await (await post(a,{action:'link',code:b})).json()).friends.length,1)
 assert.equal((await post(a,{action:'create'})).status,403)
 assert.equal((await fetch(base+'integration.mjs')).status,404)
 assert.equal((await fetch(base+'js/rules.js')).status,200)
 assert.equal((await fetch(base+'tests/unit.js')).status,404)
 for(let i=0;i<10;i++)assert.equal((await post(a,{},'dialog')).status,503)
 assert.equal((await post(a,{},'dialog')).status,429)
 assert.equal((await fetch(base+'api/account')).status,403)
 console.log('Oturum, puan, arkadaşlık ve istek sınırı kontrolleri geçti.')
}finally{server.close()}
