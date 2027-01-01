import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { hasElevenLabsAccess } from '../../supabase/functions/_shared/elevenlabs-access';

export function useCloudVoiceAccess() {
  const [userId, setUserId] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => { if (alive) { setUserId(data.session?.user.id ?? null); setSessionReady(true); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { setUserId(session?.user.id ?? null); setSessionReady(true); });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  const query = useQuery({ queryKey: ['cloud-voice-access', userId], enabled: !!userId,
    queryFn: () => hasElevenLabsAccess(supabase, userId!), staleTime: 0 });
  return { allowed: !!userId && query.data === true, loading: !sessionReady || (!!userId && query.isPending), userId };
}