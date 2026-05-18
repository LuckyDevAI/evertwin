import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense, Component, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User } from "@supabase/supabase-js";
import { useAccountStatus } from "@/hooks/useAccountStatus";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Calendar, Camera, Mic, Bell, AlarmClock, RotateCcw, MessageCircle, BookOpen, Video, ChevronDown, ChevronLeft, UserPen, Music, Bird, Cpu, Globe, Palette, Phone, Timer, ShoppingCart, HardDrive, Crown, CloudSun, Snowflake, HelpCircle, Lightbulb, Handshake, Languages, CalendarCheck2, Scale, CreditCard, Dumbbell, Trash2, Newspaper, Gamepad2, Download, Apple } from "lucide-react";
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
import { useIsNativeApp } from "@/hooks/useIsNativeApp";
import { useSwipeNavigation } from "@/hooks/useSwipeNavigation";
import { clearSessionStart, isSessionExpired, recordSessionStart } from "@/lib/authSession";

import gemelloDigitaleBanner from "@/assets/gemello-digitale-logo.png";
import FunctionsShowcase from "@/components/FunctionsShowcase";

// Lazy-loaded components to reduce main bundle size and FID
const HeirsManager = lazy(() => import("@/components/HeirsManager"));
const FamilyTreeVisualization = lazy(() => import("@/components/FamilyTreeVisualization"));
const EncryptedExport = lazy(() => import("@/components/EncryptedExport"));
const EncryptedImport = lazy(() => import("@/components/EncryptedImport"));
const ProfileSettings = lazy(() => import("@/components/ProfileSettings"));
const SocialTimelineUnified = lazy(() => import("@/components/SocialTimelineUnified"));
const ProfilePhotoUploader = lazy(() => import("@/components/ProfilePhotoUploader"));
const RemindersManager = lazy(() => import("@/components/RemindersManager"));
const AlarmsManager = lazy(() => import("@/components/AlarmsManager"));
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
const LocalAIManager = lazy(() => import("@/components/LocalAIManager"));
const GroceryManager = lazy(() => import("@/components/GroceryManager"));
const BiometricSettings = lazy(() => import("@/components/BiometricSettings"));
const WeatherManager = lazy(() => import("@/components/WeatherManager"));
const SubscriptionManager = lazy(() => import("@/components/SubscriptionManager"));
const VoiceCommandListener = lazy(() => import("@/components/VoiceCommandListener"));
const VoiceSuiteDashboard = lazy(() => import("@/components/VoiceSuiteDashboard"));
const FAQChatbot = lazy(() => import("@/components/FAQChatbot"));
const TipsManager = lazy(() => import("@/components/TipsManager"));
const CareersManager = lazy(() => import("@/components/CareersManager"));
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
const DeleteAccountButton = lazy(() => import("@/components/DeleteAccountButton"));

const BackupSuggestionBanner = lazy(() => import("@/components/BackupSuggestionBanner"));

const LazyFallback = () => (
  <div className="flex items-center justify-center py-8">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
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
          ⚠️ Componente non disponibile. Ricarica la pagina.
        </div>
      );
    }
    return this.props.children;
  }
}

type TabId = "photo" | "video" | "voice" | "chat" | "stories" | "reminders" | "alarms" | "routines" | "heirs" | "timeline" | "settings" | "export" | "sport" | "health" | "work" | "profile" | "music" | "cuckoo" | "localai" | "theme" | "language" | "call" | "uazap" | "timer" | "grocery" | "storage" | "subscription" | "social" | "weather" | "voicesuite" | "stt" | "faq" | "tips" | "careers" | "translator" | "agenda" | "calendar" | "avvocato" | "games" | "loyalty" | "blog" | "trash" | "news" | "indispensabili" | "diet";

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  relationship: string | null;
  avatar_url: string | null;
}

const Home = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("localai");
  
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
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const { isAdmin } = useUserRole();

  // On native, opening a tab goes fullscreen
  const handleTabSelect = useCallback((id: TabId) => {
    setActiveTab(id);
    if (isNative) setNativeFullscreen(true);
  }, [isNative]);

  const handleBackToGrid = useCallback(() => {
    setNativeFullscreen(false);
  }, []);

  // Tabs visible on the public website (non-native). All others are native-only.
  const WEB_TABS: Set<TabId> = new Set([
    "chat", "localai", "heirs", "profile",
    "subscription", "export", "settings", "storage", "faq", "trash", "sport", "theme", "news", "indispensabili",
  ]);
  

  // Deep link: /home?tab=xxx, /home?voice=true
  // Also sanitize malformed/legacy OAuth query strings on /home.
  useEffect(() => {
    const allowedParams = new Set(["voice", "native", "tab", "game"]);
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

    // Handle ?tab= deep link
    const tabParam = searchParams.get("tab") as TabId | null;
    if (tabParam) {
      setActiveTab(tabParam);
      if (isNative) setNativeFullscreen(true);
      sanitizedParams.delete("tab");
      // Preserve ?game= so GamesSection can deep-link directly into a game
      setSearchParams(sanitizedParams, { replace: true });
    }

    if (searchParams.get("voice") === "true" && user) {
      setActiveTab("chat");
      setAutoStartVoice(true);
      sanitizedParams.delete("voice");
      setSearchParams(sanitizedParams, { replace: true });
    }
  }, [searchParams, user, setSearchParams, isNative]);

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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session?.user && isSessionExpired()) {
          supabase.auth.signOut();
          clearSessionStart();
          setUser(null);
          setLoading(false);
          return;
        }
        // Record login timestamp on sign-in
        if (event === "SIGNED_IN" && session?.user) {
          recordSessionStart();
        }
        if (event === "SIGNED_OUT") {
          clearSessionStart();
        }
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user && isSessionExpired()) {
        supabase.auth.signOut();
        clearSessionStart();
        setUser(null);
        setLoading(false);
        return;
      }
      if (session?.user) {
        recordSessionStart();
      }
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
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
        setProfileData({ first_name: data.first_name, last_name: data.last_name, relationship: data.relationship, avatar_url: data.avatar_url });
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
    await supabase.from("profiles").update({ [field]: value }).eq("user_id", user.id);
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
      { id: "timer" as TabId, icon: Timer, label: t('tab.timer') },
      { id: "translator" as TabId, icon: Languages, label: t('tab.translator') },
      { id: "video" as TabId, icon: Video, label: t('tab.video') },
      { id: "voicesuite" as TabId, icon: Mic, label: t('tab.voicesuite') },
      { id: "sport" as TabId, icon: Dumbbell, label: t('tab.sport') },
      { id: "weather" as TabId, icon: CloudSun, label: t('tab.weather') },
      { id: "uazap" as TabId, icon: MessageCircle, label: t('tab.uazap') },
      { id: "subscription" as TabId, icon: Crown, label: t('tab.subscription') },
      { id: "blog" as TabId, icon: BookOpen, label: "Blog" },
      { id: "news" as TabId, icon: Newspaper, label: "World Alert" },
      { id: "indispensabili" as TabId, icon: Download, label: "Indispensabili" },
      { id: "diet" as TabId, icon: Apple, label: "Dieta Smart" },
    ].sort((a, b) => a.label.localeCompare(b.label, currentLanguage));
    const allTabs = [
      { id: "chat" as TabId, icon: MessageCircle, label: t('tab.chat') },
      ...rest,
    ];
    return isNative ? allTabs : allTabs.filter(tab => WEB_TABS.has(tab.id));
  }, [isNative, currentLanguage, t]);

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
  const goToNextTab = useCallback(() => {
    const idx = tabs.findIndex(t => t.id === activeTab);
    if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].id);
  }, [tabs, activeTab]);

  const goToPrevTab = useCallback(() => {
    const idx = tabs.findIndex(t => t.id === activeTab);
    if (idx > 0) setActiveTab(tabs[idx - 1].id);
  }, [tabs, activeTab]);

  const swipeHandlers = useSwipeNavigation({
    onSwipeLeft: goToNextTab,
    onSwipeRight: goToPrevTab,
    threshold: 60,
  });

  const activeTabLabel = tabs.find(t => t.id === activeTab)?.label || '';
  const activeTabIcon = tabs.find(t => t.id === activeTab)?.icon;

  // Renders the content of a given tab. Used both in the main tab area and inside FunctionsShowcase (inline expansion).
  const renderTabContent = (tab: TabId) => (
    tab === "photo" ? <ProfilePhotoUploader />
    : tab === "video" ? <VideoUploader onSave={() => {}} />
    : tab === "chat" ? <ChatWithSelf autoStartVoice={autoStartVoice} onVoiceStarted={() => setAutoStartVoice(false)} />
    : tab === "stories" ? <StoriesManager onSave={() => {}} />
    : tab === "reminders" ? <RemindersManager onSave={() => {}} />
    : tab === "alarms" ? <AlarmsManager onSave={() => {}} />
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
    : tab === "subscription" ? <SubscriptionManager userId={user!.id} />
    : tab === "settings" ? <ProfileSettings onSave={() => {}} />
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
            onClick={() => setLanguage(lang.id as any)}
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
          <BiometricSettings />
          <StorageQuotaDisplay />
          <div className="pt-4 border-t border-border space-y-4">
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
    : null
  );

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
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <Snowflake className="h-10 w-10 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold">{t('frozen.title')}</h1>
            <p className="text-muted-foreground text-sm">{t('frozen.message')}</p>
          </div>

          {/* Plans inline */}
          <Suspense fallback={<div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
            <FrozenPlans userId={user.id} />
          </Suspense>

          <Button variant="outline" size="sm" className="w-full gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            {t('nav.logout') || 'Esci'}
          </Button>
          <a href="/faq" className="text-center text-xs text-muted-foreground hover:text-primary underline underline-offset-2 transition-colors cursor-pointer block">{t('frozen.contact')}</a>
        </div>
      </div>
    );
  }

  // Native fullscreen mode: show only active tab content with swipe
  if (isNative && nativeFullscreen) {
    const ActiveIcon = activeTabIcon;
    return (
      <div className="min-h-screen bg-background relative" {...swipeHandlers}>
        {/* Fullscreen header bar */}
        <div
          className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border flex items-center gap-3"
          style={{
            paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))',
            paddingBottom: '0.5rem',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
          }}
        >
          <button onClick={handleBackToGrid} className="p-1.5 rounded-lg hover:bg-secondary transition-colors flex-shrink-0" aria-label="Indietro">
            <ChevronLeft className="h-5 w-5 text-primary" />
          </button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {ActiveIcon && <ActiveIcon className="h-4 w-4 text-primary flex-shrink-0" />}
            <span className="font-display font-semibold text-sm truncate text-primary">{activeTabLabel}</span>
          </div>
          <span className="text-[10px] text-muted-foreground flex-shrink-0 hidden sm:inline">
            ← swipe →
          </span>
        </div>
        {/* Fullscreen content */}
        <div className="p-4">
          <Suspense fallback={<LazyFallback />}>
            <div>
              {activeTab === "photo" ? <ProfilePhotoUploader />
                : activeTab === "video" ? <VideoUploader onSave={() => {}} />
                : activeTab === "chat" ? <ChatWithSelf autoStartVoice={autoStartVoice} onVoiceStarted={() => setAutoStartVoice(false)} />
                : activeTab === "stories" ? <StoriesManager onSave={() => {}} />
                : activeTab === "reminders" ? <RemindersManager onSave={() => {}} />
                : activeTab === "alarms" ? <AlarmsManager onSave={() => {}} />
                : activeTab === "routines" ? <RoutinesManager onSave={() => {}} />
                : activeTab === "heirs" ? <div className="space-y-6"><FamilyTreeVisualization /><HeirsManager onSave={() => {}} /></div>
                : activeTab === "social" ? <SocialTimelineUnified />
                : activeTab === "weather" ? <WeatherManager />
                : activeTab === "call" ? <CallManager />
                : activeTab === "uazap" ? <WhatsAppManager />
                : activeTab === "grocery" ? <GroceryManager itemToAdd={groceryAdd} itemToRemove={groceryRemove} onVoiceHandled={() => { setGroceryAdd(null); setGroceryRemove(null); }} />
                : activeTab === "timer" ? <TimerManager preset={timerPreset} onPresetUsed={() => setTimerPreset(null)} />
                : activeTab === "sport" ? <SportManager />
                : activeTab === "health" ? <HealthManager />
                : activeTab === "work" ? <WorkManager />
                : activeTab === "music" ? <MusicManager />
                : activeTab === "cuckoo" ? <CuckooClock />
                : activeTab === "localai" ? <LazyErrorBoundary><LocalAIManager /></LazyErrorBoundary>
                : activeTab === "storage" ? <div className="space-y-6"><StorageQuotaDisplay /><EncryptedExport /><EncryptedImport /></div>
                : activeTab === "trash" ? <TrashManager />
                : activeTab === "voicesuite" ? <LazyErrorBoundary><VoiceSuiteDashboard /></LazyErrorBoundary>
                : activeTab === "subscription" ? <SubscriptionManager userId={user.id} />
                : activeTab === "settings" ? <ProfileSettings onSave={() => {}} />
                : activeTab === "theme" ? (
                  <div className="space-y-2">
                    {themes.map((theme) => (
                      <button key={theme.id} onClick={() => setTheme(theme.id)}
                        className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${currentTheme === theme.id ? 'bg-primary/20 text-primary' : 'hover:bg-secondary text-foreground'}`}>
                        <div className="h-6 w-6 rounded-full flex-shrink-0" style={{ background: `linear-gradient(135deg, hsl(${theme.colors.gradientStart}), hsl(${theme.colors.gradientEnd}))` }} />
                        <span className="flex-1 text-left">{theme.name}</span>
                        <span>{theme.emoji}</span>
                      </button>
                    ))}
                  </div>
                )
                : activeTab === "language" ? (
                  <div className="space-y-2">
                    {languages.map((lang) => (
                      <button key={lang.id} onClick={() => setLanguage(lang.id as any)}
                        className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${currentLanguage === lang.id ? 'bg-primary/20 text-primary' : 'hover:bg-secondary text-foreground'}`}>
                        <span className="text-lg">{lang.flag}</span>
                        <span>{lang.name}</span>
                      </button>
                    ))}
                  </div>
                )
                : activeTab === "profile" ? (
                  <div className="space-y-6">
                    <h3 className="text-lg font-display font-bold">Modifica Profilo</h3>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground">Nome</label>
                        <Input placeholder="Nome" value={profileData.first_name || ''} onChange={(e) => handleProfileUpdate('first_name', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground">Cognome</label>
                        <Input placeholder="Opzionale" value={profileData.last_name || ''} onChange={(e) => handleProfileUpdate('last_name', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground">Parentela</label>
                        <Select value={profileData.relationship || 'titolare'} onValueChange={(value) => handleProfileUpdate('relationship', value)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {RELATIONSHIP_OPTIONS.map((opt) => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </div>
                      <ProfilePhotoUploader />
                      <BiometricSettings />
                      <StorageQuotaDisplay />
                      <div className="pt-4 border-t border-border space-y-4">
                        <Button variant="outline" size="lg" onClick={handleLogout} className="w-full text-base font-bold bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 gap-2">
                          <LogOut className="h-5 w-5" />Esci dall'account
                        </Button>
                        <DeleteAccountButton />
                      </div>
                    </div>
                  </div>
                )
                : activeTab === "faq" ? <FAQChatbot />
                : activeTab === "tips" ? <TipsManager />
                : activeTab === "careers" ? <CareersManager />
                : activeTab === "translator" ? <TranslatorManager />
                : activeTab === "agenda" ? <AgendaManager />
                : activeTab === "avvocato" ? <AvvocatoAI />
                : activeTab === "games" ? <GamesSection />
                : activeTab === "loyalty" ? <LoyaltyCards />
                : activeTab === "calendar" ? <CalendarManager />
                : activeTab === "blog" ? <BlogManager />
                : activeTab === "news" ? <NewsManager />
                : activeTab === "indispensabili" ? <IndispensabiliManager />
                : activeTab === "diet" ? <DietPlanner />
                : null
              }
            </div>
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="Dashboard"
        description="Dashboard personale Gemello 3AI: memorie, voce, agenda, salute ed eredità digitale."
        path="/home"
        noindex
      />
      {/* Gemini AI Banner */}
      <div className="w-full max-h-[40vh] sm:max-h-[35vh] overflow-hidden">
        <img
          src={gemelloDigitaleBanner}
          alt="Gemello Digitale – Sei tu la tua AI per sempre"
          className="w-full h-auto object-cover max-h-[40vh] sm:max-h-[35vh]"
        />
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
            setActiveTab('timer');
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
        className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* User Header */}
        <div className="flex items-center justify-between pt-4">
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

        <FunctionsShowcase
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab as TabId)}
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

        {/* Tabs - horizontal scroll fallback to avoid clipping on iPad/Safari */}
        <div
          className="flex flex-nowrap md:flex-wrap gap-1 sm:gap-2 border-b border-border pb-2 items-center overflow-x-auto md:overflow-visible scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0"
          style={{ WebkitOverflowScrolling: 'touch' }}
          ref={tabsContainerRef}
        >
          {/* Mini avatar */}
          <div className="w-[30px] h-[30px] rounded-full overflow-hidden flex-shrink-0 bg-gradient-primary flex items-center justify-center">
            {profileData.avatar_url ? (
              <img src={profileData.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-primary-foreground text-[10px] font-bold">
                {(profileData.first_name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()}
              </span>
            )}
          </div>
          {(() => {
            return tabs.map(({ id, icon: Icon, label }, index) => {
              return (
                <button
                  key={id}
                  onClick={() => handleTabSelect(id)}
                  data-tab-index={index}
                  className={`inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-medium rounded-full border transition-all duration-200 select-none flex-shrink-0 whitespace-nowrap ${
                    activeTab === id 
                      ? "bg-primary/15 border-primary/40 text-primary shadow-sm" 
                      : "bg-foreground/5 border-foreground/15 text-primary/70 hover:bg-primary/10"
                  }`}
                >
                  <Icon className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {label}
                </button>
              );
            });
          })()}
        </div>


        {/* Storage Quota moved to Profile tab */}

        {/* Tab Content */}
        <Suspense fallback={<LazyFallback />}>
        <div>
          {activeTab === "photo" ? <ProfilePhotoUploader />
            : activeTab === "video" ? <VideoUploader onSave={() => {}} />
            : activeTab === "chat" ? <ChatWithSelf autoStartVoice={autoStartVoice} onVoiceStarted={() => setAutoStartVoice(false)} />
            
            : activeTab === "stories" ? <StoriesManager onSave={() => {}} />
            : activeTab === "reminders" ? <RemindersManager onSave={() => {}} />
            : activeTab === "alarms" ? <AlarmsManager onSave={() => {}} />
            : activeTab === "routines" ? <RoutinesManager onSave={() => {}} />
            : activeTab === "heirs" ? (
              <div className="space-y-6">
                <FamilyTreeVisualization />
                <HeirsManager onSave={() => {}} />
              </div>
            )
            : activeTab === "social" ? <SocialTimelineUnified />
            : activeTab === "weather" ? <WeatherManager />
            : activeTab === "timeline" ? null
            : activeTab === "call" ? <CallManager />
            : activeTab === "uazap" ? <WhatsAppManager />
            : activeTab === "grocery" ? <GroceryManager itemToAdd={groceryAdd} itemToRemove={groceryRemove} onVoiceHandled={() => { setGroceryAdd(null); setGroceryRemove(null); }} />
            : activeTab === "timer" ? <TimerManager preset={timerPreset} onPresetUsed={() => setTimerPreset(null)} />
            : activeTab === "sport" ? <SportManager />
            : activeTab === "health" ? <HealthManager />
            : activeTab === "work" ? <WorkManager />
            : activeTab === "music" ? <MusicManager />
            : activeTab === "cuckoo" ? <CuckooClock />
            : activeTab === "localai" ? <LazyErrorBoundary><LocalAIManager /></LazyErrorBoundary>
            : activeTab === "storage" ? <div className="space-y-6"><StorageQuotaDisplay /><EncryptedExport /><EncryptedImport /></div>
            : activeTab === "trash" ? <TrashManager />
            : activeTab === "voicesuite" ? <LazyErrorBoundary><VoiceSuiteDashboard /></LazyErrorBoundary>
            : activeTab === "subscription" ? <SubscriptionManager userId={user.id} />
            : activeTab === "settings" ? <ProfileSettings onSave={() => {}} />
            : activeTab === "theme" ? (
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
            : activeTab === "language" ? (
              <div className="space-y-2">
                {languages.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => setLanguage(lang.id as any)}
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
            : activeTab === "profile" ? (
              <div className="space-y-6">
                <h3 className="text-lg font-display font-bold">Modifica Profilo</h3>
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
                  <BiometricSettings />
                  <StorageQuotaDisplay />
                  <div className="pt-4 border-t border-border space-y-4">
                    <Button variant="outline" size="lg" onClick={handleLogout} className="w-full text-base font-bold bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 gap-2">
                      <LogOut className="h-5 w-5" />
                      Esci dall'account
                    </Button>
                    <DeleteAccountButton />
                  </div>
                </div>
              </div>
            )
            : activeTab === "faq" ? <FAQChatbot />
            : activeTab === "tips" ? <TipsManager />
            : activeTab === "careers" ? <CareersManager />
            : activeTab === "translator" ? <TranslatorManager />
            : activeTab === "agenda" ? <AgendaManager />
            : activeTab === "avvocato" ? <AvvocatoAI />
            : activeTab === "games" ? <GamesSection />
            : activeTab === "loyalty" ? <LoyaltyCards />
            : activeTab === "calendar" ? <CalendarManager />
            : activeTab === "blog" ? <BlogManager />
            : activeTab === "news" ? <NewsManager />
            : activeTab === "indispensabili" ? <IndispensabiliManager />
            : activeTab === "diet" ? <DietPlanner />
            : null
          }
        </div>
        </Suspense>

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
              { icon: "🎬", label: "Film preferiti" },
              { icon: "🎓", label: "Formazione" },
              { icon: "💼", label: "CV ATS Lavoro" },
              { icon: "📧", label: "Lettere future" },
              { icon: "📚", label: "Libri" },
              { icon: "📍", label: "Luoghi del cuore" },
              { icon: "🎥", label: "Mio Film" },
              { icon: "📺", label: "Mia Serie" },
              { icon: "🍳", label: "Ricette di famiglia" },
              { icon: "🎂", label: "Ricorrenze" },
              { icon: "📺", label: "Serie preferite" },
              { icon: "🏋️", label: "Sport" },
              { icon: "📊", label: "Statistiche" },
              { icon: "📜", label: "Testamento digitale" },
              { icon: "🎟️", label: "Tickets" },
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
                  { icon: "📖", label: "Diario pubblico" }, { icon: "🎬", label: "Film preferiti" },
                  { icon: "🎓", label: "Formazione" }, { icon: "💼", label: "CV ATS Lavoro" }, { icon: "📧", label: "Lettere future" },
                  { icon: "📚", label: "Libri" }, { icon: "📍", label: "Luoghi del cuore" }, { icon: "🎥", label: "Mio Film" },
                  { icon: "📺", label: "Mia Serie" }, { icon: "🌍", label: "World Alert" }, { icon: "🍳", label: "Ricette di famiglia" }, { icon: "🎂", label: "Ricorrenze" },
                  { icon: "📺", label: "Serie preferite" }, { icon: "🏋️", label: "Sport" },
                  { icon: "📊", label: "Statistiche" }, { icon: "📜", label: "Testamento digitale" }, { icon: "🎟️", label: "Tickets" },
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
  );
};

export default Home;
