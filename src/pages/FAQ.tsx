import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle } from "lucide-react";
import FAQChatbot from "@/components/FAQChatbot";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";
import { useLanguage } from "@/hooks/useLanguage";
import { getRouteLanguage, localizedPath } from "@/lib/localeRoutes";

const FAQ = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const routeLanguage = getRouteLanguage(window.location.pathname);
  const link = (suffix: string) => routeLanguage && ["/plans", "/faq"].includes(suffix) ? localizedPath(routeLanguage, suffix) : suffix;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [1, 2, 3, 4, 5].map((index) => ({
      "@type": "Question",
      name: t(`faq.q${index}`),
      acceptedAnswer: { "@type": "Answer", text: t(`faq.a${index}`) },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="F.A.Q."
        description={t("faq.description")}
        path="/faq"
        jsonLd={faqJsonLd}
      />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label={t("faq.back")} onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <HelpCircle className="h-6 w-6 text-primary" />
              F.A.Q.
            </h1>
            <p className="text-sm text-muted-foreground">{t("faq.subtitle")}</p>
          </div>
        </div>

        {/* FAQ Chatbot */}
        <FAQChatbot />

        {/* Domande frequenti in chiaro (contenuto indicizzabile) */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("footer.faq")}</h2>
          {faqJsonLd.mainEntity.map((q) => (
            <article key={q.name} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <h3 className="font-semibold text-base">{q.name}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{q.acceptedAnswer.text}</p>
            </article>
          ))}
          <p className="text-sm text-muted-foreground">
            {t("faq.more")} <a href={link("/plans")} className="text-primary underline">{t("faq.plans")}</a>,{" "}
            <a href="/privacy-eula" className="text-primary underline">{t("faq.privacy")}</a>,{" "}
            <a href="/download" className="text-primary underline">{t("faq.download")}</a> {t("faq.and")}{" "}
            <a href="/contact" className="text-primary underline">{t("faq.contact")}</a>.
          </p>
        </section>



        {/* Fonti scientifiche — richiesto da Apple Guideline 1.4.1 per info su salute/nutrizione */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            📚 {t("faq.sources")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("faq.sourcesBody")}
          </p>
          <ul className="text-sm space-y-2 list-disc pl-5">
            <li><a href="https://www.who.int/health-topics/nutrition" target="_blank" rel="noopener noreferrer" className="text-primary underline">WHO — World Health Organization, Nutrition</a></li>
            <li><a href="https://ods.od.nih.gov/factsheets/list-all/" target="_blank" rel="noopener noreferrer" className="text-primary underline">NIH — Office of Dietary Supplements</a></li>
            <li><a href="https://www.cdc.gov/nutrition/index.html" target="_blank" rel="noopener noreferrer" className="text-primary underline">CDC — Nutrition</a></li>
            <li><a href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener noreferrer" className="text-primary underline">EFSA — Dietary Reference Values (EU)</a></li>
            <li><a href="https://nutritionsource.hsph.harvard.edu/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Harvard T.H. Chan — The Nutrition Source</a></li>
            <li>Mifflin MD, St Jeor ST, et al. <em>A new predictive equation for resting energy expenditure in healthy individuals.</em> Am J Clin Nutr. 1990;51(2):241-7 ({t("faq.formula")}).</li>
          </ul>
          <p className="text-xs text-muted-foreground italic">
            {t("faq.disclaimer")}
          </p>
        </section>
      </div>

      <AppFooter />
    </div>
  );
};

export default FAQ;
