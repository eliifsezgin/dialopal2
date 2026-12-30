import {dialoWorld} from './integration.mjs'

// Pass the host's server-side session reader. Call before body parsing.
export function attachDialoWorld({readSession,handleSite}){
 if(typeof readSession!=='function'||typeof handleSite!=='function')throw new TypeError('Oturum ve ana site işleyicileri gerekiyor.')
 const moduleHandler=dialoWorld({resolveUser:async req=>{
   const session=await readSession(req)
   const id=session?.user?.id
   if(!['string','number'].includes(typeof id)||!String(id).trim())return null
   return {id:String(id),name:session.user.displayName||'Gezgin'}
 }})
 return (req,res)=>/^\/dialoworld(?:\/|\?|$)/.test(req.url)?moduleHandler(req,res):handleSite(req,res)
}
