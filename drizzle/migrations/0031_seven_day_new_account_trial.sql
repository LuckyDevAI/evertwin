CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO public.subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at)
  VALUES (NEW.id, 'free', 1, 0, now(), now() + interval '7 days');

  RETURN NEW;
END;
$function$;
