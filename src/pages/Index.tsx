import Navbar from "@/components/Navbar";
import geminiAiBanner from "@/assets/gemini-ai-banner.png";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import FunctionsShowcase from "@/components/FunctionsShowcase";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import StarfieldBackground from "@/components/StarfieldBackground";
import { Suspense, lazy } from "react";

import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";

const ImmortalityScene = lazy(() => import("@/components/ImmortalityScene"));

const Index = () => {
  const navigate = useNavigate();

  const handleAccedi = () => navigate("/home");

  return (
    <div className="min-h-screen bg-background relative">
      <StarfieldBackground />
      <div className="fixed inset-0 z-0 opacity-80">
        <Suspense fallback={null}>
          <ImmortalityScene />
        </Suspense>
      </div>
      <div className="relative z-10">
        <div className="w-full">
          <img src={geminiAiBanner} alt="Gemini AI – Your AI Twin Forever" className="w-full h-auto object-cover" />
        </div>
        <Navbar onAccediClick={handleAccedi} />
        <HeroSection />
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
