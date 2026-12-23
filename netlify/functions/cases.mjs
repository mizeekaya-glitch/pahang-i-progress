import { getDatabase } from '@netlify/database'
import {randomUUID} from 'node:crypto'
export const config={path:'/api/cases',rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip']}}
export default async function(req){
 const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},405)
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return reply({},403)
 if(+req.headers.get('content-length')>3710000)return reply({},413)
 const body=await req.json().catch(()=>null)
 if(!body)return reply({},400)
 const {action,id,payload}=body
 try{
 const db=getDatabase()
 if(action==='draft-save'||action==='draft-open'){
  if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return reply({},400)
  if(action==='draft-open'){
   const rows=await db.sql`SELECT payload,revision,expires FROM application_drafts WHERE locator=${id} AND expires>now()`
   return rows[0]?reply(rows[0]):reply({},404)
  }
  const rev=body.revision
  if(!Number.isSafeInteger(rev)||rev<0||typeof payload!=='string'||!/^[a-zA-Z0-9+/=]{50,3700000}$/.test(payload))return reply({},400)
  await db.sql`DELETE FROM application_drafts WHERE expires<=now()`
  const rows=rev===0
   ?await db.sql`INSERT INTO application_drafts(locator,payload) VALUES(${id},${payload}) ON CONFLICT DO NOTHING RETURNING revision,expires`
   :await db.sql`UPDATE application_drafts SET payload=${payload},revision=revision+1,expires=now()+interval '7 days' WHERE locator=${id} AND revision=${rev} AND expires>now() RETURNING revision,expires`
  return rows[0]?reply(rows[0]):reply({},409)
 }
 if(action==='save'&&typeof payload==='string'&&/^[a-zA-Z0-9+/=]{50,3700000}$/.test(payload)){
 const code=randomUUID()
 await db.sql`DELETE FROM pilot_cases WHERE expires<=now()`
 await db.sql`INSERT INTO pilot_cases (id,payload) VALUES (${code},${payload})`
 return reply({id:code},201)
 }
 if(action==='open'&&typeof id==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)){
 const rows=await db.sql`SELECT payload FROM pilot_cases WHERE id=${id} AND expires>now()`
 return rows.length?reply({payload:rows[0].payload}):reply({},404)
 }
 return reply({},400)
 }catch{return reply({error:'Storage unavailable'},503)}
}
