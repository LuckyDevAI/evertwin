import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Gamepad2, Timer, HelpCircle, Scale, Wrench, Dumbbell, LogIn, ShieldCheck } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import AppFooter from "@/components/AppFooter";
import GamesSection from "@/components/GamesSection";
import TimerManager from "@/components/TimerManager";
import FAQChatbot from "@/components/FAQChatbot";
import AvvocatoAI from "@/components/AvvocatoAI";
import IndispensabiliManager from "@/components/IndispensabiliManager";
import WorkoutPlanner from "@/components/WorkoutPlanner";
import GuidedDemo from "@/components/GuidedDemo";

/**
 * Public exploration page — no login required.
 * Apple App Review Guideline 5.1.1(v): users can access non-account
 * features without registering.
 */
const Explore = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState("games");
  const [demoOpen, setDemoOpen] = useState(() => searchParams.get("demo") === "1");

  const closeDemo = () => {
    setDemoOpen(false);
    const next = new URLSearchParams(searchParams);
    next.delete("demo");
    setSearchParams(next, { replace: true });
  };

  const tabs = [
    { id: "games", label: "Giochi", icon: Gamepad2 },
    { id: "timer", label: "Timer", icon: Timer },
    { id: "workout", label: "Workout", icon: Dumbbell },
    { id: "tools", label: "Indispensabili", icon: Wrench },
    { id: "faq", label: "FAQ AI", icon: HelpCircle },
    { id: "law", label: "Avvocato AI", icon: Scale },
  ];


  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Esplora — accesso libero senza registrazione"
        description="Prova Gemello AGI senza registrarti: giochi, timer, workout, assistenti AI e directory di software essenziali."
        path="/explore"
      />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Esplora</h1>
              <p className="text-sm text-muted-foreground">
                Funzioni disponibili senza account
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate("/login")}>
            <LogIn className="h-4 w-4 mr-1" />
            Accedi
          </Button>
        </div>

        {demoOpen ? (
          <GuidedDemo onClose={closeDemo} />
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="glow" onClick={() => setDemoOpen(true)}>
              Prova la demo guidata
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigate("/i-miei-dati")}>
              <ShieldCheck className="h-4 w-4 mr-1" />
              Dove vivono i miei dati?
            </Button>
          </div>
        )}



        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto gap-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <TabsTrigger key={t.id} value={t.id} className="flex flex-col gap-1 py-2 text-xs">
                  <Icon className="h-4 w-4" />
                  {t.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value="games" className="mt-4"><GamesSection /></TabsContent>
          <TabsContent value="timer" className="mt-4"><TimerManager /></TabsContent>
          <TabsContent value="workout" className="mt-4"><WorkoutPlanner /></TabsContent>
          <TabsContent value="tools" className="mt-4"><IndispensabiliManager /></TabsContent>
          <TabsContent value="faq" className="mt-4"><FAQChatbot /></TabsContent>
          <TabsContent value="law" className="mt-4"><AvvocatoAI /></TabsContent>
        </Tabs>

        <p className="text-xs text-muted-foreground text-center pt-4">
          Le funzioni di gemello digitale, memorie, eredità, backup cifrato e
          dati personali richiedono un account perché gestiscono dati riservati.
        </p>
      </div>

      <AppFooter />
    </div>
  );
};

export default Explore;
