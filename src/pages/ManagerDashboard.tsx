import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Loader2, Search, Eye, EyeOff, Shield,
  FileText, BarChart3, HeadphonesIcon, Globe, Users, Image, Video, BookOpen
} from "lucide-react";

interface ContentItem {
  id: string;
  title: string;
  type: "memory" | "video" | "story";
  user_email: string | null;
  created_at: string;
  is_visible?: boolean;
}

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalMemories: 0,
    totalVideos: 0,
    totalStories: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [profilesRes, memoriesRes, videosRes, storiesRes] = await Promise.all([
      supabase.from("profiles").select("user_id", { count: "exact", head: true }),
      supabase.from("memories").select("id, title, created_at, user_id").order("created_at", { ascending: false }).limit(50),
      supabase.from("videos").select("id, title, created_at, user_id").order("created_at", { ascending: false }).limit(50),
      supabase.from("stories").select("id, title, created_at, user_id").order("created_at", { ascending: false }).limit(50),
    ]);

    setStats({
      totalUsers: profilesRes.count || 0,
      totalMemories: memoriesRes.data?.length || 0,
      totalVideos: videosRes.data?.length || 0,
      totalStories: storiesRes.data?.length || 0,
    });

    // Merge all content for moderation
    const allContent: ContentItem[] = [
      ...(memoriesRes.data || []).map((m) => ({
        id: m.id,
        title: m.title,
        type: "memory" as const,
        user_email: m.user_id?.slice(0, 8) || "—",
        created_at: m.created_at,
      })),
      ...(videosRes.data || []).map((v) => ({
        id: v.id,
        title: v.title,
        type: "video" as const,
        user_email: v.user_id?.slice(0, 8) || "—",
        created_at: v.created_at,
      })),
      ...(storiesRes.data || []).map((s) => ({
        id: s.id,
        title: s.title,
        type: "story" as const,
        user_email: s.user_id?.slice(0, 8) || "—",
        created_at: s.created_at,
      })),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    setContents(allContent);
    setLoading(false);
  };

  const filteredContents = contents.filter((c) =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "memory": return <Image className="h-4 w-4" />;
      case "video": return <Video className="h-4 w-4" />;
      case "story": return <BookOpen className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "memory": return <Badge variant="secondary">Memoria</Badge>;
      case "video": return <Badge className="bg-primary/20 text-primary">Video</Badge>;
      case "story": return <Badge variant="outline">Storia</Badge>;
      default: return <Badge>{type}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="font-display text-xl font-bold">Manager Dashboard</h1>
          </div>
          <Badge variant="outline" className="text-primary border-primary">
            <Shield className="h-3 w-3 mr-1" /> Manager
          </Badge>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <Users className="h-6 w-6 text-primary" />
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-xs text-muted-foreground">Utenti</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <Image className="h-6 w-6 text-primary" />
              <div>
                <p className="text-2xl font-bold">{stats.totalMemories}</p>
                <p className="text-xs text-muted-foreground">Memorie</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <Video className="h-6 w-6 text-primary" />
              <div>
                <p className="text-2xl font-bold">{stats.totalVideos}</p>
                <p className="text-xs text-muted-foreground">Video</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <BookOpen className="h-6 w-6 text-primary" />
              <div>
                <p className="text-2xl font-bold">{stats.totalStories}</p>
                <p className="text-xs text-muted-foreground">Storie</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="moderation">
          <TabsList className="flex flex-wrap gap-1">
            <TabsTrigger value="moderation"><FileText className="h-4 w-4 mr-1" /> Moderazione</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="h-4 w-4 mr-1" /> Statistiche</TabsTrigger>
            <TabsTrigger value="support"><HeadphonesIcon className="h-4 w-4 mr-1" /> Supporto</TabsTrigger>
            <TabsTrigger value="content"><Globe className="h-4 w-4 mr-1" /> Contenuti Globali</TabsTrigger>
          </TabsList>

          {/* TAB: Content Moderation */}
          <TabsContent value="moderation" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg">Contenuti Recenti</CardTitle>
                  <div className="relative flex-1 max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Cerca contenuto..."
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
                          <TableHead>Tipo</TableHead>
                          <TableHead>Titolo</TableHead>
                          <TableHead>Utente</TableHead>
                          <TableHead>Data</TableHead>
                          <TableHead>Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredContents.slice(0, 30).map((c) => (
                          <TableRow key={`${c.type}-${c.id}`}>
                            <TableCell>{getTypeBadge(c.type)}</TableCell>
                            <TableCell className="font-medium">{c.title}</TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">{c.user_email}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {new Date(c.created_at).toLocaleDateString("it-IT")}
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: Stats */}
          <TabsContent value="stats">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" /> Statistiche Utenti
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Sezione in costruzione — qui vedrai metriche di utilizzo, storage e attività degli utenti.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: Support */}
          <TabsContent value="support">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <HeadphonesIcon className="h-5 w-5" /> Supporto Utenti
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Sezione in costruzione — qui potrai rispondere a richieste, resettare password e gestire problemi degli utenti.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB: Global Content */}
          <TabsContent value="content">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Globe className="h-5 w-5" /> Contenuti Globali
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Sezione in costruzione — qui potrai modificare testi, funzionalità visibili e annunci.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ManagerDashboard;
