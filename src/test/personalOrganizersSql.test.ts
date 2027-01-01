// @vitest-environment node
import { afterAll,beforeAll,describe,it,expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const a='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', b='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
let db:PGlite;
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema public,auth to authenticated,anon; grant execute on function auth.uid() to authenticated;
 create table public.profiles(user_id uuid primary key);
 insert into profiles values('${a}'),('${b}');
 create function public.update_updated_at_column() returns trigger language plpgsql as $$ begin NEW.updated_at=now();return NEW;end $$;
 create table reminders(id uuid primary key,user_id uuid,title text,description text,remind_at timestamptz,recurrence_type text,is_active boolean,is_deleted boolean default false,last_triggered_at timestamptz);
 create table grocery_items(id uuid primary key default gen_random_uuid(),user_id uuid,name text,is_bought boolean default false,is_deleted boolean default false);
 grant all on reminders,grocery_items to authenticated;
 alter table reminders enable row level security;create policy reminder_owner on reminders to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
 alter table grocery_items enable row level security;create policy grocery_owner on grocery_items to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());`);
 await db.exec(readFileSync('drizzle/migrations/0046_personal_organizers.sql','utf8'));
 await db.exec(readFileSync('docs/personal-organizer-validation.sql','utf8'));
 await db.exec(readFileSync('docs/personal-checklist-required.sql','utf8'));
 await db.exec(readFileSync('drizzle/migrations/0049_personal_reminder_preserve_disabled.sql','utf8'));
 await db.exec(readFileSync('drizzle/migrations/0054_personal_restaurants.sql','utf8'));
 await db.exec(`set role authenticated;set request.jwt.claim.sub='${a}';`);
});
afterAll(async()=>db?.close());
describe('Applied personal organizer SQL',()=>{
 it('stores and edits private restaurant details without changing countdown data',async()=>{
  await db.exec(`insert into personal_restaurants(id,user_id,title,city,address,cuisine,favorite_dishes,rating,notes) values('55555555-5555-5555-5555-555555555555','${a}','Trattoria','Bergamo','Via Roma','Italiana','Risotto',4,'Da tornare');update personal_restaurants set favorite_dishes='Pasta' where id='55555555-5555-5555-5555-555555555555';`);
  const {rows}=await db.query<{city:string;favorite_dishes:string}>(`select city,favorite_dishes from personal_restaurants where id='55555555-5555-5555-5555-555555555555'`);
  expect(rows).toEqual([{city:'Bergamo',favorite_dishes:'Pasta'}]);
 });
 it('isolates restaurant reads writes and deletes across accounts',async()=>{
  await db.exec(`set request.jwt.claim.sub='${b}'`);
  expect((await db.query('select * from personal_restaurants')).rows).toHaveLength(0);
  await expect(db.exec(`insert into personal_restaurants(user_id,title) values('${a}','Intrusione')`)).rejects.toThrow();
  expect((await db.query(`update personal_restaurants set title='Intrusione' returning id`)).rows).toHaveLength(0);
  expect((await db.query('delete from personal_restaurants returning id')).rows).toHaveLength(0);
  await db.exec(`set request.jwt.claim.sub='${a}'`);
  expect((await db.query('delete from personal_restaurants returning id')).rows).toHaveLength(1);
 });
 it('rejects invalid restaurant ratings and blank names',async()=>{
  await expect(db.exec(`insert into personal_restaurants(user_id,title,rating) values('${a}','Test',6)`)).rejects.toThrow();
  await expect(db.exec(`insert into personal_restaurants(user_id,title) values('${a}','  ')`)).rejects.toThrow();
 });
 it('creates a reminder and updates its date without duplication',async()=>{
  await db.exec(`insert into personal_countdowns(id,user_id,title,event_at,reminder_at) values('11111111-1111-1111-1111-111111111111','${a}','Vacanza','2027-01-10T10:00:00Z','2027-01-09T10:00:00Z');update personal_countdowns set reminder_at='2027-01-08T10:00:00Z' where title='Vacanza';`);
  const {rows}=await db.query<{title:string;due:string}>(`select title,remind_at::text as due from reminders`);expect(rows).toHaveLength(1);expect(rows[0].due).toContain('2027-01-08');
 });
 it('preserves disabled reminders and delivery state during metadata edits',async()=>{await db.exec(`update reminders set is_active=false,last_triggered_at='2026-12-18T10:00:00Z' where title='Vacanza';update personal_countdowns set notes='Nuova nota' where title='Vacanza'`);const {rows}=await db.query<{is_active:boolean;last_triggered_at:string}>(`select is_active,last_triggered_at::text from reminders where title='Vacanza'`);expect(rows[0].is_active).toBe(false);expect(rows[0].last_triggered_at).toContain('2026-12-18');});
 it('activates a new occurrence only when its alert schedule changes',async()=>{await db.exec(`update personal_countdowns set reminder_at='2027-01-07T10:00:00Z' where title='Vacanza'`);const {rows}=await db.query<{is_active:boolean;last_triggered_at:string}>(`select is_active,last_triggered_at from reminders where title='Vacanza'`);expect(rows[0]).toEqual({is_active:true,last_triggered_at:null});});
 it('removes the linked reminder when an event is deleted',async()=>{await db.exec(`delete from personal_countdowns where title='Vacanza'`);expect((await db.query(`select * from reminders`)).rows).toHaveLength(0);});
 it('links the next plant watering without new scheduled jobs',async()=>{await db.exec(`insert into personal_plants(user_id,title,last_watered_at,watering_days,reminder_enabled) values('${a}','Basilico','2026-12-18T10:00:00Z',7,true)`);expect((await db.query<{due:string}>(`select remind_at::text as due from reminders where title='Basilico'`)).rows[0].due).toContain('2026-12-25');});
 it('calculates totals for all bills with monthly and yearly normalization',async()=>{await db.exec(`insert into personal_bills(user_id,title,amount_cents,billing_interval,due_at) values('${a}','Mensile',1990,'monthly',now()),('${a}','Annuale',12000,'yearly',now()),('${a}','Settimanale',1200,'weekly',now()),('${a}','Trimestre',3000,'quarterly',now())`);const result=await db.query<{totals:any}>(`select personal_bill_totals() totals`);expect(result.rows[0].totals).toEqual({monthly_cents:9190,yearly_cents:110280});});
 it('transfers ingredients once and excludes other weeks',async()=>{await db.exec(`insert into weekly_meals(user_id,title,week_start,weekday,meal_slot,ingredients) values('${a}','Pasta','2026-12-14',0,'lunch',array['Pasta','Pomodoro']),('${a}','Riso','2026-12-14',1,'dinner',array[' pomodoro ','Riso']),('${a}','Altro','2026-12-21',0,'lunch',array['Latte'])`);expect((await db.query<{n:number}>(`select weekly_menu_to_grocery('2026-12-14') n`)).rows[0].n).toBe(3);expect((await db.query<{n:number}>(`select weekly_menu_to_grocery('2026-12-14') n`)).rows[0].n).toBe(0);});
 it('rejects read pages exceeding total',async()=>{await expect(db.exec(`insert into personal_books(user_id,title,pages_total,pages_read) values('${a}','Libro',100,101)`)).rejects.toThrow();});
 it('isolates data, totals and menu transfers between users',async()=>{await db.exec(`set request.jwt.claim.sub='${b}';`);expect((await db.query(`select * from personal_bills`)).rows).toHaveLength(0);expect((await db.query<{totals:any}>(`select personal_bill_totals() totals`)).rows[0].totals).toEqual({monthly_cents:0,yearly_cents:0});expect((await db.query<{n:number}>(`select weekly_menu_to_grocery('2026-12-14') n`)).rows[0].n).toBe(0);await expect(db.exec(`insert into gratitude_entries(user_id,title,moment_one) values('${a}','Intrusione','x')`)).rejects.toThrow();await db.exec(`set request.jwt.claim.sub='${a}';`);});
 it('rejects invalid checklist items even alongside valid items',async()=>{await expect(db.exec(`insert into personal_checklists(user_id,title,items) values('${a}','Invalid','[{"id":"a","text":"Keys","done":false},{"id":"b","text":"Passport"}]')`)).rejects.toThrow();});
 it('requires a Monday menu week',async()=>{await expect(db.exec(`insert into weekly_meals(user_id,title,week_start,weekday,meal_slot) values('${a}','Menu','2026-12-15',0,'lunch')`)).rejects.toThrow();});
 it('does not expose any organizer table to anonymous visitors',async()=>{await db.exec(`reset role;set role anon;`);await expect(db.query('select * from personal_books')).rejects.toThrow();await db.exec(`reset role;set role authenticated;set request.jwt.claim.sub='${a}';`);});
});
