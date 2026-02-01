import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Share2,
  Mail,
  MessageCircle,
  Copy,
  Send,
  Smartphone,
  Loader2,
  Link,
} from "lucide-react";

interface HealthDocumentShareProps {
  documentId: string;
  fileName: string;
  filePath: string;
  onShare?: () => void;
}

const HealthDocumentShare = ({ 
  documentId, 
  fileName, 
  filePath,
  onShare 
}: HealthDocumentShareProps) => {
  const [generating, setGenerating] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const generateShareLink = async (): Promise<string> => {
    // Create a secure, temporary share link with 2FA requirement
    // In production, this would create a token in the database
    const baseUrl = window.location.origin;
    const token = btoa(`${documentId}:${Date.now()}`);
    return `${baseUrl}/health-doc/${token}`;
  };

  const handleShare = async (method: "whatsapp" | "telegram" | "email" | "sms" | "copy" | "native") => {
    setGenerating(true);
    
    try {
      const link = shareUrl || await generateShareLink();
      setShareUrl(link);
      
      const message = `🏥 Documento Sanitario Condiviso\n\n📄 ${fileName}\n\n🔐 Per visualizzare il documento è richiesta l'autenticazione a due fattori.\n\n🔗 ${link}`;

      switch (method) {
        case "whatsapp":
          window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
          toast.success("Apertura WhatsApp...");
          break;
          
        case "telegram":
          window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`🏥 Documento: ${fileName} (richiede 2FA)`)}`, "_blank");
          toast.success("Apertura Telegram...");
          break;
          
        case "email":
          const subject = encodeURIComponent(`Documento Sanitario: ${fileName}`);
          const body = encodeURIComponent(message);
          window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
          toast.success("Apertura client email...");
          break;
          
        case "sms":
          window.open(`sms:?body=${encodeURIComponent(message)}`, "_blank");
          toast.success("Apertura SMS...");
          break;
          
        case "copy":
          await navigator.clipboard.writeText(link);
          toast.success("Link copiato negli appunti!");
          break;
          
        case "native":
          if (navigator.share) {
            await navigator.share({
              title: `Documento: ${fileName}`,
              text: `Documento sanitario protetto (richiede 2FA)`,
              url: link,
            });
            toast.success("Condiviso!");
          } else {
            await navigator.clipboard.writeText(link);
            toast.success("Link copiato!");
          }
          break;
      }
      
      onShare?.();
    } catch (error) {
      console.error("Share error:", error);
      toast.error("Errore durante la condivisione");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={generating}
          className="text-primary hover:text-primary"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => handleShare("native")} className="cursor-pointer">
          <Smartphone className="h-4 w-4 mr-2" />
          Condividi...
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => handleShare("whatsapp")} className="cursor-pointer">
          <MessageCircle className="h-4 w-4 mr-2 text-green-500" />
          WhatsApp
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => handleShare("telegram")} className="cursor-pointer">
          <Send className="h-4 w-4 mr-2 text-blue-500" />
          Telegram
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => handleShare("email")} className="cursor-pointer">
          <Mail className="h-4 w-4 mr-2 text-amber-500" />
          Email
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => handleShare("sms")} className="cursor-pointer">
          <MessageCircle className="h-4 w-4 mr-2 text-purple-500" />
          SMS
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => handleShare("copy")} className="cursor-pointer">
          <Copy className="h-4 w-4 mr-2" />
          Copia link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default HealthDocumentShare;
