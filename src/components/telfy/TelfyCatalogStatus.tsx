import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function TelfyCatalogStatus({ userId, en }: { userId: string | null; en: boolean }) {
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const { data: run } = useQuery({
    queryKey: ['telfy-catalog-status', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('telfy_catalog_runs').select('period,status,added,error').order('period', { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  async function resume() {
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error(en ? 'Sign in required' : 'Accesso richiesto');
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/telfy-catalog`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: 'resume' }),
      });
      if (!response.ok) { const result = await response.json(); throw new Error(result.error ?? 'Aggiornamento non riuscito'); }
      if (response.headers.get('Content-Type')?.includes('application/json')) {
        const result = await response.json();
        if (result.skipped) { toast.info(en ? 'No update pending' : 'Nessun aggiornamento da eseguire'); return; }
        throw new Error(en ? 'Unexpected update response' : 'Risposta aggiornamento non valida');
      }
      if (!response.body) throw new Error('Risposta non disponibile');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completed = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let end = buffer.indexOf('\n\n');
        while (end >= 0) {
          const block = buffer.slice(0, end); buffer = buffer.slice(end + 2);
          const line = block.split('\n').find(line => line.startsWith('data: '));
          if (line && block.startsWith('event: error')) { const error = JSON.parse(line.slice(6)); throw new Error(error.error); }
          if (line && block.startsWith('event: complete')) completed = true;
          end = buffer.indexOf('\n\n');
        }
      }
      if (!completed) throw new Error(en ? 'Update interrupted' : 'Aggiornamento interrotto');
      toast.success(en ? 'Catalog updated' : 'Catalogo aggiornato');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Aggiornamento non riuscito'); }
    finally {
      setBusy(false);
      void client.invalidateQueries({ queryKey: ['telfy-catalog-status', userId] });
      void client.invalidateQueries({ queryKey: ['telfy-catalog', userId] });
    }
  }
  if (!run) return null;
  return <div className="space-y-2 border-b border-border pb-3 text-sm">
    <p className="text-muted-foreground">{run.period} · {run.status === 'completed' ? `${run.added} ${en ? 'new jokes' : 'nuove battute'}` : run.status === 'processing' ? (en ? 'Updating' : 'Aggiornamento in corso') : (en ? 'Update stopped' : 'Aggiornamento interrotto')}</p>
    {run.error && <p className="break-words text-destructive">{run.error}</p>}
    {run.status === 'paused' && <Button variant="outline" disabled={busy} onClick={() => void resume()}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}{en ? 'Resume update' : 'Riprendi aggiornamento'}</Button>}
  </div>;
}