import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar, Plus, Trash2, RefreshCw, Eye, EyeOff, Loader2, MapPin, Clock, Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, isToday, isTomorrow, isPast, isFuture } from 'date-fns';
import { it } from 'date-fns/locale';

interface CalendarConnection {
  id: string;
  label: string;
  calendar_url: string;
  username: string | null;
  password: string | null;
  last_synced_at: string | null;
  is_active: boolean;
}

interface CalendarEvent {
  summary: string;
  dtstart: string | null;
  dtend: string | null;
  location: string | null;
  description: string;
  uid: string;
}

const CalendarManager = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('Il mio calendario');
  const [calUrl, setCalUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeConnId, setActiveConnId] = useState<string | null>(null);
  const [googleMode, setGoogleMode] = useState(false);

  // Fetch saved connections
  const { data: connections = [] } = useQuery({
    queryKey: ['calendar-connections'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data, error } = await supabase
        .from('calendar_connections')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at');
      if (error) throw error;
      return (data || []) as CalendarConnection[];
    },
  });

  // Fetch events for active connection
  const { data: eventsData, isLoading: eventsLoading, refetch: refetchEvents } = useQuery({
    queryKey: ['calendar-events', activeConnId],
    queryFn: async () => {
      if (!activeConnId) return null;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return null;

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendar-fetch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ connectionId: activeConnId }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Errore' }));
        throw new Error(err.error || 'Errore nel recupero eventi');
      }
      return await resp.json() as { events: CalendarEvent[]; total: number };
    },
    enabled: !!activeConnId,
    retry: false,
  });

  // Save connection via edge function (encrypts credentials server-side)
  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Non autenticato');
      if (!calUrl.trim()) throw new Error('URL obbligatorio');

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendar-save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          label: label.trim() || 'Il mio calendario',
          calendar_url: calUrl.trim(),
          username: username.trim() || null,
          password: password || null,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Errore' }));
        throw new Error(err.error || 'Errore nel salvataggio');
      }
      return await resp.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['calendar-connections'] });
      setShowForm(false);
      setCalUrl('');
      setUsername('');
      setPassword('');
      setLabel('Il mio calendario');
      setActiveConnId(data.id);
      toast.success('Calendario collegato!');
    },
    onError: (e) => toast.error(e.message),
  });

  // Delete connection
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('calendar_connections').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar-connections'] });
      setActiveConnId(null);
      toast.success('Calendario rimosso');
    },
  });

  // Auto-select first connection
  if (connections.length > 0 && !activeConnId && !showForm) {
    setActiveConnId(connections[0].id);
  }

  const formatEventDate = (dtstart: string | null) => {
    if (!dtstart) return '';
    try {
      const d = new Date(dtstart);
      if (isToday(d)) return `Oggi, ${format(d, 'HH:mm')}`;
      if (isTomorrow(d)) return `Domani, ${format(d, 'HH:mm')}`;
      return format(d, "EEE d MMM, HH:mm", { locale: it });
    } catch {
      return dtstart;
    }
  };

  const getDateBadge = (dtstart: string | null) => {
    if (!dtstart) return null;
    try {
      const d = new Date(dtstart);
      if (isToday(d)) return 'bg-primary text-primary-foreground';
      if (isTomorrow(d)) return 'bg-accent text-accent-foreground';
      if (isPast(d)) return 'bg-muted text-muted-foreground';
      return null;
    } catch { return null; }
  };

  const events = eventsData?.events || [];
  const todayEvents = events.filter(e => e.dtstart && isToday(new Date(e.dtstart)));
  const upcomingEvents = events.filter(e => e.dtstart && isFuture(new Date(e.dtstart)) && !isToday(new Date(e.dtstart)));
  const pastEvents = events.filter(e => e.dtstart && isPast(new Date(e.dtstart)) && !isToday(new Date(e.dtstart)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Mio Calendario</h3>
        </div>
        <div className="flex gap-2">
          {activeConnId && (
            <Button variant="outline" size="sm" onClick={() => refetchEvents()} disabled={eventsLoading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${eventsLoading ? 'animate-spin' : ''}`} />
              Aggiorna
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLabel('Google Calendar');
              setCalUrl('');
              setUsername('');
              setPassword('');
              setShowForm(true);
              setGoogleMode(true);
            }}
            className="border-primary/30 text-primary hover:bg-primary/10"
          >
            <img src="https://www.gstatic.com/images/branding/product/1x/calendar_2020q4_48dp.png" alt="Google Calendar" className="h-4 w-4 mr-1" />
            Google
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setShowForm(!showForm); setGoogleMode(false); }}>
            <Plus className="h-4 w-4 mr-1" />
            Collega
          </Button>
        </div>
      </div>

      {/* Connection form */}
      {showForm && (
        <Card className="border-primary/20">
          <CardContent className="pt-4 space-y-3">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              {googleMode && <img src="https://www.gstatic.com/images/branding/product/1x/calendar_2020q4_48dp.png" alt="" className="h-5 w-5" />}
              {googleMode ? 'Collega Google Calendar' : 'Collega Calendario'}
            </h4>
            {googleMode ? (
              <div className="text-xs text-muted-foreground space-y-2 bg-muted/50 rounded-lg p-3">
                <p className="font-medium text-foreground">Come ottenere l'URL iCal:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Apri <a href="https://calendar.google.com/calendar/u/0/r/settings/calendar/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Calendar → Impostazioni</a></li>
                  <li>Clicca sul calendario desiderato nella colonna sinistra</li>
                  <li>Scorri fino a <strong>"Indirizzo segreto in formato iCal"</strong></li>
                  <li>Copia l'URL e incollalo qui sotto</li>
                </ol>
                <p className="text-muted-foreground/70">⚠️ Non servono username e password per Google Calendar.</p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Inserisci l'URL iCal/CalDAV del tuo calendario.
              </p>
            )}
            <Input
              placeholder="Nome calendario"
              value={label}
              onChange={e => setLabel(e.target.value)}
              maxLength={60}
            />
            <Input
              placeholder="URL iCal/CalDAV (https://...)"
              value={calUrl}
              onChange={e => setCalUrl(e.target.value)}
              maxLength={500}
              type="url"
            />
            <Input
              placeholder="Username (opzionale)"
              value={username}
              onChange={e => setUsername(e.target.value)}
              maxLength={100}
              autoComplete="username"
            />
            <div className="relative">
              <Input
                placeholder="Password (opzionale)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                maxLength={200}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={!calUrl.trim() || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Link2 className="h-4 w-4 mr-1" />}
                Collega
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>Annulla</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Connection tabs */}
      {connections.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {connections.map(conn => (
            <div key={conn.id} className="flex items-center gap-1">
              <button
                onClick={() => setActiveConnId(conn.id)}
                className={`text-xs px-3 py-1.5 rounded-full border transition font-medium ${
                  activeConnId === conn.id
                    ? 'bg-foreground text-background border-foreground'
                    : 'border-border text-muted-foreground hover:border-foreground/30'
                }`}
              >
                {conn.label}
              </button>
              <button
                onClick={() => deleteMutation.mutate(conn.id)}
                className="text-muted-foreground hover:text-destructive p-1"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Events */}
      {eventsLoading ? (
        <div className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p>Recupero eventi…</p>
        </div>
      ) : !activeConnId && connections.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Collega un calendario per vedere i tuoi eventi.</p>
        </div>
      ) : events.length === 0 && activeConnId ? (
        <div className="text-center text-muted-foreground py-8">
          <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nessun evento trovato.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Today */}
          {todayEvents.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">Oggi</h4>
              <div className="space-y-2">
                {todayEvents.map((ev, i) => (
                  <EventCard key={ev.uid || i} event={ev} />
                ))}
              </div>
            </div>
          )}

          {/* Upcoming */}
          {upcomingEvents.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Prossimi</h4>
              <div className="space-y-2">
                {upcomingEvents.map((ev, i) => (
                  <EventCard key={ev.uid || i} event={ev} />
                ))}
              </div>
            </div>
          )}

          {/* Past */}
          {pastEvents.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground/60 mb-2">Passati</h4>
              <div className="space-y-2 opacity-60">
                {pastEvents.map((ev, i) => (
                  <EventCard key={ev.uid || i} event={ev} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Event Card component
function EventCard({ event }: { event: CalendarEvent }) {
  const formatTime = (dtstart: string | null) => {
    if (!dtstart) return '';
    try {
      const d = new Date(dtstart);
      if (isToday(d)) return `Oggi, ${format(d, 'HH:mm')}`;
      if (isTomorrow(d)) return `Domani, ${format(d, 'HH:mm')}`;
      return format(d, "EEE d MMM, HH:mm", { locale: it });
    } catch {
      return dtstart;
    }
  };

  return (
    <Card className="hover:border-primary/20 transition">
      <CardContent className="py-3 px-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{event.summary}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTime(event.dtstart)}
              </span>
              {event.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {event.location}
                </span>
              )}
            </div>
            {event.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default CalendarManager;
