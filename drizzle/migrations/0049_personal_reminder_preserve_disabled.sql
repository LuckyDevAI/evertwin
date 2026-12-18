create or replace function public.sync_personal_reminder() returns trigger language plpgsql security invoker set search_path=public as $$
declare due timestamptz; old_due timestamptz;
begin
 if TG_OP='DELETE' then
  delete from public.reminders where id=OLD.id and user_id=OLD.user_id;
  return OLD;
 end if;
 if TG_TABLE_NAME='personal_plants' then
  if (to_jsonb(NEW)->>'reminder_enabled')::boolean then
   due := (to_jsonb(NEW)->>'last_watered_at')::timestamptz + make_interval(days => (to_jsonb(NEW)->>'watering_days')::integer);
  end if;
  if TG_OP='UPDATE' and (to_jsonb(OLD)->>'reminder_enabled')::boolean then
   old_due := (to_jsonb(OLD)->>'last_watered_at')::timestamptz + make_interval(days => (to_jsonb(OLD)->>'watering_days')::integer);
  end if;
 else
  due := (to_jsonb(NEW)->>'reminder_at')::timestamptz;
  if TG_OP='UPDATE' then old_due := (to_jsonb(OLD)->>'reminder_at')::timestamptz; end if;
 end if;
 if TG_OP='UPDATE' and due is not distinct from old_due then
  if NEW.title is distinct from OLD.title or NEW.notes is distinct from OLD.notes then
   update public.reminders set title=NEW.title,description=NEW.notes where id=NEW.id and user_id=NEW.user_id;
  end if;
  return NEW;
 end if;
 if due is null then
  delete from public.reminders where id=NEW.id and user_id=NEW.user_id;
 else
  insert into public.reminders(id,user_id,title,description,remind_at,recurrence_type,is_active)
  values(NEW.id,NEW.user_id,NEW.title,NEW.notes,due,'once',true)
  on conflict(id) do update set title=excluded.title,description=excluded.description,remind_at=excluded.remind_at,is_active=true,is_deleted=false,last_triggered_at=null;
 end if;
 return NEW;
end $$;
