import { lazy, Suspense, useState, useCallback, useEffect } from "react"; // force rebuild
import { Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { motion } from "framer-motion";
import RoleGuard from "./components/RoleGuard";
import LegalGuard from "./components/LegalGuard";
import PublicRoute from "./components/PublicRoute";
import { useOneSignal } from "./hooks/useOneSignal";
import { useSessionKeepAlive } from "./hooks/useSessionKeepAlive";

import NativeBottomNav from "./components/NativeBottomNav";
import OnboardingScreen, { ONBOARDING_KEY } from "./components/OnboardingScreen";
import NativeSplashScreen, { SPLASH_KEY } from "./components/NativeSplashScreen";
import AIConsentDialog from "./components/AIConsentDialog";
import { isNativeApp } from "./hooks/useIsNativeApp";

const Index = lazy(() => import("./pages/Index"));
const Home = lazy(() => import("./pages/Home"));
const HeirViewer = lazy(() => import("./pages/HeirViewer"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminCheck = lazy(() => import("./pages/AdminCheck"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const SubscriptionsDashboard = lazy(() => import("./pages/SubscriptionsDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));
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

const queryClient = new QueryClient();

const isLovablePreview = () => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host.startsWith("id-preview--") || window.location.search.includes("__lovable");
};

const AppInner = () => {
  useOneSignal();
  useSessionKeepAlive();
  useEffect(() => {
    // Global auth listener: ensures the 30-day rolling window is recorded
    // regardless of which route captures the OAuth callback (Apple/Google
    // redirects on native iOS often land directly on /home, bypassing /login).
    let mounted = true;
    (async () => {
      const { supabase } = await import("@/integrations/supabase/client");
      const { recordSessionStart, clearSessionStart } = await import("@/lib/authSession");
      const { data: { session } } = await supabase.auth.getSession();
      if (mounted && session?.user) recordSessionStart();
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          if (s?.user) recordSessionStart();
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
const PUBLIC_ROUTES = ["/", "/explore", "/plans", "/gift", "/faq", "/contact", "/privacy-eula", "/privacy", "/privacy-terms", "/privacy-policy", "/eula", "/sitemap", "/install", "/store", "/login", "/csae-policy", "/reset-password", "/viewer", "/admin-check", "/ios-iap-info"];

const AnimatedRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<PublicRoute><Index /></PublicRoute>} />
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
      <Route path="/explore" element={<PublicRoute><Explore /></PublicRoute>} />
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
      <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const RouteTransition = () => {
  const location = useLocation();
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <AnimatedRoutes />
    </motion.div>
  );
};

const OnboardingGate = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(
    () => !localStorage.getItem(ONBOARDING_KEY)
  );

  useEffect(() => {
    if (!isLovablePreview()) return;
    localStorage.setItem(ONBOARDING_KEY, "true");
    sessionStorage.setItem(SPLASH_KEY, "1");
    setShowOnboarding(false);
  }, []);

  const showSplash = !isLovablePreview() && isNativeApp() && !sessionStorage.getItem(SPLASH_KEY);
  const [splashDone, setSplashDone] = useState(!showSplash);
  const handleSplashComplete = useCallback(() => setSplashDone(true), []);

  const isPublicRoute = PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + "/") || pathname.startsWith(r + "#"));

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
        <AppInner />
        <Toaster />
        <Sonner />
        <AIConsentDialog />

        <BrowserRouter>
          <OnboardingGate>
            <NativeBottomNav />
            <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
              <RouteTransition />
            </Suspense>
          </OnboardingGate>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
