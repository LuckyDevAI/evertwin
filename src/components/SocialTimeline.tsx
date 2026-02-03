import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Clock, Instagram, Facebook, Twitter, Youtube, Linkedin, 
  Globe, Loader2, Eye, EyeOff, Trash2, Edit2, Save, X, Video 
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface SocialLink {
  id: string;
  platform: string;
  url: string;
}

interface SocialContentWithPlatform {
  id: string;
  social_link_id: string;
  content_type: string;
  content_text: string | null;
  content_url: string | null;
  media_urls: string[] | null;
  original_date: string | null;
  scraped_at: string;
  is_visible: boolean;
  platform?: string;
}

const platformLabels: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  twitter: "X (Twitter)",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  other: "Altro",
};

const platformIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  youtube: Youtube,
  linkedin: Linkedin,
  other: Globe,
};

// Format date according to Italian locale
const formatPublishDate = (dateStr: string | null): string => {
  if (!dateStr) return "data sconosciuta";
  const date = new Date(dateStr);
  return date.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const SocialTimeline = () => {
  const [contents, setContents] = useState<SocialContentWithPlatform[]>([]);
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [showVideos, setShowVideos] = useState(true);

  useEffect(() => {
    fetchAllContent();
  }, []);

  const fetchAllContent = async () => {
    try {
      // First get all social links to map platform names
      const { data: linksData, error: linksError } = await supabase
        .from("social_links")
        .select("id, platform, url");

      if (linksError) throw linksError;
      setLinks((linksData as SocialLink[]) || []);

      // Create a map of link_id to platform
      const platformMap: Record<string, string> = {};
      (linksData || []).forEach((link: SocialLink) => {
        platformMap[link.id] = link.platform;
      });

      // Get ALL social content, ordered by original_date ascending (oldest first)
      const { data: contentsData, error: contentsError } = await supabase
        .from("social_content")
        .select("*")
        .order("original_date", { ascending: true, nullsFirst: false });

      if (contentsError) throw contentsError;

      // Add platform info to each content item
      const contentsWithPlatform = ((contentsData as SocialContentWithPlatform[]) || []).map((content) => ({
        ...content,
        platform: platformMap[content.social_link_id] || "other",
      }));

      setContents(contentsWithPlatform);
    } catch (error) {
      console.error("Error fetching timeline:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleVisibility = async (contentId: string, visible: boolean) => {
    try {
      const { error } = await supabase
        .from("social_content")
        .update({ is_visible: visible })
        .eq("id", contentId);

      if (error) throw error;
      
      setContents(contents.map((c) => 
        c.id === contentId ? { ...c, is_visible: visible } : c
      ));
      toast.success(visible ? "Contenuto visibile" : "Contenuto nascosto");
    } catch (error) {
      console.error("Error toggling visibility:", error);
    }
  };

  const deleteContent = async (contentId: string) => {
    try {
      const { error } = await supabase
        .from("social_content")
        .delete()
        .eq("id", contentId);

      if (error) throw error;
      
      setContents(contents.filter((c) => c.id !== contentId));
      toast.success("Contenuto eliminato");
    } catch (error) {
      console.error("Error deleting content:", error);
    }
  };

  const startEditing = (content: SocialContentWithPlatform) => {
    setEditingId(content.id);
    setEditText(content.content_text || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditText("");
  };

  const saveEdit = async (contentId: string) => {
    try {
      const { error } = await supabase
        .from("social_content")
        .update({ content_text: editText })
        .eq("id", contentId);

      if (error) throw error;
      
      setContents(contents.map((c) => 
        c.id === contentId ? { ...c, content_text: editText } : c
      ));
      setEditingId(null);
      setEditText("");
      toast.success("Contenuto modificato");
    } catch (error) {
      console.error("Error saving edit:", error);
      toast.error("Errore durante il salvataggio");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (contents.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>Nessun contenuto nella cronistoria</p>
        <p className="text-sm mt-1">
          Aggiungi i tuoi social e avvia la scansione per popolare la timeline
        </p>
      </div>
    );
  }

  // Filter contents based on video toggle
  const filteredContents = showVideos 
    ? contents 
    : contents.filter(c => c.content_type.toLowerCase() !== 'video');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Cronistoria Social
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Tutti i tuoi contenuti social in ordine cronologico (dal più vecchio)
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Video toggle */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50 border border-border">
            <Video className="h-4 w-4 text-primary" />
            <Label htmlFor="show-videos" className="text-sm cursor-pointer">
              Mostra video
            </Label>
            <Switch
              id="show-videos"
              checked={showVideos}
              onCheckedChange={setShowVideos}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {filteredContents.length} contenuti
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

        <div className="space-y-4">
          {filteredContents.map((content, index) => {
            const Icon = platformIcons[content.platform || "other"] || Globe;
            const platformLabel = platformLabels[content.platform || "other"] || "Sconosciuto";
            const isEditing = editingId === content.id;

            return (
              <div
                key={content.id}
                className={`relative pl-10 ${
                  !content.is_visible ? "opacity-50" : ""
                }`}
              >
                {/* Timeline dot with platform icon */}
                <div className="absolute left-0 p-2 rounded-full bg-card border border-border">
                  <Icon className="h-4 w-4 text-primary" />
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    content.is_visible
                      ? "bg-card border-border"
                      : "bg-muted/50 border-muted"
                  }`}
                >
                  {/* Subtitle with platform and date */}
                  <div className="text-sm font-medium text-primary mb-2">
                    Da {platformLabel} del {formatPublishDate(content.original_date)}
                  </div>

                  {/* Content type badge */}
                  <div className="inline-block px-2 py-0.5 text-xs uppercase bg-secondary text-secondary-foreground rounded mb-2">
                    {content.content_type}
                  </div>

                  {/* Content text (editable) */}
                  {isEditing ? (
                    <div className="space-y-2">
                      <Textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="min-h-[100px] bg-background"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => saveEdit(content.id)}>
                          <Save className="h-3 w-3 mr-1" />
                          Salva
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEditing}>
                          <X className="h-3 w-3 mr-1" />
                          Annulla
                        </Button>
                      </div>
                    </div>
                  ) : (
                    content.content_text && (
                      <p className="text-sm text-foreground/90 whitespace-pre-wrap">
                        {content.content_text}
                      </p>
                    )
                  )}

                  {/* Media preview */}
                  {content.media_urls && content.media_urls.length > 0 && (
                    <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                      {content.media_urls.slice(0, 6).map((url, i) => (
                        <img
                          key={i}
                          src={url}
                          alt=""
                          className="h-20 w-20 object-cover rounded-lg flex-shrink-0"
                        />
                      ))}
                      {content.media_urls.length > 6 && (
                        <div className="h-20 w-20 bg-muted rounded-lg flex items-center justify-center text-sm flex-shrink-0">
                          +{content.media_urls.length - 6}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-1 mt-3 pt-3 border-t border-border">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing(content)}
                      disabled={isEditing}
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Modifica
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleVisibility(content.id, !content.is_visible)}
                    >
                      {content.is_visible ? (
                        <>
                          <EyeOff className="h-3 w-3 mr-1" />
                          Nascondi
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3 mr-1" />
                          Mostra
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteContent(content.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Elimina
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SocialTimeline;
