import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import CTASection from "@/components/CTASection";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => navigate("/home"), 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  const handleAccedi = () => navigate("/home");

  return (
    <div className="min-h-screen bg-background">
      <Navbar onAccediClick={handleAccedi} />
      <HeroSection />
      <FeaturesSection />
      <MemoriesSection />
      <EternalSection />
      <PricingSection />
      <CTASection />
      <Footer />
    </div>
  );
};

export default Index;
