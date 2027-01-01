import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';
import { validReminderSpeech } from '../../supabase/functions/_shared/telfy-speech-text';
import { deviceVoiceResponse } from '../../supabase/functions/_shared/elevenlabs-access';

function handler({ failed=false, ownVoice='6ebONxRn3PPONicAuNJ5', authenticated=true, enabled=true, quota='ok', access=true }={}) {
  const userId='11111111-1111-4111-8111-111111111111';
  const filters: [string, unknown][]=[];
  const query: any = {};
  for (const name of ['select','eq','in','not','order','limit']) query[name]=vi.fn((...args)=>{filters.push([name,args]);return query;});
  query.maybeSingle=vi.fn().mockResolvedValue({data:ownVoice?{elevenlabs_voice_id:ownVoice}:null});
  const client={auth:{getUser:async()=>({data:{user:authenticated?{id:userId}:null}})},from:vi.fn(()=>query),rpc:vi.fn().mockResolvedValue({data:quota,error:null})};
  const modal=vi.fn();
  const fetchMock=vi.fn().mockImplementation(async()=>failed?new Response('private provider details',{status:429}):new Response(new Uint8Array([73,68,51,1,2])));
  const usage=vi.fn();
  let callback: (req: Request)=>Promise<Response>;
  const source=readFileSync('supabase/functions/speak-reminder/index.ts','utf8').replace(/^import .*;\n/gm,'');
  const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
  new Function('serve','createClient','Deno','z','corsHeaders','validReminderSpeech','useTelfyModal','telfyModalAudio','ELEVENLABS_TTS_ENABLED','fetch','logElevenLabsUsage','base64Encode','hasElevenLabsAccess','deviceVoiceResponse',compiled)(
    fn=>callback=fn,()=>client,{env:{get:()=> 'fixture'}},z,{},validReminderSpeech,()=>true,modal,enabled,fetchMock,usage,()=> 'SUQzAQI=',async()=>access,deviceVoiceResponse);
  const call=(context: string | null='telfy',target=userId)=>callback(new Request('https://edge.fixture',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify({text:'Ciao Luca.',...(context?{context}:{}),userId:target})}));
  return {call,fetchMock,modal,client,filters,usage};
}
describe('Telfy ElevenLabs — provider, voce personale e tetto di spesa',()=>{
  it('un nuovo utente non chiama provider, non riserva caratteri e usa la voce gratuita', async()=>{
    const h=handler({access:false}); const response=await h.call();
    expect(response.status).toBe(403); expect(await response.json()).toEqual({error:'device_voice_only',fallback:'system'});
    expect(h.fetchMock).not.toHaveBeenCalled(); expect(h.client.rpc).not.toHaveBeenCalled(); expect(h.usage).not.toHaveBeenCalled();
  });
  it('usa il clone del proprio account con ElevenLabs Flash v2.5, anche con tutti gli altri servizi configurati',async()=>{
    const h=handler(); const response=await h.call();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({provider:'elevenlabs',voiceId:'6ebONxRn3PPONicAuNJ5',isClonedVoice:true,audioContent:'SUQzAQI='});
    expect(h.fetchMock).toHaveBeenCalledTimes(1);
    expect(h.fetchMock.mock.calls[0][0]).toContain('/6ebONxRn3PPONicAuNJ5?output_format=mp3_44100_128');
    expect(JSON.parse(h.fetchMock.mock.calls[0][1].body).model_id).toBe('eleven_flash_v2_5');
    expect(h.filters).toContainEqual(['eq',['user_id','11111111-1111-4111-8111-111111111111']]);
    expect(h.client.rpc).toHaveBeenCalledWith('reserve_tts_usage', expect.objectContaining({
      _provider:'elevenlabs', _user_id:'11111111-1111-4111-8111-111111111111', _user_daily_cap:2500, _monthly_cap:100000,
    }));
    expect(h.modal).not.toHaveBeenCalled();expect(h.usage).toHaveBeenCalledWith(expect.objectContaining({success:true}));
  });
  it('chat personale usa ElevenLabs Flash v2.5',async()=>{
    const h=handler();await h.call(null);expect(JSON.parse(h.fetchMock.mock.calls[0][1].body).model_id).toBe('eleven_flash_v2_5');
  });
  it('oltre il tetto giornaliero usa la voce di sistema senza chiamare ElevenLabs',async()=>{
    const h=handler({quota:'user_quota'});const response=await h.call();
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({error:'tts_quota_exceeded',reason:'user_quota',fallback:'system'});
    expect(h.fetchMock).not.toHaveBeenCalled();expect(h.usage).not.toHaveBeenCalled();
  });
  it('oltre il tetto mensile usa la voce di sistema senza chiamare ElevenLabs',async()=>{
    const h=handler({quota:'monthly_quota'});const response=await h.call();
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({error:'tts_quota_exceeded',reason:'monthly_quota',fallback:'system'});
    expect(h.fetchMock).not.toHaveBeenCalled();
  });
  it('non usa la voce del titolare per un account senza clone',async()=>{
    const h=handler({ownVoice:''});const response=await h.call();expect(await response.json()).toMatchObject({voiceId:'JBFqnCBsd6RMkjVDRZzb',isClonedVoice:false});
  });
  it('fallimento usa solo ripiego dispositivo, senza ripetere o esporre dettagli',async()=>{
    const h=handler({failed:true});const response=await h.call();expect(response.status).toBe(500);expect(await response.json()).toEqual({error:'speech_unavailable',fallback:'system'});expect(h.fetchMock).toHaveBeenCalledTimes(1);expect(h.modal).not.toHaveBeenCalled();
  });
  it('non permette la voce di un altro account',async()=>{
    const h=handler();expect((await h.call('telfy','22222222-2222-4222-8222-222222222222')).status).toBe(403);expect(h.fetchMock).not.toHaveBeenCalled();
  });
  it('richiede accesso verificato',async()=>{
    const h=handler({authenticated:false});expect((await h.call()).status).toBe(401);expect(h.fetchMock).not.toHaveBeenCalled();
  });
  it('rispetta la sospensione ElevenLabs senza avviare altri provider',async()=>{
    const h=handler({enabled:false});const response=await h.call();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({fallback:'system'});expect(h.fetchMock).not.toHaveBeenCalled();expect(h.modal).not.toHaveBeenCalled();
  });
});
