import { useEffect } from "react";
import AuthForm from "@/components/AuthForm";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { OAUTH_PENDING_KEY, recordSessionStart } from "@/lib/authSession";
import SEOHead from "@/components/SEOHead";

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const isSafeRedirect = (value: string | null): value is string => {
    if (!value) return false;
    // Must be a relative path starting with a single "/"
    if (!value.startsWith("/")) return false;
    // Block protocol-relative ("//evil.com") and backslash tricks ("/\evil.com")
    if (value.startsWith("//") || value.startsWith("/\\")) return false;
    // Block any embedded scheme (e.g. "/http://...", "/javascript:...")
    if (/^\/[a-z][a-z0-9+.-]*:/i.test(value)) return false;
    // Block control characters / whitespace that some browsers normalize
    if (/[\s\x00-\x1f]/.test(value)) return false;
    return true;
  };
  // Strip any ?tab= from the redirect so users always land on the Home dashboard
  // after login (not on the last opened function like "AI in locale").
  const stripTabParam = (path: string): string => {
    try {
      const [route, query] = path.split("?");
      if (!query) return path;
      const params = new URLSearchParams(query);
      params.delete("tab");
      const rest = params.toString();
      return rest ? `${route}?${rest}` : route;
    } catch {
      return path;
    }
  };
  const rawRedirect = isSafeRedirect(redirectParam) ? redirectParam : "/home";
  const safeRedirect = stripTabParam(rawRedirect);

  // If returning from OAuth redirect, check for existing session immediately
  useEffect(() => {
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    // Consume any OAuth payload stashed by the early cleanup in main.tsx
    const consumeStashedOAuth = async (): Promise<boolean> => {
      try {
        const raw = sessionStorage.getItem("eterny_oauth_payload");
        if (!raw) return false;
        sessionStorage.removeItem("eterny_oauth_payload");
        const payload = JSON.parse(raw) as Record<string, string>;
        if (payload.access_token && payload.refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token: payload.access_token,
            refresh_token: payload.refresh_token,
          });
          if (!error) return true;
          console.warn("[OAuth] setSession failed:", error.message);
        }
      } catch (e) {
        console.warn("[OAuth] consume failed:", e);
      }
      return false;
    };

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

    (async () => {
      await consumeStashedOAuth();
      await checkSession();
    })();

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
      <SEOHead
        title="Accedi"
        description="Accedi al tuo account Gemello AGI per gestire memorie, voce ed eredità digitale."
        path="/login"
        noindex
      />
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
