import {describe,it,expect} from 'vitest';
import {telfyPushTarget,telfyPushFailure} from '../../supabase/functions/_shared/telfy-push';
describe('Destinatari push Telfy',()=>{
  it('indirizza un solo invio all’account collegato dal bridge nativo',()=>{
    expect(telfyPushTarget('account-1')).toEqual({include_external_user_ids:['account-1'],channel_for_external_user_ids:'push'});
    expect(telfyPushTarget('account-2').include_external_user_ids).not.toContain('account-1');
  });
  it('distingue accettazione, destinatari assenti e rifiuto del servizio',()=>{
    expect(telfyPushFailure(200,true)).toBeNull();
    expect(telfyPushFailure(200,false)).toContain('Nessun destinatario');
    expect(telfyPushFailure(403,false)).toContain('configurazione');
    expect(telfyPushFailure(429,false)).toContain('limitato');
  });
});