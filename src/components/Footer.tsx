import { useLanguage } from "@/hooks/useLanguage";
import { Share2, MessageCircle, Send, Instagram, Music2, Facebook, Mail, Copy, Smartphone } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Footer = () => {
  const { t } = useLanguage();

  const shareUrl = typeof window !== "undefined" ? window.location.origin : "https://gemellodigitale.io";
  const shareTitle = "Gemello 3AI — Il tuo Gemello Digitale";
  const shareText = `${shareTitle}\n${shareUrl}`;

  const openShare = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  const copyToClipboard = async (text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(successMsg);
    } catch {
      toast.error("Impossibile copiare");
    }
  };

  const nativeShare = async () => {
    if ((navigator as any).share) {
      try {
        await (navigator as any).share({ title: shareTitle, text: shareTitle, url: shareUrl });
        return;
      } catch {}
    }
    await copyToClipboard(shareUrl, "Link copiato!");
  };

  const enc = encodeURIComponent;

  const shareActions = [
    { label: "WhatsApp", icon: <MessageCircle className="h-5 w-5 text-green-500" />, onClick: () => openShare(`https://wa.me/?text=${enc(shareText)}`) },
    { label: "Telegram", icon: <Send className="h-5 w-5 text-sky-500" />, onClick: () => openShare(`https://t.me/share/url?url=${enc(shareUrl)}&text=${enc(shareTitle)}`) },
    { label: "Instagram", icon: <Instagram className="h-5 w-5 text-pink-500" />, onClick: async () => { await copyToClipboard(shareText, "Testo copiato — incollalo su Instagram"); openShare("https://www.instagram.com/"); } },
    { label: "TikTok", icon: <Music2 className="h-5 w-5 text-foreground" />, onClick: async () => { await copyToClipboard(shareText, "Testo copiato — incollalo su TikTok"); openShare("https://www.tiktok.com/"); } },
    { label: "Facebook", icon: <Facebook className="h-5 w-5 text-blue-600" />, onClick: () => openShare(`https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}&quote=${enc(shareTitle)}`) },
  ];

  const moreShareActions = [
    { label: "Email", icon: <Mail className="h-5 w-5 text-amber-500" />, onClick: () => window.open(`mailto:?subject=${enc(shareTitle)}&body=${enc(shareText)}`, "_blank") },
    { label: "SMS", icon: <MessageCircle className="h-5 w-5 text-purple-500" />, onClick: () => window.open(`sms:?body=${enc(shareText)}`, "_blank") },
    { label: "Copia link", icon: <Copy className="h-5 w-5" />, onClick: () => copyToClipboard(shareUrl, "Link copiato!") },
    { label: "Altro", icon: <Smartphone className="h-5 w-5" />, onClick: nativeShare },
  ];

  return (
    <footer className="py-12 border-t border-border">
      <div className="container mx-auto px-6">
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
              <li><a href="/#features" className="hover:text-foreground transition-colors">{t('nav.features')}</a></li>
              <li><a href="/plans" className="hover:text-foreground transition-colors">{t('footer.pricing')}</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-green">{t('footer.company')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/contact" className="hover:text-foreground transition-colors">{t('nav.contact')}</a></li>
              <li><a href="/home" className="hover:text-foreground transition-colors">Lavora con noi</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold mb-4 text-vivid-blue">{t('footer.legal')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/privacy-eula#privacy" className="hover:text-foreground transition-colors">{t('footer.privacy')}</a></li>
              <li><a href="/privacy-eula#terms" className="hover:text-foreground transition-colors">{t('footer.terms')}</a></li>
              <li><a href="/privacy-eula#eula" className="hover:text-foreground transition-colors">EULA</a></li>
              
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © 2026 Gemello Digitale. {t('footer.rights')}
          </p>
        </div>

        {/* Share — ultimo tasto in fondo */}
        <div className="mt-8 flex justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-secondary/50 hover:bg-secondary transition-colors text-sm font-medium"
                aria-label="Condividi Gemello 3AI"
              >
                <Share2 className="h-4 w-4 text-vivid-blue" />
                Condividi
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="center"
              className="w-72 p-4 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Share2 className="h-3.5 w-3.5" />
                Condividi su
              </div>
              <div className="grid grid-cols-5 gap-1">
                {shareActions.map((it) => (
                  <button
                    key={it.label}
                    onClick={it.onClick}
                    className="flex flex-col items-center gap-0.5 p-2 rounded-md hover:bg-secondary transition-colors"
                    title={it.label}
                  >
                    {it.icon}
                    <span className="text-[9px] text-muted-foreground truncate w-full text-center">{it.label}</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {moreShareActions.map((it) => (
                  <button
                    key={it.label}
                    onClick={it.onClick}
                    className="flex flex-col items-center gap-0.5 p-2 rounded-md hover:bg-secondary transition-colors"
                    title={it.label}
                  >
                    {it.icon}
                    <span className="text-[9px] text-muted-foreground truncate w-full text-center">{it.label}</span>
                  </button>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
