import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";

const CsaePolicy = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        title="CSAE Policy"
        description="Politica di tolleranza zero contro l'abuso e lo sfruttamento sessuale di minori (CSAE) su Gemello AGI."
        path="/csae-policy"
      />
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Link
          to="/landing"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-8 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Torna alla home
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-display font-bold">
            Standards Against Child Sexual Abuse and Exploitation (CSAE)
          </h1>
        </div>

        <p className="text-sm text-muted-foreground mb-8">
          Last updated: February 26, 2026
        </p>

        <div className="prose prose-invert max-w-none space-y-6 text-foreground/90">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. Zero Tolerance Policy</h2>
            <p>
              Eterny Twin maintains a strict <strong>zero-tolerance policy</strong> toward child sexual abuse and exploitation (CSAE) content, behavior, or any related activity. Our platform is designed to preserve personal memories and digital identity for adults. Any use of our services to create, store, distribute, or facilitate CSAE material is strictly prohibited and will result in immediate action.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">2. Prohibited Content and Conduct</h2>
            <p>The following are strictly prohibited on our platform:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Any imagery, video, audio, or text depicting or promoting child sexual abuse or exploitation.</li>
              <li>Content that sexualizes minors in any way, including AI-generated or synthetic media.</li>
              <li>Grooming behavior or attempts to solicit minors.</li>
              <li>Sharing, requesting, or distributing CSAE material through any feature of the platform, including messaging, file uploads, memory storage, or voice cloning.</li>
              <li>Using AI features (digital twin, chat, voice) to generate content that exploits or endangers children.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">3. Detection and Prevention</h2>
            <p>We implement the following measures to prevent CSAE on our platform:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Content Moderation:</strong> Uploaded content is subject to review and automated scanning where technically feasible.</li>
              <li><strong>User Reporting:</strong> All users can report suspected CSAE content or behavior via <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a>.</li>
              <li><strong>AI Safety Guardrails:</strong> Our AI systems include content filters designed to refuse generating harmful or exploitative content involving minors.</li>
              <li><strong>Account Restrictions:</strong> Our service is intended for users aged 18 and older. We do not knowingly allow minors to create accounts.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">4. Reporting and Response</h2>
            <p>
              Upon identifying or receiving a report of potential CSAE material or activity, we will:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Immediately remove the content and suspend the offending account.</li>
              <li>Preserve evidence as required by applicable law.</li>
              <li>Report the incident to the relevant law enforcement authorities, including the <strong>National Center for Missing & Exploited Children (NCMEC)</strong> via CyberTipline, and/or applicable EU authorities.</li>
              <li>Cooperate fully with law enforcement investigations.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">5. User Responsibility</h2>
            <p>
              All users are responsible for the content they upload, create, and share on Eterny Twin. By using our platform, users agree to comply with all applicable laws regarding the protection of children, including but not limited to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>EU Directive 2011/93/EU on combating the sexual abuse and exploitation of children.</li>
              <li>U.S. PROTECT Act and 18 U.S.C. § 2256.</li>
              <li>Italian Law 269/1998 and subsequent amendments on child exploitation.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground">6. Contact</h2>
            <p>
              To report CSAE content or for questions regarding this policy, please contact us at:
            </p>
            <p className="mt-2">
              <strong>Email:</strong>{" "}
              <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">
                info@eternytwin.com
              </a>
            </p>
            <p>
              <strong>Subject line:</strong> CSAE Report – Urgent
            </p>
          </section>
        </div>

        <LegalAcceptanceButtons documentKey="csae-policy" documentLabel="CSAE Policy" />

        <div className="mt-12 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Eterny Twin — All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default CsaePolicy;
