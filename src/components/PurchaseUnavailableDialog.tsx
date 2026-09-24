import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, RotateCcw, RefreshCw, Loader2 } from "lucide-react";

export type PurchaseErrorInfo = {
  reason?: string;
  errorCode?: string | number;
  errorMessage?: string;
  productId?: string;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  error: PurchaseErrorInfo | null;
  onRestore: () => Promise<void> | void;
  onRetry?: () => Promise<void> | void;
  restoring?: boolean;
}

const REASON_TITLE: Record<string, string> = {
  no_bridge: "Store non raggiungibile",
  timeout: "Lo Store non risponde",
  store_error: "Acquisto non disponibile",
  validation_failed: "Verifica acquisto non riuscita",
  validation_exception: "Errore di verifica",
  product_not_found: "Prodotto non configurato",
  exception: "Errore imprevisto",
};

const REASON_HINT: Record<string, string> = {
  no_bridge:
    "Il modulo di pagamento non si è ancora caricato. Chiudi completamente l'app e riaprila, poi riprova.",
  timeout:
    "Lo Store (App Store o Google Play) ha impiegato troppo tempo a rispondere. Verifica la connessione e riprova fra qualche istante.",
  store_error:
    "Lo Store ha rifiutato l'acquisto. Può succedere in sandbox o se l'account non è abilitato agli acquisti. Riprova fra poco.",
  validation_failed:
    "L'acquisto è stato registrato dallo Store ma il nostro server non è riuscito a confermarlo. Usa \"Ripristina acquisti\" oppure riprova.",
  validation_exception:
    "Si è verificato un errore durante la verifica dell'acquisto. Usa \"Ripristina acquisti\" per recuperarlo.",
  product_not_found:
    "Questo piano non è configurato sullo Store. Contatta l'assistenza se il problema persiste.",
  exception:
    "Errore imprevisto durante la comunicazione con lo Store. Riprova fra qualche istante.",
};

const PurchaseUnavailableDialog = ({ open, onOpenChange, error, onRestore, onRetry, restoring }: Props) => {
  const reason = error?.reason || "store_error";
  const title = REASON_TITLE[reason] || "Acquisto non disponibile";
  const hint = REASON_HINT[reason] || REASON_HINT.store_error;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-destructive/15 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <DialogTitle className="text-base">{title}</DialogTitle>
          </div>
          <DialogDescription className="pt-2 text-sm leading-relaxed">
            {hint}
          </DialogDescription>
        </DialogHeader>

        {(error?.errorCode !== undefined || error?.errorMessage || error?.productId) && (
          <div className="rounded-md bg-muted/60 p-3 text-[11px] font-mono space-y-1 text-muted-foreground">
            {error?.productId && <div><span className="opacity-70">Prodotto:</span> {error.productId}</div>}
            {error?.errorCode !== undefined && <div><span className="opacity-70">Codice:</span> {String(error.errorCode)}</div>}
            {error?.errorMessage && <div className="break-words"><span className="opacity-70">Dettaglio:</span> {error.errorMessage}</div>}
          </div>
        )}

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Chiudi
          </Button>
          <Button variant="outline" onClick={() => onRestore()} disabled={restoring} className="w-full sm:w-auto">
            {restoring ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-2" />}
            Ripristina acquisti
          </Button>
          {onRetry && (
            <Button onClick={() => onRetry()} disabled={restoring} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4 mr-2" />
              Riprova
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PurchaseUnavailableDialog;
