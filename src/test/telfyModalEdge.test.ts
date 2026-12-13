import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';
import { TELFY_MODAL_OWNER_ACCOUNT } from '../../supabase/functions/_shared/telfy-modal';
import { validReminderSpeech } from '../../supabase/functions/_shared/telfy-speech-text';
function handler({ admin=true, quota='ok', failed=false }={}) {
  const modal = failed ? vi.fn().mockRejectedValue(new Error('private details')) : vi.fn().mockResolvedValue({ provider:'modal', audioContent:'AAAA' });
  const rpc = vi.fn().mockResolvedValue({ data: quota });
  const client = { auth: { getUser: async () => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111' } } }) }, rpc, from: vi.fn() };
  let callback: (req: Request)=>Promise<Response>;
  const source=readFileSync('supabase/functions/speak-reminder/index.ts','utf8').replace(/^import .*;\n/gm,'');
  const compiled=ts.transpileModule(source,{ compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None} }).outputText;
  new Function('serve','createClient','Deno','z','corsHeaders','validReminderSpeech','useTelfyModal','telfyModalAudio','ELEVENLABS_TTS_ENABLED',compiled)(
    (fn: typeof callback)=>callback=fn, (_url:string,_key:string,options:unknown)=>options?{rpc:async()=>({data:admin})}:client,
    {env:{get:()=> 'fixture'}},z,{},validReminderSpeech,(c,a,u)=>c==='telfy'&&(a||u===TELFY_MODAL_OWNER_ACCOUNT),modal,false);
  const call=(context: string | null='telfy')=>callback(new Request('https://edge.fixture',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify({text:'Ciao Luca.',...(context ? {context} : {})})}));
  return {call,modal,rpc};
}
describe('Telfy Modal handler',()=>{
  it('riserva quota e sceglie Modal prima degli altri servizi',async()=>{
    const h=handler(); const response=await h.call();
    expect(response.status).toBe(200);expect(await response.json()).toMatchObject({provider:'modal'});
    expect(h.rpc).toHaveBeenCalledWith('reserve_tts_usage',expect.objectContaining({_provider:'modal',_user_daily_cap:20000,_monthly_cap:300000}));
    expect(h.modal).toHaveBeenCalledTimes(1);
  });
  it('quota esaurita non avvia nessuna sintesi',async()=>{
    const h=handler({quota:'monthly_quota'});const response=await h.call();
    expect(response.status).toBe(429);expect(await response.json()).toMatchObject({fallback:'system'});expect(h.modal).not.toHaveBeenCalled();
  });
  it('fallimento passa solo alla voce del dispositivo senza ripetere',async()=>{
    const h=handler({failed:true});const response=await h.call();
    expect(response.status).toBe(502);expect(await response.json()).toEqual({error:'modal_speech_unavailable',fallback:'system'});expect(h.modal).toHaveBeenCalledTimes(1);
  });
  it('Parla con me stesso non usa Modal',async()=>{
    const h=handler();const response=await h.call(null);
    expect(response.status).toBe(503);expect(h.modal).not.toHaveBeenCalled();expect(h.rpc).not.toHaveBeenCalled();
  });
});