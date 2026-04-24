import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, Shield, LogIn, LogOut, ArrowRight } from "lucide-react";

const AdminCheck = () => {
  const navigate = useNavigate();
  const { roles, loading, userId, isAdmin } = useUserRole();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    // Initial fetch
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setEmail(data.user?.email ?? null);
    });

    // React to any auth state change (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setEmail(session?.user?.email ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login?redirect=/admin");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const loggedIn = !!userId;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Verifica accesso Admin
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Login status */}
          <div className="flex items-start gap-3 p-3 rounded-lg border border-border">
            {loggedIn ? (
              <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
            ) : (
              <XCircle className="h-5 w-5 text-destructive mt-0.5" />
            )}
            <div className="flex-1">
              <p className="font-medium">
                {loggedIn ? "Sei loggato" : "Non sei loggato"}
              </p>
              {loggedIn && (
                <p className="text-sm text-muted-foreground break-all">{email ?? userId}</p>
              )}
            </div>
          </div>

          {/* Role status */}
          {loggedIn && (
            <div className="flex items-start gap-3 p-3 rounded-lg border border-border">
              {isAdmin ? (
                <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-destructive mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-medium">
                  {isAdmin ? "Hai il ruolo admin" : "Non hai il ruolo admin"}
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {roles.length > 0 ? (
                    roles.map((r) => (
                      <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">Nessun ruolo assegnato</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-2">
            {!loggedIn && (
              <Button onClick={() => navigate("/login?redirect=/admin")} className="w-full">
                <LogIn className="h-4 w-4 mr-2" /> Accedi e vai a /admin
              </Button>
            )}

            {loggedIn && isAdmin && (
              <Button onClick={() => navigate("/admin")} className="w-full">
                Vai alla Admin Dashboard <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}

            {loggedIn && !isAdmin && (
              <>
                <p className="text-sm text-muted-foreground">
                  Sei loggato con un account senza ruolo admin. Esci e accedi con un account admin per continuare.
                </p>
                <Button onClick={handleLogout} variant="outline" className="w-full">
                  <LogOut className="h-4 w-4 mr-2" /> Esci e accedi come admin
                </Button>
              </>
            )}

            <Button asChild variant="ghost" className="w-full">
              <Link to="/home">Torna alla home</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminCheck;
