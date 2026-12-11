import { Fragment, useState, useEffect } from "react";
import AdminSettings from "@/components/AdminSettings";
import SearchConsoleStatus from "@/components/SearchConsoleStatus";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  Users, Shield, Settings, CreditCard, ArrowLeft, Loader2,
  UserPlus, Trash2, Search, Crown, Bell, BookOpen, Camera, Video,
  Mic, Dumbbell, Briefcase, Music, MessageCircle, BarChart3, Mail,
  Pencil, Save, X, CalendarDays
} from "lucide-react";
import AdminEmailSender from "@/components/AdminEmailSender";
import AdminOneSignalPush from "@/components/AdminOneSignalPush";
import AdminElevenLabsUsage from "@/components/AdminElevenLabsUsage";
import AdminModalUsage from "@/components/AdminModalUsage";
import { subscriptionSourceLabel, subscriptionDateInput, subscriptionDateValue } from "@/lib/subscriptionAdminDates";
import { subscriptionPlanLabel } from "@/lib/subscriptionRules";


interface UserProfile {
  user_id: string;
  email: string | null;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  created_at: string;
}

interface UserRoleRow {
  id: string;
  user_id: string;
  role: "admin" | "manager";
  created_at: string;
}

const PLANS = [
  { value: "frozen", label: "FROZEN", storage: 0, price: 0 },
  { value: "free", label: "PIANO GRATUITO", storage: 1, price: 0 },
  { value: "oro", label: "ORO", storage: 15, price: 20 },
  { value: "platino", label: "PLATINO", storage: 30, price: 30 },
  { value: "palladio", label: "PALLADIO", storage: 70, price: 50 },
  { value: "plutonio", label: "PLUTONIO", storage: 120, price: 70 },
  { value: "uranio", label: "URANIO", storage: 200, price: 100 },
];

interface SubRow {
  subscription_id: string | null;
  user_id: string;
  email: string | null;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  plan: string | null;
  storage_limit_gb: number | null;
  price_yearly: number | null;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean | null;
  source: string | null;
  paid_at: string | null;
  admin_action_at: string | null;
  admin_action_by: string | null;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleRow[]>([]);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [subscriptions, setSubscriptions] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<"admin" | "manager">("manager");
  const [assigningPlan, setAssigningPlan] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("users");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editExpirySub, setEditExpirySub] = useState<SubRow | null>(null);
  const [editExpiryDate, setEditExpiryDate] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [savingExpiry, setSavingExpiry] = useState(false);
  const [editForm, setEditForm] = useState({ first_name: "", last_name: "", display_name: "" });
  const [savingUser, setSavingUser] = useState(false);
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [profilesRes, rolesRes, statsRes, subsRes] = await Promise.all([
      supabase.rpc("admin_get_profiles"),
      supabase.from("user_roles").select("*"),
      supabase.rpc("admin_get_stats"),
      supabase.rpc("admin_get_subscription_details"),
    ]);

    if (profilesRes.data) setProfiles(profilesRes.data as UserProfile[]);
    if (rolesRes.data) setUserRoles(rolesRes.data as UserRoleRow[]);
    if (statsRes.data) setStats(statsRes.data as Record<string, number>);
    if (subsRes.data) setSubscriptions(subsRes.data as unknown as SubRow[]);
    if (subsRes.error) toast.error("Impossibile caricare gli abbonamenti");
    setLoading(false);
  };

  const addRole = async () => {
    if (!selectedUserId) {
      toast.error("Seleziona un utente");
      return;
    }

    const { error } = await supabase.from("user_roles").insert({
      user_id: selectedUserId,
      role: selectedRole,
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("L'utente ha già questo ruolo");
      } else {
        toast.error("Errore nell'assegnazione del ruolo");
      }
      return;
    }

    toast.success(`Ruolo ${selectedRole} assegnato!`);
    fetchData();
  };

  const removeRole = async (roleId: string) => {
    const { error } = await supabase.from("user_roles").delete().eq("id", roleId);
    if (error) {
      toast.error("Errore nella rimozione del ruolo");
      return;
    }
    toast.success("Ruolo rimosso");
    fetchData();
  };

  const assignPlan = async (userId: string, planValue: string) => {
    const plan = PLANS.find(p => p.value === planValue);
    if (!plan) return;
    setAssigningPlan(userId);
    const { error } = await supabase.rpc("admin_set_subscription", {
      _user_id: userId,
      _plan: plan.value,
      _storage_limit_gb: plan.storage,
      _price_yearly: plan.price,
    });
    if (error) {
      toast.error("Errore nell'assegnazione del piano");
    } else {
      toast.success(`Piano ${plan.label} assegnato!`);
      fetchData();
    }
    setAssigningPlan(null);
  };

  const handleEditExpiry = (sub: SubRow) => {
    setEditExpirySub(sub);
    setEditExpiryDate(subscriptionDateInput(sub.expires_at));
    setEditStartDate(subscriptionDateInput(sub.starts_at));
  };

  const saveExpiry = async () => {
    if (!editExpirySub?.subscription_id || !editExpiryDate || !editStartDate) return;
    try {
      const startsAt = subscriptionDateValue(editStartDate, editExpirySub.starts_at);
      const expiresAt = subscriptionDateValue(editExpiryDate, editExpirySub.expires_at);
      if (editExpirySub.plan !== "frozen" && Date.parse(expiresAt) < Date.parse(startsAt)) {
        toast.error("La scadenza non può precedere l’inizio");
        return;
      }
      setSavingExpiry(true);
      const { error } = await supabase.rpc("admin_update_subscription_dates", {
        _subscription_id: editExpirySub.subscription_id, _starts_at: startsAt, _expires_at: expiresAt,
      });
      if (error) throw error;
      toast.success("Date aggiornate — Azione Admin registrata!");
      setEditExpirySub(null);
      await fetchData();
    } catch {
      toast.error("Impossibile salvare le date dell’abbonamento");
    } finally {
      setSavingExpiry(false);
    }
  };

  const getUserRole = (userId: string) => {
    return userRoles.filter((r) => r.user_id === userId);
  };

  const startEditing = (p: UserProfile) => {
    setEditingUserId(p.user_id);
    setEditForm({
      first_name: p.first_name || "",
      last_name: p.last_name || "",
      display_name: p.display_name || "",
    });
  };

  const cancelEditing = () => {
    setEditingUserId(null);
    setEditForm({ first_name: "", last_name: "", display_name: "" });
  };

  const saveUser = async () => {
    if (!editingUserId) return;
    setSavingUser(true);
    const { error } = await supabase.from("profiles").update({
      first_name: editForm.first_name || null,
      last_name: editForm.last_name || null,
      display_name: editForm.display_name || null,
    }).eq("user_id", editingUserId);
    if (error) {
      toast.error("Errore nel salvataggio");
    } else {
      toast.success("Profilo aggiornato!");
      cancelEditing();
      fetchData();
    }
    setSavingUser(false);
  };

  const deleteUser = async (userId: string, email: string | null) => {
    if (!confirm(`Sei sicuro di voler eliminare COMPLETAMENTE l'account ${email || userId}?\n\nQuesta operazione è IRREVERSIBILE e cancellerà:\n- Account di autenticazione\n- Profilo\n- Tutti i dati associati`)) return;
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Sessione scaduta");
      return;
    }

    const res = await supabase.functions.invoke("admin-delete-user", {
      body: { user_id: userId },
    });

    if (res.error || res.data?.error) {
      toast.error(res.data?.error || "Errore nell'eliminazione dell'account");
    } else {
      toast.success("Account eliminato completamente");
      fetchData();
    }
  };

  const filteredProfiles = profiles.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (p.email?.toLowerCase() || "").includes(term) ||
      (p.display_name?.toLowerCase() || "").includes(term) ||
      (p.first_name?.toLowerCase() || "").includes(term) ||
      (p.last_name?.toLowerCase() || "").includes(term);
  });

  const totalUsers = stats?.total_users ?? profiles.length;
  const totalAdmins = stats?.total_admins ?? userRoles.filter((r) => r.role === "admin").length;
  const totalManagers = stats?.total_managers ?? userRoles.filter((r) => r.role === "manager").length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
            <Crown className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            <h1 className="font-display text-lg sm:text-xl font-bold">Admin Dashboard</h1>
          </div>
          <Badge variant="outline" className="text-primary border-primary text-xs">
            <Shield className="h-3 w-3 mr-1" /> Admin
          </Badge>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {/* Stats - horizontal scroll on mobile */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
            {[
              { icon: Users, label: "Utenti totali", value: totalUsers, color: "text-primary", tab: "users" },
              { icon: Users, label: "Nuovi (7gg)", value: stats?.recent_users ?? 0, color: "text-green-500", tab: "users" },
              { icon: Crown, label: "Admin", value: totalAdmins, color: "text-destructive", tab: "users" },
              { icon: Shield, label: "Manager", value: totalManagers, color: "text-blue-500", tab: "users" },
            ].map(({ icon: Icon, label, value, color, tab }) => (
              <Card
                key={label}
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => setActiveTab(tab)}
              >
                <CardContent className="pt-3 pb-2 px-3 flex items-center gap-2 sm:gap-3">
                  <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${color} flex-shrink-0`} />
                  <div className="min-w-0">
                    <p className="text-lg sm:text-xl font-bold leading-tight">{value}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>

        {/* Collapsible Feature Stats */}
        <Collapsible className="mb-6 sm:mb-8">
          <Card>
            <CollapsibleTrigger className="w-full text-left">
              <CardHeader className="py-3 px-4 flex flex-row items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" /> Funzioni
                </CardTitle>
                <span className="text-xs text-muted-foreground">▾ espandi</span>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 pb-3 px-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { icon: Bell, label: "Promemoria", value: stats?.total_reminders ?? 0, color: "text-yellow-500" },
                    { icon: Bell, label: "Promemoria attivi", value: stats?.active_reminders ?? 0, color: "text-yellow-400" },
                    { icon: MessageCircle, label: "Chat salvate", value: stats?.total_saved_chats ?? 0, color: "text-cyan-500" },
                    { icon: BookOpen, label: "Storie", value: stats?.total_stories ?? 0, color: "text-sky-500" },
                    { icon: Camera, label: "Ricordi", value: stats?.total_memories ?? 0, color: "text-pink-500" },
                    { icon: Video, label: "Video", value: stats?.total_videos ?? 0, color: "text-red-500" },
                    { icon: Mic, label: "Campioni voce", value: stats?.total_voice_samples ?? 0, color: "text-orange-500" },
                    { icon: Dumbbell, label: "Attività sport", value: stats?.total_sport_activities ?? 0, color: "text-emerald-500" },
                    { icon: Briefcase, label: "Esperienze lavoro", value: stats?.total_work_experiences ?? 0, color: "text-slate-400" },
                    { icon: Music, label: "Brani musicali", value: stats?.total_music ?? 0, color: "text-cyan-500" },
                    { icon: Shield, label: "Eredi", value: stats?.total_heirs ?? 0, color: "text-amber-500" },
                    { icon: BarChart3, label: "Routine", value: stats?.total_routines ?? 0, color: "text-teal-500" },
                  ].map(({ icon: Icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-2 p-2 rounded-md border border-border">
                      <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight">{value}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{label}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        <div className="mb-4 flex justify-end">
          <a
            href="/admin/banners"
            className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-md border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
          >
            <Camera className="h-4 w-4" /> Banner Promozionali
          </a>
        </div>


        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap gap-1 relative z-10 w-full sm:w-auto">
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-1" /> Utenti e Ruoli</TabsTrigger>
            <TabsTrigger value="subscriptions"><CreditCard className="h-4 w-4 mr-1" /> Abbonamenti</TabsTrigger>
            <TabsTrigger value="push"><Bell className="h-4 w-4 mr-1" /> OneSignal Push</TabsTrigger>
            <TabsTrigger value="email"><Mail className="h-4 w-4 mr-1" /> Email</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="h-4 w-4 mr-1" /> Statistiche</TabsTrigger>
            <TabsTrigger value="settings"><Settings className="h-4 w-4 mr-1" /> Impostazioni</TabsTrigger>
          </TabsList>

          {/* TAB: Users & Roles */}
          <TabsContent value="users" className="space-y-6">
            {/* Add Role */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <UserPlus className="h-5 w-5" /> Assegna Ruolo
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger className="w-full sm:w-64">
                    <SelectValue placeholder="Seleziona utente" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    {profiles.map((p) => (
                      <SelectItem key={p.user_id} value={p.user_id}>
                        {p.email || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.user_id.slice(0, 8)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex gap-3">
                  <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as "admin" | "manager")}>
                    <SelectTrigger className="w-32 sm:w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="glow" onClick={addRole} className="flex-shrink-0">
                    <UserPlus className="h-4 w-4 mr-1" /> Assegna
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Users Table */}
            <Card>
              <CardHeader className="px-3 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <CardTitle className="text-lg">Elenco Utenti</CardTitle>
                  <div className="relative flex-1 max-w-full sm:max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Cerca utente..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Email</TableHead>
                          <TableHead>Nome</TableHead>
                          
                          <TableHead>Ruoli</TableHead>
                          <TableHead>Piano</TableHead>
                          <TableHead>Registrato</TableHead>
                          <TableHead>Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredProfiles.map((p) => {
                          const roles = getUserRole(p.user_id);
                          const isEditing = editingUserId === p.user_id;
                          return (
                            <Fragment key={p.user_id}>
                              <TableRow key={p.user_id}>
                                <TableCell className="font-mono text-sm">{p.email || "—"}</TableCell>
                                <TableCell>
                                  {[p.first_name, p.last_name].filter(Boolean).join(" ") || p.display_name || "—"}
                                </TableCell>
                                
                                <TableCell>
                                  <div className="flex gap-1 flex-wrap">
                                    {roles.length === 0 && <Badge variant="secondary">Utente</Badge>}
                                    {roles.map((r) => (
                                      <Badge
                                        key={r.id}
                                        variant={r.role === "admin" ? "destructive" : "default"}
                                        className="cursor-pointer"
                                        onClick={() => removeRole(r.id)}
                                        title="Clicca per rimuovere"
                                      >
                                        {r.role} <Trash2 className="h-3 w-3 ml-1" />
                                      </Badge>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {(() => {
                                    const sub = subscriptions.find(s => s.user_id === p.user_id);
                                    if (!sub?.plan) return <span className="text-xs text-muted-foreground">—</span>;
                                    const isExpired = sub.expires_at && new Date(sub.expires_at) < new Date();
                                    const isFrozen = sub.plan === "free" && isExpired;
                                    const planLabel = isFrozen ? "FROZEN" : (PLANS.find(pl => pl.value === sub.plan)?.label || subscriptionPlanLabel(sub.plan).toUpperCase());
                                    return (
                                      <div>
                                        <Badge variant={isFrozen ? "destructive" : "outline"} className="uppercase text-[10px]">{planLabel}</Badge>
                                        {sub.expires_at && (
                                          <div className="flex items-center gap-1 mt-0.5">
                                            <p className={`text-[10px] ${isFrozen ? "text-destructive" : "text-muted-foreground"}`}>
                                              {new Date(sub.expires_at).toLocaleDateString("it-IT")}
                                            </p>
                                            <button
                                              onClick={() => handleEditExpiry(sub)}
                                              className="text-muted-foreground hover:text-primary transition-colors"
                                              title="Modifica scadenza"
                                            >
                                              <Pencil className="h-3 w-3" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {new Date(p.created_at).toLocaleDateString("it-IT")}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="sm" onClick={() => isEditing ? cancelEditing() : startEditing(p)} className="gap-1">
                                      {isEditing ? <><X className="h-3 w-3" /> Chiudi</> : <><Pencil className="h-3 w-3" /> Modifica</>}
                                    </Button>
                                    <button
                                      onClick={() => deleteUser(p.user_id, p.email)}
                                      className="text-[11px] text-destructive/70 hover:text-destructive underline underline-offset-2 transition-colors"
                                    >
                                      Cancella account
                                    </button>
                                  </div>
                                </TableCell>
                              </TableRow>
                              {isEditing && (
                                <TableRow>
                                  <TableCell colSpan={7} className="bg-muted/50 border-t-0">
                                    <div className="p-3 space-y-3">
                                      <p className="text-sm font-semibold text-muted-foreground mb-2">Modifica profilo: {p.email}</p>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <div>
                                          <label className="text-xs font-medium text-muted-foreground mb-1 block">Nome</label>
                                          <Input
                                            placeholder="Nome"
                                            value={editForm.first_name}
                                            onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))}
                                          />
                                        </div>
                                        <div>
                                          <label className="text-xs font-medium text-muted-foreground mb-1 block">Cognome</label>
                                          <Input
                                            placeholder="Cognome"
                                            value={editForm.last_name}
                                            onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))}
                                          />
                                        </div>
                                        <div>
                                          <label className="text-xs font-medium text-muted-foreground mb-1 block">Display Name</label>
                                          <Input
                                            placeholder="Display Name"
                                            value={editForm.display_name}
                                            onChange={(e) => setEditForm(f => ({ ...f, display_name: e.target.value }))}
                                          />
                                        </div>
                                      </div>
                                      <div className="flex gap-2 pt-1">
                                        <Button variant="default" size="sm" onClick={saveUser} disabled={savingUser} className="gap-1">
                                          {savingUser ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                                          Salva modifiche
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={cancelEditing} className="gap-1">
                                          <X className="h-3 w-3" /> Annulla
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => deleteUser(p.user_id, p.email)} className="gap-1 text-destructive hover:text-destructive ml-auto">
                                          <Trash2 className="h-3 w-3" /> Cancella utente
                                        </Button>
                                      </div>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: Subscriptions */}
          <TabsContent value="subscriptions" className="space-y-6">
            {/* Plan Overview */}
            <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
              <div className="grid grid-cols-4 gap-2 min-w-[500px] sm:min-w-0 sm:grid-cols-4 lg:grid-cols-7">
              {PLANS.map((plan) => {
                const count = subscriptions.filter(s => s.plan === plan.value).length;
                return (
                  <Card key={plan.value} className="border-border">
                    <CardContent className="pt-3 pb-2 px-3 text-center">
                      <p className="font-bold text-foreground text-sm">{plan.label}</p>
                      <p className="text-xs text-muted-foreground">{plan.storage} GB — €{plan.price}/anno</p>
                      <p className="text-lg font-bold text-primary mt-1">{count}</p>
                    </CardContent>
                  </Card>
                );
              })}
              </div>
            </div>

            {/* Users + Plan Assignment */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" /> Assegna Piano agli Utenti
                </CardTitle>
                <CardDescription>L’inizio non certifica un pagamento. I dati storici non documentati restano non registrati.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Utente</TableHead>
                        <TableHead>Piano attuale</TableHead>
                        <TableHead>Storage</TableHead>
                        <TableHead>Inizio attivazione</TableHead>
                        <TableHead>Data pagamento</TableHead>
                        <TableHead>Origine / Azione Admin</TableHead>
                        <TableHead>Scadenza</TableHead>
                        <TableHead>Assegna piano</TableHead>
                        <TableHead className="text-right">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subscriptions.map((sub) => (
                        <TableRow key={sub.user_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{sub.first_name || sub.display_name || sub.email || "—"} {sub.last_name || ""}</p>
                              <p className="text-xs text-muted-foreground">{sub.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {(() => {
                              const planName = subscriptionPlanLabel(sub.plan).toUpperCase();
                              const isExpired = sub.expires_at && new Date(sub.expires_at) < new Date();
                              const isFrozen = sub.plan === "frozen";
                              return (
                                <div className="flex flex-col items-start gap-1">
                                  <Badge variant={isFrozen || isExpired ? "destructive" : sub.plan ? "default" : "secondary"}>
                                    {planName}
                                  </Badge>
                                  {isExpired && (
                                    <span className="text-[10px] text-destructive font-medium">Scaduto</span>
                                  )}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell className="text-sm">
                            {sub.storage_limit_gb ?? 1} GB
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {sub.starts_at ? new Date(sub.starts_at).toLocaleDateString("it-IT") : "—"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {sub.paid_at ? new Date(sub.paid_at).toLocaleDateString("it-IT") : "Non documentata"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="whitespace-nowrap">{subscriptionSourceLabel(sub.source)}</Badge>
                            {sub.admin_action_at && <p className="text-xs text-muted-foreground mt-1">
                              Ultima azione: {new Date(sub.admin_action_at).toLocaleString("it-IT")}
                            </p>}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {sub.expires_at ? new Date(sub.expires_at).toLocaleDateString("it-IT") : "—"}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={PLANS.some(p => p.value === sub.plan) ? sub.plan : undefined}
                              onValueChange={(value) => assignPlan(sub.user_id, value)}
                              disabled={assigningPlan === sub.user_id}
                            >
                              <SelectTrigger className="w-36 h-8 text-xs">
                                <SelectValue placeholder="Scegli piano" />
                              </SelectTrigger>
                              <SelectContent className="bg-popover z-50">
                                {PLANS.map((p) => (
                                  <SelectItem key={p.value} value={p.value}>
                                    {p.label} ({p.storage}GB)
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" className="text-xs gap-1" disabled={!sub.subscription_id} onClick={() => handleEditExpiry(sub)}>
                              <CalendarDays className="h-3 w-3" /> Modifica
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

          </TabsContent>

          <TabsContent value="push">
            <AdminOneSignalPush />
          </TabsContent>

          <TabsContent value="email">
            <AdminEmailSender userEmails={profiles.map(p => p.email).filter(Boolean) as string[]} />
          </TabsContent>

          <TabsContent value="stats" className="space-y-6">
            <AdminModalUsage />
            <AdminElevenLabsUsage />
            {/* Distribuzione Piani */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" /> Distribuzione Piani
                </CardTitle>
                <CardDescription>Numero utenti per ciascun piano attivo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {PLANS.map((plan) => {
                    const count = subscriptions.filter(s => s.plan === plan.value).length;
                    const pct = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0;
                    return (
                      <div key={plan.value} className="flex items-center gap-3">
                        <span className="text-xs font-bold w-28 text-right truncate">{plan.label}</span>
                        <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          >
                            {pct > 8 && <span className="text-[10px] font-bold text-primary-foreground">{count}</span>}
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground w-12 text-right">{pct}%</span>
                      </div>
                    );
                  })}
                  {(() => {
                    const frozenCount = subscriptions.filter(s => s.plan === "free" && s.expires_at && new Date(s.expires_at) < new Date()).length;
                    const noPlanCount = subscriptions.filter(s => !s.plan).length;
                    return (
                      <>
                        {frozenCount > 0 && (
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold w-28 text-right text-destructive">FROZEN</span>
                            <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-destructive rounded-full" style={{ width: `${Math.max(Math.round((frozenCount / totalUsers) * 100), 2)}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground w-12 text-right">{frozenCount}</span>
                          </div>
                        )}
                        {noPlanCount > 0 && (
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold w-28 text-right text-muted-foreground">NESSUNO</span>
                            <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-muted-foreground/30 rounded-full" style={{ width: `${Math.max(Math.round((noPlanCount / totalUsers) * 100), 2)}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground w-12 text-right">{noPlanCount}</span>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* Riepilogo Contenuti */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" /> Riepilogo Contenuti
                </CardTitle>
                <CardDescription>Totale elementi creati dagli utenti</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[
                    { icon: Bell, label: "Promemoria", value: stats?.total_reminders ?? 0, active: stats?.active_reminders ?? 0, color: "text-yellow-500" },
                    { icon: MessageCircle, label: "Chat salvate", value: stats?.total_saved_chats ?? 0, color: "text-cyan-500" },
                    { icon: BookOpen, label: "Storie", value: stats?.total_stories ?? 0, color: "text-sky-500" },
                    { icon: Camera, label: "Ricordi (foto)", value: stats?.total_memories ?? 0, color: "text-pink-500" },
                    { icon: Video, label: "Video", value: stats?.total_videos ?? 0, color: "text-red-500" },
                    { icon: Mic, label: "Campioni voce", value: stats?.total_voice_samples ?? 0, color: "text-orange-500" },
                    { icon: Dumbbell, label: "Attività sport", value: stats?.total_sport_activities ?? 0, color: "text-emerald-500" },
                    { icon: Briefcase, label: "Esperienze lavoro", value: stats?.total_work_experiences ?? 0, color: "text-slate-400" },
                    { icon: Music, label: "Brani musicali", value: stats?.total_music ?? 0, color: "text-cyan-500" },
                    { icon: Shield, label: "Eredi registrati", value: stats?.total_heirs ?? 0, color: "text-amber-500" },
                    { icon: BarChart3, label: "Routine", value: stats?.total_routines ?? 0, color: "text-teal-500" },
                    { icon: Users, label: "Link social", value: stats?.total_social_links ?? 0, color: "text-blue-500" },
                  ].map(({ icon: Icon, label, value, active, color }) => (
                    <Card key={label} className="border-border">
                      <CardContent className="pt-3 pb-2 px-3">
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
                          <span className="text-[11px] text-muted-foreground truncate">{label}</span>
                        </div>
                        <p className="text-2xl font-bold">{value}</p>
                        {active !== undefined && (
                          <p className="text-[10px] text-muted-foreground">{active} attivi</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Metriche Utenti */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <Users className="h-8 w-8 text-primary mx-auto mb-2" />
                  <p className="text-3xl font-bold">{totalUsers}</p>
                  <p className="text-xs text-muted-foreground">Utenti totali</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <UserPlus className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <p className="text-3xl font-bold">{stats?.recent_users ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Nuovi ultimi 7 giorni</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <BarChart3 className="h-8 w-8 text-accent mx-auto mb-2" />
                  <p className="text-3xl font-bold">
                    {totalUsers > 0 ? ((subscriptions.filter(s => s.plan && s.plan !== "free").length / totalUsers) * 100).toFixed(0) : 0}%
                  </p>
                  <p className="text-xs text-muted-foreground">Conversione a pagamento</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <SearchConsoleStatus />
            <AdminSettings />
          </TabsContent>
        </Tabs>

        {/* Edit Expiry Dialog */}
        <Dialog open={!!editExpirySub} onOpenChange={(open) => !open && setEditExpirySub(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" /> Modifica Date Abbonamento
              </DialogTitle>
            </DialogHeader>
            {editExpirySub && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Utente</Label>
                  <p className="font-medium">{editExpirySub.first_name || editExpirySub.display_name || "—"} {editExpirySub.last_name || ""}</p>
                  <p className="text-xs text-muted-foreground">{editExpirySub.email}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Piano attuale</Label>
                  <p className="font-medium uppercase">{subscriptionPlanLabel(editExpirySub.plan)}</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subscription-start">Inizio attivazione</Label>
                  <Input id="subscription-start" type="date" value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subscription-expiry">Nuova data di scadenza</Label>
                  <Input
                    id="subscription-expiry"
                    type="date"
                    value={editExpiryDate}
                    onChange={(e) => setEditExpiryDate(e.target.value)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Date in UTC. Il salvataggio registra un’Azione Admin, non un pagamento. La data di pagamento documentata non viene modificata.</p>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setEditExpirySub(null)}>Annulla</Button>
              <Button onClick={saveExpiry} disabled={savingExpiry || !editExpiryDate || !editStartDate}>
                {savingExpiry && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                Salva
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminDashboard;
