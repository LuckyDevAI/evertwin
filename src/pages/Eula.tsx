import AppFooter from "@/components/AppFooter";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";
import { useLanguage } from "@/hooks/useLanguage";
import { getEulaContent } from "@/i18n/eulaContent";

const Eula = () => {
  const { currentLanguage } = useLanguage();
  const content = getEulaContent(currentLanguage);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <a href="/home" className="text-primary hover:underline text-sm mb-8 inline-block">
          {content.backHome}
        </a>

        <h1 className="text-3xl font-bold mb-2">{content.pageTitle}</h1>
        <p className="text-muted-foreground mb-2 text-sm">{content.subtitle}</p>
        <p className="text-muted-foreground mb-6 text-sm">{content.lastUpdated}</p>

        {content.fallbackNotice && (
          <div className="mb-10 p-4 rounded-lg border border-border bg-muted/40 text-sm text-muted-foreground">
            ℹ️ {content.fallbackNotice}
          </div>
        )}

        {content.sections.map((section, idx) => (
          <section key={idx} className="mb-10 space-y-4">
            <h2 className="text-2xl font-semibold border-b border-border pb-2">
              {section.title}
            </h2>
            <div
              className="text-muted-foreground leading-relaxed space-y-3"
              dangerouslySetInnerHTML={{ __html: section.body }}
            />
          </section>
        ))}

        <LegalAcceptanceButtons documentKey="eula" documentLabel={content.pageTitle} />

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          {content.footer}
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default Eula;
