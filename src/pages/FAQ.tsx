import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle } from "lucide-react";
import FAQChatbot from "@/components/FAQChatbot";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";

const FAQ = () => {
  const navigate = useNavigate();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Cos'è Gemello 3AI?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Gemello 3AI è il tuo gemello digitale: archivia memorie, clona la voce e gestisce la tua eredità digitale per le generazioni future.",
        },
      },
      {
        "@type": "Question",
        name: "Come funziona la clonazione vocale?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Carichi alcuni campioni della tua voce e l'AI crea un modello che può leggere testi e ricordi con il tuo timbro.",
        },
      },
      {
        "@type": "Question",
        name: "I miei dati sono al sicuro?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Sì: i backup vengono esportati in file .gdtwin crittografati AES-256-GCM e i dati sensibili sono protetti da Row-Level Security.",
        },
      },
      {
        "@type": "Question",
        name: "Quanto costa Gemello 3AI?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "C'è un piano gratuito e diversi piani a pagamento — dal piano Argento ai piani lifetime — descritti nella pagina Piani.",
        },
      },
      {
        "@type": "Question",
        name: "Come gestisco gli eredi digitali?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Aggiungi eredi autorizzati nelle impostazioni: riceveranno un codice OTP o un file .gdtwin per accedere ai contenuti tramite il portale /viewer.",
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="F.A.Q."
        description="Domande frequenti su Gemello 3AI: assistenza, funzionalità, piani e supporto tecnico."
        path="/faq"
        jsonLd={faqJsonLd}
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

        {/* Domande frequenti in chiaro (contenuto indicizzabile) */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Domande frequenti</h2>
          {faqJsonLd.mainEntity.map((q) => (
            <article key={q.name} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <h3 className="font-semibold text-base">{q.name}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{q.acceptedAnswer.text}</p>
            </article>
          ))}
          <p className="text-sm text-muted-foreground">
            Altre informazioni utili: <a href="/plans" className="text-primary underline">piani e prezzi</a>,{" "}
            <a href="/privacy-eula" className="text-primary underline">privacy ed EULA</a>,{" "}
            <a href="/download" className="text-primary underline">download dell'app</a> e{" "}
            <a href="/contact" className="text-primary underline">contatti</a>.
          </p>
        </section>



        {/* Fonti scientifiche — richiesto da Apple Guideline 1.4.1 per info su salute/nutrizione */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            📚 Fonti scientifiche (Salute &amp; Nutrizione)
          </h2>
          <p className="text-sm text-muted-foreground">
            Le raccomandazioni nutrizionali, di apporto calorico, macronutrienti e integratori
            presenti nella sezione <strong>Dieta Smart</strong> si basano su linee guida ufficiali
            di enti sanitari internazionali. Consulta sempre un professionista sanitario prima
            di modificare la tua alimentazione.
          </p>
          <ul className="text-sm space-y-2 list-disc pl-5">
            <li><a href="https://www.who.int/health-topics/nutrition" target="_blank" rel="noopener noreferrer" className="text-primary underline">WHO — World Health Organization, Nutrition</a></li>
            <li><a href="https://ods.od.nih.gov/factsheets/list-all/" target="_blank" rel="noopener noreferrer" className="text-primary underline">NIH — Office of Dietary Supplements</a></li>
            <li><a href="https://www.cdc.gov/nutrition/index.html" target="_blank" rel="noopener noreferrer" className="text-primary underline">CDC — Nutrition</a></li>
            <li><a href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener noreferrer" className="text-primary underline">EFSA — Dietary Reference Values (EU)</a></li>
            <li><a href="https://nutritionsource.hsph.harvard.edu/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Harvard T.H. Chan — The Nutrition Source</a></li>
            <li>Mifflin MD, St Jeor ST, et al. <em>A new predictive equation for resting energy expenditure in healthy individuals.</em> Am J Clin Nutr. 1990;51(2):241-7 (formula BMR utilizzata).</li>
          </ul>
          <p className="text-xs text-muted-foreground italic">
            ⚠️ Solo a scopo informativo. Non sostituisce il parere medico professionale.
          </p>
        </section>
      </div>

      <AppFooter />
    </div>
  );
};

export default FAQ;
