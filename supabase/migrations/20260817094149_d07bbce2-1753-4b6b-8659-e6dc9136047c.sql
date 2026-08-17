REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_blog_moderation() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_blog_comment_moderation() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_webauthn_challenges() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_webauthn_challenge_rate_limit() FROM anon, authenticated;