import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import ThemeSelector from "./ThemeSelector";

interface NavbarProps {
  onAccediClick?: () => void;
}

const Navbar = ({ onAccediClick }: NavbarProps) => {
  const [isOpen, setIsOpen] = useState(false);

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
            <div className="h-8 w-8 rounded-lg bg-gradient-primary" />
            <span className="font-display text-xl font-bold">Gemello</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Funzionalità
            </a>
            <a href="#solutions" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Soluzioni
            </a>
            <a href="#about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Chi Siamo
            </a>
            <a href="#contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Contatti
            </a>
          </div>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <ThemeSelector />
            <Button variant="ghost" size="sm" onClick={handleAccediClick}>
              Accedi
            </Button>
            <Button variant="glow" size="sm" onClick={handleAccediClick}>
              Inizia Ora
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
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
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Funzionalità
              </a>
              <a href="#solutions" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Soluzioni
              </a>
              <a href="#about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Chi Siamo
              </a>
              <a href="#contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Contatti
              </a>
              <div className="flex gap-4 pt-4">
                <Button variant="ghost" size="sm" className="flex-1" onClick={handleAccediClick}>
                  Accedi
                </Button>
                <Button variant="glow" size="sm" className="flex-1" onClick={handleAccediClick}>
                  Inizia Ora
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
