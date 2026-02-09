import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  Users, Shield, Settings, CreditCard, ArrowLeft, Loader2,
  UserPlus, Trash2, Search, Crown, Bell, BookOpen, Camera, Video,
  Mic, Dumbbell, Briefcase, Music, MessageCircle, BarChart3
} from "lucide-react";

interface UserProfile {
  user_id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
}

interface UserRoleRow {
  id: string;
  user_id: string;
  role: "admin" | "manager";
  created_at: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleRow[]>([]);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<"admin" | "manager">("manager");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [profilesRes, rolesRes, statsRes] = await Promise.all([
      supabase.from("profiles").select("user_id, email, display_name, created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("*"),
      supabase.rpc("admin_get_stats"),
    ]);

    if (profilesRes.data) setProfiles(profilesRes.data);
    if (rolesRes.data) setUserRoles(rolesRes.data as UserRoleRow[]);
    if (statsRes.data) setStats(statsRes.data as Record<string, number>);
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

  const getUserRole = (userId: string) => {
    return userRoles.filter((r) => r.user_id === userId);
  };

  const filteredProfiles = profiles.filter((p) =>
    (p.email?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (p.display_name?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  );

  const totalUsers = stats?.total_users ?? profiles.length;
  const totalAdmins = stats?.total_admins ?? userRoles.filter((r) => r.role === "admin").length;
  const totalManagers = stats?.total_managers ?? userRoles.filter((r) => r.role === "manager").length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Crown className="h-6 w-6 text-primary" />
            <h1 className="font-display text-xl font-bold">Admin Dashboard</h1>
          </div>
          <Badge variant="outline" className="text-primary border-primary">
            <Shield className="h-3 w-3 mr-1" /> Admin
          </Badge>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {[
            { icon: Users, label: "Utenti totali", value: totalUsers, color: "text-primary" },
            { icon: Users, label: "Nuovi (7gg)", value: stats?.recent_users ?? 0, color: "text-green-500" },
            { icon: Crown, label: "Admin", value: totalAdmins, color: "text-destructive" },
            { icon: Shield, label: "Manager", value: totalManagers, color: "text-blue-500" },
            { icon: Bell, label: "Promemoria", value: stats?.total_reminders ?? 0, color: "text-yellow-500" },
            { icon: Bell, label: "Promemoria attivi", value: stats?.active_reminders ?? 0, color: "text-yellow-400" },
            { icon: MessageCircle, label: "Chat salvate", value: stats?.total_saved_chats ?? 0, color: "text-cyan-500" },
            { icon: BookOpen, label: "Storie", value: stats?.total_stories ?? 0, color: "text-purple-500" },
            { icon: Camera, label: "Ricordi", value: stats?.total_memories ?? 0, color: "text-pink-500" },
            { icon: Video, label: "Video", value: stats?.total_videos ?? 0, color: "text-red-500" },
            { icon: Mic, label: "Campioni voce", value: stats?.total_voice_samples ?? 0, color: "text-orange-500" },
            { icon: Dumbbell, label: "Attività sport", value: stats?.total_sport_activities ?? 0, color: "text-emerald-500" },
            { icon: Briefcase, label: "Esperienze lavoro", value: stats?.total_work_experiences ?? 0, color: "text-slate-400" },
            { icon: Music, label: "Brani musicali", value: stats?.total_music ?? 0, color: "text-violet-500" },
            { icon: Shield, label: "Eredi", value: stats?.total_heirs ?? 0, color: "text-amber-500" },
            { icon: BarChart3, label: "Routine", value: stats?.total_routines ?? 0, color: "text-teal-500" },
          ].map(({ icon: Icon, label, value, color }) => (
            <Card key={label}>
              <CardContent className="pt-4 pb-3 px-4 flex items-center gap-3">
                <Icon className={`h-6 w-6 ${color} flex-shrink-0`} />
                <div>
                  <p className="text-xl font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="users">
          <TabsList className="flex flex-wrap gap-1">
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-1" /> Utenti e Ruoli</TabsTrigger>
            <TabsTrigger value="subscriptions"><CreditCard className="h-4 w-4 mr-1" /> Abbonamenti</TabsTrigger>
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
              <CardContent className="flex flex-wrap gap-3">
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Seleziona utente" />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => (
                      <SelectItem key={p.user_id} value={p.user_id}>
                        {p.email || p.display_name || p.user_id.slice(0, 8)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as "admin" | "manager")}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="glow" onClick={addRole}>
                  <UserPlus className="h-4 w-4 mr-1" /> Assegna
                </Button>
              </CardContent>
            </Card>

            {/* Users Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg">Elenco Utenti</CardTitle>
                  <div className="relative flex-1 max-w-xs">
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
                          <TableHead>Registrato</TableHead>
                          <TableHead>Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredProfiles.map((p) => {
                          const roles = getUserRole(p.user_id);
                          return (
                            <TableRow key={p.user_id}>
                              <TableCell className="font-mono text-sm">{p.email || "—"}</TableCell>
                              <TableCell>{p.display_name || "—"}</TableCell>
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
                              <TableCell className="text-sm text-muted-foreground">
                                {new Date(p.created_at).toLocaleDateString("it-IT")}
                              </TableCell>
                              <TableCell>
                                <Button variant="ghost" size="sm" onClick={() => {
                                  setSelectedUserId(p.user_id);
                                }}>
                                  Gestisci
                                </Button>
                              </TableCell>
                            </TableRow>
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
          <TabsContent value="subscriptions">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" /> Gestione Abbonamenti
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Sezione in costruzione — qui potrai gestire piani, fatturazione e quote storage degli utenti.</p>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {["FREE", "ARGENTO", "ORO", "PLATINO", "PALLADIO", "PLUTONIO", "URANIO"].map((plan) => (
                    <Card key={plan} className="border-border">
                      <CardContent className="pt-4 text-center">
                        <p className="font-bold text-foreground">{plan}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: Settings */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="h-5 w-5" /> Impostazioni Globali
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Sezione in costruzione — qui potrai configurare limiti, funzionalità attive e parametri globali dell'app.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
