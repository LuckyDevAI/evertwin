import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import PermissionsCenter from "@/components/PermissionsCenter";
import { PERMISSIONS_WELCOME_KEY } from "@/lib/devicePermissions";

/** Shown once per account and device after first entering /home. */
export default function PermissionsWelcome() {
  const { pathname } = useLocation();
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === "it";
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== "/home") return;
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (!uid || cancelled) return;
      const k = `${PERMISSIONS_WELCOME_KEY}:${uid}`;
      if (localStorage.getItem(k)) return;
      setKey(k);
      setOpen(true);
    });
    return () => { cancelled = true; };
  }, [pathname]);

  const close = () => { if (key) localStorage.setItem(key, new Date().toISOString()); setOpen(false); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />{it ? "Autorizzazioni di Gemello AGI" : "Gemello AGI permissions"}</DialogTitle>
          <DialogDescription>
            {it ? "Per funzionare al meglio il tuo gemello digitale usa queste autorizzazioni. Tocca «Continua» su ognuna: puoi cambiarle quando vuoi dal profilo." : "Your digital twin works best with these permissions. Tap “Continue” on each: you can change them any time in your profile."}
          </DialogDescription>
        </DialogHeader>
        <PermissionsCenter />
        <Button className="w-full h-12" onClick={close}>{it ? "Fine" : "Done"}</Button>
      </DialogContent>
    </Dialog>
  );
}
