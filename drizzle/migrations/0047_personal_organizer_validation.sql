create function public.valid_personal_checklist(_items jsonb) returns boolean language sql immutable set search_path=public as $$
 select jsonb_typeof(_items)='array' and jsonb_array_length(_items) between 1 and 200 and
 coalesce((select bool_and(jsonb_typeof(item)='object' and jsonb_typeof(item->'id')='string' and length(item->>'id') between 1 and 100 and jsonb_typeof(item->'text')='string' and length(btrim(item->>'text')) between 1 and 2000 and jsonb_typeof(item->'done')='boolean') from jsonb_array_elements(_items) item),false) and
 (select count(distinct item->>'id')=count(*) from jsonb_array_elements(_items) item);
$$;
revoke all on function public.valid_personal_checklist(jsonb) from public,anon;
grant execute on function public.valid_personal_checklist(jsonb) to authenticated,service_role;
alter table public.personal_checklists add constraint valid_checklist_items check(public.valid_personal_checklist(items));
alter table public.weekly_meals add constraint monday_week_start check(extract(isodow from week_start)=1);
alter table public.weekly_meals add constraint bounded_ingredients check(cardinality(ingredients)<=200);
alter table public.gratitude_entries add constraint first_positive_moment check(length(btrim(moment_one)) between 1 and 10000);
