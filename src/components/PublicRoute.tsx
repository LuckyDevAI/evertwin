import { useEffect } from "react";

/**
 * PublicRoute — marks a route as freely accessible (Apple Guideline 5.1.1(v)).
 *
 * Wrap any page that MUST never redirect to /login, even when:
 *  - The session is absent or expired
 *  - A child component calls supabase.auth.getSession() / getUser()
 *  - Legal documents have not yet been accepted
 *  - The onboarding flow has not been completed
 *
 * It sets a global flag (`window.__PUBLIC_ROUTE__`) that other guards
 * (LegalGuard, RoleGuard, onboarding gate) can check before issuing a
 * redirect. This is a defensive measure: the App router already excludes
 * these paths from auth guards, but the flag prevents regressions from
 * future global redirect logic.
 */
interface Props {
  children: React.ReactNode;
}

const PublicRoute = ({ children }: Props) => {
  useEffect(() => {
    (window as unknown as { __PUBLIC_ROUTE__?: boolean }).__PUBLIC_ROUTE__ = true;
    return () => {
      (window as unknown as { __PUBLIC_ROUTE__?: boolean }).__PUBLIC_ROUTE__ = false;
    };
  }, []);

  return <>{children}</>;
};

export default PublicRoute;
