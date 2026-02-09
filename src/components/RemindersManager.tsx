import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Bell, Plus, Trash2, Clock, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  remind_at: string;
  recurrence_type: string;
  recurrence_days: number[] | null;
  is_active: boolean;
}

const RECURRENCE_OPTIONS = [
  { value: 'once', label: 'Una volta' },
  { value: 'daily', label: 'Ogni giorno' },
  { value: 'weekly', label: 'Ogni settimana' },
  { value: 'monthly', label: 'Ogni mese' },
  { value: 'yearly', label: 'Ogni anno' },
];

const DAYS_OF_WEEK = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mer' },
  { value: 4, label: 'Gio' },
  { value: 5, label: 'Ven' },
  { value: 6, label: 'Sab' },
];

interface RemindersManagerProps {
  onSave?: () => void;
}

const RemindersManager = ({ onSave }: RemindersManagerProps) => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [newReminder, setNewReminder] = useState({
    title: '',
    description: '',
    remind_at: '',
    recurrence_type: 'once',
    recurrence_days: [] as number[],
  });

  const { data: reminders, isLoading } = useQuery({
    queryKey: ['reminders'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id)
        .order('remind_at', { ascending: true });

      if (error) throw error;
      return data as Reminder[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (reminder: typeof newReminder) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const { error } = await supabase.from('reminders').insert({
        user_id: user.id,
        title: reminder.title,
        description: reminder.description || null,
        remind_at: new Date(reminder.remind_at).toISOString(),
        recurrence_type: reminder.recurrence_type,
        recurrence_days: reminder.recurrence_days.length > 0 ? reminder.recurrence_days : null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setNewReminder({ title: '', description: '', remind_at: '', recurrence_type: 'once', recurrence_days: [] });
      setShowForm(false);
      toast.success('Promemoria creato!');
      onSave?.();
    },
    onError: (error) => {
      toast.error(`Errore: ${error.message}`);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('reminders')
        .update({ is_active })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('reminders').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      toast.success('Promemoria eliminato');
    },
  });

  const toggleDay = (day: number) => {
    setNewReminder(prev => ({
      ...prev,
      recurrence_days: prev.recurrence_days.includes(day)
        ? prev.recurrence_days.filter(d => d !== day)
        : [...prev.recurrence_days, day],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminder.title || !newReminder.remind_at) {
      toast.error('Compila titolo e data/ora');
      return;
    }
    createMutation.mutate(newReminder);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Promemoria</h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-1" />
          Nuovo
        </Button>
      </div>

      {showForm && (
        <Card className="border-primary/20">
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Titolo</Label>
                <Input
                  id="title"
                  value={newReminder.title}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Es: Chiamare il dottore"
                />
              </div>

              <div>
                <Label htmlFor="description">Descrizione (opzionale)</Label>
                <Textarea
                  id="description"
                  value={newReminder.description}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Dettagli aggiuntivi..."
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="remind_at">Data e Ora</Label>
                <Input
                  id="remind_at"
                  type="datetime-local"
                  value={newReminder.remind_at}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, remind_at: e.target.value }))}
                />
              </div>

              <div>
                <Label>Ricorrenza</Label>
                <Select
                  value={newReminder.recurrence_type}
                  onValueChange={(value) => setNewReminder(prev => ({ ...prev, recurrence_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RECURRENCE_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {newReminder.recurrence_type === 'weekly' && (
                <div>
                  <Label>Giorni della settimana</Label>
                  <div className="flex gap-2 mt-2">
                    {DAYS_OF_WEEK.map(day => (
                      <Button
                        key={day.value}
                        type="button"
                        variant={newReminder.recurrence_days.includes(day.value) ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => toggleDay(day.value)}
                        className="w-10 h-10 p-0"
                      >
                        {day.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Salvataggio...' : 'Salva'}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                  Annulla
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-center text-muted-foreground py-8">Caricamento...</div>
      ) : reminders?.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          <Bell className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nessun promemoria</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reminders?.map((reminder) => (
            <Card key={reminder.id} className={!reminder.is_active ? 'opacity-50' : ''}>
              <CardContent className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{reminder.title}</h4>
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                        {RECURRENCE_OPTIONS.find(o => o.value === reminder.recurrence_type)?.label}
                      </span>
                    </div>
                    {reminder.description && (
                      <p className="text-sm text-muted-foreground">{reminder.description}</p>
                    )}
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {(() => {
                          const d = new Date(reminder.remind_at);
                          return format(d, 'dd MMM yyyy', { locale: it });
                        })()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(() => {
                          const d = new Date(reminder.remind_at);
                          return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
                        })()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={reminder.is_active}
                      onCheckedChange={(checked) => toggleMutation.mutate({ id: reminder.id, is_active: checked })}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(reminder.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default RemindersManager;
