import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle } from "lucide-react";
import FAQChatbot from "@/components/FAQChatbot";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";

const FAQ = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="F.A.Q."
        description="Domande frequenti su Gemello AI: assistenza, funzionalità, piani e supporto tecnico."
        path="/faq"
      />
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

      <AppFooter />
    </div>
  );
};

export default FAQ;
