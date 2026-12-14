// @vitest-environment node
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {z} from 'zod';
import {describe,it,expect,vi} from 'vitest';
import {normalizeGlobeFeature,globeMonitor,overallLevel,globeIntervalMinutes,globeSpeech} from '../../supabase/functions/_shared/globe-alert';
function handler({authenticated=true,sourceStatus=204}={}){
 let callback:(req:Request)=>Promise<Response>,settings:any=null,feed:any={events:[],coverage:{},fetched_at:null};
 const fetchMock=vi.fn(async()=>new Response(null,{status:sourceStatus}));
 const db={auth:{getUser:async()=>({data:{user:authenticated?{id:'user1'}:null},error:authenticated?null:Error('invalid')})},rpc:vi.fn(async(name:string)=>({data:name==='globe_claim_feed'?true:[],error:null})),from:(table:string)=>({
  select:()=>({eq:()=>({single:async()=>({data:feed}),maybeSingle:async()=>({data:settings})})}),
  upsert:async(value:any)=>{settings=value;return {error:null};},
  update:(value:any)=>({eq:()=>{if(table==='globe_alert_feed')feed={...feed,...value};return {error:null,eq:()=>({error:null})};}})
 })};
 const source=readFileSync('supabase/functions/globe-alert/index.ts','utf8').replace(/^import .*;\n/gm,'');
 const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
 new Function('Deno','createClient','corsHeaders','z','authenticateCronRequest','normalizeGlobeFeature','globeMonitor','overallLevel','globeIntervalMinutes','globeSpeech','fetch',compiled)(
  {serve:(fn:typeof callback)=>callback=fn,env:{get:()=> 'fixture'}},()=>db,{},z,()=>new Response(null,{status:401}),normalizeGlobeFeature,globeMonitor,overallLevel,globeIntervalMinutes,globeSpeech,fetchMock);
 return {call:(body:any)=>callback(new Request('https://fixture',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify(body)})),fetchMock,settings:()=>settings,db};
}
describe('Globe authenticated endpoint',()=>{
 it('rejects invalid sessions before reading sources or generating calls',async()=>{const h=handler({authenticated:false});expect((await h.call({action:'check'})).status).toBe(401);expect(h.fetchMock).not.toHaveBeenCalled();expect(h.db.rpc).not.toHaveBeenCalled();});
 it('validates radius before saving',async()=>{const h=handler();expect((await h.call({action:'save',latitude:45,longitude:9,radius_km:100})).status).toBe(400);expect(h.settings()).toBeNull();});
 it('treats GDACS 204 as a successful empty source, without fake events',async()=>{const h=handler();const r=await h.call({action:'check'});expect(r.status).toBe(200);const d=await r.json();expect(d.feed.coverage).toEqual({EQ:true,TC:true,FL:true,WF:true,VO:true,TS:false,MET:false});expect(d.feed.events).toEqual([]);});
 it('keeps network source failures grey',async()=>{const h=handler({sourceStatus:503});const d=await (await h.call({action:'check'})).json();expect(d.feed.fetched_at).toBeNull();expect(Object.values(d.feed.coverage).every(v=>v===false)).toBe(true);});
 it('saves approximate coordinates for the verified account and uses 60-minute calm checks',async()=>{const h=handler();const r=await h.call({action:'save',latitude:45.123456,longitude:9.987654,radius_km:50});const d=await r.json();expect(r.status).toBe(200);expect(h.settings()).toMatchObject({user_id:'user1',latitude:45.12,longitude:9.99,radius_km:50});expect(d.level).toBe('green');expect(Date.parse(d.next_check_at)-Date.parse(d.last_check_at)).toBeGreaterThanOrEqual(3600000);});
});
