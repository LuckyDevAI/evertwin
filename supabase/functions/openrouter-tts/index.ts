import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createSpeechHandler } from './handler.ts';
import { OPENROUTER_VOICE_BLOCK } from '../_shared/openrouter-speech.ts';
import { hasElevenLabsAccess } from '../_shared/elevenlabs-access.ts';

const url = Deno.env.get('SUPABASE_URL');
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
if (!url || !key) throw new Error('Servizio non configurato');
const cloud = createClient(url, key, { auth: { persistSession: false } });
Deno.serve(createSpeechHandler({
  cors: corsHeaders,
  apiKey: Deno.env.get('LOVABLE_API_KEY'), connectionKey: Deno.env.get('UDC_OPENROUTER_API_KEY'), fetch,
  authenticate: async token => { const { data, error } = await cloud.auth.getUser(token); const id = error ? null : data.user?.id; return id && await hasElevenLabsAccess(cloud, id) ? id : null; },
  readBlock: async id => {
    const { data, error } = await cloud.from('user_preferences').select('value').eq('user_id', id).eq('key', OPENROUTER_VOICE_BLOCK).maybeSingle();
    if (error) throw error;
    return Boolean(data?.value);
  },
  block: async (id, status) => {
    const { error } = await cloud.from('user_preferences').upsert({ user_id: id, key: OPENROUTER_VOICE_BLOCK, value: { status, paused: true } }, { onConflict: 'user_id,key' });
    if (error) throw error;
  },
  clearBlock: async id => {
    const { error } = await cloud.from('user_preferences').delete().eq('user_id', id).eq('key', OPENROUTER_VOICE_BLOCK);
    if (error) throw error;
  },
}));