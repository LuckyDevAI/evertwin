import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { normalizeGlobeFeature,globeMonitor,overallLevel,globeIntervalMinutes,globeSpeech,type GlobeFeed,type GlobeEvent } from '../_shared/globe-alert.ts';
const json=(d:unknown,status=200)=>new Response(JSON.stringify(d),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
const input=z.object({action:z.enum(['check','save']).default('check'),latitude:z.number().min(-90).max(90).optional(),longitude:z.number().min(-180).max(180).optional(),radius_km:z.union([z.literal(10),z.literal(50),z.literal(300)]).optional(),location_name:z.string().trim().min(1).max(100).optional(),language:z.enum(['it','en']).optional()});
async function fetchJson(url:string) {
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'});if(!r.ok)throw Error('Source unavailable');
 // GDACS uses 204 when a valid query finds no events.
 if(r.status===204)return {type:'FeatureCollection',features:[]};
 const text=await r.text();if(text.length>3000000)throw Error('Source too large');return JSON.parse(text);
}
async function refreshFeed(db:any):Promise<GlobeFeed> {
 const {data:claimed,error}=await db.rpc('globe_claim_feed');if(error)throw error;
 if(claimed){
  const events:GlobeEvent[]=[],coverage:any={TS:false,MET:false};const now=Date.now();
  await Promise.all(['EQ','TC','FL','WF','VO'].map(async category=>{
   try{
    const from=new Date(now-(category==='EQ'?1:7)*86400000).toISOString().slice(0,10),to=new Date(now+86400000).toISOString().slice(0,10);
    const payload=await fetchJson(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=${category}&alertlevel=orange%3Bred&fromdate=${from}&todate=${to}`);
    if(!Array.isArray(payload.features))throw Error('Invalid source');coverage[category]=payload.features.length<100;
    for(const f of payload.features.slice(0,100)){const event=normalizeGlobeFeature(f,now);if(event)events.push(event);}
   }catch{coverage[category]=false;}
  }));
  const spatial=events.filter(e=>e.category!=='EQ');
  for(let i=0;i<Math.min(spatial.length,20);i+=5)await Promise.all(spatial.slice(i,i+5).map(async e=>{
   try{
    const eventid=e.id.split(':')[1];const geo=await fetchJson(`https://www.gdacs.org/gdacsapi/api/polygons/getgeometry?eventtype=${e.category}&eventid=${eventid}`);
    const rings:number[][][]=[];
    for(const f of geo.features??[]){const g=f.geometry;if(g?.type==='Polygon'){if(g.coordinates.length!==1)throw Error('Complex footprint');rings.push(g.coordinates[0]);}if(g?.type==='MultiPolygon')for(const poly of g.coordinates){if(poly.length!==1)throw Error('Complex footprint');rings.push(poly[0]);}}
    if(rings.some(r=>r.some((x,i)=>i>0&&Math.abs(x[0]-r[i-1][0])>180)))throw Error('Dateline footprint');
    e.polygons=rings.filter(r=>Array.isArray(r)&&r.length>=4&&r.length<=20000&&r.every(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])&&Math.abs(x[0])<=180&&Math.abs(x[1])<=90));e.spatialKnown=e.polygons.length>0;
   }catch{/* Unknown footprint never creates a local danger classification. */}
   if(!e.spatialKnown)coverage[e.category]=false;
  }));
  for(const e of spatial.slice(20))coverage[e.category]=false;
  const anySuccess=Object.values(coverage).some(Boolean);
  const {error:saveError}=await db.from('globe_alert_feed').update({events,coverage,fetched_at:anySuccess?new Date().toISOString():null,lease_until:new Date(Date.now()+300000).toISOString()}).eq('id',1);if(saveError)throw saveError;
 }
 const {data,error:readError}=await db.from('globe_alert_feed').select('events,coverage,fetched_at').eq('id',1).single();if(readError)throw readError;return data as GlobeFeed;
}
async function evaluate(db:any,settings:any,feed:GlobeFeed) {
 const monitor=globeMonitor(feed,settings),level=overallLevel(monitor),calls:any[]=[];
 for(const item of monitor)for(const event of item.events){
  const {data,error}=await db.rpc('globe_enqueue_call',{_user:settings.user_id,_event_key:event.id,_level:event.level,_message:globeSpeech(event,settings,settings.language==='en')});if(error)throw error;calls.push(...(data??[]));
 }
 const last_check_at=new Date().toISOString(),next_check_at=new Date(Date.now()+globeIntervalMinutes(level)*60000).toISOString();
 const {error}=await db.from('globe_alert_settings').update({level,last_check_at,next_check_at}).eq('user_id',settings.user_id).eq('updated_at',settings.updated_at);if(error)throw error;
 return {monitor,level,calls,feed,last_check_at,next_check_at};
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});if(req.method!=='POST')return json({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!url||!key)return json({error:'Service unavailable'},503);
 try{
  const db=createClient(url,key);
  const cron=authenticateCronRequest(req)===null;
  let user:any=null,body:any=null;
  if(!cron){
   const token=req.headers.get('Authorization')?.replace(/^Bearer /,'');if(!token)return json({error:'Accedi per usare Globe Alert'},401);
   const {data,error}=await db.auth.getUser(token);if(error||!data.user)return json({error:'Accesso non valido'},401);user=data.user;
   const parsed=input.safeParse(await req.json());if(!parsed.success)return json({error:'Impostazioni non valide'},400);body=parsed.data;
   if(body.action==='save'){
    if(body.latitude===undefined||body.longitude===undefined||!body.radius_km)return json({error:'Posizione richiesta'},400);
    // Round coordinates to roughly one kilometre; never retain the exact device location.
    const {error}=await db.from('globe_alert_settings').upsert({user_id:user.id,latitude:Math.round(body.latitude*100)/100,longitude:Math.round(body.longitude*100)/100,radius_km:body.radius_km,location_name:body.location_name??'Vicino a me',language:body.language??'it',updated_at:new Date().toISOString(),next_check_at:new Date().toISOString()});if(error)throw error;
   }
  }
  const feed=await refreshFeed(db);
  if(cron){
   const {data,error}=await db.from('globe_alert_settings').select('*').lte('next_check_at',new Date().toISOString()).order('next_check_at').limit(100);if(error)throw error;
   let calls=0;for(const s of data??[])calls+=(await evaluate(db,s,feed)).calls.length;
   return json({processed:data?.length??0,calls});
  }
  const {data:settings,error}=await db.from('globe_alert_settings').select('*').eq('user_id',user.id).maybeSingle();if(error)throw error;
  if(!settings)return json({feed,settings:null,calls:[]});
  return json({settings,...await evaluate(db,settings,feed)});
 }catch{ return json({error:'Globe Alert temporaneamente non disponibile'},503); }
});
