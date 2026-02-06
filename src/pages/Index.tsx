import { useState, useCallback } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import MemoriesSection from "@/components/MemoriesSection";
import EternalSection from "@/components/EternalSection";
import CTASection from "@/components/CTASection";
import PricingSection from "@/components/PricingSection";
import Footer from "@/components/Footer";
import VoiceCommandListener from "@/components/VoiceCommandListener";
import DashboardModal from "@/components/DashboardModal";
import { useReminderNotifications } from "@/hooks/useReminderNotifications";
import { useWelcomeGreeting } from "@/hooks/useWelcomeGreeting";

const Index = () => {
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  
  useReminderNotifications();
  useWelcomeGreeting();

  const handleOpenDashboard = useCallback(() => {
    setIsDashboardOpen(true);
  }, []);

  const handleNavigateTab = useCallback((tab: string) => {
    setPendingTab(tab);
    setIsDashboardOpen(true);
  }, []);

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
      
      <VoiceCommandListener 
        onOpenDashboard={handleOpenDashboard}
        onNavigateTab={handleNavigateTab}
      />
      
      <DashboardModal 
        isOpen={isDashboardOpen} 
        onClose={() => setIsDashboardOpen(false)}
        initialTab={pendingTab}
        onTabConsumed={() => setPendingTab(null)}
      />
    </div>
  );
};

export default Index;
