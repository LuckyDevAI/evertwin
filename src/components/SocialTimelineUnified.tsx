import { useState } from "react";
import { Clock, Link, Share2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SocialLinksManager from "./SocialLinksManager";
import SocialTimeline from "./SocialTimeline";
import SocialsManager from "./SocialsManager";

const SocialTimelineUnified = () => {
  const [activeSection, setActiveSection] = useState<"timeline" | "links" | "accounts">("timeline");

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          Cronistoria Social
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          I tuoi contenuti social, account e link collegati
        </p>
      </div>

      <Tabs value={activeSection} onValueChange={(v) => setActiveSection(v as "timeline" | "links" | "accounts")}>
        <TabsList className="w-full">
          <TabsTrigger value="timeline" className="flex-1 gap-2">
            <Clock className="h-4 w-4" />
            Cronistoria
          </TabsTrigger>
          <TabsTrigger value="accounts" className="flex-1 gap-2">
            <Share2 className="h-4 w-4" />
            Account
          </TabsTrigger>
          <TabsTrigger value="links" className="flex-1 gap-2">
            <Link className="h-4 w-4" />
            Link Social
          </TabsTrigger>
        </TabsList>
        <TabsContent value="timeline" className="mt-4">
          <SocialTimeline onNavigateTab={() => setActiveSection("links")} />
        </TabsContent>
        <TabsContent value="accounts" className="mt-4">
          <SocialsManager />
        </TabsContent>
        <TabsContent value="links" className="mt-4">
          <SocialLinksManager />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SocialTimelineUnified;
