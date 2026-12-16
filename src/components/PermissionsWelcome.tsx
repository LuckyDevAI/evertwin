import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import PermissionsCenter from "@/components/PermissionsCenter";
import { PERMISSIONS_WELCOME_KEY, shouldShowPermissionsWelcome } from "@/lib/devicePermissions";
import { readPermissionSnapshot } from "@/lib/permissionMonitor";
import { getNativeShell } from "@/lib/nativePlatform";

/** Check once per account per app startup; never reopen on every permission check. */
export default function PermissionsWelcome() {
  const { pathname } = useLocation();
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === "it";
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const checkedAccounts = useRef(new Set<string>());

  useEffect(() => {
    if (pathname !== "/home") return;
    let cancelled = false;
    const check = async (uid?: string) => {
      if (!uid || cancelled || checkedAccounts.current.has(uid)) return;
      const snap = await readPermissionSnapshot();
      if (cancelled || checkedAccounts.current.has(uid)) return;
      checkedAccounts.current.add(uid);
      const k = `${PERMISSIONS_WELCOME_KEY}:${uid}`;
      if (!shouldShowPermissionsWelcome(Boolean(localStorage.getItem(k)), getNativeShell() !== "web", snap)) return;
      setKey(k);
      setOpen(true);
    };
    void supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      void check(uid);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void check(session?.user?.id);
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [pathname]);

  const close = () => { if (key) localStorage.setItem(key, new Date().toISOString()); setOpen(false); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto scrollbar-hide">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />{it ? "Autorizzazioni di Gemello AGI" : "Gemello AGI permissions"}</DialogTitle>
          <DialogDescription>
            {it ? "Per il funzionamento completo di Gemello AGI, attiva tutte le autorizzazioni richieste. Se ne rifiuti una, le funzioni che la utilizzano potrebbero non funzionare correttamente." : "For Gemello AGI to work fully, enable all requested permissions. If you decline one, features that use it may not work correctly."}
          </DialogDescription>
        </DialogHeader>
        <PermissionsCenter />
        <Button className="w-full h-12" onClick={close}>{it ? "Fine" : "Done"}</Button>
      </DialogContent>
    </Dialog>
  );
}
