
-- Disattiva tutti gli abbonamenti esistenti per l'account reviewer
UPDATE public.subscriptions
SET is_active = false, updated_at = now()
WHERE user_id = 'bef0dc7b-a101-4388-b493-6e2f358420cb';

-- Crea un nuovo abbonamento FROZEN attivo (scaduto, così FrozenPlans mostra tutti gli IAP)
INSERT INTO public.subscriptions (user_id, plan, is_active, starts_at, expires_at, storage_limit_gb, price_yearly, created_at, updated_at)
VALUES (
  'bef0dc7b-a101-4388-b493-6e2f358420cb',
  'frozen',
  true,
  now() - interval '60 days',
  now() - interval '1 day',
  1,
  0,
  now(),
  now()
);
