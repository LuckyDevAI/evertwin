import type { LocalizedLang } from "@/lib/localeRoutes";
import SEOHead from "@/components/SEOHead";
import AuthForm from "@/components/AuthForm";
import GoldBrandTitle from "@/components/GoldBrandTitle";
import HeroSection from "@/components/HeroSection";
import DataTrustSection from "@/components/DataTrustSection";
import FeaturesSection from "@/components/FeaturesSection";
import FunctionsShowcase from "@/components/FunctionsShowcase";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import StarfieldBackground from "@/components/StarfieldBackground";
import { Suspense, lazy, useEffect, useState } from "react";

import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { OAUTH_PENDING_KEY, recordSessionStart } from "@/lib/authSession";

const ImmortalityScene = lazy(() => import("@/components/ImmortalityScene"));

const Index = ({ lang }: { lang?: LocalizedLang } = {}) => {
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  // Redirect authenticated users to /home
  useEffect(() => {
    let oauthPollTimer: ReturnType<typeof setInterval> | null = null;
    const pendingStartedAt = Number(localStorage.getItem(OAUTH_PENDING_KEY) || 0);
    const oauthPending = pendingStartedAt > 0 && Date.now() - pendingStartedAt < 120_000;
    if (pendingStartedAt && !oauthPending) localStorage.removeItem(OAUTH_PENDING_KEY);
    const landingFallbackTimer = window.setTimeout(() => setChecked(true), 6500);

    const handleSession = (session: { user?: unknown } | null) => {
      if (session?.user) {
        recordSessionStart();
        localStorage.removeItem(OAUTH_PENDING_KEY);
        window.clearTimeout(landingFallbackTimer);
        if (oauthPollTimer) clearInterval(oauthPollTimer);
        navigate("/home", { replace: true });
      } else {
        setChecked(true);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" && !session?.user) return;
      handleSession(session);
    });

    (async () => {
      // OAuth is completed globally before this page mounts.
      try {
        let { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          const { restoreDurableSession } = await import("@/lib/durableSession");
          if (await restoreDurableSession()) ({ data: { session } } = await supabase.auth.getSession());
        }
        handleSession(session);
      } catch {
        setChecked(true);
      }
    })();

    // If returning from OAuth on native, poll for session aggressively
    if (oauthPending) {
      let attempts = 0;
      oauthPollTimer = setInterval(async () => {
        attempts++;
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          recordSessionStart();
          localStorage.removeItem(OAUTH_PENDING_KEY);
          if (oauthPollTimer) clearInterval(oauthPollTimer);
          navigate("/home", { replace: true });
        } else if (attempts > 15) {
          // After ~15 seconds, give up and show landing page
          localStorage.removeItem(OAUTH_PENDING_KEY);
          if (oauthPollTimer) clearInterval(oauthPollTimer);
          setChecked(true);
        }
      }, 1000);
    }

    return () => {
      subscription.unsubscribe();
      window.clearTimeout(landingFallbackTimer);
      if (oauthPollTimer) clearInterval(oauthPollTimer);
    };
  }, [navigate]);

  if (!checked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        path={lang ? `/${lang}/` : "/"}
        lang={lang}
        {...(lang === "en" ? { title: "Your Digital Twin Forever", description: "Gemello AGI: your intelligent digital twin. Archive memories, clone your voice and leave an eternal digital legacy for future generations." } : {})}
      />
      <StarfieldBackground />
      <div className="fixed inset-0 z-0 opacity-80 pointer-events-none">
        <Suspense fallback={null}>
          <ImmortalityScene />
        </Suspense>
      </div>
      <div className="relative z-10">
        <div className="w-full bg-transparent">
          <GoldBrandTitle />
        </div>
        <section aria-label="Accesso" className="px-4 pb-6 sm:px-6">
          <AuthForm variant="landing" />
        </section>
        {/* Navbar removed from landing */}
        <HeroSection />
        <DataTrustSection />
        <FeaturesSection />
        <FunctionsShowcase />
        <MemoriesSection />
        <EternalSection />
        <PricingSection />
        <Footer />
      </div>
    </div>
  );
};

export default Index;
