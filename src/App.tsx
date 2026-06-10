import { lazy, Suspense, useState, useCallback } from "react"; // force rebuild
import { Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import RoleGuard from "./components/RoleGuard";
import LegalGuard from "./components/LegalGuard";
import PublicRoute from "./components/PublicRoute";
import { useOneSignal } from "./hooks/useOneSignal";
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

const queryClient = new QueryClient();

const AppInner = () => {
  useOneSignal();
  return null;
};

/** Routes that should never show onboarding/splash overlays */
const PUBLIC_ROUTES = ["/", "/explore", "/plans", "/gift", "/faq", "/contact", "/privacy-eula", "/privacy", "/privacy-terms", "/privacy-policy", "/eula", "/sitemap", "/install", "/store", "/login", "/csae-policy", "/reset-password", "/viewer", "/admin-check"];

const AnimatedRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/landing" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<LegalGuard><Home /></LegalGuard>} />
      <Route path="/viewer" element={<HeirViewer />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/admin" element={<RoleGuard requiredRole="admin"><LegalGuard><AdminDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/admin/banners" element={<RoleGuard requiredRole="admin"><LegalGuard><AdminBanners /></LegalGuard></RoleGuard>} />
      <Route path="/admin-check" element={<AdminCheck />} />
      <Route path="/manager" element={<RoleGuard requiredRole="manager"><LegalGuard><ManagerDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/abbonamenti" element={<RoleGuard requiredRole="admin"><LegalGuard><SubscriptionsDashboard /></LegalGuard></RoleGuard>} />
      <Route path="/install" element={<Install />} />
      <Route path="/store" element={<Store />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/plans" element={<Plans />} />
      <Route path="/my-plan" element={<MyPlan />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/backups" element={<Backups />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/privacy-eula" element={<PrivacyEula />} />
      <Route path="/privacy" element={<Navigate to="/privacy-eula" replace />} />
      <Route path="/privacy-terms" element={<Navigate to="/privacy-eula#terms" replace />} />
      <Route path="/privacy-policy" element={<Navigate to="/privacy-eula#privacy" replace />} />
      <Route path="/eula" element={<Navigate to="/privacy-eula#eula" replace />} />
      <Route path="/sitemap" element={<Sitemap />} />
      <Route path="/login" element={<Login />} />
      <Route path="/csae-policy" element={<CsaePolicy />} />
      <Route path="/gift" element={<Gift />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const OnboardingGate = ({ children }: { children: React.ReactNode }) => {
  const { pathname } = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(
    () => !localStorage.getItem(ONBOARDING_KEY)
  );

  const showSplash = isNativeApp() && !sessionStorage.getItem(SPLASH_KEY);
  const [splashDone, setSplashDone] = useState(!showSplash);
  const handleSplashComplete = useCallback(() => setSplashDone(true), []);

  const isPublicRoute = PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + "/") || pathname.startsWith(r + "#"));

  if (isPublicRoute) return <>{children}</>;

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
              <AnimatedRoutes />
            </Suspense>
          </OnboardingGate>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
