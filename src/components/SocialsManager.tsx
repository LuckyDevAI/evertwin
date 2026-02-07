import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Share2, 
  Plus, 
  Trash2, 
  Instagram, 
  Facebook, 
  Twitter, 
  Youtube, 
  Linkedin,
  ExternalLink,
  Globe,
  RefreshCw,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SocialAccount {
  id: string;
  platform: string;
  url: string;
  is_active: boolean;
  created_at: string;
  scan_frequency_days: number;
}

const platformIcons: Record<string, React.ReactNode> = {
  instagram: <Instagram className="h-5 w-5 text-pink-500" />,
  facebook: <Facebook className="h-5 w-5 text-blue-600" />,
  twitter: <Twitter className="h-5 w-5 text-sky-500" />,
  youtube: <Youtube className="h-5 w-5 text-red-600" />,
  linkedin: <Linkedin className="h-5 w-5 text-blue-700" />,
  tiktok: <Globe className="h-5 w-5 text-foreground" />,
  other: <Globe className="h-5 w-5 text-muted-foreground" />,
};

const platforms = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "twitter", label: "Twitter/X" },
  { value: "youtube", label: "YouTube" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "tiktok", label: "TikTok" },
  { value: "other", label: "Altro" },
];

const SocialsManager = () => {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [platform, setPlatform] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [scanningId, setScanningId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from("social_links")
        .select("*")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error("Error fetching social accounts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!platform || !url.trim()) {
      toast({
        title: "Errore",
        description: "Seleziona una piattaforma e inserisci l'URL",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Utente non autenticato");

      const { error } = await supabase.from("social_links").insert({
        user_id: userData.user.id,
        platform,
        url: url.trim(),
      });

      if (error) throw error;
      toast({ title: "Account social aggiunto!" });
      resetForm();
      fetchAccounts();
    } catch (error) {
      console.error("Error saving social account:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare l'account",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("social_links")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast({ title: "Account rimosso" });
      fetchAccounts();
    } catch (error) {
      console.error("Error deleting social account:", error);
      toast({
        title: "Errore",
        description: "Impossibile rimuovere l'account",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setPlatform("");
    setUrl("");
  };

  const updateFrequency = async (id: string, days: number) => {
    try {
      const { error } = await supabase
        .from("social_links")
        .update({ scan_frequency_days: days })
        .eq("id", id);
      if (error) throw error;
      setAccounts(accounts.map((a) => a.id === id ? { ...a, scan_frequency_days: days } : a));
      toast({ title: `Aggiornamento ogni ${days} giorni` });
    } catch (error) {
      console.error("Error updating frequency:", error);
      toast({ title: "Errore", description: "Impossibile aggiornare la frequenza", variant: "destructive" });
    }
  };

  const scanAccount = async (id: string) => {
    setScanningId(id);
    try {
      const { data, error } = await supabase.functions.invoke("scan-social", {
        body: { social_link_id: id },
      });
      if (error) throw error;
      if (data.success) {
        toast({ title: data.message });
        fetchAccounts();
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      console.error("Error scanning:", error);
      toast({ title: "Errore", description: `Scansione fallita: ${error.message}`, variant: "destructive" });
    } finally {
      setScanningId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary mb-3">
          <Share2 className="h-6 w-6 text-primary-foreground" />
        </div>
        <h3 className="font-display text-lg font-semibold">I Tuoi Social</h3>
        <p className="text-sm text-muted-foreground">
          Collega i tuoi profili social al gemello digitale
        </p>
      </div>

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Aggiungi Account Social
        </Button>
      ) : (
        <div className="space-y-3 p-4 border border-border rounded-xl bg-secondary/20">
          <div>
            <Label>Piattaforma</Label>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger>
                <SelectValue placeholder="Seleziona piattaforma" />
              </SelectTrigger>
              <SelectContent>
                {platforms.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    <div className="flex items-center gap-2">
                      {platformIcons[p.value]}
                      {p.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="social-url">URL del Profilo</Label>
            <Input
              id="social-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://instagram.com/tuoprofilo"
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={resetForm}
              className="flex-1"
            >
              Annulla
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="flex-1"
            >
              {saving ? "Salvataggio..." : "Salva"}
            </Button>
          </div>
        </div>
      )}

      {/* Accounts List */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {accounts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Share2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Nessun account social collegato.</p>
            <p className="text-sm">Aggiungi i tuoi profili social!</p>
          </div>
        ) : (
          accounts.map((account) => (
            <div
              key={account.id}
              className="p-4 border border-border rounded-xl bg-card hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {platformIcons[account.platform] || platformIcons.other}
                  <div>
                    <h4 className="font-medium capitalize">
                      {account.platform}
                    </h4>
                    <a
                      href={account.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      {account.url.length > 35
                        ? account.url.substring(0, 35) + "..."
                        : account.url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-full border border-border overflow-hidden text-xs" title="Scansione automatica">
                    <button
                      onClick={() => updateFrequency(account.id, 7)}
                      className={`px-2 py-1 transition-colors ${
                        account.scan_frequency_days === 7
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      7gg
                    </button>
                    <button
                      onClick={() => updateFrequency(account.id, 30)}
                      className={`px-2 py-1 transition-colors ${
                        account.scan_frequency_days === 30 || !account.scan_frequency_days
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
                    onClick={() => scanAccount(account.id)}
                    disabled={scanningId === account.id}
                    title="Avvia / aggiorna scansione manualmente"
                  >
                    {scanningId === account.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(account.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SocialsManager;
