create or replace function public.valid_personal_checklist(_items jsonb) returns boolean language sql immutable set search_path=public as $$
 select jsonb_typeof(_items)='array' and jsonb_array_length(_items) between 1 and 200 and
 coalesce((select bool_and(coalesce(jsonb_typeof(item)='object' and jsonb_typeof(item->'id')='string' and length(item->>'id') between 1 and 100 and jsonb_typeof(item->'text')='string' and length(btrim(item->>'text')) between 1 and 2000 and jsonb_typeof(item->'done')='boolean',false)) from jsonb_array_elements(_items) item),false) and
 (select count(distinct item->>'id')=count(*) from jsonb_array_elements(_items) item);
$$;
