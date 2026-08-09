import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const DeleteAccountButton = () => {
  const [open, setOpen] = useState(false);

  const handleDelete = async () => {
    setOpen(false);
    try {
      const { error } = await supabase.functions.invoke("admin-delete-user", {
        body: { user_id: (await supabase.auth.getUser()).data.user?.id },
      });
      if (error) throw error;
      await supabase.auth.signOut();
      window.location.href = "/";
    } catch {
      toast.error("Errore nella cancellazione dell'account. Contatta il supporto.");
    }
  };

  return (
    <>
      <Button
        variant="destructive"
        size="lg"
        className="w-full text-base font-bold gap-2"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-5 w-5" />
        Elimina il mio account e i dati
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <div className="flex justify-center mb-2">
              <AlertTriangle className="h-12 w-12 text-destructive" />
            </div>
            <AlertDialogTitle className="text-center text-xl">
              Sei sicuro di voler cancellare il tuo account?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center space-y-3">
              <span className="block font-semibold text-destructive text-base">
                ⚠️ Questa azione è IRREVERSIBILE
              </span>
              <span className="block">
                Tutti i tuoi dati, ricordi, storie, chat, impostazioni e contenuti
                verranno eliminati permanentemente e non potranno essere recuperati.
              </span>
              <span className="block font-semibold">
                Nessun rimborso verrà effettuato per abbonamenti attivi.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction
              onClick={handleDelete}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Conferma cancellazione
            </AlertDialogAction>
            <AlertDialogCancel className="w-full mt-0">
              Annulla
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default DeleteAccountButton;
