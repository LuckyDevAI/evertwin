import { useLanguage } from "@/hooks/useLanguage";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="py-12 border-t border-border">
      <div className="container mx-auto px-6">
        {/* Navigation Links - moved from navbar */}
        <div className="flex flex-wrap justify-center gap-8 mb-12 pb-8 border-b border-border">
          <a href="#solutions" className="text-sm text-vivid-red hover:text-foreground transition-colors">
            {t('nav.solutions')}
          </a>
          <a href="#about" className="text-sm text-vivid-green hover:text-foreground transition-colors">
            {t('nav.about')}
          </a>
          <a href="#contact" className="text-sm text-vivid-blue hover:text-foreground transition-colors">
            {t('nav.contact')}
          </a>
        </div>

        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary" />
              <span className="font-display text-xl font-bold">Gemello</span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              La piattaforma leader per i gemelli digitali in Italia.
            </p>
            <div className="flex flex-col gap-1">
              <a href="/home" className="text-sm text-primary hover:text-foreground transition-colors">🏠 Home</a>
              <a href="/" className="text-sm text-primary hover:text-foreground transition-colors">🌐 Landing Page</a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-red">{t('footer.product')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#features" className="hover:text-foreground transition-colors">{t('nav.features')}</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">{t('footer.pricing')}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-green">{t('footer.company')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#about" className="hover:text-foreground transition-colors">{t('nav.about')}</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">{t('footer.careers')}</a></li>
              
              <li><a href="#contact" className="hover:text-foreground transition-colors">{t('nav.contact')}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-blue">{t('footer.legal')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/privacy-eula#privacy" className="hover:text-foreground transition-colors">{t('footer.privacy')}</a></li>
              <li><a href="/privacy-eula#terms" className="hover:text-foreground transition-colors">{t('footer.terms')}</a></li>
              <li><a href="/privacy-eula#eula" className="hover:text-foreground transition-colors">EULA</a></li>
              <li><a href="/contact" className="hover:text-foreground transition-colors">{t('nav.contact')}</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © 2026 Gemello Digitale. {t('footer.rights')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
