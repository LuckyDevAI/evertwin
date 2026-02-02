import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { AlarmClock, Plus, Trash2, Volume2, Vibrate } from 'lucide-react';
import { toast } from 'sonner';

interface Alarm {
  id: string;
  title: string;
  alarm_time: string;
  days_of_week: number[];
  sound_enabled: boolean;
  vibration_enabled: boolean;
  snooze_minutes: number;
  is_active: boolean;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'D', full: 'Domenica' },
  { value: 1, label: 'L', full: 'Lunedì' },
  { value: 2, label: 'M', full: 'Martedì' },
  { value: 3, label: 'M', full: 'Mercoledì' },
  { value: 4, label: 'G', full: 'Giovedì' },
  { value: 5, label: 'V', full: 'Venerdì' },
  { value: 6, label: 'S', full: 'Sabato' },
];

interface AlarmsManagerProps {
  onSave?: () => void;
}

const AlarmsManager = ({ onSave }: AlarmsManagerProps) => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [newAlarm, setNewAlarm] = useState({
    title: '',
    alarm_time: '07:00',
    days_of_week: [1, 2, 3, 4, 5] as number[],
    sound_enabled: true,
    vibration_enabled: true,
    snooze_minutes: 5,
  });

  const { data: alarms, isLoading } = useQuery({
    queryKey: ['alarms'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('alarms')
        .select('*')
        .eq('user_id', user.id)
        .order('alarm_time', { ascending: true });

      if (error) throw error;
      return data as Alarm[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (alarm: typeof newAlarm) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const { error } = await supabase.from('alarms').insert({
        user_id: user.id,
        ...alarm,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      setNewAlarm({
        title: '',
        alarm_time: '07:00',
        days_of_week: [1, 2, 3, 4, 5],
        sound_enabled: true,
        vibration_enabled: true,
        snooze_minutes: 5,
      });
      setShowForm(false);
      toast.success('Sveglia creata!');
      onSave?.();
    },
    onError: (error) => {
      toast.error(`Errore: ${error.message}`);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('alarms')
        .update({ is_active })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('alarms').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      toast.success('Sveglia eliminata');
    },
  });

  const toggleDay = (day: number) => {
    setNewAlarm(prev => ({
      ...prev,
      days_of_week: prev.days_of_week.includes(day)
        ? prev.days_of_week.filter(d => d !== day)
        : [...prev.days_of_week, day].sort(),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlarm.title) {
      toast.error('Inserisci un nome per la sveglia');
      return;
    }
    createMutation.mutate(newAlarm);
  };

  const formatDays = (days: number[]) => {
    if (days.length === 7) return 'Ogni giorno';
    if (days.length === 5 && days.every(d => d >= 1 && d <= 5)) return 'Lun-Ven';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekend';
    return days.map(d => DAYS_OF_WEEK.find(day => day.value === d)?.label).join(', ');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlarmClock className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Sveglie</h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-1" />
          Nuova
        </Button>
      </div>

      {showForm && (
        <Card className="border-primary/20">
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="alarm-title">Nome sveglia</Label>
                <Input
                  id="alarm-title"
                  value={newAlarm.title}
                  onChange={(e) => setNewAlarm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Es: Sveglia mattina"
                />
              </div>

              <div>
                <Label htmlFor="alarm-time">Ora</Label>
                <Input
                  id="alarm-time"
                  type="time"
                  value={newAlarm.alarm_time}
                  onChange={(e) => setNewAlarm(prev => ({ ...prev, alarm_time: e.target.value }))}
                  className="text-2xl font-mono"
                />
              </div>

              <div>
                <Label>Giorni</Label>
                <div className="flex gap-2 mt-2">
                  {DAYS_OF_WEEK.map(day => (
                    <Button
                      key={day.value}
                      type="button"
                      variant={newAlarm.days_of_week.includes(day.value) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleDay(day.value)}
                      className="w-10 h-10 p-0"
                      title={day.full}
                    >
                      {day.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    id="sound"
                    checked={newAlarm.sound_enabled}
                    onCheckedChange={(checked) => setNewAlarm(prev => ({ ...prev, sound_enabled: checked }))}
                  />
                  <Label htmlFor="sound" className="flex items-center gap-1">
                    <Volume2 className="h-4 w-4" /> Suono
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="vibration"
                    checked={newAlarm.vibration_enabled}
                    onCheckedChange={(checked) => setNewAlarm(prev => ({ ...prev, vibration_enabled: checked }))}
                  />
                  <Label htmlFor="vibration" className="flex items-center gap-1">
                    <Vibrate className="h-4 w-4" /> Vibrazione
                  </Label>
                </div>
              </div>

              <div>
                <Label htmlFor="snooze">Snooze (minuti)</Label>
                <Input
                  id="snooze"
                  type="number"
                  min={1}
                  max={30}
                  value={newAlarm.snooze_minutes}
                  onChange={(e) => setNewAlarm(prev => ({ ...prev, snooze_minutes: parseInt(e.target.value) || 5 }))}
                  className="w-24"
                />
              </div>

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
      ) : alarms?.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          <AlarmClock className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nessuna sveglia</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alarms?.map((alarm) => (
            <Card key={alarm.id} className={!alarm.is_active ? 'opacity-50' : ''}>
              <CardContent className="py-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4">
                      <span className="text-3xl font-mono font-bold">
                        {alarm.alarm_time.slice(0, 5)}
                      </span>
                      <div>
                        <h4 className="font-medium">{alarm.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          {formatDays(alarm.days_of_week)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      {alarm.sound_enabled && (
                        <span className="flex items-center gap-1">
                          <Volume2 className="h-3 w-3" /> Suono
                        </span>
                      )}
                      {alarm.vibration_enabled && (
                        <span className="flex items-center gap-1">
                          <Vibrate className="h-3 w-3" /> Vibrazione
                        </span>
                      )}
                      <span>Snooze: {alarm.snooze_minutes} min</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={alarm.is_active}
                      onCheckedChange={(checked) => toggleMutation.mutate({ id: alarm.id, is_active: checked })}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(alarm.id)}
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

export default AlarmsManager;
