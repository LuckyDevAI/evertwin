create table public.personal_restaurants (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 200),
 notes text not null default '' check(length(notes)<=10000),
 city text not null default '' check(length(city)<=200),
 address text not null default '' check(length(address)<=200),
 cuisine text not null default '' check(length(cuisine)<=200),
 favorite_dishes text not null default '' check(length(favorite_dishes)<=10000),
 rating integer not null default 0 check(rating between 0 and 5),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.personal_restaurants to authenticated;
grant all on public.personal_restaurants to service_role;
alter table public.personal_restaurants enable row level security;
create policy owner_read on public.personal_restaurants for select to authenticated using(user_id=(select auth.uid()));
create policy owner_insert on public.personal_restaurants for insert to authenticated with check(user_id=(select auth.uid()));
create policy owner_update on public.personal_restaurants for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy owner_delete on public.personal_restaurants for delete to authenticated using(user_id=(select auth.uid()));
create index personal_restaurants_owner_idx on public.personal_restaurants(user_id,created_at desc,id);
create trigger stamp_updated before update on public.personal_restaurants for each row execute function public.update_updated_at_column();