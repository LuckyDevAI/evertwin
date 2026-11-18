import { Button } from "@/components/ui/button";
import { Menu, X, Home } from "lucide-react";
import { useState, useEffect } from "react";
import ThemeSelector from "./ThemeSelector";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import appLogo from "@/assets/gemello-app-logo.png.asset.json";

interface NavbarProps {
  onAccediClick?: () => void;
}

const Navbar = ({ onAccediClick }: NavbarProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const loadSession = async (session: any) => {
      setIsAuthenticated(!!session);
    };
    supabase.auth.getSession().then(({ data: { session } }) => loadSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      loadSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleAccediClick = () => {
    setIsOpen(false);
    onAccediClick?.();
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img src={appLogo.url} alt="Gemello AGI" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-contain" />
            <span className="font-display text-xl font-bold">Gemello AGI</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <a href="/#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t('nav.features')}
            </a>
          </div>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-1">
            <ThemeSelector />
            {isAuthenticated ? (
              <Button variant="ghost" size="sm" onClick={handleAccediClick} className="gap-1.5">
                <Home className="h-4 w-4" />
                Home
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={handleAccediClick}>
                  {t('nav.login')}
                </Button>
                <Button variant="glow" size="sm" onClick={handleAccediClick}>
                  {t('nav.start')}
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-1">
            <ThemeSelector />
            <button
              className="p-2"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-border/50">
            <div className="flex flex-col gap-4">
              <a href="/#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                {t('nav.features')}
              </a>
              <div className="flex gap-4 pt-4">
                {isAuthenticated ? (
                  <Button variant="ghost" size="sm" className="flex-1 gap-1.5" onClick={handleAccediClick}>
                    <Home className="h-4 w-4" />
                    Home
                  </Button>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" className="flex-1" onClick={handleAccediClick}>
                      {t('nav.login')}
                    </Button>
                    <Button variant="glow" size="sm" className="flex-1" onClick={handleAccediClick}>
                      {t('nav.start')}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
