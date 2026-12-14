import { LOCALIZED_LANGS, getRouteLanguage, localizedPath } from "@/lib/localeRoutes";
import { lazy, Suspense, useState, useCallback, useEffect, Component, ReactNode } from "react"; // force rebuild
import { Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import RoleGuard from "./components/RoleGuard";
import LegalGuard from "./components/LegalGuard";
import PublicRoute from "./components/PublicRoute";
import { useOneSignal } from "./hooks/useOneSignal";
import { useSessionKeepAlive } from "./hooks/useSessionKeepAlive";
import { useForceSync } from "./hooks/useForceSync";
import { NotificationBadgeSync } from "./hooks/useNotificationBadges";
import TelfyRuntime from "./components/telfy/TelfyRuntime";
import OAuthSessionGate from "./components/OAuthSessionGate";
import { BiometricGate } from "./components/BiometricGate";


import NativeBottomNav from "./components/NativeBottomNav";
import OnboardingScreen, { ONBOARDING_KEY } from "./components/OnboardingScreen";
import NativeSplashScreen, { SPLASH_KEY } from "./components/NativeSplashScreen";
import AIConsentDialog from "./components/AIConsentDialog";
import PermissionsWelcome from "./components/PermissionsWelcome";
import { isNativeApp } from "./hooks/useIsNativeApp";

const Index = lazy(() => import("./pages/Index"));
const LocalizedPage = lazy(() => import("./pages/LocalizedPage"));
const Home = lazy(() => import("./pages/Home"));
const HeirViewer = lazy(() => import("./pages/HeirViewer"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminCheck = lazy(() => import("./pages/AdminCheck"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const SubscriptionsDashboard = lazy(() => import("./pages/SubscriptionsDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Download = lazy(() => import("./pages/Download"));
const Install = lazy(() => import("./pages/Install"));
const Store = lazy(() => import("./pages/Store"));
const Plans = lazy(() => import("./pages/Plans"));
const MyPlan = lazy(() => import("./pages/MyPlan"));
const FAQ = lazy(() => import("./pages/FAQ"));
const Backups = lazy(() => import("./pages/Backups"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyEula = lazy(() => import("./pages/PrivacyEula"));
const Sitemap = lazy(() => import("./pages/Sitemap"));
const Login = lazy(() => import("./pages/Login"));
const CsaePolicy = lazy(() => import("./pages/CsaePolicy"));
const Gift = lazy(() => import("./pages/Gift"));
const AdminBanners = lazy(() => import("./pages/AdminBanners"));
const Explore = lazy(() => import("./pages/Explore"));
const IosIapInfo = lazy(() => import("./pages/IosIapInfo"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const DataDeletion = lazy(() => import("./pages/DataDeletion"));
const DataHome = lazy(() => import("./pages/DataHome"));

const queryClient = new QueryClient();

const isLovablePreview = () => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host.startsWith("id-preview--") || window.location.search.includes("__lovable");
};

const safeLocalGet = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeLocalSet = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

const safeSessionGet = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSessionSet = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

const AppRouteFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center px-6 text-center">
    <div className="space-y-4">
      <div className="mx-auto w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <div>
        <p className="text-base font-semibold text-foreground">Gemello AGI</p>
        <p className="text-sm text-muted-foreground">Caricamento…</p>
      </div>
    </div>
  </div>
);

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("App render failed:", error);
  }

  render() {
    if (this.state.hasError) {
      const routeLanguage = getRouteLanguage(window.location.pathname);
      const english = routeLanguage ? routeLanguage === 'en' : /^(www\.)?evertwin\.ai$/.test(window.location.hostname);
      return (
        <div className="min-h-screen bg-background flex items-center justify-center px-6 text-center">
          <div className="max-w-sm space-y-5 rounded-2xl border border-primary/20 bg-card p-6 shadow-lg">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              G
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Gemello AGI</h1>
              <p className="text-sm text-muted-foreground">
                {english ? 'The screen was protected from a temporary error. Reload or go to Home.' : 'La schermata è stata protetta da un errore temporaneo. Ricarica oppure torna alla Home.'}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <Button onClick={() => window.location.reload()} className="w-full">
                {english ? 'Reload' : 'Ricarica'}
              </Button>
              <Button variant="outline" onClick={() => { window.location.href = routeLanguage ? localizedPath(routeLanguage) : "/"; }} className="w-full">
                {english ? 'Go to Home' : 'Vai alla Home'}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const AppInner = () => {
  useOneSignal();
  useSessionKeepAlive();
  useForceSync();

  useEffect(() => {
    // Read-only periodic check of location/mic/camera/notification permissions,
    // saved to the account only when they change. Never opens a system prompt.
    let stop: (() => void) | undefined;
    let cancelled = false;
    void import("@/lib/permissionMonitor").then(({ startPermissionMonitor }) => {
      if (!cancelled) stop = startPermissionMonitor();
    });
    return () => { cancelled = true; stop?.(); };
  }, []);

  useEffect(() => {
    // Keep a durable copy of the session (cookie + IndexedDB) so a WebView
    // storage wipe on native iOS can never log the user out.
    let stopWatch: (() => void) | undefined;
    void import("@/lib/durableSession").then(({ watchDurableSession }) => {
      stopWatch = watchDurableSession();
    });
    return () => stopWatch?.();
  }, []);

  useEffect(() => {
    // Global auth listener: ensures the 30-day rolling window is recorded
    // regardless of which route captures the OAuth callback (Apple/Google
    // redirects on native iOS often land directly on /home, bypassing /login).
    let mounted = true;
    (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      const { recordSessionStart, clearSessionStart } = await import("@/lib/authSession");
      const claimHeirSlots = () => {
        // Permanently bind any heir invitations addressed to this verified
        // email to the current account, so heir access can never be hijacked
        // later by someone registering the same address.
        void supabase.rpc("claim_heir_slots").then(() => {}, () => {});
      };
      const { data: { session } } = await supabase.auth.getSession();
      if (mounted && session?.user) { recordSessionStart(); claimHeirSlots(); }
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          if (s?.user) { recordSessionStart(); if (event === "SIGNED_IN") claimHeirSlots(); }
        } else if (event === "SIGNED_OUT") {
          clearSessionStart();
        }
      });

      return () => subscription.unsubscribe();
    })();
    return () => { mounted = false; };
  }, []);
  return null;
};


/** Routes that should never show onboarding/splash overlays */
const PUBLIC_ROUTES = ["/", ...LOCALIZED_LANGS.map((l) => `/${l}`), "/explore", "/plans", "/gift", "/faq", "/contact", "/privacy-eula", "/privacy", "/privacy-terms", "/privacy-policy", "/eula", "/sitemap", "/install", "/store", "/download", "/login", "/csae-policy", "/reset-password", "/viewer", "/admin-check", "/ios-iap-info", "/delete-account", "/i-miei-dati"];

const AnimatedRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<PublicRoute><Index /></PublicRoute>} />
      {LOCALIZED_LANGS.flatMap((l) => [
        <Route key={l} path={`/${l}`} element={<PublicRoute><LocalizedPage lang={l} suffix="/"><Index /></LocalizedPage></PublicRoute>} />,
        <Route key={`${l}-plans`} path={`/${l}/plans`} element={<PublicRoute><LocalizedPage lang={l} suffix="/plans"><Plans /></LocalizedPage></PublicRoute>} />,
        <Route key={`${l}-faq`} path={`/${l}/faq`} element={<PublicRoute><LocalizedPage lang={l} suffix="/faq"><FAQ /></LocalizedPage></PublicRoute>} />,
        <Route key={`${l}-privacy`} path={`/${l}/privacy`} element={<PublicRoute><LocalizedPage lang={l} suffix="/privacy"><PrivacyEula /></LocalizedPage></PublicRoute>} />,
      ])}
      <Route path="/landing" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<LegalGuard><Home /></LegalGuard>} />
      <Route path="/viewer" element={<PublicRoute><HeirViewer /></PublicRoute>} />
      <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
      <Route path="/admin" element={<RoleGuard requiredRole="admin"><LegalGuard><AdminDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/admin/banners" element={<RoleGuard requiredRole="admin"><LegalGuard><AdminBanners /></LegalGuard></RoleGuard>} />
      <Route path="/admin-check" element={<PublicRoute><AdminCheck /></PublicRoute>} />
      <Route path="/manager" element={<RoleGuard requiredRole="manager"><LegalGuard><ManagerDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/abbonamenti" element={<RoleGuard requiredRole="admin"><LegalGuard><SubscriptionsDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/install" element={<PublicRoute><Install /></PublicRoute>} />
      <Route path="/store" element={<PublicRoute><Store /></PublicRoute>} />
      <Route path="/download" element={<PublicRoute><Download /></PublicRoute>} />
      <Route path="/explore" element={<PublicRoute><Explore /></PublicRoute>} />
      <Route path="/i-miei-dati" element={<PublicRoute><DataHome /></PublicRoute>} />
      <Route path="/plans" element={<PublicRoute><Plans /></PublicRoute>} />
      <Route path="/my-plan" element={<MyPlan />} />
      <Route path="/faq" element={<PublicRoute><FAQ /></PublicRoute>} />
      <Route path="/backups" element={<Backups />} />
      <Route path="/contact" element={<PublicRoute><Contact /></PublicRoute>} />
      <Route path="/privacy-eula" element={<PublicRoute><PrivacyEula /></PublicRoute>} />
      <Route path="/privacy" element={<Navigate to="/privacy-eula" replace />} />
      <Route path="/privacy-terms" element={<Navigate to="/privacy-eula#terms" replace />} />
      <Route path="/privacy-policy" element={<Navigate to="/privacy-eula#privacy" replace />} />
      <Route path="/eula" element={<Navigate to="/privacy-eula#eula" replace />} />
      <Route path="/sitemap" element={<PublicRoute><Sitemap /></PublicRoute>} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/csae-policy" element={<PublicRoute><CsaePolicy /></PublicRoute>} />
      <Route path="/gift" element={<PublicRoute><Gift /></PublicRoute>} />
      <Route path="/ios-iap-info" element={<PublicRoute><IosIapInfo /></PublicRoute>} />
      <Route path="/delete-account" element={<PublicRoute><DataDeletion /></PublicRoute>} />
      <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const RouteTransition = () => {
  return <AnimatedRoutes />;
};

const OnboardingGate = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const isPublicRoute = PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + "/") || pathname.startsWith(r + "#"));
  const [showOnboarding, setShowOnboarding] = useState(
    () => !isPublicRoute && !isLovablePreview() && !safeLocalGet(ONBOARDING_KEY)
  );

  useEffect(() => {
    if (!isLovablePreview()) return;
    safeLocalSet(ONBOARDING_KEY, "true");
    safeSessionSet(SPLASH_KEY, "1");
    setShowOnboarding(false);
  }, []);

  useEffect(() => {
    if (isPublicRoute || isLovablePreview()) {
      setShowOnboarding(false);
      return;
    }

    let mounted = true;
    const safetyTimer = window.setTimeout(() => {
      if (!mounted) return;
      safeLocalSet(ONBOARDING_KEY, "true");
      setShowOnboarding(false);
    }, 3000);

    (async () => {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted && session?.user) {
          safeLocalSet(ONBOARDING_KEY, "true");
          setShowOnboarding(false);
        }
      } catch {
        if (mounted) setShowOnboarding(false);
      }
    })();

    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
    };
  }, [isPublicRoute]);

  const showSplash = !isLovablePreview() && !isPublicRoute && isNativeApp() && !safeSessionGet(SPLASH_KEY);
  const [splashDone, setSplashDone] = useState(!showSplash);
  const handleSplashComplete = useCallback(() => setSplashDone(true), []);

  if (isPublicRoute || isLovablePreview()) return <>{children}</>;

  return (
    <>
      {!splashDone && (
        <NativeSplashScreen onComplete={handleSplashComplete} />
      )}
      {splashDone && showOnboarding && (
        <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
      )}
      {children}
    </>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppErrorBoundary>
          <OAuthSessionGate>
          <BiometricGate>
          <AppInner />
          <Toaster />
          <Sonner />
          <AIConsentDialog />

          <BrowserRouter>
            <NotificationBadgeSync />
            <TelfyRuntime />
            <PermissionsWelcome />
            <OnboardingGate>
              <NativeBottomNav />
              <Suspense fallback={<AppRouteFallback />}>
                <RouteTransition />
              </Suspense>
            </OnboardingGate>
          </BrowserRouter>
          </BiometricGate>
          </OAuthSessionGate>
        </AppErrorBoundary>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
