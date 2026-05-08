create table if not exists public.voice_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  voice_uri text not null,
  lang text,
  rate float default 1.0,
  pitch float default 1.0,
  volume float default 1.0,
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.voice_profiles enable row level security;

drop policy if exists "Users can view own profiles" on public.voice_profiles;
drop policy if exists "Users can insert own profiles" on public.voice_profiles;
drop policy if exists "Users can update own profiles" on public.voice_profiles;
drop policy if exists "Users can delete own profiles" on public.voice_profiles;

create policy "Users can view own profiles" 
  on public.voice_profiles for select 
  using (auth.uid() = user_id);

create policy "Users can insert own profiles" 
  on public.voice_profiles for insert 
  with check (auth.uid() = user_id);

create policy "Users can update own profiles" 
  on public.voice_profiles for update 
  using (auth.uid() = user_id);

create policy "Users can delete own profiles" 
  on public.voice_profiles for delete 
  using (auth.uid() = user_id);

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists update_voice_profiles_updated_at on public.voice_profiles;

create trigger update_voice_profiles_updated_at
  before update on public.voice_profiles
  for each row
  execute function update_updated_at_column();

create index if not exists idx_voice_profiles_user_id on public.voice_profiles(user_id);
create index if not exists idx_voice_profiles_is_default on public.voice_profiles(is_default);