import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { UserPlus, Trash2, Users, Mail, Heart, Building, Users2, Star, Loader2, EyeOff, Send } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

interface Heir {
  id: string;
  heir_email: string;
  heir_name: string | null;
  relationship: string | null;
  notes: string | null;
  created_at: string;
  is_hidden: boolean;
}

interface HeirsManagerProps {
  onSave?: () => void;
}

const HeirsManager = ({ onSave }: HeirsManagerProps) => {
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const { t } = useLanguage();
  
  // Form state
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [notes, setNotes] = useState("");
  const [isHidden, setIsHidden] = useState(false);

  // Family relationships appear in tree, others can be hidden
  const familyRelationships = ["erede", "famiglia"];
  
  const relationshipOptions = [
    { value: "erede", label: t('heirs.rel.heir'), icon: Star, isFamily: true },
    { value: "famiglia", label: t('heirs.rel.family'), icon: Heart, isFamily: true },
    { value: "amico", label: t('heirs.rel.friend'), icon: Users, isFamily: false },
    { value: "società", label: t('heirs.rel.company'), icon: Building, isFamily: false },
    { value: "club", label: t('heirs.rel.club'), icon: Users2, isFamily: false },
    { value: "altro", label: t('heirs.rel.other'), icon: UserPlus, isFamily: false },
  ];
  
  // Check if current relationship is family (can't be hidden)
  const selectedRelOption = relationshipOptions.find(o => o.value === relationship);
  const canBeHidden = selectedRelOption ? !selectedRelOption.isFamily : true;

  useEffect(() => {
    fetchHeirs();
  }, []);

  const fetchHeirs = async () => {
    try {
      const { data, error } = await supabase
        .from("heirs")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHeirs(data || []);
    } catch (error) {
      console.error("Error fetching heirs:", error);
    } finally {
      setLoading(false);
    }
  };

  const addHeir = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error(t('heirs.error.email'));
      return;
    }

    setAdding(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error(t('common.notAuthenticated'));

      // Family relationships are never hidden
      const relOption = relationshipOptions.find(o => o.value === relationship);
      const shouldBeHidden = relOption?.isFamily ? false : isHidden;
      
      const { error } = await supabase.from("heirs").insert({
        owner_id: user.id,
        heir_email: email.trim().toLowerCase(),
        heir_name: name.trim() || null,
        relationship: relationship || null,
        notes: notes.trim() || null,
        is_hidden: shouldBeHidden,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error(t('heirs.error.duplicate'));
        } else {
          throw error;
        }
        return;
      }

      toast.success(t('heirs.added'));
      
      // Reset form
      setEmail("");
      setName("");
      setRelationship("");
      setNotes("");
      setIsHidden(false);
      setShowForm(false);
      
      fetchHeirs();
      onSave?.();
    } catch (error: any) {
      console.error("Error adding heir:", error);
      toast.error(t('heirs.error.add'));
    } finally {
      setAdding(false);
    }
  };

  const removeHeir = async (id: string) => {
    try {
      const { error } = await supabase.from("heirs").delete().eq("id", id);
      if (error) throw error;
      
      toast.success(t('heirs.removed'));
      setHeirs(heirs.filter((h) => h.id !== id));
    } catch (error) {
      console.error("Error removing heir:", error);
      toast.error(t('heirs.error.remove'));
    }
  };

  const [sendingOtpId, setSendingOtpId] = useState<string | null>(null);

  const sendHeirOtp = async (heir: Heir) => {
    setSendingOtpId(heir.id);
    try {
      const { data, error } = await supabase.functions.invoke("send-heir-otp", {
        body: {
          heirId: heir.id,
          heirEmail: heir.heir_email,
          heirName: heir.heir_name,
          anniversaryYear: new Date().getFullYear(),
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`OTP inviato a ${heir.heir_email}`);
    } catch (error: any) {
      console.error("Error sending heir OTP:", error);
      toast.error(error.message || "Errore nell'invio dell'OTP");
    } finally {
      setSendingOtpId(null);
    }
  };

  const getRelationshipIcon = (rel: string | null) => {
    const option = relationshipOptions.find((o) => o.value === rel);
    if (!option) return <Users className="h-4 w-4" />;
    const Icon = option.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getRelationshipLabel = (rel: string | null) => {
    const option = relationshipOptions.find((o) => o.value === rel);
    return option?.label || t('heirs.rel.unspecified');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            {t('heirs.title')}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {t('heirs.description')}
          </p>
        </div>
        
        {!showForm && (
          <Button variant="glow" size="sm" onClick={() => setShowForm(true)}>
            <UserPlus className="h-4 w-4" />
            {t('heirs.add')}
          </Button>
        )}
      </div>

      {/* Add Heir Form */}
      {showForm && (
        <form
          onSubmit={addHeir}
          className="p-4 rounded-xl bg-secondary/50 border border-border space-y-4"
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                {t('heirs.field.email')} *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder={t('heirs.field.email.placeholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-card border-border"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                {t('heirs.field.name')}
              </label>
              <Input
                placeholder={t('heirs.field.name.placeholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-card border-border"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground mb-1 block">
              {t('heirs.field.relationship')}
            </label>
            <Select value={relationship} onValueChange={setRelationship}>
              <SelectTrigger className="bg-card border-border">
                <SelectValue placeholder={t('heirs.field.relationship.placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {relationshipOptions.map((option) => (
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
              {t('heirs.field.notes')}
            </label>
            <Textarea
              placeholder={t('heirs.field.notes.placeholder')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-card border-border resize-none"
              rows={2}
            />
          </div>

          {/* Hidden toggle - only for non-family relationships */}
          {canBeHidden && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
              <div className="flex items-center gap-3">
                <EyeOff className="h-4 w-4 text-muted-foreground" />
                <div>
                  <Label htmlFor="is_hidden" className="cursor-pointer">
                    Nascondi dall'albero genealogico
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Non apparirà nella visualizzazione, ma riceverà comunque l'accesso annuale
                  </p>
                </div>
              </div>
              <Switch
                id="is_hidden"
                checked={isHidden}
                onCheckedChange={setIsHidden}
              />
            </div>
          )}

          <div className="flex gap-2">
            <Button type="submit" variant="glow" disabled={adding}>
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {t('common.add')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowForm(false)}
            >
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      )}

      {/* Heirs List */}
      {heirs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>{t('heirs.empty')}</p>
          <p className="text-sm mt-1">
            {t('heirs.empty.hint')}
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {heirs.map((heir) => (
            <div
              key={heir.id}
              className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  {getRelationshipIcon(heir.relationship)}
                </div>
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {heir.heir_name || heir.heir_email}
                    {heir.is_hidden && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded-full">
                        <EyeOff className="h-3 w-3" />
                        Nascosto
                      </span>
                    )}
                  </div>
                  {heir.heir_name && (
                    <div className="text-sm text-muted-foreground">
                      {heir.heir_email}
                    </div>
                  )}
                  <div className="text-xs text-primary mt-1">
                    {getRelationshipLabel(heir.relationship)}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => sendHeirOtp(heir)}
                  disabled={sendingOtpId === heir.id}
                  className="text-muted-foreground hover:text-primary"
                  title="Invia OTP all'erede"
                >
                  {sendingOtpId === heir.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeHeir(heir.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="text-xs text-muted-foreground text-center pt-4 border-t border-border">
        {heirs.length} {heirs.length === 1 ? t('heirs.count.singular') : t('heirs.count.plural')}
      </div>
    </div>
  );
};

export default HeirsManager;
