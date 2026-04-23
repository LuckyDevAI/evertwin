import { useEffect } from "react";
import AuthForm from "@/components/AuthForm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { OAUTH_PENDING_KEY, recordSessionStart } from "@/lib/authSession";

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const safeRedirect = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
    ? redirectParam
    : "/home";

  // If returning from OAuth redirect, check for existing session immediately
  useEffect(() => {
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    // Always check session on mount - user might already be signed in
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        recordSessionStart();
        localStorage.removeItem(OAUTH_PENDING_KEY);
        if (pollTimer) clearInterval(pollTimer);
        navigate(safeRedirect, { replace: true });
        return true;
      }
      return false;
    };

    checkSession();

    // Also listen for auth state changes (OAuth callback processing)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        recordSessionStart();
        localStorage.removeItem(OAUTH_PENDING_KEY);
        if (pollTimer) clearInterval(pollTimer);
        navigate(safeRedirect, { replace: true });
      }
    });

    // If OAuth was pending, poll aggressively
    const oauthPending = localStorage.getItem(OAUTH_PENDING_KEY);
    if (oauthPending) {
      let attempts = 0;
      pollTimer = setInterval(async () => {
        attempts++;
        const found = await checkSession();
        if (found || attempts > 20) {
          if (pollTimer) clearInterval(pollTimer);
          if (!found) localStorage.removeItem(OAUTH_PENDING_KEY);
        }
      }, 1000);
    }

    return () => {
      subscription.unsubscribe();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [navigate, safeRedirect]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground">Gemello Digitale</h1>
          <p className="text-muted-foreground mt-2">La tua eredità digitale</p>
        </div>
        <AuthForm onSuccess={() => navigate(safeRedirect)} />
      </div>
    </div>
  );
};

export default Login;
