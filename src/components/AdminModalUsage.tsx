import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Cpu, Loader2, RefreshCw } from 'lucide-react';

interface ModalUsage { requests: number; successes: number; errors: number; characters: number; today_requests: number; today_characters: number }
export default function AdminModalUsage() {
  const query = useQuery({
    queryKey: ['admin-modal-usage'], staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_modal_usage');
      if (error) throw error;
      return data as unknown as ModalUsage;
    },
  });
  const stats = query.data && [
    ['Sintesi nel mese', query.data.requests], ['Riuscite', query.data.successes],
    ['Errori', query.data.errors], ['Caratteri nel mese', query.data.characters],
    ['Sintesi oggi', query.data.today_requests], ['Caratteri oggi', query.data.today_characters],
  ];
  return <Card>
    <CardHeader>
      <CardTitle className="flex items-center justify-between gap-2 text-lg">
        <span className="flex items-center gap-2"><Cpu className="h-5 w-5" /> Uso Modal</span>
        <Button size="sm" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()} aria-label="Aggiorna contatore Modal"><RefreshCw className="h-4 w-4" /></Button>
      </CardTitle>
      <CardDescription>Mese corrente e giorno corrente (UTC). Conteggio delle sintesi inviate dal gemello, compresi i blocchi dei testi lunghi; non delle telefonate.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      {query.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Caricamento contatore Modal" /> : query.isError ? <p role="alert">Contatore non disponibile. Premi aggiorna per riprovare.</p> : <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{stats?.map(([label, value]) => <div key={label} className="rounded-xl border border-border p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="break-words text-2xl font-bold">{Number(value).toLocaleString('it-IT')}</div></div>)}</div>}
      <p className="text-sm text-muted-foreground">Sono contatori dell’app, non la fattura Modal: ore GPU, avvii a freddo, attese e crediti disponibili si verificano su Modal. Il limite Telfy della prova è 20.000 caratteri per account in 24 ore e 300.000 nel mese; non è un tetto di spesa in euro.</p>
    </CardContent>
  </Card>;
}