REVOKE EXECUTE ON FUNCTION public.admin_get_subscriptions() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_subscription(uuid, text, integer, numeric) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_get_settings() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_update_setting(text, jsonb) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_get_profiles() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_get_stats() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.verify_health_otp(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.verify_heir_otp(text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.increment_faq_counter(uuid, text) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.admin_get_subscriptions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription(uuid, text, integer, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_settings() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_setting(text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_health_otp(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_heir_otp(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_faq_counter(uuid, text) TO authenticated;