import { useEffect, useState, ReactNode } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAIConsent, ensureAIConsent, AIConsentState } from "@/lib/aiConsent";
import AITransparencyNotice from '@/components/AITransparencyNotice';

/**
 * Inline visible consent gate for AI features.
 * Required for Apple App Review 5.1.1(i)/5.1.2(i): users must always
 * have a clear, in-context way to enable AI access without hunting
 * through settings or relying on a modal that may be dismissed.
 */
interface Props {
  featureName: string; // e.g. "Avvocato AI"
  transparencyMessage?: string;
  children: ReactNode;
}

const AIConsentGate = ({ featureName, transparencyMessage, children }: Props) => {
  const { t } = useLanguage();
  const [state, setState] = useState<AIConsentState>(() => getAIConsent());

  useEffect(() => {
    const onChanged = () => setState(getAIConsent());
    window.addEventListener("eterny:ai-consent-changed", onChanged);
    return () => window.removeEventListener("eterny:ai-consent-changed", onChanged);
  }, []);

  if (state === "granted") return <><AITransparencyNotice message={transparencyMessage} />{children}</>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-primary/40 bg-primary/5 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-bold text-base">{t("consent.title")} {featureName}</h3>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {t("consent.before")} <strong>{featureName}</strong> {t("consent.body")} <strong>{t("consent.settings")}</strong>.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            onClick={() => void ensureAIConsent()}
            className="w-full sm:w-auto"
          >
            <ShieldCheck className="h-4 w-4 mr-1" />
            {t("consent.enable")}
          </Button>
          <Button
            variant="outline"
            onClick={() => window.open("/privacy-eula#privacy", "_blank")}
            className="w-full sm:w-auto"
          >
            {t("consent.privacy")}
          </Button>
        </div>
        {state === "denied" && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            {t("consent.denied")}
          </p>
        )}
      </div>
    </div>
  );
};

export default AIConsentGate;
