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
import { RotateCcw, Plus, Trash2, Clock, Sun, Moon, Briefcase, Sparkles, GripVertical } from 'lucide-react';
import { toast } from 'sonner';

interface RoutineStep {
  id: string;
  title: string;
  duration_minutes: number;
}

interface Routine {
  id: string;
  title: string;
  description: string | null;
  routine_type: string;
  trigger_time: string | null;
  steps: RoutineStep[];
  days_of_week: number[];
  is_active: boolean;
}

const ROUTINE_TYPES = [
  { value: 'morning', label: 'Mattina', icon: Sun },
  { value: 'evening', label: 'Sera', icon: Moon },
  { value: 'work', label: 'Lavoro', icon: Briefcase },
  { value: 'custom', label: 'Personalizzata', icon: Sparkles },
];

const DAYS_OF_WEEK = [
  { value: 0, label: 'D' },
  { value: 1, label: 'L' },
  { value: 2, label: 'M' },
  { value: 3, label: 'M' },
  { value: 4, label: 'G' },
  { value: 5, label: 'V' },
  { value: 6, label: 'S' },
];

interface RoutinesManagerProps {
  onSave?: () => void;
}

const RoutinesManager = ({ onSave }: RoutinesManagerProps) => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [newRoutine, setNewRoutine] = useState({
    title: '',
    description: '',
    routine_type: 'morning',
    trigger_time: '07:00',
    steps: [] as RoutineStep[],
    days_of_week: [1, 2, 3, 4, 5, 6, 0] as number[],
  });
  const [newStep, setNewStep] = useState({ title: '', duration_minutes: 5 });

  const { data: routines, isLoading } = useQuery({
    queryKey: ['routines'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('routines')
        .select('*')
        .eq('user_id', user.id)
        .order('trigger_time', { ascending: true });

      if (error) throw error;
      return (data as unknown as Routine[]).map(r => ({
        ...r,
        steps: Array.isArray(r.steps) ? r.steps : []
      }));
    },
  });

  const createMutation = useMutation({
    mutationFn: async (routine: typeof newRoutine) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const { error } = await supabase.from('routines').insert([{
        user_id: user.id,
        title: routine.title,
        description: routine.description || null,
        routine_type: routine.routine_type,
        trigger_time: routine.trigger_time,
        steps: routine.steps as unknown as any,
        days_of_week: routine.days_of_week,
      }]);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routines'] });
      setNewRoutine({
        title: '',
        description: '',
        routine_type: 'morning',
        trigger_time: '07:00',
        steps: [],
        days_of_week: [1, 2, 3, 4, 5, 6, 0],
      });
      setShowForm(false);
      toast.success('Routine creata!');
      onSave?.();
    },
    onError: (error) => {
      toast.error(`Errore: ${error.message}`);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('routines')
        .update({ is_active })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routines'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('routines').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routines'] });
      toast.success('Routine eliminata');
    },
  });

  const addStep = () => {
    if (!newStep.title) return;
    setNewRoutine(prev => ({
      ...prev,
      steps: [...prev.steps, { ...newStep, id: crypto.randomUUID() }],
    }));
    setNewStep({ title: '', duration_minutes: 5 });
  };

  const removeStep = (id: string) => {
    setNewRoutine(prev => ({
      ...prev,
      steps: prev.steps.filter(s => s.id !== id),
    }));
  };

  const toggleDay = (day: number) => {
    setNewRoutine(prev => ({
      ...prev,
      days_of_week: prev.days_of_week.includes(day)
        ? prev.days_of_week.filter(d => d !== day)
        : [...prev.days_of_week, day].sort(),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutine.title) {
      toast.error('Inserisci un titolo');
      return;
    }
    createMutation.mutate(newRoutine);
  };

  const getTotalDuration = (steps: RoutineStep[]) => {
    return steps.reduce((acc, step) => acc + step.duration_minutes, 0);
  };

  const getTypeIcon = (type: string) => {
    const routineType = ROUTINE_TYPES.find(t => t.value === type);
    const Icon = routineType?.icon || Sparkles;
    return <Icon className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RotateCcw className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Routine</h3>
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="routine-title">Nome routine</Label>
                  <Input
                    id="routine-title"
                    value={newRoutine.title}
                    onChange={(e) => setNewRoutine(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Es: Routine mattutina"
                  />
                </div>
                <div>
                  <Label>Tipo</Label>
                  <Select
                    value={newRoutine.routine_type}
                    onValueChange={(value) => setNewRoutine(prev => ({ ...prev, routine_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROUTINE_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <span className="flex items-center gap-2">
                            <type.icon className="h-4 w-4" />
                            {type.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="routine-desc">Descrizione (opzionale)</Label>
                <Textarea
                  id="routine-desc"
                  value={newRoutine.description}
                  onChange={(e) => setNewRoutine(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrivi la tua routine..."
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="trigger-time">Ora di inizio</Label>
                <Input
                  id="trigger-time"
                  type="time"
                  value={newRoutine.trigger_time}
                  onChange={(e) => setNewRoutine(prev => ({ ...prev, trigger_time: e.target.value }))}
                  className="w-32"
                />
              </div>

              <div>
                <Label>Giorni</Label>
                <div className="flex gap-2 mt-2">
                  {DAYS_OF_WEEK.map(day => (
                    <Button
                      key={day.value}
                      type="button"
                      variant={newRoutine.days_of_week.includes(day.value) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleDay(day.value)}
                      className="w-10 h-10 p-0"
                    >
                      {day.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Steps */}
              <div>
                <Label>Passaggi</Label>
                <div className="space-y-2 mt-2">
                  {newRoutine.steps.map((step, index) => (
                    <div key={step.id} className="flex items-center gap-2 p-2 bg-secondary/50 rounded">
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{index + 1}.</span>
                      <span className="flex-1">{step.title}</span>
                      <span className="text-sm text-muted-foreground">{step.duration_minutes} min</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => removeStep(step.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 mt-3">
                  <Input
                    placeholder="Nuovo passaggio..."
                    value={newStep.title}
                    onChange={(e) => setNewStep(prev => ({ ...prev, title: e.target.value }))}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    value={newStep.duration_minutes}
                    onChange={(e) => setNewStep(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) || 5 }))}
                    className="w-20"
                    placeholder="Min"
                  />
                  <Button type="button" variant="secondary" onClick={addStep}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                {newRoutine.steps.length > 0 && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Durata totale: {getTotalDuration(newRoutine.steps)} minuti
                  </p>
                )}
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
      ) : routines?.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          <RotateCcw className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nessuna routine</p>
        </div>
      ) : (
        <div className="space-y-3">
          {routines?.map((routine) => (
            <Card key={routine.id} className={!routine.is_active ? 'opacity-50' : ''}>
              <CardContent className="py-4 px-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(routine.routine_type)}
                      <h4 className="font-medium">{routine.title}</h4>
                      {routine.trigger_time && (
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {routine.trigger_time.slice(0, 5)}
                        </span>
                      )}
                    </div>
                    {routine.description && (
                      <p className="text-sm text-muted-foreground mt-1">{routine.description}</p>
                    )}
                    {routine.steps.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {routine.steps.slice(0, 3).map((step, i) => (
                          <div key={step.id} className="text-sm text-muted-foreground flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center">
                              {i + 1}
                            </span>
                            {step.title}
                            <span className="text-xs">({step.duration_minutes}m)</span>
                          </div>
                        ))}
                        {routine.steps.length > 3 && (
                          <p className="text-xs text-muted-foreground ml-6">
                            +{routine.steps.length - 3} altri passaggi
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      Durata: {getTotalDuration(routine.steps)} min
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={routine.is_active}
                      onCheckedChange={(checked) => toggleMutation.mutate({ id: routine.id, is_active: checked })}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(routine.id)}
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

export default RoutinesManager;
