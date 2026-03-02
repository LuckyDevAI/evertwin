import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, Shield, X, Calendar, Clock, Camera, Mic, Bell, AlarmClock, RotateCcw, MessageCircle, BookOpen, Video, ChevronDown, Dumbbell, Heart, Briefcase, UserPen, Music, Bird, Palette, Globe, HelpCircle, Languages, Grid3X3 } from "lucide-react";
import AuthForm from "./AuthForm";
import HeirsManager from "./HeirsManager";
import FamilyTreeVisualization from "./FamilyTreeVisualization";
import EncryptedExport from "./EncryptedExport";
import EncryptedImport from "./EncryptedImport";
import FAQChatbot from "./FAQChatbot";
import ProfileSettings from "./ProfileSettings";
import SocialTimelineUnified from "./SocialTimelineUnified";
import ProfilePhotoUploader from "./ProfilePhotoUploader";
import VoiceSamplesUploader from "./VoiceSamplesUploader";
import RemindersManager from "./RemindersManager";
import AlarmsManager from "./AlarmsManager";
import RoutinesManager from "./RoutinesManager";
import ChatWithSelf from "./ChatWithSelf";
import StoriesManager from "./StoriesManager";
import VideoUploader from "./VideoUploader";

import StorageQuotaDisplay from "./StorageQuotaDisplay";
import SportManager from "./SportManager";
import HealthManager from "./HealthManager";
import WorkManager from "./WorkManager";
import MusicManager from "./MusicManager";
import CuckooClock from "./CuckooClock";
import ThemeSelector from "./ThemeSelector";
import LanguageSelector from "./LanguageSelector";
import TranslatorManager from "./TranslatorManager";
import CrosswordGame from "./CrosswordGame";
import PushNotificationToggle from "./PushNotificationToggle";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/hooks/useLanguage";
import { LanguageId } from "@/i18n/translations";

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: string | null;
  onTabConsumed?: () => void;
}

interface ProfileData {
  first_name: string | null;
  last_name: string | null;
  relationship: string | null;
}

const DashboardModal = ({ isOpen, onClose, initialTab, onTabConsumed }: DashboardModalProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"photo" | "video" | "voice" | "chat" | "stories" | "reminders" | "alarms" | "routines" | "heirs" | "timeline" | "settings" | "export" | "sport" | "health" | "work" | "profile" | "music" | "cuckoo" | "theme" | "language" | "faq" | "translator" | "crossword">("chat");
  const [profileData, setProfileData] = useState<ProfileData>({ first_name: null, last_name: null, relationship: null });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const { t, currentLanguage } = useLanguage();

  // Handle voice command tab navigation
  const isDarkColor = (hex: string) => {
    if (hex.startsWith('hsl')) return false;
    const c = hex.replace('#', '');
    const r = parseInt(c.substring(0, 2), 16);
    const g = parseInt(c.substring(2, 4), 16);
    const b = parseInt(c.substring(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 80;
  };

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab as typeof activeTab);
      onTabConsumed?.();
    }
  }, [isOpen, initialTab, onTabConsumed]);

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
      (_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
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
        .select("first_name, last_name, relationship")
        .eq("user_id", user.id)
        .single();
      
      if (data) {
        setProfileData({
          first_name: data.first_name,
          last_name: data.last_name,
          relationship: data.relationship,
        });
      }
    };
    
    fetchProfile();
  }, [user]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const handleProfileUpdate = async (field: keyof ProfileData, value: string) => {
    if (!user) return;
    
    const newData = { ...profileData, [field]: value };
    setProfileData(newData);
    
    await supabase
      .from("profiles")
      .update({ [field]: value })
      .eq("user_id", user.id);
  };

  const getDisplayName = () => {
    if (profileData.first_name || profileData.last_name) {
      return `${profileData.first_name || ''} A.I. ${profileData.last_name || ''}`.trim();
    }
    return user?.email || t('dashboard.user');
  };

  const getRelationshipLabel = () => {
    const rel = RELATIONSHIP_OPTIONS.find(r => r.value === profileData.relationship);
    return rel?.label || t('rel.owner');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-secondary transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !user ? (
            <AuthForm onSuccess={() => {}} />
          ) : (
            <div className="space-y-6">
              {/* User Header */}
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold">
                      {(profileData.first_name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    {isEditingProfile ? (
                      <div className="space-y-2">
                        <div className="flex gap-2 items-center">
                          <Input
                            placeholder={t('profile.firstName')}
                            value={profileData.first_name || ''}
                            onChange={(e) => handleProfileUpdate('first_name', e.target.value)}
                            className="h-8 text-sm"
                          />
                          <span className="text-xs font-bold text-primary whitespace-nowrap">A.I.</span>
                          <Input
                            placeholder={t('profile.lastName')}
                            value={profileData.last_name || ''}
                            onChange={(e) => handleProfileUpdate('last_name', e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                        <Select
                          value={profileData.relationship || 'titolare'}
                          onValueChange={(value) => handleProfileUpdate('relationship', value)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {RELATIONSHIP_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button size="sm" variant="ghost" onClick={() => setIsEditingProfile(false)}>
                          {t('dashboard.done')}
                        </Button>
                      </div>
                    ) : (
                      <div 
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setIsEditingProfile(true)}
                      >
                        <div className="font-medium flex items-center gap-1">
                          {getDisplayName()}
                          {user?.email && (
                            <span className="text-[10px] text-muted-foreground font-normal ml-1">{user.email}</span>
                          )}
                          <ChevronDown className="h-3 w-3 text-muted-foreground" />
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {getRelationshipLabel()} {t('dashboard.owner')}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                {!isEditingProfile && (
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    {t('dashboard.logout')}
                  </Button>
                )}
              </div>

              {/* Tabs — Chat first, then alphabetical */}
              <div className="flex flex-wrap gap-1 sm:gap-2 border-b border-border pb-2">
                {(() => {
                   const FLAG_COLORS: Partial<Record<LanguageId, string[]>> = {
                    it: ['#009246', '#ffffff', '#CE2B37'],
                    en: ['#012169', '#ffffff', '#C8102E'],
                    'en-us': ['#3C3B6E', '#ffffff', '#B22234'],
                    es: ['#AA151B', '#F1BF00', '#AA151B'],
                    fr: ['#002395', '#ffffff', '#ED2939'],
                    de: ['#000000', '#DD0000', '#FFCC00'],
                    pt: ['#009739', '#FFDF00', '#002776'],
                    ru: ['#ffffff', '#0039A6', '#D52B1E'],
                    zh: ['#DE2910', '#FFDE00', '#DE2910'],
                    ja: ['#ffffff', '#BC002D', '#ffffff'],
                    ko: ['#003478', '#ffffff', '#CD2E3A'],
                    ar: ['#006C35', '#ffffff', '#CE1126'],
                    hi: ['#FF9933', '#ffffff', '#138808'],
                    bn: ['#006A4E', '#F42A41', '#006A4E'],
                    id: ['#FF0000', '#ffffff', '#FF0000'],
                    tr: ['#E30A17', '#ffffff', '#E30A17'],
                    vi: ['#DA251D', '#FFCD00', '#DA251D'],
                    th: ['#A51931', '#F4F5F8', '#2D2A4A'],
                    ur: ['#01411C', '#ffffff', '#01411C'],
                    pl: ['#ffffff', '#DC143C', '#ffffff'],
                    uk: ['#005BBB', '#FFD500', '#005BBB'],
                  };
                  const colors = FLAG_COLORS[currentLanguage] || FLAG_COLORS.it;

                  const otherTabs = [
                    { id: "alarms" as const, icon: AlarmClock, label: t('tab.alarms') },
                    { id: "crossword" as const, icon: Grid3X3, label: "Cruciverba" },
                    { id: "cuckoo" as const, icon: Bird, label: "Cucù" },
                    { id: "faq" as const, icon: HelpCircle, label: "F.A.Q." },
                    { id: "health" as const, icon: Heart, label: t('tab.health') },
                    { id: "heirs" as const, icon: Shield, label: t('tab.heirs') },
                    { id: "language" as const, icon: Globe, label: t('tab.language') || "Lingua" },
                    { id: "music" as const, icon: Music, label: "Musica" },
                    { id: "photo" as const, icon: Camera, label: t('tab.photo') },
                    { id: "profile" as const, icon: UserPen, label: "Profilo" },
                    { id: "reminders" as const, icon: Bell, label: t('tab.reminders') },
                    { id: "routines" as const, icon: RotateCcw, label: t('tab.routines') },
                    { id: "settings" as const, icon: Calendar, label: t('tab.release') },
                    { id: "sport" as const, icon: Dumbbell, label: t('tab.sport') },
                    { id: "stories" as const, icon: BookOpen, label: t('tab.stories') },
                    { id: "theme" as const, icon: Palette, label: t('tab.theme') || "Tema" },
                    { id: "timeline" as const, icon: Clock, label: "Cronistoria Social" },
                    { id: "translator" as const, icon: Languages, label: "Traduttore" },
                    { id: "video" as const, icon: Video, label: t('tab.video') },
                    { id: "voice" as const, icon: Mic, label: t('tab.voice') },
                    { id: "work" as const, icon: Briefcase, label: t('tab.work') },
                  ].sort((a, b) => a.label.localeCompare(b.label));
                  const tabs = [
                    { id: "chat" as const, icon: MessageCircle, label: t('tab.chat') },
                    ...otherTabs,
                  ];

                  return tabs.map(({ id, icon: Icon, label }, index) => {
                    const flagColor = colors[index % colors.length];
                    return (
                      <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
                          activeTab === id ? "" : "hover:bg-secondary"
                        }`}
                        style={{
                          color: flagColor,
                          ...(isDarkColor(flagColor) ? {
                            WebkitTextStroke: '0.25px rgba(255,255,255,0.35)',
                          } : {}),
                          ...(activeTab === id ? {
                            boxShadow: '0 0 16px rgba(253,224,71,0.5), 0 0 32px rgba(253,224,71,0.3)',
                            textShadow: '0 0 8px rgba(253,224,71,0.6)',
                          } : {}),
                        }}
                      >
                        <Icon className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                        {label}
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Storage Quota + Backup/Restore */}
              <StorageQuotaDisplay />
              <EncryptedExport />
              <EncryptedImport />

              {/* Tab Content */}
              {activeTab === "photo" ? (
                <ProfilePhotoUploader />
              ) : activeTab === "video" ? (
                <VideoUploader onSave={onClose} />
              ) : activeTab === "voice" ? (
                <VoiceSamplesUploader />
              ) : activeTab === "chat" ? (
                <ChatWithSelf />
              ) : activeTab === "stories" ? (
                <StoriesManager onSave={onClose} />
              ) : activeTab === "reminders" ? (
                <div className="space-y-4">
                  <PushNotificationToggle />
                  <RemindersManager onSave={onClose} />
                </div>
              ) : activeTab === "alarms" ? (
                <div className="space-y-4">
                  <PushNotificationToggle />
                  <AlarmsManager onSave={onClose} />
                </div>
              ) : activeTab === "routines" ? (
                <RoutinesManager onSave={onClose} />
              ) : activeTab === "heirs" ? (
                <div className="space-y-6">
                  <FamilyTreeVisualization />
                  <HeirsManager onSave={onClose} />
                </div>
              ) : activeTab === "timeline" ? (
                <SocialTimelineUnified />
              ) : activeTab === "sport" ? (
                <SportManager />
              ) : activeTab === "health" ? (
                <HealthManager />
              ) : activeTab === "work" ? (
                <WorkManager />
              ) : activeTab === "music" ? (
                <MusicManager />
              ) : activeTab === "cuckoo" ? (
                <CuckooClock />
              ) : activeTab === "settings" ? (
                <ProfileSettings onSave={onClose} />
              ) : activeTab === "theme" ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-display font-bold">{t('tab.theme') || 'Tema'}</h3>
                  <ThemeSelector />
                </div>
              ) : activeTab === "language" ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-display font-bold">{t('tab.language') || 'Lingua'}</h3>
                  <LanguageSelector />
                </div>
              ) : activeTab === "profile" ? (
                <div className="space-y-6">
                  <h3 className="text-lg font-display font-bold">Modifica Profilo</h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Nome</label>
                      <Input
                        placeholder="Nome"
                        value={profileData.first_name || ''}
                        onChange={(e) => handleProfileUpdate('first_name', e.target.value)}
                      />
                    </div>
                    <div className="flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">A.I.</span>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Cognome <span className="text-xs font-normal opacity-70">(ma basta il Nome)</span></label>
                      <Input
                        placeholder="Opzionale"
                        value={profileData.last_name || ''}
                        onChange={(e) => handleProfileUpdate('last_name', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Parentela</label>
                      <Select
                        value={profileData.relationship || 'titolare'}
                        onValueChange={(value) => handleProfileUpdate('relationship', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RELATIONSHIP_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <ProfilePhotoUploader />
                  </div>
                </div>
              ) : activeTab === "faq" ? (
                <FAQChatbot />
              ) : activeTab === "translator" ? (
                <TranslatorManager />
              ) : activeTab === "crossword" ? (
                <CrosswordGame />
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardModal;
