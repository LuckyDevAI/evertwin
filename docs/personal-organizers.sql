create table public.personal_countdowns (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 event_at timestamptz not null, category text not null default '', reminder_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_countdowns to authenticated;
grant all on public.personal_countdowns to service_role;
alter table public.personal_countdowns enable row level security;
create policy owner_read on public.personal_countdowns for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_countdowns for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_countdowns for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_countdowns for delete to authenticated using(user_id=(select auth.uid()));
create index personal_countdowns_owner_idx on public.personal_countdowns(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_countdowns for each row execute function public.update_updated_at_column();

create table public.watchlist_items (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 kind text not null default 'film' check(kind in ('film','series')), status text not null default 'planned' check(status in ('planned','progress','done')), rating integer not null default 0 check(rating between 0 and 5), season integer not null default 1 check(season between 1 and 10000), episode integer not null default 1 check(episode between 1 and 10000), release_at timestamptz, reminder_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.watchlist_items to authenticated;
grant all on public.watchlist_items to service_role;
alter table public.watchlist_items enable row level security;
create policy owner_read on public.watchlist_items for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.watchlist_items for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.watchlist_items for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.watchlist_items for delete to authenticated using(user_id=(select auth.uid()));
create index watchlist_items_owner_idx on public.watchlist_items(user_id,created_at desc,id);
create trigger stamp_updated before update on public.watchlist_items for each row execute function public.update_updated_at_column();

create table public.gratitude_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 entry_date date not null default current_date, moment_one text not null default '', moment_two text not null default '', moment_three text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.gratitude_entries to authenticated;
grant all on public.gratitude_entries to service_role;
alter table public.gratitude_entries enable row level security;
create policy owner_read on public.gratitude_entries for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.gratitude_entries for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.gratitude_entries for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.gratitude_entries for delete to authenticated using(user_id=(select auth.uid()));
create index gratitude_entries_owner_idx on public.gratitude_entries(user_id,created_at desc,id);
create trigger stamp_updated before update on public.gratitude_entries for each row execute function public.update_updated_at_column();

create table public.personal_bills (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 amount_cents integer not null default 0 check(amount_cents between 0 and 100000000), billing_interval text not null default 'monthly' check(billing_interval in ('weekly','monthly','quarterly','yearly')), due_at timestamptz not null, reminder_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_bills to authenticated;
grant all on public.personal_bills to service_role;
alter table public.personal_bills enable row level security;
create policy owner_read on public.personal_bills for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_bills for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_bills for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_bills for delete to authenticated using(user_id=(select auth.uid()));
create index personal_bills_owner_idx on public.personal_bills(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_bills for each row execute function public.update_updated_at_column();

create table public.favorite_places (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 latitude double precision not null check(latitude between -90 and 90), longitude double precision not null check(longitude between -180 and 180), city text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.favorite_places to authenticated;
grant all on public.favorite_places to service_role;
alter table public.favorite_places enable row level security;
create policy owner_read on public.favorite_places for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.favorite_places for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.favorite_places for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.favorite_places for delete to authenticated using(user_id=(select auth.uid()));
create index favorite_places_owner_idx on public.favorite_places(user_id,created_at desc,id);
create trigger stamp_updated before update on public.favorite_places for each row execute function public.update_updated_at_column();

create table public.personal_plants (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 exposure text not null default '', watering_days integer not null default 7 check(watering_days between 1 and 365), last_watered_at timestamptz not null default now(), reminder_enabled boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_plants to authenticated;
grant all on public.personal_plants to service_role;
alter table public.personal_plants enable row level security;
create policy owner_read on public.personal_plants for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_plants for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_plants for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_plants for delete to authenticated using(user_id=(select auth.uid()));
create index personal_plants_owner_idx on public.personal_plants(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_plants for each row execute function public.update_updated_at_column();

create table public.personal_books (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 author text not null default '', status text not null default 'planned' check(status in ('planned','progress','done','buy')), pages_total integer not null default 0 check(pages_total between 0 and 1000000), pages_read integer not null default 0 check(pages_read between 0 and pages_total), rating integer not null default 0 check(rating between 0 and 5), quotation text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_books to authenticated;
grant all on public.personal_books to service_role;
alter table public.personal_books enable row level security;
create policy owner_read on public.personal_books for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_books for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_books for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_books for delete to authenticated using(user_id=(select auth.uid()));
create index personal_books_owner_idx on public.personal_books(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_books for each row execute function public.update_updated_at_column();

create table public.favorite_team_matches (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 sport text not null default '', opponent text not null default '', match_at timestamptz not null, result text not null default '', standings text not null default '', reminder_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.favorite_team_matches to authenticated;
grant all on public.favorite_team_matches to service_role;
alter table public.favorite_team_matches enable row level security;
create policy owner_read on public.favorite_team_matches for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.favorite_team_matches for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.favorite_team_matches for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.favorite_team_matches for delete to authenticated using(user_id=(select auth.uid()));
create index favorite_team_matches_owner_idx on public.favorite_team_matches(user_id,created_at desc,id);
create trigger stamp_updated before update on public.favorite_team_matches for each row execute function public.update_updated_at_column();

create table public.weekly_meals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 week_start date not null, weekday integer not null check(weekday between 0 and 6), meal_slot text not null default 'lunch' check(meal_slot in ('lunch','dinner')), ingredients text[] not null default '{}', unique(user_id,week_start,weekday,meal_slot),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.weekly_meals to authenticated;
grant all on public.weekly_meals to service_role;
alter table public.weekly_meals enable row level security;
create policy owner_read on public.weekly_meals for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.weekly_meals for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.weekly_meals for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.weekly_meals for delete to authenticated using(user_id=(select auth.uid()));
create index weekly_meals_owner_idx on public.weekly_meals(user_id,created_at desc,id);
create trigger stamp_updated before update on public.weekly_meals for each row execute function public.update_updated_at_column();

create table public.personal_checklists (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 items jsonb not null default '[]'::jsonb check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=200),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_checklists to authenticated;
grant all on public.personal_checklists to service_role;
alter table public.personal_checklists enable row level security;
create policy owner_read on public.personal_checklists for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_checklists for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_checklists for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_checklists for delete to authenticated using(user_id=(select auth.uid()));
create index personal_checklists_owner_idx on public.personal_checklists(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_checklists for each row execute function public.update_updated_at_column();


-- Notifications use the existing reminders/Telfy delivery path and its access rules.
create function public.sync_personal_reminder() returns trigger language plpgsql security invoker set search_path=public as $$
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
revoke all on function public.sync_personal_reminder() from public,anon;
grant execute on function public.sync_personal_reminder() to authenticated,service_role;

create trigger sync_reminder after insert or update or delete on public.personal_countdowns for each row execute function public.sync_personal_reminder();
create trigger sync_reminder after insert or update or delete on public.watchlist_items for each row execute function public.sync_personal_reminder();
create trigger sync_reminder after insert or update or delete on public.personal_bills for each row execute function public.sync_personal_reminder();
create trigger sync_reminder after insert or update or delete on public.personal_plants for each row execute function public.sync_personal_reminder();
create trigger sync_reminder after insert or update or delete on public.favorite_team_matches for each row execute function public.sync_personal_reminder();

create function public.personal_bill_totals() returns jsonb language sql stable security invoker set search_path=public as $$
 select jsonb_build_object('monthly_cents',coalesce(round(sum(amount_cents::numeric * case billing_interval when 'weekly' then 52.0/12 when 'quarterly' then 1.0/3 when 'yearly' then 1.0/12 else 1 end)),0), 'yearly_cents',coalesce(round(sum(amount_cents::numeric * case billing_interval when 'weekly' then 52 when 'quarterly' then 4 when 'yearly' then 1 else 12 end)),0)) from public.personal_bills where user_id=(select auth.uid());
$$;
revoke all on function public.personal_bill_totals() from public,anon;
grant execute on function public.personal_bill_totals() to authenticated;

create function public.weekly_menu_to_grocery(_week date) returns integer language plpgsql security invoker set search_path=public as $$
declare inserted integer; owner uuid := auth.uid();
begin
 if owner is null then raise exception 'Authentication required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(owner::text,0));
 insert into public.grocery_items(user_id,name)
 select owner, min(btrim(ingredient)) from public.weekly_meals m cross join lateral unnest(m.ingredients) ingredient
 where m.user_id=owner and m.week_start=_week and length(btrim(ingredient)) between 1 and 200
 and not exists(select 1 from public.grocery_items g where g.user_id=owner and not g.is_deleted and not g.is_bought and lower(btrim(g.name))=lower(btrim(ingredient)))
 group by lower(btrim(ingredient));
 get diagnostics inserted = row_count;
 return inserted;
end $$;
revoke all on function public.weekly_menu_to_grocery(date) from public,anon;
grant execute on function public.weekly_menu_to_grocery(date) to authenticated;
