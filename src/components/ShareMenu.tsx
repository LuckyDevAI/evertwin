import { Share2, MessageCircle, Send, Instagram, Music2, Facebook, Mail, Copy, Smartphone } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ShareMenuProps {
  compact?: boolean;
  variant?: "primary" | "pill";
}

const ShareMenu = ({ compact = false, variant = "primary" }: ShareMenuProps) => {
  const shareUrl = typeof window !== "undefined" ? window.location.origin : "https://gemellodigitale.io";
  const shareTitle = "Gemello AGI — Il tuo Gemello Digitale";
  const shareText = `${shareTitle}\n${shareUrl}`;

  const enc = encodeURIComponent;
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

  const shareActions = [
    { label: "WhatsApp", icon: <MessageCircle className="h-5 w-5 text-vivid-green" />, onClick: () => openShare(`https://wa.me/?text=${enc(shareText)}`) },
    { label: "Telegram", icon: <Send className="h-5 w-5 text-vivid-blue" />, onClick: () => openShare(`https://t.me/share/url?url=${enc(shareUrl)}&text=${enc(shareTitle)}`) },
    { label: "Instagram", icon: <Instagram className="h-5 w-5 text-vivid-red" />, onClick: async () => { await copyToClipboard(shareText, "Testo copiato — incollalo su Instagram"); openShare("https://www.instagram.com/"); } },
    { label: "TikTok", icon: <Music2 className="h-5 w-5 text-foreground" />, onClick: async () => { await copyToClipboard(shareText, "Testo copiato — incollalo su TikTok"); openShare("https://www.tiktok.com/"); } },
    { label: "Facebook", icon: <Facebook className="h-5 w-5 text-vivid-blue" />, onClick: () => openShare(`https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}&quote=${enc(shareTitle)}`) },
  ];

  const moreShareActions = [
    { label: "Email", icon: <Mail className="h-5 w-5 text-vivid-red" />, onClick: () => window.open(`mailto:?subject=${enc(shareTitle)}&body=${enc(shareText)}`, "_blank") },
    { label: "SMS", icon: <MessageCircle className="h-5 w-5 text-vivid-green" />, onClick: () => window.open(`sms:?body=${enc(shareText)}`, "_blank") },
    { label: "Copia link", icon: <Copy className="h-5 w-5" />, onClick: () => copyToClipboard(shareUrl, "Link copiato!") },
    { label: "Altro", icon: <Smartphone className="h-5 w-5" />, onClick: nativeShare },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={variant === "pill"
            ? "inline-flex items-center gap-2 px-4 py-1.5 rounded-full border-2 border-primary bg-secondary/50 hover:text-foreground transition-colors text-sm"
            : compact
              ? "inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-semibold shadow-lg shadow-primary/20"
              : "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-primary bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-semibold shadow-lg shadow-primary/20"
          }
          aria-label="Condividi Gemello AGI"
        >
          <Share2 className="h-4 w-4" />
          Condividi
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-72 p-4 space-y-3 z-[80]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Share2 className="h-3.5 w-3.5" />
          Condividi su
        </div>
        <div className="grid grid-cols-5 gap-1">
          {shareActions.map((it) => (
            <button
              key={it.label}
              type="button"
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
              type="button"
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
  );
};

export default ShareMenu;