import { useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import WakeWordListener from "@/components/WakeWordListener";
import DashboardModal from "@/components/DashboardModal";

const Index = () => {
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);

  const handleWakeWordActivation = () => {
    setIsDashboardOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <MemoriesSection />
      <EternalSection />
      <CTASection />
      <Footer />
      
      {/* Wake Word Listener - attivazione vocale */}
      <WakeWordListener onActivate={handleWakeWordActivation} />
      
      {/* Dashboard Modal */}
      <DashboardModal 
        isOpen={isDashboardOpen} 
        onClose={() => setIsDashboardOpen(false)} 
      />
    </div>
  );
};

export default Index;
