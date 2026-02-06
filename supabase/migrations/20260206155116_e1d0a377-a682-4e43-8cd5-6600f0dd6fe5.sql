
-- Grant SELECT on auth.users to authenticated role so storage can verify ownership
GRANT SELECT ON auth.users TO authenticated;
