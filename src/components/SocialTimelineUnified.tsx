import { Clock } from "lucide-react";
import SocialLinksManager from "./SocialLinksManager";
import SocialTimeline from "./SocialTimeline";

const SocialTimelineUnified = () => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          Cronistoria Social
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          I tuoi contenuti social, account e link collegati
        </p>
      </div>

      {/* Gestione account social */}
      <SocialLinksManager />

      {/* Timeline dei contenuti */}
      <SocialTimeline />
    </div>
  );
};

export default SocialTimelineUnified;
