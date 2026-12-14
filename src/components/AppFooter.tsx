import { useIsNativeIOS } from "@/hooks/useIsNativeApp";
import { useLanguage } from "@/hooks/useLanguage";
import { getRouteLanguage, localizedPath } from "@/lib/localeRoutes";
import ShareMenu from "@/components/ShareMenu";
import FooterToggle from "@/components/FooterToggle";
import { useState } from "react";

const AppFooter = () => {
  const isNativeIOS = useIsNativeIOS();
  const { t } = useLanguage();
  const lang = getRouteLanguage(window.location.pathname);
  const [open, setOpen] = useState(false);
  return (
    <footer className="border-t border-border py-6 mt-8 pb-24">
      <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
        <FooterToggle open={open} onToggle={() => setOpen((v) => !v)} controls="app-footer-menu" />
        {open && (<div id="app-footer-menu" className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-3">
          <a href={lang ? localizedPath(lang) : "/"} className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">{t("footer.home")}</a>
          <a href={lang ? localizedPath(lang, "/faq") : "/faq"} className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
          <a href="/privacy-eula#security" className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">🔒 {t("footer.security")}</a>
          <a href="/sitemap" className="px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors">{t("footer.sitemap")}</a>
          <ShareMenu compact variant="pill" />

        </div>
        {isNativeIOS ? (
          <span>© 2026 Gemello AGI — All Rights Reserved.</span>
        ) : (
          <span>© 2026 E.T. (<a href="https://evertwin.ai" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors underline">evertwin.ai</a>) — All Rights Reserved.</span>
        )}
        </div>)}
      </div>
    </footer>
  );
};

export default AppFooter;
