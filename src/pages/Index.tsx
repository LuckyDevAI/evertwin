import Navbar from "@/components/Navbar";
import gemelloDigitaleBanner from "@/assets/gemello-digitale-banner.webp";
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
      <div className="fixed inset-0 z-0 opacity-80 pointer-events-none">
        <Suspense fallback={null}>
          <ImmortalityScene />
        </Suspense>
      </div>
      <div className="relative z-10">
        <div className="w-full">
          <img src={gemelloDigitaleBanner} alt="Gemello Digitale – Sei tu la tua AI per sempre" className="w-full h-auto object-cover" width={1920} height={1080} fetchPriority="high" decoding="sync" />
        </div>
        {/* Navbar removed from landing */}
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
