import { useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import geminiAiBanner from "@/assets/gemini-ai-banner.png";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import FunctionsShowcase from "@/components/FunctionsShowcase";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import CTASection from "@/components/CTASection";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const interacted = useRef(false);

  useEffect(() => {
    const cancel = () => { interacted.current = true; };
    window.addEventListener("scroll", cancel, { once: true });
    window.addEventListener("touchmove", cancel, { once: true });

    const timer = setTimeout(() => {
      if (!interacted.current) navigate("/home");
    }, 3000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", cancel);
      window.removeEventListener("touchmove", cancel);
    };
  }, [navigate]);

  const handleAccedi = () => navigate("/home");

  return (
    <div className="min-h-screen bg-background">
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
      <CTASection />
      <Footer />
    </div>
  );
};

export default Index;
