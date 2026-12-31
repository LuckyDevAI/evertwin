import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { SM_API, SM_PROVIDER, SM_PAGE_SIZE, SM_PLATFORMS, smPath, smNamespace, smTextResult, smDeleteConfirmed, smHash } from './supermemory-rules.ts';

class SmError extends Error { constructor(public code:string, public status=400) { super(code); } }
export function smJson(body:unknown,status=200) { return new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}}); }
const uuid = z.string().uuid();
const id = z.string().min(1).max(255);
const cursor = uuid.optional();
const Ingest = z.object({consent:z.literal(true),content:z.string().trim().min(1).max(100000).optional(),url:z.string().url().max(2048).optional(),platform:z.enum(SM_PLATFORMS).default('web'),title:z.string().max(250).optional(),tags:z.array(z.string().max(100)).max(30).default([]),privacy_tier:z.literal('training').default('training'),request_id:uuid}).strict().refine(b=>!!b.content||!!b.url);
const Search = z.object({query:z.string().trim().min(1).max(2000),limit:z.number().int().min(1).max(100).default(5),platform:z.enum(SM_PLATFORMS).optional()}).strict();
const Account = z.discriminatedUnion('action',[
  z.object({action:z.literal('status')}).strict(),
  z.object({action:z.literal('save_key'),api_key:z.string().trim().min(10).max(500).regex(/^[\x21-\x7E]+$/),consent:z.literal(true)}).strict(),
  z.object({action:z.literal('delete_key')}).strict(),
  z.object({action:z.literal('list'),after:cursor}).strict(),
  z.object({action:z.literal('notes_preview')}).strict(),
  z.object({action:z.literal('copy_notes'),after:cursor,through:uuid,consent:z.literal(true)}).strict(),
  z.object({action:z.literal('document_status'),memory_id:uuid}).strict(),
]);
async function cipherKey() {
  const raw=Deno.env.get('USER_API_KEY_SECRET'); if(!raw)throw new SmError('configuration_missing',503);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
  return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
}
async function encrypt(value:string,user:string) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(`supermemory:${user}`)},await cipherKey(),new TextEncoder().encode(value)));
  const buf=new Uint8Array(iv.length+data.length);buf.set(iv);buf.set(data,12);return btoa(String.fromCharCode(...buf));
}
async function decrypt(value:string,user:string) {
  try {const buf=Uint8Array.from(atob(value),c=>c.charCodeAt(0));return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:new TextEncoder().encode(`supermemory:${user}`)},await cipherKey(),buf.slice(12)));}
  catch {throw new SmError('reconnect_required',409);}
}
async function remote(key:string,path:string,method='GET',body?:unknown):Promise<any> {
  let res:Response;
  try {res=await fetch(SM_API+path,{method,headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(12000)});}
  catch {throw new SmError('provider_unavailable',503);}
  // No provider error body or submitted credentials may reach logs or the browser.
  if(!res.ok)throw new SmError(res.status===401?'invalid_key':res.status===403?'key_permission_denied':res.status===402?'credits_exhausted':res.status===429?'rate_limit':res.status===404?'remote_not_found':'provider_unavailable',res.status===401||res.status===403?403:res.status===402?402:res.status===429?429:res.status===404?404:503);
  try {return await res.json();}catch {throw new SmError('provider_unavailable',503);}
}
async function connection(db:any,user:string) {
  const {data,error}=await db.from('user_api_keys').select('id,key_ciphertext').eq('user_id',user).eq('provider',SM_PROVIDER).maybeSingle();
  if(error)throw new SmError('storage_error',500);
  if(!data)throw new SmError('no_personal_key',409);
  return {id:data.id,key:await decrypt(data.key_ciphertext,user)};
}
function scope(db:any,user:string,keyId:string) { return db.from('external_memories').select('*').eq('user_id',user).eq('api_key_id',keyId); }
async function pointer(db:any,user:string,keyId:string,memoryId:string) {
  const {data,error}=await scope(db,user,keyId).eq('id',memoryId).maybeSingle();if(error)throw new SmError('storage_error',500);if(!data)throw new SmError('memory_not_found',404);return data;
}
async function persistPointer(db:any,row:any) {
  // A reconnect to the same provider account may return the same canonical document id.
  // Rebind only after a successful write with the current key, never from a client pointer alone.
  const {data:existing,error:lookupErr}=await db.from('external_memories').select('id').eq('user_id',row.user_id).eq('supermemory_id',row.supermemory_id).maybeSingle();
  if(lookupErr)throw new SmError('storage_error',500);
  const {data,error}=await db.from('external_memories').upsert({...row,id:existing?.id||row.id},{onConflict:'user_id,supermemory_id'}).select('id,title,summary,platform,source_url,size_bytes,created_at,source_note_id').single();
  if(error)throw new SmError('storage_error',500);return data;
}
async function copyNotes(db:any,user:string,c:{id:string;key:string},body:any) {
  let q=db.from('twin_notes').select('id,title,file_name,content,tags,created_at').eq('user_id',user).is('deleted_at',null).lte('id',body.through).order('id').limit(SM_PAGE_SIZE);
  if(body.after)q=q.gt('id',body.after);
  const {data,error}=await q;if(error)throw new SmError('storage_error',500);
  const notes=data||[];let accepted=0,unchanged=0;const failures:{title:string;code:string}[]=[];
  // One bounded page, no automatic billable retries; a repeated request uses stable note IDs.
  for(const n of notes) {
    try {
      if(!n.content?.trim()){unchanged++;continue;}
      if(n.content.length>100000)throw new SmError('note_too_large');
      const hash=await smHash(n.content+'\n'+JSON.stringify([n.title,n.tags]));
      const {data:old,error:lookupErr}=await scope(db,user,c.id).eq('source_note_id',n.id).maybeSingle();
      if(lookupErr)throw new SmError('storage_error',500);
      if(old?.content_hash===hash&&!old.is_deleted){unchanged++;continue;}
      const docId=`note_${n.id}`;
      const payload={content:n.content,metadata:{platform:'pensieri',privacy_tier:'training',title:n.title,source_note_id:n.id,tags:n.tags||[]},date:n.created_at};
      let result:any;
      if(old&&!old.is_deleted) {
        try {result=await remote(c.key,smPath(user,`document/${encodeURIComponent(old.supermemory_id)}`),'PATCH',payload);}
        catch(e){if(!(e instanceof SmError)||e.code!=='remote_not_found')throw e;result=await remote(c.key,smPath(user,'document'),'POST',{...payload,id:docId});}
      } else result=await remote(c.key,smPath(user,'document'),'POST',{...payload,id:docId});
      if(!result?.id||result.status==='failed')throw new SmError('processing_failed',409);
      await persistPointer(db,{id:old?.id||crypto.randomUUID(),user_id:user,api_key_id:c.id,source_note_id:n.id,content_hash:hash,supermemory_id:result.id,title:n.title,summary:n.content.slice(0,280),platform:'pensieri',tags:n.tags||[],size_bytes:new TextEncoder().encode(n.content).length,privacy_tier:'training',is_deleted:false,deleted_at:null});
      accepted++;
    } catch(e) {const code=e instanceof SmError?e.code:'storage_error';failures.push({title:n.title,code});
      if(['invalid_key','key_permission_denied','credits_exhausted','rate_limit','provider_unavailable','storage_error'].includes(code))break;
    }
  }
  return {accepted,unchanged,failures,next_cursor:failures.length?null:notes.length===SM_PAGE_SIZE?notes.at(-1).id:null};
}
export function smHandler(kind:'account'|'ingest'|'search'|'delete') {
  return async(req:Request)=>{
    if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
    if(req.method!=='POST')return smJson({error:'method_not_allowed'},405);
    try {
      const auth=req.headers.get('Authorization');if(!auth?.startsWith('Bearer '))return smJson({error:'unauthorized'},401);
      const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      const {data,error}=await db.auth.getUser(auth.slice(7));if(error||!data.user)return smJson({error:'unauthorized'},401);
      const user=data.user.id;
      let body:unknown;try{body=await req.json();}catch{return smJson({error:'invalid_input'},400);}
      const schema=kind==='account'?Account:kind==='ingest'?Ingest:kind==='search'?Search:z.object({memory_id:uuid}).strict();
      const parsed=schema.safeParse(body);if(!parsed.success)return smJson({error:'invalid_input'},400);
      const b:any=parsed.data;
      if(kind==='account') {
        if(b.action==='status') {
          const {data:key,error:err}=await db.from('user_api_keys').select('id').eq('user_id',user).eq('provider',SM_PROVIDER).maybeSingle();
          if(err)throw new SmError('storage_error',500);return smJson({connected:!!key,connection_id:key?.id||null,namespace:smNamespace(user)});
        }
        if(b.action==='save_key') {
          const {data:existing,error:err}=await db.from('user_api_keys').select('id').eq('user_id',user).eq('provider',SM_PROVIDER).maybeSingle();
          if(err)throw new SmError('storage_error',500);if(existing)throw new SmError('disconnect_first',409);
          // Verify access to THIS user's namespace, even on keys restricted to one namespace. Never submit memory content here.
          await remote(b.api_key,smPath(user,'search'),'POST',{query:'connection check',limit:1,searchMode:'chunks'});
          const {error:saveErr}=await db.from('user_api_keys').insert({user_id:user,provider:SM_PROVIDER,key_ciphertext:await encrypt(b.api_key,user)});
          if(saveErr)throw new SmError('storage_error',500);return smJson({connected:true});
        }
        if(b.action==='delete_key') {
          const {error:err}=await db.from('user_api_keys').delete().eq('user_id',user).eq('provider',SM_PROVIDER);if(err)throw new SmError('storage_error',500);return smJson({connected:false});
        }
        const c=await connection(db,user);
        if(b.action==='notes_preview') {
          const {count,error:err}=await db.from('twin_notes').select('id',{head:true,count:'exact'}).eq('user_id',user).is('deleted_at',null);
          const {data:last,error:err2}=await db.from('twin_notes').select('id').eq('user_id',user).is('deleted_at',null).order('id',{ascending:false}).limit(1);
          if(err||err2)throw new SmError('storage_error',500);return smJson({count:count||0,through:last?.[0]?.id||null});
        }
        if(b.action==='copy_notes')return smJson(await copyNotes(db,user,c,b));
        if(b.action==='document_status') {
          const row=await pointer(db,user,c.id,b.memory_id);const result=await remote(c.key,smPath(user,`document/${encodeURIComponent(row.supermemory_id)}`));
          return smJson({status:result.system?.status||'unknown',dreaming_status:result.system?.dreamingStatus||'unknown'});
        }
        let q=scope(db,user,c.id).eq('is_deleted',false).order('id').limit(SM_PAGE_SIZE);if(b.after)q=q.gt('id',b.after);
        const {data:rows,error:err}=await q;if(err)throw new SmError('storage_error',500);return smJson({memories:rows||[],next_cursor:rows?.length===SM_PAGE_SIZE?rows.at(-1).id:null});
      }
      const c=await connection(db,user);
      if(kind==='ingest') {
        if(b.url){const u=new URL(b.url);if(u.protocol!=='https:'||u.username||u.password)throw new SmError('invalid_public_url');}
        const {data:old,error:err}=await scope(db,user,c.id).eq('id',b.request_id).maybeSingle();if(err)throw new SmError('storage_error',500);if(old)return smJson({ok:true,memory:old,status:'already_accepted'});
        const result=await remote(c.key,smPath(user,'document'),'POST',{id:`gemello_${b.request_id}`,content:b.content||b.url,metadata:{platform:b.platform,privacy_tier:'training',...(b.url?{source_url:b.url}:{}),...(b.title?{title:b.title}:{}),tags:b.tags}});
        if(typeof result.id!=='string'||result.status==='failed')throw new SmError('processing_failed',409);
        const memory=await persistPointer(db,{id:b.request_id,user_id:user,api_key_id:c.id,supermemory_id:result.id,source_url:b.url||null,platform:b.platform,title:b.title||null,summary:(b.content||b.url).slice(0,280),tags:b.tags,size_bytes:new TextEncoder().encode(b.content||b.url).length,privacy_tier:'training'});
        return smJson({ok:true,memory,status:result.status});
      }
      if(kind==='search') {
        const result=await remote(c.key,smPath(user,'search'),'POST',{query:b.query,limit:b.limit,searchMode:'hybrid',threshold:0.3,rerank:'none',rewriteQuery:false,...(b.platform?{filter:{field:'platform',operator:'eq',value:b.platform}}:{})});
        if(!Array.isArray(result.results))throw new SmError('provider_unavailable',503);return smJson({ok:true,results:result.results.map(smTextResult)});
      }
      const row=await pointer(db,user,c.id,b.memory_id);
      const result=await remote(c.key,smPath(user,'document'),'DELETE',{ids:[row.supermemory_id]});
      if(!smDeleteConfirmed(result))throw new SmError('delete_not_confirmed',409);
      const {error:err}=await db.from('external_memories').delete().eq('user_id',user).eq('api_key_id',c.id).eq('id',row.id);if(err)throw new SmError('storage_error',500);
      return smJson({ok:true});
    } catch(e) {const err=e instanceof SmError?e:new SmError('storage_error',500);return smJson({error:err.code},err.status);}
  };
}
