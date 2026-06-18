
UPDATE auth.users
SET 
  encrypted_password = crypt('AppleReview2026!', gen_salt('bf')),
  email_confirmed_at = COALESCE(email_confirmed_at, now()),
  updated_at = now(),
  banned_until = NULL
WHERE email = 'review@eterny.demo';

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'review@eterny.demo';
  IF v_user_id IS NULL THEN RETURN; END IF;

  UPDATE public.subscriptions
  SET is_active = false, updated_at = now()
  WHERE user_id = v_user_id AND is_active = true;

  INSERT INTO public.subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at, is_active)
  VALUES (v_user_id, 'uranio', 120, 70, now(), now() + interval '1 year', true);
END $$;
