import { useState, useEffect, useMemo, useRef, Suspense } from "react";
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
  Dumbbell, CalendarHeart, Heart, Plane, Printer, Gamepad2, ScanBarcode,
  Sun, Wrench, Sparkles, IdCard,
  Search, Grid3X3, Hash, Star, X, BrainCircuit, ChevronDown, ChevronUp, History, Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { functionIcons3d } from "@/lib/functionIcons3d";
import { normalizeDashboardPrefs, type DashboardPrefs } from "@/lib/functionDashboardPrefs";
import { organizerConfig, personalFeatures } from "@/lib/personalOrganizers";
import { useIsNativeIOS } from "@/hooks/useIsNativeApp";
import { PREF_KEYS, hydrate, persist, readLocal, writeLocal, flushPendingPreferences } from "@/lib/userPreferences";
import { forceAccountSync } from "@/lib/forceSync";
import NotificationBadge from '@/components/NotificationBadge';
import { useNotificationBadges } from '@/hooks/useNotificationBadges';
import { markNotificationsRead } from '@/lib/notificationBadges';
import { Button } from '@/components/ui/button';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { matchVoiceFunction, stripVoiceCommand } from '@/lib/voiceFunctionMatch';
import { useCloudVoiceAccess } from '@/hooks/useCloudVoiceAccess';

type Fn = { icon: JSX.Element; label: string; tab?: string; route?: string };


const labelToTab: Record<string, string> = {
  ...Object.fromEntries(personalFeatures.map(id => [organizerConfig[id].it, id])),
  "Promemoria": "reminders",
  "Sveglie": "alarms",
  "Cucù": "cuckoo",
  "Routine": "routines",
  "Meteo": "weather",
  "Mio Calendario": "calendar",
  "Musica": "music",
  "Spesa": "grocery",
  "Spesa Smart": "cibus",
  "Storie": "stories",
  "Timer": "timer",
  "Personale": "personal",
  "Globe Alert": "news",
  "Foto": "photo",
  "Video": "video",
  "Carte Fedeltà": "loyalty",
  "Chiama": "call",
  "VideoChiama con Uazap": "uazap",
  "Traduttore": "translator",
  "FlightAware": "flights",
  "TeraMemory": "supermemory",
  "Time Machine": "timemachine",
  "Telfy": "telfy",
  "Socials": "social",
  "Sport": "sport",
  "Spazio e Backup": "storage",
  "Parlo con me stesso": "chat",
  "AI in locale": "localai",
  "Agenda AI": "agenda",
  "Avvocato AI": "avvocato",
  "Consigli": "tips",
  "F.A.Q.": "faq",
  "Addestrami": "voicesuite",
  "VoiceSuite": "voicesuite",
  "Giochi": "games",
  "Word Hunt": "games",
  "Cruciverba": "games",
  "Sudoku": "games",
  "Scacchi": "games",
  "Abbonamento": "profile",
  "Eredi": "heirs",
  "Documenti": "documenti",
  "Cassaforte": "cassaforte",
  "Lavora con noi": "careers",
  "Lingua": "language",
  "Profilo": "profile",
  "Avi e Prole": "settings",
  "Tema": "theme",
};

type Category = {
  id: string;
  title: string;
  icon: JSX.Element;
  items: Fn[];
  /** Tailwind gradient classes for tiles in this category */
  gradient: string;
  /** Shadow hint color */
  shadow: string;
};

const categories: Category[] = [
  {
    id: "ogni-giorno",
    title: "Ogni giorno",
    icon: <Sun className="h-4 w-4" />,
    gradient: "from-blue-400 to-blue-600",
    shadow: "shadow-blue-900/20",
    items: [
      { icon: <User className="h-6 w-6" />, label: "Personale" },
      { icon: <Bell className="h-6 w-6" />, label: "Promemoria" },
      { icon: <AlarmClock className="h-6 w-6" />, label: "Sveglie" },
      { icon: <Bird className="h-6 w-6" />, label: "Cucù" },
      { icon: <RotateCcw className="h-6 w-6" />, label: "Routine" },
      { icon: <CloudSun className="h-6 w-6" />, label: "Meteo" },
      { icon: <Calendar className="h-6 w-6" />, label: "Mio Calendario" },
      { icon: <Music className="h-6 w-6" />, label: "Musica" },
      { icon: <ShoppingCart className="h-6 w-6" />, label: "Spesa" },
      { icon: <ScanBarcode className="h-6 w-6" />, label: "Spesa Smart" },
      { icon: <BookOpen className="h-6 w-6" />, label: "Storie" },
      { icon: <Newspaper className="h-6 w-6" />, label: "Globe Alert" },
      { icon: <Camera className="h-6 w-6" />, label: "Foto" },
      { icon: <Video className="h-6 w-6" />, label: "Video" },
      { icon: <CreditCard className="h-6 w-6" />, label: "Carte Fedeltà" },
      { icon: <History className="h-6 w-6" />, label: "Time Machine" },
      { icon: <PhoneCall className="h-6 w-6" />, label: "Telfy" },
    ],
  },
  {
    id: "ai",
    title: "Funzioni A.I.",
    icon: <Sparkles className="h-4 w-4" />,
    gradient: "from-[rgb(255,80,60)] to-[rgb(255,5,3)]",
    shadow: "shadow-[rgb(255,5,3)]/30",
    items: [
      { icon: <MessageCircle className="h-6 w-6" />, label: "Parlo con me stesso" },
      { icon: <Bot className="h-6 w-6" />, label: "AI in locale" },
      { icon: <CalendarCheck className="h-6 w-6" />, label: "Agenda AI" },
      { icon: <Scale className="h-6 w-6" />, label: "Avvocato AI" },
      { icon: <Lightbulb className="h-6 w-6" />, label: "Consigli" },
      { icon: <HelpCircle className="h-6 w-6" />, label: "F.A.Q." },
      { icon: <Mic className="h-6 w-6" />, label: "Addestrami" },
      { icon: <Languages className="h-6 w-6" />, label: "Traduttore" },
    ],

  },
  {
    id: "giochi",
    title: "Giochi",
    icon: <Gamepad2 className="h-4 w-4" />,
    gradient: "from-rose-400 to-rose-600",
    shadow: "shadow-rose-900/20",
    items: [
      { icon: <Search className="h-6 w-6" />, label: "Word Hunt" },
      { icon: <Grid3X3 className="h-6 w-6" />, label: "Cruciverba" },
      { icon: <Hash className="h-6 w-6" />, label: "Sudoku" },
      { icon: <Crown className="h-6 w-6" />, label: "Scacchi" },
    ],
  },
  {
    id: "attrezzi",
    title: "Attrezzi",
    icon: <Wrench className="h-4 w-4" />,
    gradient: "from-sky-400 to-teal-600",
    shadow: "shadow-sky-900/20",
    items: [
      { icon: <Phone className="h-6 w-6" />, label: "Chiama" },
      { icon: <Video className="h-6 w-6" />, label: "VideoChiama con Uazap" },

      { icon: <Users className="h-6 w-6" />, label: "Socials" },
      { icon: <Dumbbell className="h-6 w-6" />, label: "Sport" },
      { icon: <HardDrive className="h-6 w-6" />, label: "Spazio e Backup" },
      { icon: <Plane className="h-6 w-6" />, label: "FlightAware" },
      { icon: <BrainCircuit className="h-6 w-6" />, label: "TeraMemory" },
    ],
  },
  {
    id: "impostazioni",
    title: "Profilo",
    icon: <User className="h-4 w-4" />,
    gradient: "from-slate-500 to-slate-700",
    shadow: "shadow-slate-900/20",
    items: [
      
      { icon: <Shield className="h-6 w-6" />, label: "Eredi" },
      { icon: <IdCard className="h-6 w-6" />, label: "Documenti" },
      { icon: <Shield className="h-6 w-6" />, label: "Cassaforte" },
      { icon: <Briefcase className="h-6 w-6" />, label: "Lavora con noi" },
      { icon: <Globe className="h-6 w-6" />, label: "Lingua" },
      { icon: <User className="h-6 w-6" />, label: "Profilo" },
      { icon: <Rocket className="h-6 w-6" />, label: "Avi e Prole" },
      { icon: <Palette className="h-6 w-6" />, label: "Tema" },
    ],
  },
];

/** Nomi attivi condivisi con le verifiche della base conoscenza F.A.Q. */
export const activeFunctionNames = categories.flatMap((category) => category.items.map((item) => item.label));

/** Colore vivido dedicato per ogni funzione (stile emoji ma professionale) */
const fnColors: Record<string, string> = {
  // Giochi
  "Word Hunt": "#22d3ee",
  "Cruciverba": "#ff0503",
  "Sudoku": "#22c55e",
  "Scacchi": "#fbbf24",
  // Ogni giorno
  "Promemoria": "#facc15",
  "Sveglie": "#fb7185",
  "Cucù": "#f97316",
  "Routine": "#34d399",
  "Meteo": "#38bdf8",
  "Mio Calendario": "#60a5fa",
  "Musica": "#3b82f6",
  "Spesa": "#4ade80",
  "Spesa Smart": "#22c55e",
  "Storie": "#f59e0b",
  "Timer": "#f43f5e",
  "Globe Alert": "#e11d48",
  "Foto": "#22d3ee",
  "Video": "#0ea5e9",
  "Carte Fedeltà": "#14b8a6",
  // AI
  "Parlo con me stesso": "#ff0503",
  "AI in locale": "#ff6b3d",
  "Agenda AI": "#ff9f1c",
  "Avvocato AI": "#f87171",
  "Consigli": "#fde047",
  "F.A.Q.": "#fb923c",
  "Addestrami": "#ef4444",
  // Attrezzi
  "Chiama": "#22c55e",
  "VideoChiama con Uazap": "#25D366",
  "Traduttore": "#0ea5e9",
  "FlightAware": "#0305ff",
  "TeraMemory": "#05ff03",
  "Socials": "#0284c7",
  "Sport": "#f97316",
  "Spazio e Backup": "#94a3b8",
  // Impostazioni
  "Abbonamento": "#fbbf24",
  "Eredi": "#38bdf8",
  "Lavora con noi": "#a3a3a3",
  "Lingua": "#2dd4bf",
  "Profilo": "#60a5fa",
  "Avi e Prole": "#ff0503",
  "Tema": "#3b82f6",
  // In arrivo
  "Albero genealogico": "#4ade80",
  "Album condiviso": "#38bdf8",
  "Animali domestici": "#fb923c",
  "Audiolibri": "#38bdf8",
  "Casa smart": "#22d3ee",
  "Cibi preferiti": "#f59e0b",
  "Clone": "#94a3b8",
  "Diario privato": "#ff0503",
  "Diario pubblico": "#60a5fa",
  "Film preferiti": "#ef4444",
  "Formazione": "#facc15",
  "CV ATS Lavoro": "#38bdf8",
  "Lettere future": "#fca5a5",
  "Libri": "#34d399",
  "Luoghi del cuore": "#0305ff",
  "Mio Film": "#0ea5e9",
  "Mia Serie": "#3b82f6",
  "Ricette di famiglia": "#f97316",
  "Ricorrenze": "#f43f5e",
  "Serie preferite": "#f43f5e",
  "Statistiche": "#22c55e",
  "Testamento digitale": "#0ea5e9",
  "Twins For Business": "#eab308",
  "Viaggi": "#06b6d4",
  "3D Print": "#a3e635",
};

/** Descrizione breve per tooltip di ogni funzione */
const fnDescriptions: Record<string, string> = {
  // Giochi
  "Word Hunt": "Cerca parole nascoste nella griglia.",
  "Cruciverba": "Risolvi cruciverba in italiano.",
  "Sudoku": "Sfida numerica classica 9x9.",
  "Scacchi": "Gioca a scacchi contro l'AI.",
  // Ogni giorno
  "Promemoria": "Crea promemoria vocali o testuali.",
  "Sveglie": "Sveglie, timer e cronometro.",
  "Personale": "Tutti i tuoi strumenti di organizzazione personale.",
  "Cucù": "Sveglia parlante con volume crescente.",
  "Routine": "Gestisci routine giornaliere.",
  "Meteo": "Previsioni meteo per la tua zona.",
  "Mio Calendario": "Calendario personale e condiviso.",
  "Musica": "La tua musica, playlist e preferiti.",
  "Spesa": "Lista della spesa condivisa.",
  "Spesa Smart": "Scansiona gli alimenti e scopri il punteggio.",
  "Storie": "Racconta e conserva i tuoi ricordi.",
  "Timer": "Timer, cronometro e conto alla rovescia.",
  "Globe Alert": "Notizie LIVE e allerte dal mondo.",
  "Foto": "Album fotografici e ricordi.",
  "Video": "Raccolta video personale.",
  "Carte Fedeltà": "Tutte le tue carte fedeltà.",
  // AI
  "Parlo con me stesso": "Chat con il tuo Gemello AGI.",
  "AI in locale": "AI che gira sul tuo dispositivo.",
  "Agenda AI": "Gemello digitale per task e agenda.",
  "Avvocato AI": "Assistenza legale italiana AI.",
  "Consigli": "Risposte pratiche stile wikiHow.",
  "F.A.Q.": "Domande frequenti e assistenza.",
  "Addestrami": "Insegna al tuo gemello digitale a parlare con la tua voce.",
  // Attrezzi
  "Chiama": "Chiamate rapide ai tuoi contatti.",
  "VideoChiama con Uazap": "Videochiamata via WhatsApp.",
  "Traduttore": "Traduci frasi e testi.",
  "FlightAware": "Stato voli e tabelloni aeroporto.",
  "TeraMemory": "Copia ricercabile dei pensieri nel tuo account Supermemory.",
  "Socials": "I tuoi social e condivisioni.",
  "Sport": "Allenamenti e tracking fitness.",
  "Spazio e Backup": "Backup, storage e ripristino.",
  // Impostazioni
  "Abbonamento": "Gestisci piano e pagamenti.",
  "Eredi": "Eredi e eredità digitale.",
  "Lavora con noi": "Opportunità e candidature.",
  "Lingua": "Imposta la lingua dell'app.",
  "Profilo": "Dati profilo e foto.",
  "Avi e Prole": "Gestisci eredità digitale e catena familiare.",
  "Tema": "Personalizza colori e tema.",
  // In arrivo
  "Albero genealogico": "Albero genealogico interattivo.",
  "Album condiviso": "Album foto condiviso in famiglia.",
  "Animali domestici": "Profilo e ricordi dei tuoi animali.",
  "Audiolibri": "Ascolta i tuoi audiolibri.",
  "Casa smart": "Controllo dispositivi smart home.",
  "Cibi preferiti": "Ricette e cibi preferiti.",
  "Clone": "Clona dati e preferenze.",
  "Diario privato": "Diario personale criptato.",
  "Diario pubblico": "Diario da condividere.",
  "Film preferiti": "I tuoi film preferiti.",
  "Formazione": "Corsi e percorsi di studio.",
  "CV ATS Lavoro": "CV ottimizzato per ATS.",
  "Lettere future": "Scrivi lettere da aprire in futuro.",
  "Libri": "La tua libreria personale.",
  "Luoghi del cuore": "Luoghi speciali salvati.",
  "Mio Film": "Il tuo film personale.",
  "Mia Serie": "Le tue serie TV preferite.",
  "Ricette di famiglia": "Ricette tradizionali salvate.",
  "Ricorrenze": "Compleanni e anniversari.",
  "Serie preferite": "Serie TV da seguire.",
  "Statistiche": "Statistiche personali.",
  "Testamento digitale": "Testamento e legacy digitale.",
  "Twins For Business": "Gemello AGI per il lavoro.",
  "Viaggi": "Itinerari e ricordi di viaggio.",
  "3D Print": "Progetti e modelli 3D.",
};

const catFallbackColor: Record<string, string> = {
  giochi: "#fb7185",
  "ogni-giorno": "#60a5fa",
  ai: "#ff0503",
  attrezzi: "#2dd4bf",
  impostazioni: "#94a3b8",
  "in-arrivo": "#64748b",
};


const labelToGame: Record<string, string> = {
  "Word Hunt": "wordhunt",
  "Cruciverba": "crossword",
  "Sudoku": "sudoku",
  "Scacchi": "chess",
};

// Simple accent-insensitive fuzzy match
const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");



interface FunctionsShowcaseProps {
  activeTab?: string | null;
  onSelectTab?: (tab: string) => void;
  renderContent?: (tab: string) => React.ReactNode;
}

const FunctionsShowcase = ({ activeTab, onSelectTab, renderContent }: FunctionsShowcaseProps = {}) => {
  const { allowed: cloudVoiceAllowed } = useCloudVoiceAccess();
  const notificationCounts = useNotificationBadges();
  useEffect(() => {
    if (activeTab) markNotificationsRead(activeTab);
  }, [activeTab]);
  const navigate = useNavigate();
  const isNativeIOS = useIsNativeIOS();

  const visibleCategories = useMemo(
    () =>
      [...categories.map(cat =>
        isNativeIOS
          ? { ...cat, items: cat.items.filter(it => it.label !== "AI in locale") }
          : cat
      ).map(cat => cloudVoiceAllowed ? cat : { ...cat, items: cat.items.filter(it => it.label !== 'Addestrami') }),
      ...(!cloudVoiceAllowed ? [{ id: 'in-arrivo', title: 'In arrivo', icon: <Clock className="h-4 w-4" />, gradient: 'from-blue-400 to-blue-600', shadow: 'shadow-blue-900/20', items: [{ icon: <Mic className="h-6 w-6" />, label: 'Addestrami' }] }] : [])],
    [isNativeIOS, cloudVoiceAllowed]
  );

  // ------- Recents / Favorites / Usage (local + cloud per account) -------
  const [recentLabels, setRecentLabels] = useState<string[]>(() =>
    normalizeDashboardPrefs({ recent: readLocal<string[]>("functionsRecent", []), favorites: [], usage: {} }).recent
  );
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>(() =>
    normalizeDashboardPrefs({ recent: [], favorites: [], usage: readLocal<Record<string, number>>("functionsUsageCounts", {}) }).usage
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    normalizeDashboardPrefs({ recent: [], favorites: readLocal<string[]>("functionsFavorites", []), usage: {} }).favorites
  );

  // Hydrate from the cloud on mount so the dashboard follows the account.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = normalizeDashboardPrefs({
        recent: readLocal<string[]>("functionsRecent", []),
        usage: readLocal<Record<string, number>>("functionsUsageCounts", {}),
        favorites: readLocal<string[]>("functionsFavorites", []),
      });
      const merged = await hydrate<DashboardPrefs>(
        "functionsDashboardPrefs",
        PREF_KEYS.dashboard,
        local,
        v => !v || (!v.recent?.length && !v.favorites?.length && !Object.keys(v.usage || {}).length)
      );
      if (cancelled || !merged) return;
      const normalized = normalizeDashboardPrefs(merged);
      writeLocal("functionsRecent", normalized.recent);
      writeLocal("functionsUsageCounts", normalized.usage);
      writeLocal("functionsFavorites", normalized.favorites);
      setRecentLabels(normalized.recent);
      setUsageCounts(normalized.usage);
      setFavorites(normalized.favorites);
    })();
    return () => { cancelled = true; };
  }, []);

  const syncDashboard = (next: Partial<DashboardPrefs>) => {
    const payload = normalizeDashboardPrefs({
      recent: next.recent ?? readLocal<string[]>("functionsRecent", []),
      usage: next.usage ?? readLocal<Record<string, number>>("functionsUsageCounts", {}),
      favorites: next.favorites ?? readLocal<string[]>("functionsFavorites", []),
    });
    writeLocal("functionsRecent", payload.recent);
    writeLocal("functionsUsageCounts", payload.usage);
    writeLocal("functionsFavorites", payload.favorites);
    persist("functionsDashboardPrefs", PREF_KEYS.dashboard, payload);
  };

  const pushRecent = (label: string) => {
    setRecentLabels(prev => {
      const next = [label, ...prev.filter(l => l !== label)].slice(0, 12);
      syncDashboard({ recent: next });
      return next;
    });
    setUsageCounts(prev => {
      const next = { ...prev, [label]: (prev[label] || 0) + 1 };
      syncDashboard({ usage: next });
      return next;
    });
  };

  const toggleFavorite = (label: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    setFavorites(prev => {
      const next = prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label];
      syncDashboard({ favorites: next });
      return next;
    });
  };


  // ------- Accessi rapidi: recenti + preferite (max 6) -------
  const highlightedItems = useMemo(() => {
    const allFns = visibleCategories.flatMap(c => c.items);
    const favItems = favorites
      .map(label => allFns.find(f => f.label === label))
      .filter(Boolean) as Fn[];
    const sortedFavItems = favItems.sort(
      (a, b) => (usageCounts[b.label] || 0) - (usageCounts[a.label] || 0)
    );
    const recentItems = recentLabels
      .map(label => allFns.find(f => f.label === label))
      .filter(Boolean) as Fn[];
    const recentItemsFiltered = recentItems.filter(it => !favorites.includes(it.label));
    const combined = [...sortedFavItems, ...recentItemsFiltered];
    const seen = new Set<string>();
    return combined.filter(it => {
      if (seen.has(it.label)) return false;
      seen.add(it.label);
      return true;
    }).slice(0, 8);
  }, [visibleCategories, favorites, recentLabels, usageCounts]);



  // ------- Filters -------
  const [query, setQuery] = useState("");
  const speech = useSpeechRecognition({ language: "it-IT", continuous: false, autoRestart: false });
  const [voiceError, setVoiceError] = useState("");
  const handledTranscript = useRef("");
  const listening = speech.state.status === "listening" || speech.state.status === "processing";


  const nquery = norm(query.trim());
  const dailyExample = useMemo(() => {
    const labels = Array.from(new Set(visibleCategories.flatMap(c => c.items.map(it => it.label)))).sort((a, b) => a.localeCompare(b, "it"));
    if (!labels.length) return "Cruciverba";
    const d = new Date();
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return labels[day % labels.length];
  }, [visibleCategories]);

  // Stellina "Preferite": badge circolare blu vivido con stella piena (stile screen1).
  const FavStarBadge = (
    <span className="inline-flex !h-[17px] w-[17px] flex-shrink-0 items-center justify-center rounded-full bg-[hsl(220,100%,55%)] ring-2 ring-background shadow-md">
      <Star className="h-[10px] w-[10px] fill-[rgb(255,5,3)] text-[rgb(255,5,3)]" />
    </span>
  );

  const filteredCategories = useMemo(() => {
    const highlighted = new Set(highlightedItems.map(item => item.label));
    const base = visibleCategories
      .map(cat => {
        let items = cat.items;
        if (nquery) items = items.filter(it => norm(it.label).includes(nquery) || (it.label === "Personale" && personalFeatures.some(id => norm(organizerConfig[id].it).includes(nquery))) || (it.label === "Sveglie" && ["timer", "cronometro", "cronometri"].some(name => norm(name).includes(nquery))));
        else items = items.filter(it => !highlighted.has(it.label));
        return { ...cat, items };
      })
      .filter(cat => cat.items.length > 0);

    // Surface a single merged section for favorites and recents.
    // Favorites are shown first and marked with the filled star; recents follow
    // only if they are not already favorites (no duplicate star).
    if (nquery) return base;

    return base;

  }, [visibleCategories, nquery, highlightedItems]);

  // Remember the exact label the user clicked so multi-label tabs (e.g. all
  // games map to tab="games") can still resolve to Scacchi/Sudoku/etc. instead
  // of the first alphabetical match ("Giochi").
  const [lastClickedLabel, setLastClickedLabel] = useState<string | null>(null);

  const activeFnLabel = useMemo(() => {
    if (!activeTab) return null;
    if (lastClickedLabel && labelToTab[lastClickedLabel] === activeTab) {
      return lastClickedLabel;
    }
    return Object.entries(labelToTab).find(([, t]) => t === activeTab)?.[0] ?? null;
  }, [activeTab, lastClickedLabel]);

  const activeCatOfFn = useMemo(() => {
    if (!activeFnLabel) return null;
    // Prefer the currently visible section (preferite/recenti/all base) so the
    // inline content mounts in the section the user is actually looking at.
    const inVisible = filteredCategories.find(c => c.items.some(it => it.label === activeFnLabel));
    if (inVisible) return inVisible.id;
    return visibleCategories.find(c => c.items.some(it => it.label === activeFnLabel))?.id ?? null;
  }, [filteredCategories, visibleCategories, activeFnLabel]);

  // Auto-scroll to the opened function panel (not the top of the page)
  const activeTileRef = useRef<HTMLButtonElement | null>(null);
  const activeContentRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!activeFnLabel) return;
    // small delay to let the lazy content mount and layout settle
    const t = setTimeout(() => {
      const target = activeContentRef.current ?? activeTileRef.current;
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => clearTimeout(t);
  }, [activeFnLabel, activeTab]);

  const handleItemClick = (label: string) => {
    const tab = labelToTab[label];
    if (!tab) return;
    const game = labelToGame[label];
    pushRecent(label);
    setLastClickedLabel(label);
    if (onSelectTab) {
      onSelectTab(tab);
    }
    // Always sync the URL so deep sub-features (game=chess, etc.) load and
    // refresh/deep-link keeps working.
    navigate(game ? `/home?tab=${tab}&game=${game}` : `/home?tab=${tab}`, { replace: false });
  };

  // Voice uses the same selection path as tapping: recents and deep game links survive.
  const voiceSelectRef = useRef(handleItemClick);
  voiceSelectRef.current = handleItemClick;
  useEffect(() => {
    const transcript = speech.state.transcript.trim();
    if (!transcript || handledTranscript.current === transcript) return;
    handledTranscript.current = transcript;
    speech.stop();
    const labels = visibleCategories.flatMap(cat => cat.items)
      .filter(item => !!labelToTab[item.label]).map(item => item.label);
    const matched = matchVoiceFunction(transcript, labels);
    setQuery(matched ?? stripVoiceCommand(transcript));
    if (matched) voiceSelectRef.current(matched);
  }, [speech.state.transcript, speech.stop, visibleCategories]);

  useEffect(() => {
    if (activeTab) speech.abort();
  }, [activeTab, speech.abort]);

  const toggleVoiceSearch = () => {
    setVoiceError("");
    if (listening) { speech.stop(); return; }
    if (!speech.state.isSupported) {
      setVoiceError("Ricerca vocale non disponibile su questo dispositivo. Puoi scrivere il nome della funzione.");
      return;
    }
    handledTranscript.current = "";
    speech.start();
  };

  // Quando una funzione è aperta, il menu (header, ricerca, griglie) sparisce:
  // resta solo il pannello della funzione con il pulsante Chiudi.
  const functionOpen = !!(activeTab && renderContent);

  const openPanel = functionOpen ? (
    <div className="p-3">
      <div ref={activeContentRef} className="scroll-mt-4 rounded-xl border border-primary/20 bg-background/40 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-primary">{activeFnLabel}</span>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                try {
                  await flushPendingPreferences();
                  await forceAccountSync(0);
                } catch { /* sync best-effort */ }
              })();
              window.dispatchEvent(new CustomEvent("gemello:go-home"));
              onSelectTab?.("");
              navigate("/home", { replace: true });
            }}
            className="rounded-lg border-2 border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
          >
            Chiudi
          </button>
        </div>
        <Suspense fallback={<div className="text-sm text-muted-foreground">Caricamento…</div>}>
          {renderContent!(activeTab!)}
        </Suspense>
      </div>
    </div>
  ) : null;

  return (
    <section className={cn("py-4 relative", isNativeIOS && "ios-functions-showcase")}>
      {!isNativeIOS && <div className="absolute inset-0 grid-pattern opacity-20" />}
      <div className="container mx-auto px-2 sm:px-3 relative z-10">
        <div className={cn("max-w-2xl mx-auto overflow-hidden", isNativeIOS ? "ios-bento-shell" : "rounded-2xl border border-primary/20 bg-gradient-to-b from-secondary/40 to-background")}>
          {/* Header */}
          {!functionOpen && (
          <div className={cn("p-3 space-y-3", isNativeIOS ? "ios-bento-header" : "bg-gradient-to-b from-primary/10 to-transparent")}>
            {/* Recenti e Preferite: 4 icone grandi x 2 righe (max 8) */}
            {highlightedItems.length > 0 && (
              <>
                <div className={isNativeIOS ? "text-left" : "text-center"}>
                  <h2 className={cn("font-display text-lg md:text-xl font-bold leading-tight", isNativeIOS && "ios-section-title")}>
                    <span className="inline-flex items-center gap-1.5">
                      Recenti e Preferite
                      <span aria-hidden="true" className="inline-flex h-[14px] w-[14px] items-center justify-center rounded-full bg-[#FFD700]">
                        <Star className="h-[8.5px] w-[8.5px] fill-[#0F172A] text-[#0F172A]" />
                      </span>
                    </span>
                  </h2>
                </div>
              <div className={isNativeIOS ? "ios-bento-grid" : "grid grid-cols-4 gap-x-1 gap-y-4"}>
                {highlightedItems.map((fn, itemIndex) => {
                  const icon3d = functionIcons3d[fn.label];
                  const color = fnColors[fn.label] || "#60a5fa";
                  const hasTab = !!labelToTab[fn.label];
                  const isFav = favorites.includes(fn.label);
                  return (
                    <div key={fn.label} className={cn("flex min-w-0 flex-col items-center gap-1.5", isNativeIOS && "ios-bento-tile", isNativeIOS && itemIndex === 0 && "ios-bento-primary")}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(fn.label)}
                        disabled={!hasTab}
                        className={cn(
                          "group/tile relative aspect-square w-[72px] max-w-full sm:w-[88px] transition-all active:scale-95",
                          isNativeIOS && "ios-bento-icon",
                          !hasTab && "opacity-50 cursor-default"
                        )}
                        aria-label={fn.label}
                      >
                        <NotificationBadge count={notificationCounts[labelToTab[fn.label]]} />
                        {icon3d ? (
                          <img
                            src={icon3d}
                            alt=""
                            loading="lazy"
                            width={128}
                            height={128}
                            className="h-full w-full object-contain transition-transform duration-200 group-hover/tile:scale-105"
                          />
                        ) : (
                          <>
                            <span
                              className="absolute inset-0 rounded-[22%]"
                              style={{
                                background: `linear-gradient(160deg, ${color} 0%, ${color} 45%, ${color}d9 100%)`,
                                boxShadow: `0 3px 6px rgba(0,0,0,.22), 0 8px 16px -8px ${color}cc, inset 0 1px 1px rgba(255,255,255,.35)`,
                              }}
                              aria-hidden
                            />
                            <span className="absolute inset-0 rounded-[22%] overflow-hidden" aria-hidden>
                              <span className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-white/30 to-transparent" />
                            </span>
                            <span className="relative z-10 h-[70%] w-[70%] text-white [&_svg]:!h-full [&_svg]:!w-full [&_svg]:!stroke-[1.3]">
                              {fn.icon}
                            </span>
                          </>
                        )}
                      </button>
                      <div className="flex items-start justify-center gap-0.5 px-0.5">
                        <span className="text-[12px] font-semibold leading-tight line-clamp-2 text-center">{fn.label}</span>
                        {fn.label === 'Addestrami' && !cloudVoiceAllowed && <span className="text-xs text-muted-foreground">In arrivo</span>}
                        {hasTab && (
                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(fn.label, e)}
                            className={cn(
                              "shrink-0 mt-0.5 w-[11.5px] h-[11.5px] rounded-full flex items-center justify-center border transition-colors z-10",
                              isFav
                                ? "bg-primary border-primary text-primary-foreground"
                                : "bg-background/80 border-primary/30 text-muted-foreground hover:text-primary"
                            )}
                            aria-label={isFav ? "Rimuovi da preferite" : "Aggiungi a preferite"}
                          >
                            <Star className={cn("h-[5.2px] w-[5.2px]", isFav && "fill-current")} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </>
            )}

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={query ? "" : "Cerca…"}
                aria-label="Cerca funzione"
                className={cn("w-full min-h-11 bg-background/60 border border-primary/30 rounded-lg py-2 pl-9 pr-24 text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all", isNativeIOS && "ios-search-field")}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-12 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-primary/10"
                  aria-label="Pulisci ricerca"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )}
              {!query && (
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1 max-w-[60%]">
                  <Button
                    type="button"
                    size="icon"
                    variant={listening ? "default" : "ghost"}
                    onClick={toggleVoiceSearch}
                    className="h-10 w-10 shrink-0"
                    aria-label={listening ? "Ferma ascolto" : "Apri funzione con la voce"}
                    aria-pressed={listening}
                    title={listening ? "Ferma ascolto" : `Apri funzione con la voce — es. "Apri ${dailyExample}"`}
                  >
                    <Mic className="h-5 w-5" />
                  </Button>
                  <button type="button" onClick={toggleVoiceSearch} className="text-xs text-muted-foreground truncate pr-2 text-left" tabIndex={-1} aria-hidden="true">
                    es. Apri {dailyExample}
                  </button>
                </div>
              )}
              {query && (
                <Button
                  type="button"
                  size="icon"
                  variant={listening ? "default" : "ghost"}
                  onClick={toggleVoiceSearch}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10"
                  aria-label={listening ? "Ferma ascolto" : "Apri funzione con la voce"}
                  aria-pressed={listening}
                >
                  <Mic className="h-5 w-5" />
                </Button>
              )}
            </div>
            <div role="status" aria-live="polite" className="text-xs text-muted-foreground">
              {voiceError || speech.state.error || (listening ? (speech.state.interimTranscript || "In ascolto…") : "")}
            </div>
          </div>
          )}

          {/* Funzione aperta: solo il pannello, il menu sparisce */}
          {functionOpen && openPanel}

          {/* Sections */}
          {!functionOpen && (
          <div className="p-3 space-y-5 max-h-[70vh] overflow-y-auto scrollbar-hide">

            {filteredCategories.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-8">
                Nessuna funzione trovata.
              </div>
            )}

            {filteredCategories.map(cat => {
              return (
                <div key={cat.id}>
                  <div className="flex items-center gap-2 mb-3 select-none">
                    <span className="text-primary">{cat.icon}</span>
                    <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      {cat.title}
                    </h3>
                    <div className="h-px bg-primary/20 flex-1" />
                    <span className="text-[10px] text-muted-foreground">{cat.items.length}</span>
                  </div>

                  {(
                    <>
                      <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4">
                        {cat.items.map((fn) => {
                          const hasTab = !!labelToTab[fn.label];
                          const isActiveFn = fn.label === activeFnLabel;
                          const isFav = favorites.includes(fn.label);
                          const color = fnColors[fn.label] || catFallbackColor[cat.id] || "#60a5fa";
                          const icon3d = functionIcons3d[fn.label];
                          return (
                            <div key={fn.label} className="flex flex-col items-center gap-1 min-w-0">
                              <div className="relative w-full aspect-square">
                                  <button
                                  ref={isActiveFn ? activeTileRef : undefined}
                                  type="button"
                                  onClick={() => handleItemClick(fn.label)}
                                  disabled={!hasTab}
                                  className={cn(
                                    "group/tile relative w-full h-full flex items-center justify-center transition-all duration-200",
                                    hasTab
                                      ? "active:scale-90 hover:scale-105 cursor-pointer"
                                      : "opacity-50 cursor-default"
                                  )}
                                  aria-label={`${fn.label}${fnDescriptions[fn.label] ? " — " + fnDescriptions[fn.label] : ""}`}
                                >
                                  <NotificationBadge count={notificationCounts[labelToTab[fn.label]]} />
                                  {icon3d ? (
                                    <>
                                      <span
                                        className={cn(
                                          "absolute inset-0 rounded-[22%] overflow-hidden transition-all duration-200",
                                          hasTab && "group-hover/tile:shadow-[0_14px_32px_-8px_var(--glow)]"
                                        )}
                                        style={{
                                          boxShadow: `0 3px 6px rgba(0,0,0,.22), 0 10px 24px -10px ${color}cc`,
                                          ["--glow" as string]: color,
                                        }}
                                      >
                                        <img
                                          src={icon3d}
                                          alt=""
                                          loading="lazy"
                                          width={512}
                                          height={512}
                                          className="w-full h-full object-contain transition-transform duration-200 group-hover/tile:scale-105"
                                        />
                                      </span>

                                      {isActiveFn && (
                                        <span
                                          className="absolute inset-0 rounded-[24%] border-2 animate-pulse"
                                          style={{ borderColor: color }}
                                          aria-hidden
                                        />
                                      )}
                                    </>
                                  ) : (
                                    <>
                                  {/* Apple-style squircle: bordi morbidi, icona a tutto tondo */}
                                  <span
                                    className={cn(
                                      "absolute inset-[2%] rounded-[22%] transition-all duration-200",
                                      hasTab && "group-hover/tile:shadow-[0_14px_32px_-8px_var(--glow)]"
                                    )}
                                    style={{
                                      background: `linear-gradient(160deg, ${color} 0%, ${color} 45%, ${color}d9 100%)`,
                                      boxShadow: `0 3px 6px rgba(0,0,0,.22), 0 10px 24px -10px ${color}cc, inset 0 1.5px 1px rgba(255,255,255,.35)`,
                                      ["--glow" as string]: color,
                                    }}
                                    aria-hidden
                                  />
                                  {/* velo luce superiore stile iOS */}
                                  <span
                                    className="absolute inset-[2%] rounded-[22%] overflow-hidden"
                                    aria-hidden
                                  >
                                    <span className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-white/30 to-transparent" />
                                  </span>
                                  {isActiveFn && (
                                    <span
                                      className="absolute inset-0 rounded-[24%] border-2 animate-pulse"
                                      style={{ borderColor: color }}
                                      aria-hidden
                                    />
                                  )}
                                  <span
                                    className="relative z-10 w-[80%] h-[80%] flex items-center justify-center text-white transition-transform duration-200 group-hover/tile:scale-110 [&_svg]:!w-full [&_svg]:!h-full [&_svg]:!stroke-[1.3]"
                                    style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,.35))" }}
                                  >
                                    {fn.icon}
                                  </span>
                                    </>
                                  )}




                                  {/* Tooltip descrizione */}
                                  <span
                                    className={cn(
                                      "pointer-events-none absolute left-1/2 -top-2 -translate-x-1/2 -translate-y-full",
                                      "w-max max-w-[10rem] px-2.5 py-1.5 rounded-lg text-[10px] leading-snug text-center",
                                      "bg-popover text-popover-foreground border border-primary/20 shadow-lg",
                                      "opacity-0 group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100",
                                      "transition-opacity duration-200 z-30",
                                      "hidden sm:block"
                                    )}
                                    role="tooltip"
                                  >
                                    <span className="font-bold block mb-0.5">{fn.label}</span>
                                    {fnDescriptions[fn.label]}
                                    <span
                                      className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-popover border-l border-b border-primary/20 rotate-[-45deg]"
                                      aria-hidden
                                    />
                                  </span>
                                </button>


                              </div>
                              <div className="flex items-start justify-center gap-1 px-0.5">
                                <span className={cn(
                                  "text-[13px] sm:text-[15px] text-center leading-snug font-medium tracking-tight line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem]",
                                  isActiveFn ? "text-primary" : "text-foreground/90"
                                )}>
                                  {fn.label}
                                  {fn.label === 'Addestrami' && !cloudVoiceAllowed && <span className="block text-xs text-muted-foreground">In arrivo</span>}
                                </span>
                                {hasTab && (
                                  <button
                                    type="button"
                                    onClick={(e) => toggleFavorite(fn.label, e)}
                                    className={cn(
                                      "shrink-0 mt-0.5 w-[11.5px] h-[11.5px] sm:w-[14.5px] sm:h-[14.5px] rounded-full flex items-center justify-center border transition-colors z-10",
                                      isFav
                                        ? "bg-primary border-primary text-primary-foreground"
                                        : "bg-background/80 border-primary/30 text-muted-foreground hover:text-primary"
                                    )}
                                    aria-label={isFav ? "Rimuovi da preferite" : "Aggiungi a preferite"}
                                  >
                                    <Star className={cn("h-[5.2px] w-[5.2px] sm:h-[6.2px] sm:w-[6.2px]", isFav && "fill-current")} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                    </>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FunctionsShowcase;
