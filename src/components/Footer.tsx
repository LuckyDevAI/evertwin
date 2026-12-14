import { useLanguage } from "@/hooks/useLanguage";
import { useState } from "react";
import FooterToggle from "@/components/FooterToggle";


const Footer = () => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <footer className="py-6 pb-32 md:pb-8 border-t border-border relative z-20">
      <div className="container mx-auto px-6">
        <FooterToggle open={open} onToggle={() => setOpen((v) => !v)} controls="site-footer-menu" />
        {open && (<div id="site-footer-menu" className="mt-6">
        {/* Navigation Links - moved from navbar */}
        <div className="flex flex-wrap justify-center gap-8 mb-12 pb-8 border-b border-border">
          <a href="/#features" className="text-sm text-vivid-red hover:text-foreground transition-colors">
            {t('nav.features')}
          </a>
          <a href="/plans" className="text-sm text-vivid-green hover:text-foreground transition-colors">
            {t('footer.pricing')}
          </a>
          <a href="/contact" className="text-sm text-vivid-blue hover:text-foreground transition-colors">
            {t('nav.contact')}
          </a>
        </div>

        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary" />
              <span className="font-display text-xl font-bold">Gemello AGI</span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              {t("footer.brandDescription")}
            </p>
            <div className="flex flex-col gap-1">
              <a href="/" className="text-sm text-primary hover:text-foreground transition-colors">🌐 {t("footer.home")}</a>
              <a href="/download" className="text-sm text-primary hover:text-foreground transition-colors">⬇️ {t("footer.download")}</a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-red">{t('footer.product')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/#features" className="hover:text-foreground transition-colors">{t('nav.features')}</a></li>
              <li><a href="/plans" className="hover:text-foreground transition-colors">{t('footer.pricing')}</a></li>
              <li><a href="/download" className="hover:text-foreground transition-colors">{t("footer.download")}</a></li>
              <li><a href="/explore" className="hover:text-foreground transition-colors">{t("footer.explore")}</a></li>
              <li><a href="/install" className="hover:text-foreground transition-colors">{t("footer.install")}</a></li>
              <li><a href="/store" className="hover:text-foreground transition-colors">{t("footer.store")}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-green">{t('footer.company')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/contact" className="hover:text-foreground transition-colors">{t('nav.contact')}</a></li>
              <li><a href="/faq" className="hover:text-foreground transition-colors">{t("footer.faq")}</a></li>
              <li><a href="/gift" className="hover:text-foreground transition-colors">{t("footer.gift")}</a></li>
              <li><a href="/sitemap" className="hover:text-foreground transition-colors">{t("footer.sitemap")}</a></li>
              <li><a href="/it/" hrefLang="it" lang="it" className="hover:text-foreground transition-colors">Italiano</a> · <a href="/en/" hrefLang="en" lang="en" className="hover:text-foreground transition-colors">English</a></li>
              <li><a href="/contact" className="hover:text-foreground transition-colors">{t("footer.work")}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-blue">{t('footer.legal')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/privacy-eula#privacy" className="hover:text-foreground transition-colors">{t('footer.privacy')}</a></li>
              <li><a href="/privacy-eula#terms" className="hover:text-foreground transition-colors">{t('footer.terms')}</a></li>
              <li><a href="/privacy-eula#eula" className="hover:text-foreground transition-colors">{t("footer.eula")}</a></li>
              <li><a href="/privacy-eula#security" className="hover:text-foreground transition-colors">🔒 {t("footer.security")}</a></li>
              <li><a href="/csae-policy" className="hover:text-foreground transition-colors">{t("footer.safety")}</a></li>
              <li><a href="/delete-account" className="hover:text-foreground transition-colors">{t("footer.delete")}</a></li>
            </ul>
          </div>

        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © 2026 Gemello AGI. {t('footer.rights')}
          </p>
        </div>
        </div>)}

      </div>
    </footer>
  );
};

export default Footer;
