import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { describe, it, expect, vi } from 'vitest';
import { hasElevenLabsAccess, deviceVoiceResponse } from '../../supabase/functions/_shared/elevenlabs-access';
import { pickFreeVoice } from '@/lib/freeTwinVoice';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const id = '11111111-1111-4111-8111-111111111111';
function accessClient(allowed: boolean, failure = false) {
  const q: any = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: allowed ? { user_id: id } : null, error: failure ? new Error('unavailable') : null })) };
  return { from: vi.fn((_table: string) => q), q };
}
describe('Protected ElevenLabs cohort', () => {
  it('grants only an explicit membership for the authenticated account', async () => {
    const c=accessClient(true); expect(await hasElevenLabsAccess(c,id)).toBe(true);
    expect(c.from).toHaveBeenCalledWith('elevenlabs_access'); expect(c.q.eq).toHaveBeenCalledWith('user_id',id);
  });
  it('denies a new account',async()=>expect(await hasElevenLabsAccess(accessClient(false),id)).toBe(false));
  it('fails closed when membership cannot be read',async()=>expect(await hasElevenLabsAccess(accessClient(true,true),id)).toBe(false));
  it('does not reuse another account’s membership',async()=>expect(await hasElevenLabsAccess(accessClient(true),'other')).toBe(false));
  for (const name of ['twin-tts','clone-voice','openvoice-tts','qwen3']) it(`${name} denies a new account before calls or mutations`,async()=>{
    let callback: (r:Request)=>Promise<Response>;
    const c=accessClient(false); const fetcher=vi.fn(); const usage=vi.fn();
    const client={...c,auth:{getUser:async()=>({data:{user:{id}}}),getClaims:async()=>({data:{claims:{sub:id}}})},rpc:vi.fn()};
    const source=readFileSync(`supabase/functions/${name}/index.ts`,'utf8').replace(/^import .*;\n/gm,'');
    const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
    const keys=['serve','createClient','Deno','fetch','z','hasElevenLabsAccess','deviceVoiceResponse','hasActiveSubscription','subscriptionRequiredResponse','ELEVENLABS_TTS_ENABLED','logElevenLabsUsage'];
    const values:any[]=[(fn:any)=>callback=fn,()=>client,{env:{get:()=> 'fixture'}},fetcher,z,hasElevenLabsAccess,deviceVoiceResponse,async()=>true,()=>new Response('',{status:402}),true,usage];
    keys.push('corsHeaders');values.push({});
    new Function(...keys,code)(...values);
    const r=await callback!(new Request('https://edge.fixture',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify({text:'Ciao.',sampleIds:[id],action:'tts'})}));
    expect(r.status).toBe(403);expect(await r.json()).toMatchObject({error:'device_voice_only',fallback:'system'});
    expect(fetcher).not.toHaveBeenCalled();expect(client.rpc).not.toHaveBeenCalled();expect(usage).not.toHaveBeenCalled();
    expect(c.from.mock.calls.map(call=>call[0])).toEqual(['elevenlabs_access']);
  });
});
describe('Free device voice selection',()=>{
  const voices=[{voiceURI:'female-it',lang:'it-IT'},{voiceURI:'male-en',lang:'en-US'}] as SpeechSynthesisVoice[];
  it('uses the explicitly chosen female voice',()=>expect(pickFreeVoice(voices,{kind:'female',voiceURI:'female-it',lang:'it-IT'},'it')).toBe(voices[0]));
  it('uses the explicitly chosen male voice',()=>expect(pickFreeVoice(voices,{kind:'male',voiceURI:'male-en',lang:'en-US'},'en')).toBe(voices[1]));
  it('falls back to the same language when a voice is missing on another device',()=>expect(pickFreeVoice(voices,{kind:'male',voiceURI:'missing',lang:'en-US'},'it')).toBe(voices[1]));
});