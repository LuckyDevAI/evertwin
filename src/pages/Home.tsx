import NotificationBadge from '@/components/NotificationBadge';
import { useNotificationBadges } from '@/hooks/useNotificationBadges';
import { markNotificationsRead } from '@/lib/notificationBadges';
import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense, Component, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { resolveAvatarUrl } from "@/lib/avatarUrl";
import { toast } from "sonner";
import { User } from "@supabase/supabase-js";
import { useAccountStatus } from "@/hooks/useAccountStatus";
import { useCloudVoiceAccess } from '@/hooks/useCloudVoiceAccess';
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Calendar, Camera, Mic, Bell, AlarmClock, RotateCcw, MessageCircle, BookOpen, Video, ChevronDown, ChevronLeft, UserPen, Music, Bird, Cpu, Globe, Palette, Phone, Timer, ShoppingCart, HardDrive, Crown, CloudSun, Snowflake, HelpCircle, Lightbulb, Handshake, Languages, CalendarCheck2, Scale, CreditCard, Dumbbell, Trash2, Newspaper, Gamepad2, Download, Apple, BrainCircuit, Plane, History } from "lucide-react";
import AuthForm from "@/components/AuthForm";
import { useUserRole } from "@/hooks/useUserRole";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/hooks/useLanguage";
import { LanguageId } from "@/i18n/translations";
import { useReminderNotifications } from "@/hooks/useReminderNotifications";
import { useAlarmNotifications } from "@/hooks/useAlarmNotifications";
import { useHealthReminderNotifications } from "@/hooks/useHealthReminderNotifications";
import { useWelcomeGreeting } from "@/hooks/useWelcomeGreeting";
import { useGemelloCompletion } from "@/hooks/useGemelloCompletion";
import { useDynamicFavicon } from "@/hooks/useDynamicFavicon";
import { useTheme, themes } from "@/hooks/useTheme";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useIsNativeApp, useIsNativeIOS } from "@/hooks/useIsNativeApp";
import { motion } from "framer-motion";
import { clearSessionStart, isSessionExpired, recordSessionStart } from "@/lib/authSession";

import GoldBrandTitle from "@/components/GoldBrandTitle";
import FunctionsShowcase from "@/components/FunctionsShowcase";
import { personalFeatures, organizerConfig, type PersonalFeature } from "@/lib/personalOrganizers";
import StarfieldBackground from "@/components/StarfieldBackground";
import VoiceCloneBanner from "@/components/VoiceCloneBanner";
import { BiometricAccessProvider, BiometricSettings } from "@/components/BiometricAccess";


// Lazy-loaded components to reduce main bundle size and FID
const HeirsManager = lazy(() => import("@/components/HeirsManager"));
const FamilyTreeVisualization = lazy(() => import("@/components/FamilyTreeVisualization"));
const EncryptedExport = lazy(() => import("@/components/EncryptedExport"));
const EncryptedImport = lazy(() => import("@/components/EncryptedImport"));
const ProfileSettings = lazy(() => import("@/components/ProfileSettings"));
const FamilyTreeBuilder = lazy(() => import("@/components/FamilyTreeBuilder"));
const SocialTimelineUnified = lazy(() => import("@/components/SocialTimelineUnified"));
const ProfilePhotoUploader = lazy(() => import("@/components/ProfilePhotoUploader"));
const RemindersManager = lazy(() => import("@/components/RemindersManager"));
const RoutinesManager = lazy(() => import("@/components/RoutinesManager"));
const ChatWithSelf = lazy(() => import("@/components/ChatWithSelf"));
const StoriesManager = lazy(() => import("@/components/StoriesManager"));
const VideoUploader = lazy(() => import("@/components/VideoUploader"));
const StorageQuotaDisplay = lazy(() => import("@/components/StorageQuotaDisplay"));
const SportManager = lazy(() => import("@/components/SportManager"));
const HealthManager = lazy(() => import("@/components/HealthManager"));
const WorkManager = lazy(() => import("@/components/WorkManager"));
const MusicManager = lazy(() => import("@/components/MusicManager"));
const CuckooClock = lazy(() => import("@/components/CuckooClock"));
const CallManager = lazy(() => import("@/components/CallManager"));
const WhatsAppManager = lazy(() => import("@/components/WhatsAppManager"));
const TimerManager = lazy(() => import("@/components/TimerManager"));
const AlarmsHub = lazy(() => import("@/components/AlarmsHub"));
const PersonalHub = lazy(() => import("@/components/personal/PersonalHub"));
const LocalAIManager = lazy(() => import("@/components/LocalAIManager"));
const GroceryManager = lazy(() => import("@/components/GroceryManager"));
const WeatherManager = lazy(() => import("@/components/WeatherManager"));
const SubscriptionManager = lazy(() => import("@/components/SubscriptionManager"));
const VoiceCommandListener = lazy(() => import("@/components/VoiceCommandListener"));
const VoiceSuiteDashboard = lazy(() => import("@/components/VoiceSuiteDashboard"));
const FAQChatbot = lazy(() => import("@/components/FAQChatbot"));
const TipsManager = lazy(() => import("@/components/TipsManager"));
const CareersManager = lazy(() => import("@/components/CareersManager"));
const GestioneDocumentiDigitalTwin = lazy(() => import("@/components/GestioneDocumentiDigitalTwin").then(m => ({ default: m.GestioneDocumentiDigitalTwin })));
const Cassaforte = lazy(() => import("@/components/Cassaforte"));
const Cibus = lazy(() => import("@/components/cibus/Cibus").then(m => ({ default: m.Cibus })));
const TranslatorManager = lazy(() => import("@/components/TranslatorManager"));
const AgendaManager = lazy(() => import("@/components/AgendaManager"));
const CalendarManager = lazy(() => import("@/components/CalendarManager"));
const AvvocatoAI = lazy(() => import("@/components/AvvocatoAI"));
const HowToChat = lazy(() => import("@/components/HowToChat"));
const FrozenPlans = lazy(() => import("@/components/FrozenPlans"));
const GamesSection = lazy(() => import("@/components/GamesSection"));
const LoyaltyCards = lazy(() => import("@/components/LoyaltyCards"));
const BlogManager = lazy(() => import("@/components/BlogManager"));
const TrashManager = lazy(() => import("@/components/TrashManager"));
const NewsManager = lazy(() => import("@/components/NewsManager"));
const IndispensabiliManager = lazy(() => import("@/components/IndispensabiliManager"));
const DietPlanner = lazy(() => import("@/components/DietPlanner"));
const SupermemoryManager = lazy(() => import("@/components/SupermemoryManager"));
const FlightAwareManager = lazy(() => import("@/components/FlightAwareManager"));
const TimeMachine = lazy(() => import("@/components/TimeMachine"));
const Telfy = lazy(() => import("@/components/Telfy"));
const PersonalOrganizer = lazy(() => import("@/components/personal/PersonalOrganizer"));
const DeleteAccountButton = lazy(() => import("@/components/DeleteAccountButton"));

const BackupSuggestionBanner = lazy(() => import("@/components/BackupSuggestionBanner"));


const LazyFallback = () => (
  <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted-foreground">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    <span>Caricamento funzione…</span>
  </div>
);

class LazyErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; fallback?: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error) { console.warn("Lazy component failed to load:", error); }
  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          Componente non disponibile. Ricarica la pagina o torna alle funzioni.
        </div>
      );
    }
    return this.props.children;
  }
}

type TabId = PersonalFeature | "personal" | null | "photo" | "video" | "voice" | "chat" | "stories" | "reminders" | "alarms" | "routines" | "heirs" | "documenti" | "cassaforte" | "cibus" | "timeline" | "settings" | "export" | "sport" | "health" | "work" | "profile" | "music" | "cuckoo" | "localai" | "theme" | "language" | "call" | "uazap" | "timer" | "grocery" | "storage" | "subscription" | "social" | "weather" | "voicesuite" | "stt" | "faq" | "tips" | "careers" | "translator" | "agenda" | "calendar" | "avvocato" | "games" | "loyalty" | "blog" | "trash" | "news" | "indispensabili" | "diet" | "supermemory" | "flights" | "timemachine" | "telfy";

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  relationship: string | null;
  avatar_url: string | null;
}

const Home = () => {
  const { allowed: cloudVoiceAllowed } = useCloudVoiceAccess();
  const notificationCounts = useNotificationBadges();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>(null);
  useEffect(() => { if (activeTab) markNotificationsRead(activeTab); }, [activeTab]);
  
  
  
  const [timerPreset, setTimerPreset] = useState<{ minutes: number; seconds: number } | null>(null);
  const [groceryAdd, setGroceryAdd] = useState<string | null>(null);
  const [groceryRemove, setGroceryRemove] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileData>({ first_name: null, last_name: null, relationship: null, avatar_url: null });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const { t, currentLanguage, setLanguage, languages } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [autoStartVoice, setAutoStartVoice] = useState(false);
  const [selectedUpcoming, setSelectedUpcoming] = useState<string | null>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const [tabRowMap, setTabRowMap] = useState<Record<number, number>>({});
  useReminderNotifications();
  useAlarmNotifications();
  useHealthReminderNotifications();
  useWelcomeGreeting();
  const { currentTheme, setTheme } = useTheme();
  useDynamicFavicon();
  const gemello = useGemelloCompletion(user?.id);
  const { isFrozen, status: accountStatus } = useAccountStatus(user?.id);
  const { pulling, pullDistance, refreshing, threshold } = usePullToRefresh();
  const isNative = useIsNativeApp();
  const isNativeIOS = useIsNativeIOS();
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const { isAdmin } = useUserRole();

  // On native, opening a tab goes fullscreen
  const handleTabSelect = useCallback((id: TabId) => {
    setActiveTab(id);
    if (isNative) setNativeFullscreen(true);
    // Track usage frequency for the smart dashboard grid
    try {
      const raw = localStorage.getItem("tabFrequency");
      const freq: Record<string, number> = raw ? JSON.parse(raw) : {};
      freq[id] = (freq[id] || 0) + 1;
      localStorage.setItem("tabFrequency", JSON.stringify(freq));
      window.dispatchEvent(new Event("tabFrequencyChanged"));
    } catch { /* ignore */ }
  }, [isNative]);

  const handleBackToGrid = useCallback(() => {
    // Chiude subito la funzione: niente pannello con «Chiudi» che resta aperto.
    setNativeFullscreen(false);
    setActiveTab(null);
    setSelectedUpcoming(null);
    const next = new URLSearchParams(searchParams);
    next.delete("tab");
    next.delete("game");
    next.delete("voice");
    next.delete("telfyCall");
    setSearchParams(next, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [searchParams, setSearchParams]);

  // Tabs visible on the public website (non-native). All others are native-only.
  const WEB_TABS: Set<TabId> = new Set([
    "personal", "alarms", "grocery",
    "chat", "localai", "heirs", "profile",
    "subscription", "export", "settings", "storage", "faq", "trash", "sport", "theme", "news", "indispensabili", "supermemory", "flights", "timemachine", "telfy",
  ]);
  

  // Deep link: /home?tab=xxx, /home?voice=true
  // Also sanitize malformed/legacy OAuth query strings on /home.
  useEffect(() => {
    const allowedParams = new Set(["voice", "native", "tab", "game", "telfyCall", "personalPage", "personalSearch", "personalWeek", "personalMonth", "personalTool", "alarmTool"]);
    const sanitizedParams = new URLSearchParams();

    for (const [key, value] of searchParams.entries()) {
      if (allowedParams.has(key)) {
        sanitizedParams.set(key, value);
      }
    }

    const currentParams = searchParams.toString();
    const nextParams = sanitizedParams.toString();

    if (currentParams !== nextParams) {
      setSearchParams(sanitizedParams, { replace: true });
      return;
    }

    // Handle ?tab= deep link — keep in URL so refresh/new session restores it
    const tabParam = searchParams.get("tab") as TabId | null;
    if (tabParam) {
      setActiveTab(tabParam);
      if (isNative) setNativeFullscreen(true);
    }

    if (searchParams.get("voice") === "true" && user) {
      setActiveTab("chat");
      setAutoStartVoice(true);
      sanitizedParams.delete("voice");
      setSearchParams(sanitizedParams, { replace: true });
    }
  }, [searchParams, user, setSearchParams, isNative]);

  // Keep ?tab= in URL in sync with activeTab so refresh/new session restores it.
  // If URL already has a *different* tab, treat URL as source of truth (the
  // deep-link effect above will update activeTab). Otherwise a fresh navigation
  // like /home?tab=games&game=wordhunt would be overwritten by a stale
  // activeTab (e.g. "loyalty") before React commits the new state.
  // Tasto "Home" della bottom nav: chiude tutte le funzioni/finestre aperte e
  // torna alla dashboard. I processi in background (Cucù, timer, notifiche)
  // continuano a funzionare perché vivono fuori dal componente della tab.
  useEffect(() => {
    const goHome = () => {
      setNativeFullscreen(false);
      setActiveTab(null);
      setSelectedUpcoming(null);
      setAutoStartVoice(false);
      const next = new URLSearchParams(searchParams);
      next.delete("tab");
      next.delete("game");
      next.delete("voice");
      next.delete("telfyCall");
      setSearchParams(next, { replace: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("gemello:go-home", goHome);
    return () => window.removeEventListener("gemello:go-home", goHome);
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!activeTab) return;
    const urlTab = searchParams.get("tab");
    if (urlTab === activeTab) return;
    if (urlTab && urlTab !== activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab);
    setSearchParams(next, { replace: true });
  }, [activeTab, searchParams, setSearchParams]);

  const RELATIONSHIP_OPTIONS = [
    { value: "titolare", label: t('rel.owner') },
    { value: "papà", label: t('rel.dad') },
    { value: "mamma", label: t('rel.mom') },
    { value: "nonno", label: t('rel.grandpa') },
    { value: "nonna", label: t('rel.grandma') },
    { value: "zio", label: t('rel.uncle') },
    { value: "zia", label: t('rel.aunt') },
    { value: "fratello", label: t('rel.brother') },
    { value: "sorella", label: t('rel.sister') },
    { value: "figlio", label: t('rel.son') },
    { value: "figlia", label: t('rel.daughter') },
    { value: "cugino", label: t('rel.cousin-m') },
    { value: "cugina", label: t('rel.cousin-f') },
    { value: "amico", label: t('rel.friend-m') },
    { value: "amica", label: t('rel.friend-f') },
    { value: "altro", label: t('rel.other') },
  ];

  useEffect(() => {
    let mounted = true;
    const loadingWatchdog = window.setTimeout(() => {
      if (mounted) setLoading(false);
    }, 6500);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        if (event === "SIGNED_OUT") {
          clearSessionStart();
          setUser(null);
          setLoading(false);
          return;
        }
        // Startup without a stored session: the durable restore below decides,
        // otherwise the login screen flashes while the session is being restored.
        if (event === "INITIAL_SESSION" && !session?.user) return;
        if (session?.user) {
          // Rolling 30-day: aggiorna il timestamp su ogni evento con sessione attiva
          // (SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED, INITIAL_SESSION).
          if (isSessionExpired()) {
            supabase.auth.signOut();
            clearSessionStart();
            setUser(null);
            setLoading(false);
            return;
          }
          recordSessionStart(true);
        }
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) {
        try {
          const { restoreDurableSession } = await import("@/lib/durableSession");
          if (await restoreDurableSession()) ({ data: { session } } = await supabase.auth.getSession());
        } catch { /* ignore */ }
      }
      if (!mounted) return;
      if (session?.user) {
        if (isSessionExpired()) {
          supabase.auth.signOut();
          clearSessionStart();
          setUser(null);
          setLoading(false);
          return;
        }
        recordSessionStart(true);
      }
      setUser(session?.user ?? null);
      setLoading(false);
    }).catch((error) => {
      console.warn("Session restore failed:", error);
      if (!mounted) return;
      setUser(null);
      setLoading(false);
    });
    return () => {
      mounted = false;
      window.clearTimeout(loadingWatchdog);
      subscription.unsubscribe();
    };
  }, []);


  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("first_name, last_name, relationship, avatar_url")
        .eq("user_id", user.id)
        .single();
      if (data) {
        setProfileData({ first_name: data.first_name, last_name: data.last_name, relationship: data.relationship, avatar_url: await resolveAvatarUrl(data.avatar_url) });
      }
    };
    fetchProfile();
  }, [user]);

  // Daily refresh: reload page once per day on first access
  useEffect(() => {
    if (!user || isNative) return;
    const DAILY_REFRESH_KEY = "gemello_last_daily_refresh";
    const lastRefresh = localStorage.getItem(DAILY_REFRESH_KEY);
    const today = new Date().toDateString();
    if (lastRefresh !== today) {
      localStorage.setItem(DAILY_REFRESH_KEY, today);
      if (lastRefresh) {
        // Not the very first visit ever — do a soft reload
        window.location.reload();
      }
    }
  }, [user]);

  // Refresh data when user returns from background (debounce 30s min gap to avoid OAuth breakage)
  useEffect(() => {
    if (!user || isNative) return;
    let lastVisible = Date.now();
    const mountedAt = Date.now();

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      const elapsed = Date.now() - lastVisible;
      const timeSinceMount = Date.now() - mountedAt;
      // Skip reload in the first 60s after mount (OAuth return window)
      // and require at least 5 minutes in background to avoid constant reloads
      if (timeSinceMount > 60000 && elapsed > 300000) {
        lastVisible = Date.now();
        window.location.reload();
      } else {
        lastVisible = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [user]);

  const handleLogout = async () => {
    clearSessionStart();
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleProfileUpdate = async (field: keyof ProfileData, value: string) => {
    if (!user) return;
    setProfileData(prev => ({ ...prev, [field]: value }));
    await supabase.from("profiles").update({ [field]: value } as any).eq("user_id", user.id);
  };

  const getDisplayName = () => {
    if (profileData.first_name || profileData.last_name) {
      return `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim();
    }
    return user?.email || t('dashboard.user');
  };

  const getRelationshipLabel = () => {
    const rel = RELATIONSHIP_OPTIONS.find(r => r.value === profileData.relationship);
    return rel?.label || t('rel.owner');
  };

  const tabs = useMemo<{ id: TabId; icon: typeof MessageCircle; label: string }[]>(() => {
    const rest = [
      { id: "personal" as TabId, icon: UserPen, label: t('tab.personal') },
      { id: "localai" as TabId, icon: Cpu, label: t('tab.localai') },
      { id: "agenda" as TabId, icon: CalendarCheck2, label: t('tab.agenda') },
      { id: "avvocato" as TabId, icon: Scale, label: t('tab.avvocato') },
      { id: "calendar" as TabId, icon: Calendar, label: t('tab.calendar') },
      { id: "alarms" as TabId, icon: AlarmClock, label: t('tab.alarms') },
      { id: "call" as TabId, icon: Phone, label: t('tab.call') },
      { id: "loyalty" as TabId, icon: CreditCard, label: t('tab.loyalty') },
      { id: "games" as TabId, icon: Gamepad2, label: t('tab.games') },
      { id: "tips" as TabId, icon: Lightbulb, label: t('tab.tips') },
      { id: "social" as TabId, icon: Globe, label: t('tab.social-manager') },
      { id: "cuckoo" as TabId, icon: Bird, label: t('tab.cuckoo') },
      { id: "heirs" as TabId, icon: Shield, label: t('tab.heirs') },
      { id: "faq" as TabId, icon: HelpCircle, label: t('tab.faq') },
      { id: "photo" as TabId, icon: Camera, label: t('tab.photo') },
      { id: "grocery" as TabId, icon: ShoppingCart, label: t('tab.grocery') },
      { id: "careers" as TabId, icon: Handshake, label: t('tab.careers') },
      { id: "language" as TabId, icon: Globe, label: t('tab.language') },
      { id: "music" as TabId, icon: Music, label: t('tab.music') },
      { id: "profile" as TabId, icon: UserPen, label: t('tab.profile') },
      { id: "reminders" as TabId, icon: Bell, label: t('tab.reminders') },
      { id: "settings" as TabId, icon: Calendar, label: t('tab.release') },
      { id: "routines" as TabId, icon: RotateCcw, label: t('tab.routines') },
      { id: "storage" as TabId, icon: HardDrive, label: t('tab.storage') },
      { id: "trash" as TabId, icon: Trash2, label: "Cestino" },
      { id: "stories" as TabId, icon: BookOpen, label: t('tab.stories') },
      { id: "theme" as TabId, icon: Palette, label: t('tab.theme') },
      { id: "translator" as TabId, icon: Languages, label: t('tab.translator') },
      { id: "video" as TabId, icon: Video, label: t('tab.video') },
      { id: "voicesuite" as TabId, icon: Mic, label: t('tab.voicesuite') },
      { id: "sport" as TabId, icon: Dumbbell, label: t('tab.sport') },
      { id: "weather" as TabId, icon: CloudSun, label: t('tab.weather') },
      { id: "uazap" as TabId, icon: MessageCircle, label: t('tab.uazap') },
      
      { id: "blog" as TabId, icon: BookOpen, label: "Blog" },
      { id: "news" as TabId, icon: Newspaper, label: "Globe Alert" },
      { id: "indispensabili" as TabId, icon: Download, label: "Indispensabili" },
      { id: "diet" as TabId, icon: Apple, label: "Dieta Smart" },
      { id: "supermemory" as TabId, icon: BrainCircuit, label: "TeraMemory" },
      { id: "flights" as TabId, icon: Plane, label: "FlightAware" },
      { id: "timemachine" as TabId, icon: History, label: "Time Machine" },
      { id: "telfy" as TabId, icon: Phone, label: "Telfy" },
    ].sort((a, b) => a.label.localeCompare(b.label, currentLanguage));
    const allTabs = [
      { id: "chat" as TabId, icon: MessageCircle, label: t('tab.chat') },
      ...rest,
    ];
    return isNative ? allTabs : allTabs.filter(tab => WEB_TABS.has(tab.id));
  }, [isNative, currentLanguage, t]);

  // ---- Smart arranged grid (5 rows × 3) ----
  // Row 1: 3 random other functions
  // Rows 2-3: up to 6 favorites
  // Rows 4-5: 6 most-frequently used
  const FAV_LABEL_TO_TAB: Record<string, string> = {
    ...Object.fromEntries(personalFeatures.map(id => [organizerConfig[id].it, "personal"])),
    "Personale": "personal",
    "Promemoria": "reminders", "Sveglie": "alarms", "Cucù": "cuckoo", "Routine": "routines",
    "Meteo": "weather", "Mio Calendario": "calendar", "Musica": "music", "Spesa": "grocery", "Spesa Smart": "cibus", "Cibus": "cibus",
    "Storie": "stories", "Timer": "alarms", "Globe Alert": "news", "Foto": "photo", "Video": "video",
    "Carte Fedeltà": "loyalty", "Chiama": "call", "VideoChiama con Uazap": "uazap",
    "Traduttore": "translator", "Socials": "social", "Sport": "sport", "Spazio e Backup": "storage",
    "Parlo con me stesso": "chat", "AI in locale": "localai", "Agenda AI": "agenda", "Avvocato AI": "avvocato",
    "Consigli": "tips", "F.A.Q.": "faq", "Addestrami": "voicesuite", "VoiceSuite": "voicesuite", "Giochi": "games",
    "Word Hunt": "games", "Cruciverba": "games", "Sudoku": "games", "Scacchi": "games",
    "Abbonamento": "profile", "Eredi": "heirs", "Documenti": "documenti", "Cassaforte": "cassaforte", "Lavora con noi": "careers",
    "Lingua": "language", "Profilo": "profile", "Avi e Prole": "settings", "Tema": "theme",
    "FlightAware": "flights", "Time Machine": "timemachine", "TeraMemory": "supermemory",
    "Telfy": "telfy",
  };

  const [favTabIds, setFavTabIds] = useState<string[]>([]);
  const [freqMap, setFreqMap] = useState<Record<string, number>>({});
  useEffect(() => {
    const loadFav = () => {
      try {
        const raw = localStorage.getItem("functionsFavorites");
        const labels: string[] = raw ? JSON.parse(raw) : [];
        setFavTabIds(labels.map((l) => FAV_LABEL_TO_TAB[l]).filter(Boolean));
      } catch { setFavTabIds([]); }
    };
    const loadFreq = () => {
      try {
        const raw = localStorage.getItem("tabFrequency");
        setFreqMap(raw ? JSON.parse(raw) : {});
      } catch { setFreqMap({}); }
    };
    loadFav(); loadFreq();
    const onStorage = () => { loadFav(); loadFreq(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("tabFrequencyChanged", loadFreq);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tabFrequencyChanged", loadFreq);
    };
  }, []);

  const arrangedTabs = useMemo(() => {
    const byId = new Map(tabs.map((t) => [t.id, t]));
    const used = new Set<string>();
    const takeFrom = (ids: string[], max: number) => {
      const out: typeof tabs = [];
      for (const id of ids) {
        if (out.length >= max) break;
        const groupedId = personalFeatures.includes(id as PersonalFeature) ? "personal" : id === "timer" ? "alarms" : id;
        const tab = byId.get(groupedId as TabId);
        if (tab && !used.has(groupedId)) { used.add(groupedId); out.push(tab); }
      }
      return out;
    };

    // Frequents (last 2 rows)
    const groupedFrequency: Record<string, number> = {};
    for (const [id, count] of Object.entries(freqMap)) { const groupedId = personalFeatures.includes(id as PersonalFeature) ? "personal" : id === "timer" ? "alarms" : id; groupedFrequency[groupedId] = (groupedFrequency[groupedId] || 0) + count; }
    const freqSorted = Object.entries(groupedFrequency)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
    const frequents = takeFrom(freqSorted, 6);

    // Favorites (rows 2-3)
    const favorites = takeFrom(favTabIds, 6);

    // Row 1: random 3 from remaining
    const remaining = tabs.filter((tab) => !used.has(tab.id));
    const shuffled = [...remaining].sort(() => Math.random() - 0.5);
    const randomTop = shuffled.slice(0, 3);

    return [...randomTop, ...favorites, ...frequents];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs, favTabIds, freqMap]);

  // Detect which row each tab button is on (for row-based flag coloring)
  useEffect(() => {
    const container = tabsContainerRef.current;
    if (!container) return;
    const computeRows = () => {
      const buttons = container.querySelectorAll<HTMLElement>('button[data-tab-index]');
      const map: Record<number, number> = {};
      let currentRow = 0;
      let lastTop: number | null = null;
      buttons.forEach((btn) => {
        const idx = parseInt(btn.dataset.tabIndex || '0', 10);
        const top = btn.offsetTop;
        if (lastTop !== null && top > lastTop + 4) currentRow++;
        map[idx] = currentRow;
        lastTop = top;
      });
      setTabRowMap(map);
    };
    requestAnimationFrame(computeRows);
    const ro = new ResizeObserver(computeRows);
    ro.observe(container);
    return () => ro.disconnect();
  }, [tabs.length, currentLanguage]);

  // Swipe left/right between tabs (native only)
  const activeTabLabel = tabs.find(t => t.id === activeTab)?.label || (personalFeatures.includes(activeTab as PersonalFeature) ? t(`personal.${activeTab}`) : activeTab === "timer" ? "Timer" : "");
  const activeTabIcon = tabs.find(t => t.id === activeTab)?.icon;

  // Native horizontal swipe intentionally disabled: project rule is vertical-only scroll on native apps.
  // per project rule (no horizontal scroll bands; use back button instead).

  // Renders the content of a given tab. Used both in the main tab area and inside FunctionsShowcase (inline expansion).
  const renderTabContent = (tab: TabId) => {
    const userId = user?.id;
    const content = tab === "photo" ? <ProfilePhotoUploader />
    : tab === "video" ? <VideoUploader onSave={() => {}} />
    : tab === "chat" ? <ChatWithSelf autoStartVoice={autoStartVoice} onVoiceStarted={() => setAutoStartVoice(false)} />
    : tab === "stories" ? <StoriesManager onSave={() => {}} />
    : tab === "reminders" ? <RemindersManager onSave={() => {}} />
    : tab === "alarms" ? <AlarmsHub preset={timerPreset} onPresetUsed={() => setTimerPreset(null)} />
    : tab === "personal" && userId ? <PersonalHub userId={userId} />
    : tab === "routines" ? <RoutinesManager onSave={() => {}} />
    : tab === "heirs" ? (
      <div className="space-y-6">
        <FamilyTreeVisualization />
        <HeirsManager onSave={() => {}} />
      </div>
    )
    : tab === "social" ? <SocialTimelineUnified />
    : tab === "weather" ? <WeatherManager />
    : tab === "timeline" ? null
    : tab === "call" ? <CallManager />
    : tab === "uazap" ? <WhatsAppManager />
    : tab === "grocery" ? <GroceryManager itemToAdd={groceryAdd} itemToRemove={groceryRemove} onVoiceHandled={() => { setGroceryAdd(null); setGroceryRemove(null); }} />
    : tab === "timer" ? <TimerManager preset={timerPreset} onPresetUsed={() => setTimerPreset(null)} />
    : tab === "sport" ? <SportManager />
    : tab === "health" ? <HealthManager />
    : tab === "work" ? <WorkManager />
    : tab === "music" ? <MusicManager />
    : tab === "cuckoo" ? <CuckooClock />
    : tab === "localai" ? <LazyErrorBoundary><LocalAIManager /></LazyErrorBoundary>
    : tab === "storage" ? <div className="space-y-6"><StorageQuotaDisplay /><EncryptedExport /><EncryptedImport /></div>
    : tab === "trash" ? <TrashManager />
    : tab === "voicesuite" ? <LazyErrorBoundary><VoiceSuiteDashboard /></LazyErrorBoundary>
    : tab === "subscription" ? (userId ? <SubscriptionManager userId={userId} /> : null)
    : tab === "settings" ? (
      <div className="space-y-8">
        <FamilyTreeBuilder />
        <ProfileSettings onSave={() => {}} />
      </div>
    )
    : tab === "theme" ? (
      <div className="space-y-2">
        {themes.map((theme) => (
          <button
            key={theme.id}
            onClick={() => setTheme(theme.id)}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${
              currentTheme === theme.id ? 'bg-primary/20 text-primary' : 'hover:bg-secondary text-foreground'
            }`}
          >
            <div
              className="h-6 w-6 rounded-full flex-shrink-0"
              style={{
                background: `linear-gradient(135deg, hsl(${theme.colors.gradientStart}), hsl(${theme.colors.gradientEnd}))`,
              }}
            />
            <span className="flex-1 text-left">{theme.name}</span>
            <span>{theme.emoji}</span>
          </button>
        ))}
      </div>
    )
    : tab === "language" ? (
      <div className="space-y-2">
        {languages.map((lang) => (
          <button
            key={lang.id}
            onClick={() => {
              setLanguage(lang.id as any);
              toast.success(`${lang.flag} ${lang.name}`, { duration: 1500 });
              setActiveTab(null);
            }}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${
              currentLanguage === lang.id ? 'bg-primary/20 text-primary' : 'hover:bg-secondary text-foreground'
            }`}
          >
            <span className="text-lg">{lang.flag}</span>
            <span>{lang.name}</span>
          </button>
        ))}
      </div>
    )
    : tab === "profile" ? (
      <div className="space-y-6">
        <h3 className="text-lg font-display font-bold">Modifica Profilo</h3>
        <BiometricSettings />
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Nome</label>
            <Input placeholder="Nome" value={profileData.first_name || ''} onChange={(e) => handleProfileUpdate('first_name', e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Cognome <span className="text-xs font-normal opacity-70">(ma basta il Nome)</span></label>
            <Input placeholder="Opzionale" value={profileData.last_name || ''} onChange={(e) => handleProfileUpdate('last_name', e.target.value)} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Parentela</label>
            <Select value={profileData.relationship || 'titolare'} onValueChange={(value) => handleProfileUpdate('relationship', value)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {RELATIONSHIP_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ProfilePhotoUploader />
          <StorageQuotaDisplay />
          {userId && (
            <div className="pt-4 border-t border-border">
              <SubscriptionManager userId={userId} />
            </div>
          )}
          <div className="pt-4 border-t border-border space-y-4 pb-[calc(8rem+env(safe-area-inset-bottom))]">
            <Button variant="outline" size="lg" onClick={handleLogout} className="w-full text-base font-bold bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 gap-2">
              <LogOut className="h-5 w-5" />
              Esci dall'account
            </Button>
            <DeleteAccountButton />
          </div>
        </div>
      </div>
    )
    : tab === "faq" ? <FAQChatbot />
    : tab === "tips" ? <TipsManager />
    : tab === "documenti" ? <GestioneDocumentiDigitalTwin />
    : tab === "cassaforte" ? <Cassaforte />
    : tab === "cibus" ? <Cibus />
    : tab === "careers" ? <CareersManager />
    : tab === "translator" ? <TranslatorManager />
    : tab === "agenda" ? <AgendaManager />
    : tab === "avvocato" ? <AvvocatoAI />
    : tab === "games" ? <GamesSection />
    : tab === "loyalty" ? <LoyaltyCards />
    : tab === "calendar" ? <CalendarManager />
    : tab === "blog" ? <BlogManager />
    : tab === "news" ? <NewsManager />
    : tab === "indispensabili" ? <IndispensabiliManager />
    : tab === "diet" ? <DietPlanner />
    : tab === "supermemory" ? <SupermemoryManager key={userId} userId={userId!} />
    : tab === "flights" ? <FlightAwareManager />
    : tab === "timemachine" ? <TimeMachine />
    : tab === "telfy" ? <Telfy />
    : personalFeatures.includes(tab as PersonalFeature) && userId ? <PersonalOrganizer key={`${userId}:${tab}`} feature={tab as PersonalFeature} userId={userId} />
    : null;

    return <LazyErrorBoundary>{content}</LazyErrorBoundary>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <AuthForm onSuccess={() => {}} />
        </div>
      </div>
    );
  }


  // Frozen account: only show subscription options
  if (isFrozen) {
    return (
      <BiometricAccessProvider key={user.id} userId={user.id}>
      <div className="min-h-screen bg-background flex items-start justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom,0px))]">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <Snowflake className="h-10 w-10 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold">{t('frozen.title')}</h1>
            <p className="text-muted-foreground text-sm">{isNativeIOS ? "Il tuo piano gratuito è terminato. Per continuare a usare Gemello AGI, scegli un abbonamento tramite l'App Store." : t('frozen.message')}</p>
          </div>

          {/* Plans inline */}
          <BiometricSettings />
          <Suspense fallback={<div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
            <FrozenPlans userId={user.id} />
          </Suspense>

          <Button variant="outline" size="lg" className="w-full gap-2 h-12" onClick={handleLogout}>
            <LogOut className="h-5 w-5" />
            Esci dall'account
          </Button>
          <a href="/faq" className="text-center text-xs text-muted-foreground hover:text-primary underline underline-offset-2 transition-colors cursor-pointer block">{t('frozen.contact')}</a>
          <a href="/delete-account" className="text-center text-xs text-destructive hover:underline underline-offset-2 block pt-4">Elimina il mio account e i dati</a>
        </div>
      </div>
      </BiometricAccessProvider>
    );
  }

  // Native fullscreen mode: show only active tab content with smooth slide-in transition
  if (isNative && nativeFullscreen) {
    const ActiveIcon = activeTabIcon;
    return (
      <BiometricAccessProvider key={user.id} userId={user.id}>
      <motion.div
        key="fullscreen"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className={isNativeIOS ? "ios-native-surface min-h-screen bg-background relative" : "min-h-screen bg-background relative"}
      >
        <StarfieldBackground />
        <div className="relative z-10">
        {/* Fullscreen header bar */}
        <div
          className={isNativeIOS ? "ios-glass-bar sticky top-0 z-50 flex items-center gap-3" : "sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border flex items-center gap-3"}
          style={{
            paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))',
            paddingBottom: '0.5rem',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
          }}
        >
          <Button onClick={handleBackToGrid} variant="ghost" className="h-11 px-3 rounded-full flex-shrink-0 gap-1" aria-label="Home">
            <ChevronLeft className="h-8 w-8 text-primary" strokeWidth={2.5} />
            <span className="font-display font-semibold text-base text-primary">Home</span>
          </Button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {ActiveIcon && <ActiveIcon className="h-4 w-4 text-primary flex-shrink-0" />}
            <span className="font-display font-semibold text-sm truncate text-primary">{activeTabLabel}</span>
          </div>
        </div>
        {/* Fullscreen content */}
        <div className="px-4 pt-2 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
          <Suspense fallback={<LazyFallback />}>
            <div className="min-h-[40vh]">
              {renderTabContent(activeTab)}
            </div>
          </Suspense>
        </div>
        </div>
      </motion.div>
      </BiometricAccessProvider>
    );
  }

  return (
    <BiometricAccessProvider key={user.id} userId={user.id}>
    <motion.div
      key="dashboard"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={isNativeIOS ? "ios-native-surface min-h-screen bg-background relative" : "min-h-screen bg-background relative"}
    >
      <SEOHead
        title="Dashboard"
        description="Dashboard personale Gemello AGI: memorie, voce, agenda, salute ed eredità digitale."
        path="/home"
        noindex
      />
      <StarfieldBackground />
      <div className="relative z-10">
      {/* Gemini AI Banner */}
      <div className={isNativeIOS ? "hidden" : "w-full"}>
        <GoldBrandTitle />
      </div>
      {/* Pull-to-refresh indicator */}
      {(pulling || refreshing) && (
        <div
          className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center transition-transform duration-200"
          style={{ transform: `translateY(${refreshing ? 40 : pullDistance - 40}px)` }}
        >
          <div className={`w-8 h-8 border-2 border-primary border-t-transparent rounded-full ${
            refreshing || pullDistance >= threshold ? 'animate-spin' : ''
          }`}
            style={{ opacity: refreshing ? 1 : Math.min(pullDistance / threshold, 1) }}
          />
        </div>
      )}
      <Suspense fallback={null}>
        <VoiceCommandListener
          onOpenDashboard={() => {}}
          onNavigateTab={(tab) => setActiveTab(tab as TabId)}
          onTimerCommand={(minutes, seconds) => {
            setActiveTab('alarms');
            setSearchParams(previous => { const next = new URLSearchParams(previous); next.set('tab', 'alarms'); next.set('alarmTool', 'timer'); return next; });
            setTimerPreset({ minutes, seconds });
          }}
          onGroceryAdd={(item) => {
            setActiveTab('grocery');
            setGroceryAdd(item);
          }}
          onGroceryRemove={(item) => {
            setActiveTab('grocery');
            setGroceryRemove(item);
          }}
        />
      </Suspense>
      <div
        className={isNativeIOS ? "ios-home-content max-w-3xl mx-auto px-4 space-y-6" : "max-w-3xl mx-auto p-4 sm:p-6 space-y-6"}
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {isNativeIOS && (
          <header className="ios-home-masthead">
            <div>
              <h1 className="ios-home-title">Gemello AGI</h1>
              <p className="ios-home-kicker">Your Twin AI Forever</p>
            </div>
            <button
              type="button"
              onClick={() => handleTabSelect("profile")}
              className="ios-avatar-button"
              aria-label="Apri profilo"
            >
              {profileData.avatar_url ? (
                <img src={profileData.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span>{(profileData.first_name?.charAt(0) || user.email?.charAt(0) || "U").toUpperCase()}</span>
              )}
            </button>
          </header>
        )}
        {/* User Header */}

        <div className={isNativeIOS ? "ios-account-strip flex items-center justify-between" : "flex items-center justify-between pt-4"}>
          <div className="flex items-center gap-3">
            <div className="w-[60px] h-[60px] rounded-full bg-gradient-primary flex items-center justify-center overflow-hidden ring-2 ring-primary/30 ring-offset-2 ring-offset-background">
              {profileData.avatar_url ? (
                <img src={profileData.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary-foreground font-bold">
                  {(profileData.first_name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              {isEditingProfile ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input placeholder={t('profile.firstName')} value={profileData.first_name || ''} onChange={(e) => handleProfileUpdate('first_name', e.target.value)} className="h-8 text-sm" />
                    <Input placeholder={t('profile.lastName')} value={profileData.last_name || ''} onChange={(e) => handleProfileUpdate('last_name', e.target.value)} className="h-8 text-sm" />
                  </div>
                  <Select value={profileData.relationship || 'titolare'} onValueChange={(value) => handleProfileUpdate('relationship', value)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {RELATIONSHIP_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="ghost" onClick={() => setIsEditingProfile(false)}>{t('dashboard.done')}</Button>
                </div>
              ) : (
              <>
                <div className="cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setIsEditingProfile(true)}>
                  <div className="font-medium flex items-center gap-1">
                    {getDisplayName()}
                    {user.email && (
                      <span className="text-[11px] text-muted-foreground font-normal ml-1">{user.email}</span>
                    )}
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </div>
                </div>
                <div className="mt-2 space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[160px]">
                      <div 
                        className="h-full bg-primary rounded-full transition-all duration-500" 
                        style={{ width: `${gemello.percent}%` }} 
                      />
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground block">
                    Stai usando il tuo Gemello A.I. al <span className="text-primary font-semibold">{gemello.percent}%</span>
                  </span>
                </div>
              </>
              )}
            </div>
          </div>
          {/* Admin button */}
          {isAdmin && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate("/admin")}>
              <Shield className="h-4 w-4" />
              Admin
            </Button>
          )}
        </div>

        {/* Onboarding: clona la mia voce */}
        <VoiceCloneBanner
          onOpen={() => {
            const next = new URLSearchParams(searchParams);
            next.set("tab", "voicesuite");
            next.set("sub", "clone");
            setSearchParams(next, { replace: true });
            setActiveTab("voicesuite");
          }}
        />

        <FunctionsShowcase
          activeTab={activeTab}
          renderContent={(tab) => renderTabContent(tab as TabId)}
        />

        {/* Backup suggestion banner */}
        <Suspense fallback={null}>
          <BackupSuggestionBanner onNavigateToBackup={() => setActiveTab("export")} />
        </Suspense>

        {/* Promo line */}
        <p className="text-center text-sm text-muted-foreground">
          <span className="font-semibold text-primary">20+ Funzioni AI</span> e tante altre in arrivo. Abbonati subito per avere tutte le novità.
        </p>

        {/* Tabs: vertical native-friendly grid, always 3 buttons per row. */}
        <div
          className="grid grid-cols-3 gap-2 border-b border-border pb-2 items-stretch overflow-visible"
          ref={tabsContainerRef}
        >
          {/* Mini avatar */}
          <div className="col-span-3 w-[34px] h-[34px] rounded-full overflow-hidden bg-gradient-primary flex items-center justify-center">
            {profileData.avatar_url ? (
              <img src={profileData.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-primary-foreground text-[10px] font-bold">
                {(profileData.first_name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()}
              </span>
            )}
          </div>
          {(() => {
            return arrangedTabs.map(({ id, icon: Icon, label }, index) => {
              return (
                <button
                  key={id}
                  onClick={() => handleTabSelect(id)}
                  data-tab-index={index}
                  className={`relative inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-xs sm:text-sm font-semibold leading-tight transition-all duration-200 select-none whitespace-normal ${
                    activeTab === id 
                      ? "bg-primary/15 border-primary/40 text-primary shadow-sm" 
                      : "bg-foreground/5 border-foreground/15 text-primary/70 hover:bg-primary/10"
                  }`}
                >
                  <Icon className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  <NotificationBadge count={id ? notificationCounts[id] : 0} />
                  {label}
                  {id === 'voicesuite' && !cloudVoiceAllowed && <span className="text-xs text-muted-foreground">{currentLanguage === 'it' ? 'In arrivo' : 'Coming soon'}</span>}
                </button>
              );
            });
          })()}
        </div>


        {/* Storage Quota moved to Profile tab */}

        {/* Tab content is rendered inside FunctionsShowcase via renderContent prop — no duplicate render here */}

        {/* Funzioni in arrivo */}
        <details className="border-t border-border/50 pt-3">
          <summary className="font-semibold mb-2 cursor-pointer list-none flex items-center gap-1 font-sans text-primary" style={{fontSize: '1.5rem'}}>
            Funzioni in arrivo
            <ChevronDown className="h-8 w-8 transition-transform duration-300 [details[open]>&]:rotate-180 text-primary" />
          </summary>
          <div className="flex flex-wrap gap-1 sm:gap-2 opacity-50 mt-2">
            {[
              { icon: "🌳", label: "Albero genealogico" },
              { icon: "📸", label: "Album condiviso" },
              { icon: "🐾", label: "Animali domestici" },
              { icon: "🎧", label: "Audiolibri" },
              { icon: "🏠", label: "Casa smart" },
              { icon: "🍕", label: "Cibi preferiti" },
              { icon: "🧬", label: "Clone" },
              { icon: "🧠", label: "Diario privato" },
              { icon: "📖", label: "Diario pubblico" },
              { icon: "🎓", label: "Formazione" },
              { icon: "💼", label: "CV ATS Lavoro" },
              { icon: "📧", label: "Lettere future" },
              { icon: "🍳", label: "Ricette di famiglia" },
              { icon: "🎂", label: "Ricorrenze" },
              { icon: "📊", label: "Statistiche" },
              { icon: "📜", label: "Testamento digitale" },
              { icon: "✈️", label: "Viaggi" },
              { icon: "🖨️", label: "3D Print" },
            ].map(({ icon, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedUpcoming(selectedUpcoming === label ? null : label)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-full border transition-all duration-200 select-none ${
                  selectedUpcoming === label 
                    ? "bg-primary/10 border-primary/30 text-primary opacity-100" 
                    : "bg-transparent border-primary/15 text-primary/50 hover:text-primary/70 hover:border-primary/25"
                }`}
              >
                {icon} {label}
              </button>
            ))}
          </div>
          {selectedUpcoming && (
            <div className="mt-3 p-4 rounded-xl border border-primary/20 bg-primary/5 text-center space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <p className="text-lg font-semibold text-foreground">
                {(() => { const item = [
                  { icon: "🌳", label: "Albero genealogico" }, { icon: "📸", label: "Album condiviso" }, { icon: "🐾", label: "Animali domestici" },
                  { icon: "🖨️", label: "3D Print" }, { icon: "🏠", label: "Casa smart" }, { icon: "🍕", label: "Cibi preferiti" }, { icon: "🧬", label: "Clone" }, { icon: "🧠", label: "Diario privato" },
                  { icon: "📖", label: "Diario pubblico" },
                  { icon: "🎓", label: "Formazione" }, { icon: "💼", label: "CV ATS Lavoro" }, { icon: "📧", label: "Lettere future" }, { icon: "🌍", label: "Globe Alert" }, { icon: "🍳", label: "Ricette di famiglia" }, { icon: "🎂", label: "Ricorrenze" }, { icon: "🏋️", label: "Sport" },
                  { icon: "📊", label: "Statistiche" }, { icon: "📜", label: "Testamento digitale" },
                  { icon: "✈️", label: "Viaggi" },
                ].find(i => i.label === selectedUpcoming); return item ? `${item.icon} ${item.label}` : selectedUpcoming; })()}
              </p>
              <p className="text-sm text-muted-foreground">
                Nuova funzione in arrivo.
              </p>
              <p className="text-sm text-muted-foreground">
                La troverai nelle funzioni quando sarà attiva.
              </p>
              <button
                type="button"
                onClick={() => setSelectedUpcoming(null)}
                className="mt-2 text-xs text-primary hover:underline"
              >
                Chiudi
              </button>
            </div>
          )}
        </details>
      </div>
      <AppFooter />
      </div>
    </motion.div>
    </BiometricAccessProvider>
  );
};

export default Home;
