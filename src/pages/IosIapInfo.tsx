import SEOHead from "@/components/SEOHead";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarfieldBackground from "@/components/StarfieldBackground";
import { Card } from "@/components/ui/card";
import { Cloud, Users, RefreshCw, Brain, Shield, CheckCircle2 } from "lucide-react";

const IosIapInfo = () => {
  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="In-App Purchases — Account-Based Services"
        description="Why Gemello AGI In-App Purchases require an account: cloud storage, cross-device sync, digital legacy and AI memory are account-based services."
        path="/ios-iap-info"
      />
      <StarfieldBackground />
      <Navbar />

      <main className="relative z-10 pt-24 pb-16 px-4 max-w-4xl mx-auto">
        <header className="mb-10 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">
            In-App Purchases — Account-Based Services
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Reference page explaining why every In-App Purchase in Gemello AGI is
            strictly tied to a user account, in compliance with App Store Review
            Guideline 5.1.1(v).
          </p>
        </header>

        <Card className="p-6 mb-6 bg-card/60 backdrop-blur">
          <h2 className="text-xl font-semibold mb-3">Summary</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            All In-App Purchases offered by Gemello AGI (<strong>ARGENTO, ORO,
            PLATINO, PALLADIO, URANIO, PLUTONIO, EINSTENIO</strong>) unlock
            <strong> cloud storage capacity</strong> and account-bound services
            that cannot exist without a user account. Registration is therefore
            the technical foundation of the purchase, not an arbitrary
            requirement.
          </p>
        </Card>

        <Card className="p-6 mb-6 bg-card/60 backdrop-blur">
          <h2 className="text-xl font-semibold mb-4">What the purchase unlocks</h2>
          <ul className="space-y-4 text-sm">
            <li className="flex gap-3">
              <Cloud className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Cloud storage quota (5 GB → 300 GB)</strong> — encrypted
                memories, photos, videos and voice recordings stored server-side
                against the user's account ID.
              </div>
            </li>
            <li className="flex gap-3">
              <RefreshCw className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Cross-device synchronization</strong> — purchased content
                must be retrievable on iPhone, iPad, web and other supported
                devices owned by the same user (as required by Guideline 5.1.1).
              </div>
            </li>
            <li className="flex gap-3">
              <Users className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Digital legacy / heirs access</strong> — the user can
                designate heirs who will gain access to their content; this is
                only possible with an authenticated account.
              </div>
            </li>
            <li className="flex gap-3">
              <Brain className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Server-side AI memory</strong> — the AI digital twin
                learns from the user's data, persisted against their account.
              </div>
            </li>
            <li className="flex gap-3">
              <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <strong>Restore Purchases</strong> — restoring a subscription on
                a new device requires an account; without it the purchase cannot
                be reattached to the user.
              </div>
            </li>
          </ul>
        </Card>

        <Card className="p-6 mb-6 bg-card/60 backdrop-blur">
          <h2 className="text-xl font-semibold mb-3">
            Free features available without registration
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            To demonstrate that registration is <em>not</em> used to gate
            non-account features, the following are fully accessible without
            signing in:
          </p>
          <ul className="space-y-2 text-sm">
            {[
              "/explore — games (Word Hunt, Crossword, Sudoku, Chess), workout & Tabata timers, digital twin AI demo",
              "Public pages: pricing, FAQ, EULA, Privacy, CSAE policy, Sitemap",
              "Landing page with full feature showcase",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6 bg-card/60 backdrop-blur">
          <h2 className="text-xl font-semibold mb-3">Compliance statement</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Registration in Gemello AGI is required only for purchases of
            account-based services. It is the only technical mechanism that
            makes cross-device delivery, restore, digital legacy and AI memory
            possible — fully aligned with App Store Review Guideline 5.1.1(v).
          </p>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default IosIapInfo;
