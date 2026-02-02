import { useState } from "react";
import { Camera, Heart } from "lucide-react";
import MemoryUploader from "./MemoryUploader";
import MemoryGallery from "./MemoryGallery";
import { useLanguage } from "@/hooks/useLanguage";

const MemoriesSection = () => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { t } = useLanguage();

  const handleUploadComplete = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <section id="memories" className="py-24 relative">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-20" />
      <div className="absolute top-1/2 left-0 w-96 h-96 rounded-full bg-accent/10 blur-[120px]" />
      <div className="absolute top-1/4 right-0 w-96 h-96 rounded-full bg-primary/10 blur-[120px]" />

      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-primary glow-primary mb-6">
            <Camera className="h-8 w-8 text-primary-foreground" />
          </div>
          
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">
            {t('memories.title')} <span className="text-gradient">{t('memories.title.highlight')}</span> {t('memories.title.end')}
          </h2>
          
          <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
            {t('memories.description')}
          </p>

          {/* Upload Button */}
          <MemoryUploader onUploadComplete={handleUploadComplete} />
        </div>

        {/* Gallery */}
        <div className="mt-16">
          <div className="flex items-center gap-2 mb-6">
            <Heart className="h-5 w-5 text-primary" />
            <h3 className="font-display text-xl font-semibold">{t('memories.gallery')}</h3>
          </div>
          
          <MemoryGallery refreshTrigger={refreshTrigger} />
        </div>
      </div>
    </section>
  );
};

export default MemoriesSection;
