import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, Shield, X, Calendar, Link, Clock, Camera, Mic, Bell, AlarmClock, RotateCcw, MessageCircle, BookOpen, Video, Share2, ChevronDown, Dumbbell, Heart, Briefcase, UserPen, Music, Bird } from "lucide-react";
import AuthForm from "./AuthForm";
import HeirsManager from "./HeirsManager";
import FamilyTreeVisualization from "./FamilyTreeVisualization";
import EncryptedExport from "./EncryptedExport";
import ProfileSettings from "./ProfileSettings";
import SocialLinksManager from "./SocialLinksManager";
import SocialTimeline from "./SocialTimeline";
import ProfilePhotoUploader from "./ProfilePhotoUploader";
import VoiceSamplesUploader from "./VoiceSamplesUploader";
import RemindersManager from "./RemindersManager";
import AlarmsManager from "./AlarmsManager";
import RoutinesManager from "./RoutinesManager";
import ChatWithSelf from "./ChatWithSelf";
import StoriesManager from "./StoriesManager";
import VideoUploader from "./VideoUploader";
import SocialsManager from "./SocialsManager";
import StorageQuotaDisplay from "./StorageQuotaDisplay";
import SportManager from "./SportManager";
import HealthManager from "./HealthManager";
import WorkManager from "./WorkManager";
import MusicManager from "./MusicManager";
import CuckooClock from "./CuckooClock";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/hooks/useLanguage";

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
  const [activeTab, setActiveTab] = useState<"photo" | "video" | "voice" | "chat" | "stories" | "reminders" | "alarms" | "routines" | "heirs" | "socials" | "social" | "timeline" | "settings" | "export" | "sport" | "health" | "work" | "profile" | "music" | "cuckoo">("chat");
  const [profileData, setProfileData] = useState<ProfileData>({ first_name: null, last_name: null, relationship: null });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const { t } = useLanguage();

  // Handle voice command tab navigation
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
      return `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim();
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
                        <div className="flex gap-2">
                          <Input
                            placeholder={t('profile.firstName')}
                            value={profileData.first_name || ''}
                            onChange={(e) => handleProfileUpdate('first_name', e.target.value)}
                            className="h-8 text-sm"
                          />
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

              {/* Tabs */}
              <div className="flex flex-wrap gap-1 sm:gap-2 border-b border-border pb-2">
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "chat"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <MessageCircle className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.chat')}
                </button>
                <button
                  onClick={() => setActiveTab("photo")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "photo"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Camera className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.photo')}
                </button>
                <button
                  onClick={() => setActiveTab("video")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "video"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Video className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.video')}
                </button>
                <button
                  onClick={() => setActiveTab("voice")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "voice"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Mic className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.voice')}
                </button>
                <button
                  onClick={() => setActiveTab("stories")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "stories"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <BookOpen className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.stories')}
                </button>
                <button
                  onClick={() => setActiveTab("reminders")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "reminders"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Bell className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.reminders')}
                </button>
                <button
                  onClick={() => setActiveTab("alarms")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "alarms"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <AlarmClock className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.alarms')}
                </button>
                <button
                  onClick={() => setActiveTab("routines")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "routines"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <RotateCcw className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.routines')}
                </button>
                <button
                  onClick={() => setActiveTab("heirs")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "heirs"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Shield className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.heirs')}
                </button>
                <button
                  onClick={() => setActiveTab("socials")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "socials"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Share2 className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.socials')}
                </button>
                <button
                  onClick={() => setActiveTab("social")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "social"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Link className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.social-links')}
                </button>
                <button
                  onClick={() => setActiveTab("timeline")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "timeline"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Clock className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.timeline')}
                </button>
                <button
                  onClick={() => setActiveTab("sport")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "sport"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Dumbbell className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.sport')}
                </button>
                <button
                  onClick={() => setActiveTab("health")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "health"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Heart className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.health')}
                </button>
                <button
                  onClick={() => setActiveTab("work")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "work"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Briefcase className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.work')}
                </button>
                <button
                  onClick={() => setActiveTab("music")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "music"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Music className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Musica
                </button>
                <button
                  onClick={() => setActiveTab("cuckoo")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "cuckoo"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Bird className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Cucù
                </button>
                <button
                  onClick={() => setActiveTab("settings")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "settings"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Calendar className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.release')}
                </button>
                <button
                  onClick={() => setActiveTab("export")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "export"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Settings className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  {t('tab.export')}
                </button>
                <button
                  onClick={() => setActiveTab("profile")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "profile"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <UserPen className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Modifica Profilo
                </button>
              </div>

              {/* Storage Quota Display */}
              <StorageQuotaDisplay />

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
                <RemindersManager onSave={onClose} />
              ) : activeTab === "alarms" ? (
                <AlarmsManager onSave={onClose} />
              ) : activeTab === "routines" ? (
                <RoutinesManager onSave={onClose} />
              ) : activeTab === "heirs" ? (
                <div className="space-y-6">
                  <FamilyTreeVisualization />
                  <HeirsManager onSave={onClose} />
                </div>
              ) : activeTab === "socials" ? (
                <SocialsManager />
              ) : activeTab === "social" ? (
                <SocialLinksManager />
              ) : activeTab === "timeline" ? (
                <SocialTimeline />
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
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">Cognome</label>
                      <Input
                        placeholder="Cognome"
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
              ) : (
                <EncryptedExport />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardModal;
