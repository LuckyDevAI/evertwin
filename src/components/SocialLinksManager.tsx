import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Link, Plus, Trash2, RefreshCw, Instagram, Facebook, 
  Twitter, Youtube, Linkedin, Globe, Loader2, Eye, EyeOff,
  CalendarClock
} from "lucide-react";

interface SocialLink {
  id: string;
  platform: string;
  url: string;
  is_active: boolean;
  last_scan_at: string | null;
  scan_frequency_days: number;
}

interface SocialContent {
  id: string;
  social_link_id: string;
  content_type: string;
  content_text: string | null;
  content_url: string | null;
  media_urls: string[] | null;
  original_date: string | null;
  scraped_at: string;
  is_visible: boolean;
}

// Get platform label for subtitle
const getPlatformLabel = (platform: string): string => {
  const option = platformOptions.find((p) => p.value === platform);
  return option?.label || platform;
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

const platformOptions = [
  { value: "instagram", label: "Instagram", icon: Instagram },
  { value: "facebook", label: "Facebook", icon: Facebook },
  { value: "twitter", label: "X (Twitter)", icon: Twitter },
  { value: "youtube", label: "YouTube", icon: Youtube },
  { value: "linkedin", label: "LinkedIn", icon: Linkedin },
  { value: "other", label: "Altro", icon: Globe },
];

const getPlatformIcon = (platform: string) => {
  const option = platformOptions.find((p) => p.value === platform);
  if (!option) return Globe;
  return option.icon;
};

const SocialLinksManager = () => {
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [contents, setContents] = useState<SocialContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanningId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  
  // Form state
  const [platform, setPlatform] = useState("");
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchLinks();
  }, []);

  useEffect(() => {
    if (selectedLink) {
      fetchContents(selectedLink);
    }
  }, [selectedLink]);

  const fetchLinks = async () => {
    try {
      const { data, error } = await supabase
        .from("social_links")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setLinks((data as SocialLink[]) || []);
    } catch (error) {
      console.error("Error fetching social links:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContents = async (linkId: string) => {
    try {
      const { data, error } = await supabase
        .from("social_content")
        .select("*")
        .eq("social_link_id", linkId)
        .order("original_date", { ascending: true, nullsFirst: false });

      if (error) throw error;
      setContents((data as SocialContent[]) || []);
    } catch (error) {
      console.error("Error fetching contents:", error);
    }
  };

  const addLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!platform || !url.trim()) {
      toast.error("Compila tutti i campi");
      return;
    }

    setAdding(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error } = await supabase.from("social_links").insert({
        user_id: user.id,
        platform,
        url: url.trim(),
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Questo link è già stato aggiunto");
        } else {
          throw error;
        }
        return;
      }

      toast.success("Link aggiunto! Avvia la scansione per importare i contenuti.");
      setPlatform("");
      setUrl("");
      setShowForm(false);
      fetchLinks();
    } catch (error: any) {
      console.error("Error adding link:", error);
      toast.error("Errore durante l'aggiunta");
    } finally {
      setAdding(false);
    }
  };

  const removeLink = async (id: string) => {
    try {
      const { error } = await supabase.from("social_links").delete().eq("id", id);
      if (error) throw error;
      
      toast.success("Link rimosso");
      setLinks(links.filter((l) => l.id !== id));
      if (selectedLink === id) {
        setSelectedLink(null);
        setContents([]);
      }
    } catch (error) {
      console.error("Error removing link:", error);
      toast.error("Errore durante la rimozione");
    }
  };

  const scanLink = async (id: string) => {
    setScanningId(id);
    try {
      const { data, error } = await supabase.functions.invoke("scan-social", {
        body: { social_link_id: id },
      });

      if (error) {
        // FunctionsHttpError: try to read the response body
        let errorBody: any = null;
        try {
          // The error.context is a Response object in newer versions
          if (error.context instanceof Response) {
            errorBody = await error.context.json();
          } else if (typeof error.context?.body === 'string') {
            errorBody = JSON.parse(error.context.body);
          }
        } catch {
          // fallback: data may contain the parsed response
          errorBody = data;
        }

        if (errorBody?.unsupported) {
          toast.error(
            errorBody.error || "Questa piattaforma non è supportata per la scansione automatica.",
            { duration: 6000 }
          );
          return;
        }
        throw error;
      }

      if (data.success) {
        toast.success(data.message);
        fetchLinks();
        if (selectedLink === id) {
          fetchContents(id);
        }
      } else if (data.unsupported) {
        toast.error(data.error, { duration: 6000 });
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      // Final fallback: check if the error message contains "unsupported" info
      if (!err?.message?.includes('non-2xx')) {
        toast.error("Errore durante la scansione");
      } else {
        toast.error("Questa piattaforma non è supportata per la scansione automatica.", { duration: 6000 });
      }
    } finally {
      setScanningId(null);
    }
  };

  const toggleContentVisibility = async (contentId: string, visible: boolean) => {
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

  const updateFrequency = async (linkId: string, days: number) => {
    try {
      const { error } = await supabase
        .from("social_links")
        .update({ scan_frequency_days: days })
        .eq("id", linkId);

      if (error) throw error;
      
      setLinks(links.map((l) => 
        l.id === linkId ? { ...l, scan_frequency_days: days } : l
      ));
      toast.success(`Aggiornamento impostato ogni ${days} giorni`);
    } catch (error) {
      console.error("Error updating frequency:", error);
      toast.error("Errore nell'aggiornamento della frequenza");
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

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Add button */}
      <div className="flex justify-end">
        {!showForm && (
          <Button variant="glow" size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" />
            Aggiungi Social
          </Button>
        )}
      </div>

      {/* Add Form */}
      {showForm && (
        <form
          onSubmit={addLink}
          className="p-4 rounded-xl bg-secondary/50 border border-border space-y-4"
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                Piattaforma *
              </label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="bg-card border-border">
                  <SelectValue placeholder="Seleziona piattaforma" />
                </SelectTrigger>
                <SelectContent>
                  {platformOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="h-4 w-4" />
                        {option.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                URL del Profilo *
              </label>
              <Input
                type="url"
                placeholder="https://instagram.com/tuoprofilo"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="bg-card border-border"
                required
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit" variant="glow" disabled={adding}>
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Aggiungi
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Annulla
            </Button>
          </div>
        </form>
      )}

      {/* Links List */}
      {links.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Link className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nessun social collegato</p>
          <p className="text-sm mt-1">
            Aggiungi i link ai tuoi profili social personali
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {links.map((link) => {
            const Icon = getPlatformIcon(link.platform);
            const isSelected = selectedLink === link.id;
            const isScanning = scanning === link.id;
            
            return (
              <div key={link.id}>
                <div
                  className={`flex items-center justify-between p-4 rounded-xl bg-card border transition-colors cursor-pointer ${
                    isSelected ? "border-primary" : "border-border hover:border-primary/30"
                  }`}
                  onClick={() => setSelectedLink(isSelected ? null : link.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium capitalize">{link.platform}</div>
                      <div className="text-sm text-muted-foreground truncate max-w-[200px] md:max-w-[400px]">
                        {link.url}
                      </div>
                      {link.last_scan_at && (
                        <div className="text-xs text-primary mt-1">
                          Ultima: {new Date(link.last_scan_at).toLocaleDateString("it-IT")}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-full border border-border overflow-hidden text-xs" onClick={(e) => e.stopPropagation()} title="Scansione automatica">
                      <button
                        onClick={() => updateFrequency(link.id, 7)}
                        className={`px-2 py-1 transition-colors ${
                          link.scan_frequency_days === 7
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        7gg
                      </button>
                      <button
                        onClick={() => updateFrequency(link.id, 30)}
                        className={`px-2 py-1 transition-colors ${
                          link.scan_frequency_days === 30 || !link.scan_frequency_days
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        30gg
                      </button>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        scanLink(link.id);
                      }}
                      disabled={isScanning}
                      title="Avvia / aggiorna scansione manualmente"
                    >
                      {isScanning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeLink(link.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Contents for selected link */}
                {isSelected && (
                  <div className="mt-2 ml-4 space-y-2">
                    {contents.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-4">
                        Nessun contenuto. Avvia una scansione per importare.
                      </p>
                    ) : (
                      contents.map((content) => (
                        <div
                          key={content.id}
                          className={`p-3 rounded-lg border ${
                            content.is_visible
                              ? "bg-card border-border"
                              : "bg-muted/50 border-muted opacity-60"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              {/* Subtitle with platform and date */}
                              <div className="text-xs text-muted-foreground mb-2 italic">
                                Da {getPlatformLabel(link.platform)} del {formatPublishDate(content.original_date)}
                              </div>
                              <div className="text-xs text-primary uppercase mb-1">
                                {content.content_type}
                              </div>
                              {content.content_text && (
                                <p className="text-sm line-clamp-3">
                                  {content.content_text}
                                </p>
                              )}
                              {content.media_urls && content.media_urls.length > 0 && (
                                <div className="flex gap-1 mt-2 overflow-x-auto">
                                  {content.media_urls.slice(0, 4).map((url, i) => (
                                    <img
                                      key={i}
                                      src={url}
                                      alt=""
                                      className="h-16 w-16 object-cover rounded"
                                    />
                                  ))}
                                  {content.media_urls.length > 4 && (
                                    <div className="h-16 w-16 bg-muted rounded flex items-center justify-center text-sm">
                                      +{content.media_urls.length - 4}
                                    </div>
                                  )}
                                </div>
                              )}
                              <div className="text-xs text-muted-foreground mt-2">
                                Importato: {new Date(content.scraped_at).toLocaleString("it-IT")}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleContentVisibility(content.id, !content.is_visible)}
                                title={content.is_visible ? "Nascondi" : "Mostra"}
                              >
                                {content.is_visible ? (
                                  <Eye className="h-4 w-4" />
                                ) : (
                                  <EyeOff className="h-4 w-4" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteContent(content.id)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="text-xs text-muted-foreground text-center pt-4 border-t border-border">
        {links.length} {links.length === 1 ? "social collegato" : "social collegati"}
      </div>
    </div>
  );
};

export default SocialLinksManager;
