import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
const db=new DatabaseSync(process.env.DIALO_DB||'dialoworld.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS people (code TEXT PRIMARY KEY, token TEXT UNIQUE, name TEXT, progress TEXT, xp INTEGER); CREATE TABLE IF NOT EXISTS links (owner TEXT, friend TEXT, PRIMARY KEY(owner,friend))')
const hash=x=>createHash('sha256').update(x).digest('hex')
const rand=n=>randomBytes(n).toString('hex')

db.exec('CREATE TABLE IF NOT EXISTS members (subject TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL)')
export function member(user){
 const subject=hash('dialopal:'+user.id)
 const found=db.prepare('SELECT code FROM members WHERE subject=?').get(subject)
 if(found)return found.code
 const id=rand(5)
 db.exec('BEGIN IMMEDIATE')
 try{
 db.prepare('INSERT INTO people VALUES(?,?,?,?,?)').run(id,hash(rand(32)),String(user.name||'Gezgin').slice(0,24),'{}',0)
 db.prepare('INSERT INTO members VALUES(?,?)').run(subject,id)
 db.exec('COMMIT')
 return id
 }catch(e){db.exec('ROLLBACK');throw e}
}
const activity=/^(?:lesson(?:[0-9]|[1-6][0-9]|7[01])|word(?:[0-9]|[1-3][0-9]|4[0-7])|land[0-4]|chat[1-5]?|match|rain|build|memory|challenge|speak|write|review|forest|temple|city|cave|final|read|listen|menu|order|phone|pay|bag|ticket|audio|event)$/
export async function accounts(req,res,identity=null){
 const send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(v))}
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host)return send({},403)
 req.setEncoding('utf8');let data='';for await(let c of req){data+=c;if(data.length>100000)return send({},413)}
 const {action,name,key,code,done}=JSON.parse(data)
 if(!['create','view','link','unlink','sync'].includes(action))return send({},400)
 if(identity&&action==='create')return send({},403)
 const token=String(key||'')
 if(action==='create'){
 let secret=rand(24),id=rand(5)
 db.prepare('INSERT INTO people VALUES(?,?,?,?,?)').run(id,hash(secret),String(name||'Gezgin').slice(0,24),'{}',0)
 return send({secret,id})}
 const me=identity?db.prepare('SELECT * FROM people WHERE code=?').get(identity.code):db.prepare('SELECT * FROM people WHERE token=?').get(hash(token))
 if(!me)return send({},401)
 if(action==='link'||action==='unlink'){
 if(typeof code!=='string'||!/^[0-9a-f]{10}$/.test(code)||code===me.code||!db.prepare('SELECT code FROM people WHERE code=?').get(code))return send({},400)
 db.prepare(action==='link'?'INSERT OR IGNORE INTO links VALUES(?,?)':'DELETE FROM links WHERE owner=? AND friend=?').run(me.code,code)}
 let history=JSON.parse(me.progress)
 if(action==='sync'){
 for(const [date,items] of Object.entries(done||{})){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Array.isArray(items))continue
 const t=Date.parse(date+'T00:00:00Z')
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||t>Date.now()+86400000||t<Date.UTC(2020,0,1))continue
 history[date]=[...new Set([...(history[date]||[]),...items.filter(x=>typeof x==='string'&&activity.test(x))])].slice(0,100)}
 me.xp=20*Object.values(history).flat().length
 db.prepare('UPDATE people SET xp=?,progress=?,name=? WHERE code=?').run(me.xp,JSON.stringify(history),String(identity?.name||name||me.name).slice(0,24),me.code)}
 const friends=db.prepare('SELECT code,name,xp FROM people p JOIN links a ON a.friend=p.code JOIN links b ON b.owner=p.code AND b.friend=a.owner WHERE a.owner=? ORDER BY xp DESC').all(me.code)
 let requests=db.prepare('SELECT owner FROM links WHERE friend=? EXCEPT SELECT friend FROM links WHERE owner=?').all(me.code,me.code)
 let pending=db.prepare('SELECT friend FROM links WHERE owner=? EXCEPT SELECT owner FROM links WHERE friend=?').all(me.code,me.code)
 return send({code:me.code,xp:me.xp,history,friends,requests,pending,name:me.name})
}
