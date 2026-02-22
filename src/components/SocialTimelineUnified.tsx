import { Clock } from "lucide-react";
import SocialLinksManager from "./SocialLinksManager";
import ContentPrivacyMenu from "./ContentPrivacyMenu";

const SocialTimelineUnified = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Cronistoria Social
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            I tuoi contenuti social, account e link collegati
          </p>
        </div>
        <ContentPrivacyMenu contentId="social-timeline" />
      </div>

      <SocialLinksManager />
    </div>
  );
};

export default SocialTimelineUnified;
