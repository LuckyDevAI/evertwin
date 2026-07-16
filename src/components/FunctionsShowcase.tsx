import { useState, useEffect, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import {
  MessageCircle, Bot, Crown, CalendarCheck, Scale, CreditCard,
  Phone, Lightbulb, Bird, Shield, HelpCircle, Camera,
  Briefcase, Globe, CloudSun, Calendar, Music, User, Bell,
  Rocket, RotateCcw, Users, HardDrive, ShoppingCart,
  BookOpen, AlarmClock, Palette, Timer, Languages, Video,
  PhoneCall, Mic, TreePine, Images, PawPrint, Headphones, Home,
  UtensilsCrossed, Copy, NotebookPen, Newspaper, Film, GraduationCap,
  FileText, Mail, Library, MapPin, Clapperboard, Tv, BarChart3,
  Dumbbell, CalendarHeart, Heart, Plane, Printer, Gamepad2,
  ChevronDown, Sun, Wrench, Sparkles, Settings,
  Search, Grid3X3, Hash
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsNativeIOS } from "@/hooks/useIsNativeApp";


type Fn = { icon: JSX.Element; label: string; tab?: string; route?: string };

const labelToTab: Record<string, string> = {
  "Promemoria": "reminders",
  "Sveglie": "alarms",
  "Cucù": "cuckoo",
  "Routine": "routines",
  "Meteo": "weather",
  "Mio Calendario": "calendar",
  "Musica": "music",
  "Spesa": "grocery",
  "Storie": "stories",
  "Timer": "timer",
  "World Alert": "news",
  "Foto": "photo",
  "Video": "video",
  "Carte Fedeltà": "loyalty",
  "Chiama": "call",
  "VideoChiama con Uazap": "uazap",
  "Traduttore": "translator",
  "Socials": "social",
  "Sport": "sport",
  "Spazio e Backup": "storage",
  "Parla con me": "chat",
  "AI in locale": "localai",
  "Agenda AI": "agenda",
  "Avvocato AI": "avvocato",
  "Consigli": "tips",
  "F.A.Q.": "faq",
  "VoiceSuite": "voicesuite",
  "Giochi": "games",
  "Word Hunt": "games",
  "Cruciverba": "games",
  "Sudoku": "games",
  "Scacchi": "games",
  "Abbonamento": "subscription",
  "Eredi": "heirs",
  "Lavora con noi": "careers",
  "Lingua": "language",
  "Profilo": "profile",
  "Rilascio": "settings",
  "Tema": "theme",
};

const upcomingFunctions: Fn[] = [
  { icon: <TreePine className="h-4 w-4" />, label: "Albero genealogico" },
  { icon: <Images className="h-4 w-4" />, label: "Album condiviso" },
  { icon: <PawPrint className="h-4 w-4" />, label: "Animali domestici" },
  { icon: <Headphones className="h-4 w-4" />, label: "Audiolibri" },
  { icon: <Home className="h-4 w-4" />, label: "Casa smart" },
  { icon: <UtensilsCrossed className="h-4 w-4" />, label: "Cibi preferiti" },
  { icon: <Copy className="h-4 w-4" />, label: "Clone" },
  { icon: <NotebookPen className="h-4 w-4" />, label: "Diario privato" },
  { icon: <Newspaper className="h-4 w-4" />, label: "Diario pubblico" },
  { icon: <Film className="h-4 w-4" />, label: "Film preferiti" },
  { icon: <GraduationCap className="h-4 w-4" />, label: "Formazione" },
  { icon: <FileText className="h-4 w-4" />, label: "CV ATS Lavoro" },
  { icon: <Mail className="h-4 w-4" />, label: "Lettere future" },
  { icon: <Library className="h-4 w-4" />, label: "Libri" },
  { icon: <MapPin className="h-4 w-4" />, label: "Luoghi del cuore" },
  { icon: <Clapperboard className="h-4 w-4" />, label: "Mio Film" },
  { icon: <Tv className="h-4 w-4" />, label: "Mia Serie" },
  { icon: <UtensilsCrossed className="h-4 w-4" />, label: "Ricette di famiglia" },
  { icon: <CalendarHeart className="h-4 w-4" />, label: "Ricorrenze" },
  { icon: <Heart className="h-4 w-4" />, label: "Serie preferite" },
  { icon: <BarChart3 className="h-4 w-4" />, label: "Statistiche" },
  { icon: <FileText className="h-4 w-4" />, label: "Testamento digitale" },
  { icon: <Briefcase className="h-4 w-4" />, label: "Twins For Business" },
  { icon: <Plane className="h-4 w-4" />, label: "Viaggi" },
  { icon: <Printer className="h-4 w-4" />, label: "3D Print" },
];

const categories: { id: string; title: string; icon: JSX.Element; items: Fn[] }[] = [
  {
    id: "giochi",
    title: "Giochi",
    icon: <Gamepad2 className="h-4 w-4" />,
    items: [
      { icon: <Search className="h-4 w-4" />, label: "Word Hunt" },
      { icon: <Grid3X3 className="h-4 w-4" />, label: "Cruciverba" },
      { icon: <Hash className="h-4 w-4" />, label: "Sudoku" },
      { icon: <Crown className="h-4 w-4" />, label: "Scacchi" },
    ],
  },
  {
    id: "ogni-giorno",
    title: "Ogni giorno",
    icon: <Sun className="h-4 w-4" />,
    items: [
      { icon: <Bell className="h-4 w-4" />, label: "Promemoria" },
      { icon: <AlarmClock className="h-4 w-4" />, label: "Sveglie" },
      { icon: <Bird className="h-4 w-4" />, label: "Cucù" },
      { icon: <RotateCcw className="h-4 w-4" />, label: "Routine" },
      { icon: <CloudSun className="h-4 w-4" />, label: "Meteo" },
      { icon: <Calendar className="h-4 w-4" />, label: "Mio Calendario" },
      { icon: <Music className="h-4 w-4" />, label: "Musica" },
      { icon: <ShoppingCart className="h-4 w-4" />, label: "Spesa" },
      { icon: <BookOpen className="h-4 w-4" />, label: "Storie" },
      { icon: <Timer className="h-4 w-4" />, label: "Timer" },
      { icon: <Newspaper className="h-4 w-4" />, label: "World Alert" },
      { icon: <Camera className="h-4 w-4" />, label: "Foto" },
      { icon: <Video className="h-4 w-4" />, label: "Video" },
      { icon: <CreditCard className="h-4 w-4" />, label: "Carte Fedeltà" },
    ],
  },
  {
    id: "ai",
    title: "Funzioni A.I.",
    icon: <Sparkles className="h-4 w-4" />,
    items: [
      { icon: <MessageCircle className="h-4 w-4" />, label: "Parla con me" },
      { icon: <Bot className="h-4 w-4" />, label: "AI in locale" },
      { icon: <CalendarCheck className="h-4 w-4" />, label: "Agenda AI" },
      { icon: <Scale className="h-4 w-4" />, label: "Avvocato AI" },
      { icon: <Lightbulb className="h-4 w-4" />, label: "Consigli" },
      { icon: <HelpCircle className="h-4 w-4" />, label: "F.A.Q." },
      { icon: <Mic className="h-4 w-4" />, label: "VoiceSuite" },
    ],
  },
  {
    id: "attrezzi",
    title: "Attrezzi",
    icon: <Wrench className="h-4 w-4" />,
    items: [
      { icon: <Phone className="h-4 w-4" />, label: "Chiama" },
      { icon: <PhoneCall className="h-4 w-4" />, label: "VideoChiama con Uazap" },
      { icon: <Languages className="h-4 w-4" />, label: "Traduttore" },
      { icon: <Users className="h-4 w-4" />, label: "Socials" },
      { icon: <Dumbbell className="h-4 w-4" />, label: "Sport" },
      { icon: <HardDrive className="h-4 w-4" />, label: "Spazio e Backup" },
    ],
  },
  {
    id: "in-arrivo",
    title: "In arrivo",
    icon: <Rocket className="h-4 w-4" />,
    items: upcomingFunctions,
  },
  {
    id: "impostazioni",
    title: "Impostazioni",
    icon: <Settings className="h-4 w-4" />,
    items: [
      { icon: <Crown className="h-4 w-4" />, label: "Abbonamento" },
      { icon: <Shield className="h-4 w-4" />, label: "Eredi" },
      { icon: <Briefcase className="h-4 w-4" />, label: "Lavora con noi" },
      { icon: <Globe className="h-4 w-4" />, label: "Lingua" },
      { icon: <User className="h-4 w-4" />, label: "Profilo" },
      { icon: <Rocket className="h-4 w-4" />, label: "Rilascio" },
      { icon: <Palette className="h-4 w-4" />, label: "Tema" },
    ],
  },
];


interface FunctionsShowcaseProps {
  activeTab?: string | null;
  onSelectTab?: (tab: string) => void;
  renderContent?: (tab: string) => React.ReactNode;
}

const FunctionsShowcase = ({ activeTab, onSelectTab, renderContent }: FunctionsShowcaseProps = {}) => {
  const navigate = useNavigate();
  const isNativeIOS = useIsNativeIOS();
  // iOS native: nascondi "AI in locale" (WebGPU non supportato — Apple Review)
  const visibleCategories = categories.map(cat =>
    isNativeIOS
      ? { ...cat, items: cat.items.filter(it => it.label !== "AI in locale") }
      : cat
  );
  const labelToGame: Record<string, string> = {
    "Word Hunt": "wordhunt",
    "Cruciverba": "crossword",
    "Sudoku": "sudoku",
    "Scacchi": "chess",
  };
  const handleItemClick = (label: string) => {
    const tab = labelToTab[label];
    if (!tab) return;
    const game = labelToGame[label];
    pushRecent(label);
    // Controlled mode: render inline below the pills via parent
    if (onSelectTab && !game) {
      // Auto-open the category containing this function so inline content renders
      const parentCat = visibleCategories.find(c => c.items.some(it => it.label === label));
      if (parentCat) setOpenCat(parentCat.id);
      onSelectTab(tab);
      return;
    }
    // Uncontrolled fallback (e.g. landing page) — navigate as before
    navigate(game ? `/home?tab=${tab}&game=${game}` : `/home?tab=${tab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Flatten all functions for recents lookup
  const allFunctions: Fn[] = visibleCategories.flatMap(c => c.items).filter(f => !!labelToTab[f.label]);

  const [recentLabels, setRecentLabels] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("functionsRecent");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const pushRecent = (label: string) => {
    setRecentLabels(prev => {
      const next = [label, ...prev.filter(l => l !== label)].slice(0, 6);
      try { localStorage.setItem("functionsRecent", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const recentItems: Fn[] = recentLabels
    .map(l => allFunctions.find(f => f.label === l))
    .filter((f): f is Fn => !!f);

  const [openCat, setOpenCat] = useState<string | null>(() => {
    try {
      return localStorage.getItem("functionsOpenCategory");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (openCat) localStorage.setItem("functionsOpenCategory", openCat);
      else localStorage.removeItem("functionsOpenCategory");
    } catch {
      // ignore
    }
  }, [openCat]);

  // Determine which category contains the currently active tab so we render inline content there
  const activeFnLabel = activeTab
    ? Object.entries(labelToTab).find(([, t]) => t === activeTab)?.[0] ?? null
    : null;

  // Auto-open parent category when activeTab is set externally (deep link, refresh, etc.)
  useEffect(() => {
    if (!activeFnLabel) return;
    const parentCat = visibleCategories.find(c => c.items.some(it => it.label === activeFnLabel));
    if (parentCat && openCat !== parentCat.id) {
      setOpenCat(parentCat.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFnLabel]);

  return (
    <section className="py-4 relative">
      <div className="absolute inset-0 grid-pattern opacity-20" />
      <div className="container mx-auto px-3 relative z-10">
        <div className="text-center mb-3">
          <h2 className="font-display text-lg md:text-xl font-bold leading-tight">
            Le Funzioni del tuo Gemello Digitale
          </h2>
          <p className="text-muted-foreground text-xs max-w-2xl mx-auto">
            Oltre 35 funzionalità, organizzate per categoria.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-2">
          {recentItems.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 justify-center mb-1.5">
              {recentItems.map((fn, i) => (
                <button
                  key={`recent-${i}`}
                  type="button"
                  onClick={() => handleItemClick(fn.label)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-primary/60 bg-primary/10 text-foreground text-[11px] sm:text-xs font-medium hover:bg-primary/20 transition-colors"
                >
                  <span className="text-primary">{fn.icon}</span>
                  {fn.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center mb-1.5">
              <span className="text-[10px] text-muted-foreground/70 italic px-3 py-1 rounded-full border border-dashed border-primary/30">
                Le tue 6 funzioni più usate appariranno qui
              </span>
            </div>
          )}
          <div className="flex items-center justify-between px-1 text-[10px] uppercase tracking-wide whitespace-nowrap" style={{ color: "rgb(210,180,60)" }}>
            <span className="flex items-center gap-1">
              <ChevronDown className="h-2.5 w-2.5 rotate-180" />
              Recenti / Preferite
            </span>
            <span className="flex items-center gap-1">
              Tutte le funzioni
              <ChevronDown className="h-2.5 w-2.5" />
            </span>
          </div>
        </div>

        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-1.5">
          {visibleCategories.map((cat) => {
            const isOpen = openCat === cat.id;
            const categoryHasActive = !!activeFnLabel && cat.items.some(f => f.label === activeFnLabel);
            const showInlineContent = isOpen && categoryHasActive && !!renderContent && !!activeTab;
            return (
              <div key={cat.id} className={cn("rounded-xl border border-primary/30 bg-primary/5 overflow-hidden self-start", isOpen && "col-span-2")}>
                <button
                  onClick={() => setOpenCat(isOpen ? null : cat.id)}
                  className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <span className="flex items-center gap-1.5 font-medium text-xs whitespace-nowrap min-w-0">
                    {cat.icon}
                    <span className="truncate">{cat.title}</span>
                    <span className="opacity-70 text-[10px]">({cat.items.length})</span>
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="p-2 flex flex-wrap gap-1.5 justify-center">
                    {cat.items.map((fn, i) => {
                      const hasTab = !!labelToTab[fn.label];
                      const isActiveFn = fn.label === activeFnLabel;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleItemClick(fn.label)}
                          disabled={!hasTab}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[11px] sm:text-xs font-medium transition-colors",
                            hasTab ? "hover:bg-primary/20 cursor-pointer" : "opacity-60 cursor-default",
                            isActiveFn
                              ? "bg-primary/20 border-primary text-primary ring-1 ring-primary"
                              : "border-primary/40 bg-background/60 text-foreground"
                          )}
                        >
                          <span className="text-primary">{fn.icon}</span>
                          {fn.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {showInlineContent && (
                  <div className="border-t border-primary/20 bg-background/40 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
                    <Suspense fallback={<div className="text-sm text-muted-foreground">Caricamento…</div>}>
                      {renderContent!(activeTab!)}
                    </Suspense>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FunctionsShowcase;
