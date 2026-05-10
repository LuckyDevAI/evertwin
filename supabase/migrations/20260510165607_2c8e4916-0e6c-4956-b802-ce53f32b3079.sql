
-- Tighten profile-avatars SELECT policy to owner-only
DROP POLICY IF EXISTS "Authenticated users can view avatar images" ON storage.objects;

CREATE POLICY "Users can view their own avatar"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'profile-avatars'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- Revoke EXECUTE on all SECURITY DEFINER functions from anon/public
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.check_webauthn_challenge_rate_limit() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.cleanup_expired_webauthn_challenges() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.enforce_blog_comment_moderation() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.enforce_blog_moderation() FROM anon, public;
