import SEOHead from "@/components/SEOHead";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarfieldBackground from "@/components/StarfieldBackground";
import PricingSection from "@/components/PricingSection";

const Plans = () => {
  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="Piani e Abbonamenti"
        description="Scegli il piano Gemello AGI: dalla versione gratuita ai piani lifetime con storage fino a 1 TB."
        path="/plans"
      />
      <StarfieldBackground />
      <Navbar />
      <div className="relative z-10 pt-20">
        <PricingSection />
      </div>
      <Footer />
    </div>
  );
};

export default Plans;
