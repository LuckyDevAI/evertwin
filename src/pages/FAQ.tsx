import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle } from "lucide-react";
import FAQChatbot from "@/components/FAQChatbot";

const FAQ = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <HelpCircle className="h-6 w-6 text-primary" />
              F.A.Q.
            </h1>
            <p className="text-sm text-muted-foreground">Domande frequenti e assistenza</p>
          </div>
        </div>

        {/* FAQ Chatbot */}
        <FAQChatbot />
      </div>

      {/* Footer */}
      <footer className="border-t border-border py-6 mt-8">
        <div className="max-w-2xl mx-auto px-4 flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <div className="flex flex-wrap justify-center gap-3">
            <a href="/faq" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">F.A.Q.</a>
            <a href="/home" className="px-4 py-1.5 rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Home</a>
          </div>
          <span>Chi siamo: Gemello Digitale</span>
          <span>Contatti: <a href="mailto:info@eternytwin.com" className="text-primary hover:text-foreground transition-colors">info@eternytwin.com</a></span>
          <span>© 2026–2030 Gemello Digitale</span>
        </div>
      </footer>
    </div>
  );
};

export default FAQ;
