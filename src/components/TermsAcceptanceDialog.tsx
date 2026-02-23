import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Shield, Cookie, FileText } from "lucide-react";

interface TermsAcceptanceDialogProps {
  open: boolean;
  onAccept: () => void;
  onDecline: () => void;
  userName?: string;
}

const TermsAcceptanceDialog = ({ open, onAccept, onDecline, userName }: TermsAcceptanceDialogProps) => {
  const [termsChecked, setTermsChecked] = useState(true);
  const [privacyChecked, setPrivacyChecked] = useState(true);
  const [eulaChecked, setEulaChecked] = useState(true);
  const [cookieChecked, setCookieChecked] = useState(true);
  const [loading, setLoading] = useState(false);

  const allChecked = termsChecked && privacyChecked && eulaChecked && cookieChecked;

  const handleAccept = async () => {
    if (!allChecked) {
      toast.error("Devi accettare tutti i termini per continuare");
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await supabase.functions.invoke("send-terms-email", {
          body: { userName: userName || "" },
        });
      }
      toast.success("Termini accettati! Email di conferma inviata.");
      onAccept();
    } catch (error) {
      console.error("Error sending terms email:", error);
      // Accept anyway even if email fails
      toast.success("Termini accettati!");
      onAccept();
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    onDecline();
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-xl">Accettazione Termini e Privacy</DialogTitle>
          <DialogDescription>
            Per continuare, conferma di aver preso visione dei seguenti documenti.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 1. Termini del Servizio */}
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox
              checked={termsChecked}
              onCheckedChange={(v) => setTermsChecked(!!v)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary shrink-0" />
                <span className="font-medium">Termini del Servizio</span>
              </div>
              <a
                href="https://eternytwin.lovable.app/privacy-terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Privacy &amp; Termini →
              </a>
            </div>
          </label>

          {/* 2. Privacy Europea (GDPR) */}
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox
              checked={privacyChecked}
              onCheckedChange={(v) => setPrivacyChecked(!!v)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary shrink-0" />
                <span className="font-medium">Privacy Europea (GDPR)</span>
              </div>
              <a
                href="https://eternytwin.lovable.app/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Privacy Policy →
              </a>
            </div>
          </label>

          {/* 3. EULA */}
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox
              checked={eulaChecked}
              onCheckedChange={(v) => setEulaChecked(!!v)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <span className="font-medium">EULA – Licenza d'Uso</span>
              </div>
              <a
                href="https://eternytwin.lovable.app/eula"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Contratto di Licenza →
              </a>
            </div>
          </label>

          {/* 4. Solo Cookie Necessari */}
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox
              checked={cookieChecked}
              onCheckedChange={(v) => setCookieChecked(!!v)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Cookie className="h-4 w-4 text-amber-500 shrink-0" />
                <span className="font-medium">Solo Cookie Necessari</span>
              </div>
              <p className="text-sm text-muted-foreground">
                NON VENDIAMO LE VOSTRE INFORMAZIONI
              </p>
            </div>
          </label>
        </div>

        <DialogFooter className="flex-row gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={handleDecline}
            disabled={loading}
            className="flex-1"
          >
            Non Accetto
          </Button>
          <Button
            variant="glow"
            onClick={handleAccept}
            disabled={loading || !allChecked}
            className="flex-1"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Accetto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TermsAcceptanceDialog;
