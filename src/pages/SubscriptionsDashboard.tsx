import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Crown, AlertTriangle, Search, ArrowLeft, Users, Clock, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, differenceInDays, isPast } from "date-fns";
import { it, enUS, es, fr, de } from "date-fns/locale";
import { subscriptionPlanLabel } from "@/lib/subscriptionRules";

const PLANS = [
  { value: "free", label: "PIANO GRATUITO", storage: 1, price: 0 },
  { value: "oro", label: "ORO", storage: 15, price: 20 },
  { value: "platino", label: "PLATINO", storage: 30, price: 30 },
  { value: "palladio", label: "PALLADIO", storage: 70, price: 50 },
  { value: "plutonio", label: "PLUTONIO", storage: 120, price: 70 },
  { value: "uranio", label: "URANIO", storage: 200, price: 100 },
];

type SubRow = {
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
};

const SubscriptionsDashboard = () => {
  const { t, currentLanguage } = useLanguage();
  const navigate = useNavigate();
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "expired" | "expiring">("all");
  const [editRow, setEditRow] = useState<SubRow | null>(null);
  const [editPlan, setEditPlan] = useState("free");
  const [saving, setSaving] = useState(false);

  const dateLocale = { it, en: enUS, es, fr, de }[currentLanguage] || it;

  const fetchSubs = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_get_subscriptions");
    if (error) {
      toast.error(t('admsub.loadError'));
      console.error(error);
    } else {
      setSubs((data as SubRow[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchSubs(); }, []);

  const getExpiryStatus = (row: SubRow) => {
    if (!row.expires_at || !row.is_active) return "none";
    const days = differenceInDays(new Date(row.expires_at), new Date());
    if (days < 0) return "expired";
    if (days <= 7) return "critical";
    if (days <= 30) return "warning";
    return "ok";
  };

  const filtered = subs.filter((row) => {
    const nameMatch = [row.first_name, row.last_name, row.display_name, row.email]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    if (!nameMatch) return false;

    if (filterStatus === "active") return row.is_active === true;
    if (filterStatus === "expired") return row.expires_at ? isPast(new Date(row.expires_at)) : !row.plan;
    if (filterStatus === "expiring") {
      if (!row.expires_at) return false;
      const days = differenceInDays(new Date(row.expires_at), new Date());
      return days >= 0 && days <= 30;
    }
    return true;
  });

  const stats = {
    total: subs.length,
    active: subs.filter(r => r.is_active).length,
    expiring: subs.filter(r => {
      if (!r.expires_at) return false;
      const d = differenceInDays(new Date(r.expires_at), new Date());
      return d >= 0 && d <= 30;
    }).length,
    expired: subs.filter(r => r.expires_at && isPast(new Date(r.expires_at))).length,
    noSub: subs.filter(r => !r.plan).length,
  };

  const handleEdit = (row: SubRow) => {
    setEditRow(row);
    setEditPlan(PLANS.some(p => p.value === row.plan) ? row.plan! : "");
  };

  const handleSave = async () => {
    if (!editRow || !editPlan) return;
    setSaving(true);
    const planInfo = PLANS.find(p => p.value === editPlan) || PLANS[0];

    const { error } = await supabase.rpc("admin_set_subscription", {
      _user_id: editRow.user_id,
      _plan: planInfo.value,
      _storage_limit_gb: planInfo.storage,
      _price_yearly: planInfo.price,
    });

    if (error) {
      toast.error(t('admsub.saveError'));
      console.error(error);
    } else {
      toast.success(t('admsub.saved'));
      setEditRow(null);
      fetchSubs();
    }
    setSaving(false);
  };

  const getUserName = (row: SubRow) => {
    const parts = [row.first_name, row.last_name].filter(Boolean);
    return parts.length > 0 ? parts.join(" ") : row.display_name || row.email || "—";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Crown className="h-6 w-6 text-primary" />
                {t('admsub.title')}
              </h1>
              <p className="text-sm text-muted-foreground">{t('admsub.subtitle')}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={fetchSubs}>
            <RefreshCw className="h-4 w-4 mr-1" /> {t('admsub.refresh')}
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="cursor-pointer hover:ring-1 hover:ring-primary/30" onClick={() => setFilterStatus("all")}>
            <CardContent className="p-4 flex items-center gap-3">
              <Users className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">{t('admsub.statsTotal')}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-1 hover:ring-primary/30" onClick={() => setFilterStatus("active")}>
            <CardContent className="p-4 flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-xs text-muted-foreground">{t('admsub.statsActive')}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-1 hover:ring-primary/30" onClick={() => setFilterStatus("expiring")}>
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-5 w-5 text-yellow-500 shrink-0" />
              <div>
                <p className="text-2xl font-bold">{stats.expiring}</p>
                <p className="text-xs text-muted-foreground">{t('admsub.statsExpiring')}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:ring-1 hover:ring-primary/30" onClick={() => setFilterStatus("expired")}>
            <CardContent className="p-4 flex items-center gap-3">
              <XCircle className="h-5 w-5 text-destructive shrink-0" />
              <div>
                <p className="text-2xl font-bold">{stats.expired}</p>
                <p className="text-xs text-muted-foreground">{t('admsub.statsExpired')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('admsub.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as any)}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admsub.filterAll')}</SelectItem>
              <SelectItem value="active">{t('admsub.filterActive')}</SelectItem>
              <SelectItem value="expiring">{t('admsub.filterExpiring')}</SelectItem>
              <SelectItem value="expired">{t('admsub.filterExpired')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admsub.colUser')}</TableHead>
                  <TableHead>{t('admsub.colPlan')}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t('admsub.colStorage')}</TableHead>
                  <TableHead className="hidden md:table-cell">{t('admsub.colPrice')}</TableHead>
                  <TableHead>{t('admsub.colExpiry')}</TableHead>
                  <TableHead>{t('admsub.colStatus')}</TableHead>
                  <TableHead className="text-right">{t('admsub.colActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      {t('admsub.noResults')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((row) => {
                    const status = getExpiryStatus(row);
                    const daysLeft = row.expires_at
                      ? differenceInDays(new Date(row.expires_at), new Date())
                      : null;

                    return (
                      <TableRow key={row.user_id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{getUserName(row)}</p>
                            <p className="text-xs text-muted-foreground">{row.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {row.plan ? (() => {
                            const isExpired = row.expires_at && new Date(row.expires_at) < new Date();
                            const isFrozen = row.plan === "free" && isExpired;
                            const planLabel = isFrozen ? "FROZEN" : (PLANS.find(p => p.value === row.plan)?.label || subscriptionPlanLabel(row.plan));
                            return (
                              <Badge variant={isFrozen ? "destructive" : "outline"} className="uppercase text-xs">
                                {planLabel}
                              </Badge>
                            );
                          })() : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {row.storage_limit_gb ? `${row.storage_limit_gb} GB` : "—"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {row.price_yearly ? `€${row.price_yearly}` : "—"}
                        </TableCell>
                        <TableCell>
                          {row.expires_at ? (
                            <div>
                              <p className="text-xs">
                                {format(new Date(row.expires_at), "dd MMM yyyy", { locale: dateLocale })}
                              </p>
                              {daysLeft !== null && daysLeft >= 0 && (
                                <p className={`text-[10px] ${status === "critical" ? "text-destructive font-semibold" : status === "warning" ? "text-yellow-600" : "text-muted-foreground"}`}>
                                  {daysLeft} {t('admsub.daysLeft')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {status === "expired" ? (
                            <Badge variant="destructive" className="text-[10px]">
                              {t('admsub.statusExpired')}
                            </Badge>
                          ) : status === "critical" ? (
                            <Badge className="bg-yellow-500/20 text-yellow-700 border-yellow-500/30 text-[10px]">
                              <AlertTriangle className="h-3 w-3 mr-0.5" />
                              {t('admsub.statusCritical')}
                            </Badge>
                          ) : status === "warning" ? (
                            <Badge variant="outline" className="text-yellow-600 border-yellow-400 text-[10px]">
                              {t('admsub.statusWarning')}
                            </Badge>
                          ) : row.is_active ? (
                            <Badge className="bg-green-500/20 text-green-700 border-green-500/30 text-[10px]">
                              {t('admsub.statusActive')}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]">
                              {t('admsub.statusNone')}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => handleEdit(row)}>
                            {t('admsub.edit')}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={!!editRow} onOpenChange={(open) => !open && setEditRow(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('admsub.editTitle')}</DialogTitle>
            </DialogHeader>
            {editRow && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-muted-foreground">{t('admsub.colUser')}</Label>
                  <p className="font-medium">{getUserName(editRow)}</p>
                  <p className="text-xs text-muted-foreground">{editRow.email}</p>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">{t('admsub.currentPlan')}</Label>
                  <p className="font-medium uppercase">{subscriptionPlanLabel(editRow.plan)}</p>
                </div>

                <div className="space-y-2">
                  <Label>{t('admsub.newPlan')}</Label>
                  <Select value={editPlan} onValueChange={setEditPlan}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLANS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label} — {p.storage} GB — €{p.price}/{t('admsub.year')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                  <p>{t('admsub.editNote')}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="ghost" onClick={() => setEditRow(null)}>{t('admsub.cancel')}</Button>
              <Button onClick={handleSave} disabled={saving || !editPlan}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                {t('admsub.save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default SubscriptionsDashboard;
