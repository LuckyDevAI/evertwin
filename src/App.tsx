import { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import RoleGuard from "./components/RoleGuard";
import { useOneSignal } from "./hooks/useOneSignal";
import NativeBottomNav from "./components/NativeBottomNav";
import OnboardingScreen, { ONBOARDING_KEY } from "./components/OnboardingScreen";
import NativeSplashScreen, { SPLASH_KEY } from "./components/NativeSplashScreen";
import PageTransition from "./components/PageTransition";
import { isNativeApp } from "./hooks/useIsNativeApp";

const Index = lazy(() => import("./pages/Index"));
const Home = lazy(() => import("./pages/Home"));
const HeirViewer = lazy(() => import("./pages/HeirViewer"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const SubscriptionsDashboard = lazy(() => import("./pages/SubscriptionsDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Install = lazy(() => import("./pages/Install"));
const Store = lazy(() => import("./pages/Store"));
const Plans = lazy(() => import("./pages/Plans"));
const FAQ = lazy(() => import("./pages/FAQ"));
const Backups = lazy(() => import("./pages/Backups"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyEula = lazy(() => import("./pages/PrivacyEula"));
const Sitemap = lazy(() => import("./pages/Sitemap"));
const Login = lazy(() => import("./pages/Login"));
const CsaePolicy = lazy(() => import("./pages/CsaePolicy"));

const queryClient = new QueryClient();

const AppInner = () => {
  useOneSignal();
  return null;
};

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <PageTransition key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Index />} />
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/viewer" element={<HeirViewer />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<RoleGuard requiredRole="admin"><AdminDashboard /></RoleGuard>} />
          <Route path="/manager" element={<RoleGuard requiredRole="manager"><ManagerDashboard /></RoleGuard>} />
          <Route path="/abbonamenti" element={<RoleGuard requiredRole="admin"><SubscriptionsDashboard /></RoleGuard>} />
          <Route path="/install" element={<Install />} />
          <Route path="/store" element={<Store />} />
          <Route path="/plans" element={<Plans />} />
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
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
    </AnimatePresence>
  );
};

const App = () => {
  const [showOnboarding, setShowOnboarding] = useState(
    () => !localStorage.getItem(ONBOARDING_KEY)
  );

  const showSplash = isNativeApp() && !sessionStorage.getItem(SPLASH_KEY);
  const [splashDone, setSplashDone] = useState(!showSplash);

  const handleSplashComplete = useCallback(() => setSplashDone(true), []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppInner />
        <Toaster />
        <Sonner />

        {/* Native splash screen (once per session) */}
        {!splashDone && (
          <NativeSplashScreen onComplete={handleSplashComplete} />
        )}

        {/* Onboarding (once ever) */}
        {splashDone && showOnboarding && (
          <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
        )}

        <BrowserRouter>
          <NativeBottomNav />
          <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
            <AnimatedRoutes />
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
