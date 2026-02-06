import { useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import CTASection from "@/components/CTASection";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import WakeWordListener from "@/components/WakeWordListener";
import DashboardModal from "@/components/DashboardModal";
import { useReminderNotifications } from "@/hooks/useReminderNotifications";
import { useWelcomeGreeting } from "@/hooks/useWelcomeGreeting";

const Index = () => {
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  
  // Attiva il sistema di notifiche vocali per i promemoria
  useReminderNotifications();
  
  // Saluto vocale all'apertura dell'app
  useWelcomeGreeting();

  const handleOpenDashboard = () => {
    setIsDashboardOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar onAccediClick={handleOpenDashboard} />
      <HeroSection />
      <FeaturesSection />
      <MemoriesSection />
      <EternalSection />
      <PricingSection />
      <CTASection />
      <Footer />
      
      {/* Wake Word Listener - attivazione vocale */}
      <WakeWordListener onActivate={handleOpenDashboard} />
      
      {/* Dashboard Modal */}
      <DashboardModal 
        isOpen={isDashboardOpen} 
        onClose={() => setIsDashboardOpen(false)} 
      />
    </div>
  );
};

export default Index;
