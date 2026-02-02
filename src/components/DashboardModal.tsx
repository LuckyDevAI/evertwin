import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { LogOut, Settings, Shield, X, Calendar, Link, Clock, Camera, Mic, Bell, AlarmClock, RotateCcw, MessageCircle, BookOpen, Video, Share2 } from "lucide-react";
import AuthForm from "./AuthForm";
import HeirsManager from "./HeirsManager";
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

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DashboardModal = ({ isOpen, onClose }: DashboardModalProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"photo" | "video" | "voice" | "chat" | "stories" | "reminders" | "alarms" | "routines" | "heirs" | "socials" | "social" | "timeline" | "settings" | "export">("photo");

  useEffect(() => {
    // Set up auth listener BEFORE checking session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Close button */}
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
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold">
                      {user.email?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium">{user.email}</div>
                    <div className="text-sm text-muted-foreground">
                      Titolare del Gemello Digitale
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Esci
                </Button>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap gap-1 sm:gap-2 border-b border-border pb-2">
                <button
                  onClick={() => setActiveTab("photo")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "photo"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <Camera className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Foto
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
                  Video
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
                  Voce
                </button>
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "chat"
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <MessageCircle className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  Chiacchiera con me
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
                  Storie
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
                  Promemoria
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
                  Sveglie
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
                  Routine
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
                  Eredi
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
                  Socials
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
                  Link Social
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
                  Cronistoria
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
                  Rilascio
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
                  Export
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === "photo" ? (
                <ProfilePhotoUploader />
              ) : activeTab === "video" ? (
                <VideoUploader />
              ) : activeTab === "voice" ? (
                <VoiceSamplesUploader />
              ) : activeTab === "chat" ? (
                <ChatWithSelf />
              ) : activeTab === "stories" ? (
                <StoriesManager />
              ) : activeTab === "reminders" ? (
                <RemindersManager />
              ) : activeTab === "alarms" ? (
                <AlarmsManager />
              ) : activeTab === "routines" ? (
                <RoutinesManager />
              ) : activeTab === "heirs" ? (
                <HeirsManager />
              ) : activeTab === "socials" ? (
                <SocialsManager />
              ) : activeTab === "social" ? (
                <SocialLinksManager />
              ) : activeTab === "timeline" ? (
                <SocialTimeline />
              ) : activeTab === "settings" ? (
                <ProfileSettings />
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
