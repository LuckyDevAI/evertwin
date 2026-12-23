// @vitest-environment node
import {describe,it,expect} from 'vitest';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {globeIntervalMinutes,globeMonitor,normalizeGlobeFeature,eventNear,overallLevel,type GlobeEvent} from '../../supabase/functions/_shared/globe-alert';
const p={latitude:45,longitude:9,radius_km:10};
const now=Date.parse('2026-12-14T12:00:00Z');
const event:GlobeEvent={id:'EQ:1',category:'EQ',level:'yellow',title:'Official event',date:'2026-12-14T11:00:00Z',url:'https://www.gdacs.org/',latitude:45,longitude:9.01,spatialKnown:true};
describe('Globe Alert rules',()=>{
 it('uses approved 60/10/3 minute intervals',()=>{expect(globeIntervalMinutes('green')).toBe(60);expect(globeIntervalMinutes('yellow')).toBe(10);expect(globeIntervalMinutes('red')).toBe(3);});
 it('supports 10, 50 and 300 km radii without alerting outside each radius',()=>{for(const radius_km of [10,50,300]){expect(eventNear({...event,longitude:9},{...p,radius_km})).toBe(true);expect(eventNear({...event,latitude:50,longitude:9},{...p,radius_km})).toBe(false);}expect(eventNear({...event,latitude:45.2},p)).toBe(false);expect(eventNear({...event,latitude:45.2},{...p,radius_km:50})).toBe(true);});
 it('shows missing and stale source data as unknown, never green',()=>{expect(globeMonitor(undefined,p,now).every(r=>r.level==='unknown')).toBe(true);expect(globeMonitor({events:[],coverage:{EQ:true},fetched_at:'2026-12-14T10:00:00Z'},p,now)[0].level).toBe('unknown');});
 it('uses source severity, not earthquake magnitude, and leaves unavailable categories grey',()=>{const rows=globeMonitor({events:[{...event,magnitude:3}],coverage:{EQ:true},fetched_at:new Date(now).toISOString()},p,now);expect(rows[0].level).toBe('yellow');expect(rows.find(r=>r.category==='TS')?.level).toBe('unknown');expect(overallLevel(rows)).toBe('yellow');});
 it('shows a verified local alert even when other source coverage is incomplete',()=>{const rows=globeMonitor({events:[{...event,level:'red'}],coverage:{EQ:false},fetched_at:new Date(now).toISOString()},p,now);expect(rows[0].level).toBe('red');});
 it('does not treat a cyclone centroid as the local impact area',()=>{expect(eventNear({...event,category:'TC',spatialKnown:false},p)).toBe(false);expect(eventNear({...event,category:'TC',polygons:[[[8.9,44.9],[9.1,44.9],[9.1,45.1],[8.9,45.1],[8.9,44.9]]]},p)).toBe(true);});
 it('ignores old or inactive events and never promotes magnitude into red',()=>{const feature={geometry:{type:'Point',coordinates:[9,45]},properties:{eventtype:'EQ',eventid:1,iscurrent:true,alertlevel:'Green',fromdate:'2026-12-14T11:00:00',severitydata:{severity:6}}};expect(normalizeGlobeFeature(feature,now)).toBeNull();expect(normalizeGlobeFeature({...feature,properties:{...feature.properties,alertlevel:'Red',iscurrent:false}},now)).toBeNull();expect(normalizeGlobeFeature({...feature,properties:{...feature.properties,alertlevel:'Orange'}},now)?.level).toBe('yellow');});
 it('deduplicates account/event/level calls and does not call again on de-escalation; the hazard feed is server-only',async()=>{
  const db=new PGlite();try{
   await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;CREATE TABLE public.profiles(id uuid primary key,user_id uuid UNIQUE);CREATE TABLE public.telfy_calls(id uuid default gen_random_uuid(),user_id uuid,occurrence_key text,kind text,message text,due_at timestamptz,event_due_at timestamptz,lead_minutes integer,UNIQUE(user_id,occurrence_key));CREATE FUNCTION public.telfy_wake_dispatch() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;`);
   await db.exec(readFileSync('drizzle/migrations/0043_globe_alert_monitor_and_calls.sql','utf8'));
   await db.exec(readFileSync('drizzle/migrations/0044_globe_profile_account_reference.sql','utf8'));
   const user='00000000-0000-0000-0000-000000000001';await db.query('insert into profiles values($1,$2)',['00000000-0000-0000-0000-000000000099',user]);await db.query('insert into globe_alert_settings(user_id,latitude,longitude) values($1,45,9)',[user]);
   const enqueue=(level:string)=>db.query('select * from globe_enqueue_call($1,$2,$3,$4)',[user,'EQ:1',level,'Official alert']);
   expect((await enqueue('yellow')).rows).toHaveLength(1);expect((await enqueue('yellow')).rows).toHaveLength(0);expect((await enqueue('red')).rows).toHaveLength(1);expect((await enqueue('yellow')).rows).toHaveLength(0);expect((await enqueue('red')).rows).toHaveLength(0);await expect(enqueue('green')).rejects.toThrow('Invalid alert');
   expect((await db.query('select * from telfy_calls')).rows).toHaveLength(2);
   await db.exec(readFileSync('drizzle/migrations/0050_globe_feed_server_only.sql','utf8'));
   await db.exec('ALTER ROLE service_role BYPASSRLS');
   for(const role of ['anon','authenticated']){await db.exec(`SET ROLE ${role}`);await expect(db.query('select * from globe_alert_feed')).rejects.toThrow('permission denied');await db.exec('RESET ROLE');}
   await db.exec('SET ROLE service_role');expect((await db.query('select * from globe_alert_feed')).rows).toHaveLength(1);expect((await db.query('update globe_alert_feed set fetched_at=now() where id=1 returning id')).rows).toHaveLength(1);await db.exec('RESET ROLE');
  }finally{await db.close();}
 });
});
