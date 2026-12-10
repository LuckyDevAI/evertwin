import {describe,it,expect} from 'vitest';
import {telfyPushTarget,telfyPushFailure,telfyCallbackContents,telfyPushCallAvailable} from '../../supabase/functions/_shared/telfy-push';
describe('Destinatari push Telfy',()=>{
  it('la notifica finale invita a richiamare senza esporre il messaggio personale',()=>{
    expect(telfyCallbackContents()).toEqual({it:'Richiamami',en:'Call me back'});
    const call={status:'missed',attempt:2,due_at:'2026-12-10T10:00:00Z'};
    expect(telfyPushCallAvailable(call,2,Date.parse('2026-12-10T11:00:00Z'))).toBe(true);
    expect(telfyPushCallAvailable({...call,status:'answered'},2,Date.now())).toBe(false);
    expect(telfyPushCallAvailable(call,1,Date.now())).toBe(false);
  });
  it('indirizza un solo invio all’account collegato dal bridge nativo',()=>{
    expect(telfyPushTarget('account-1')).toEqual({include_external_user_ids:['account-1'],channel_for_external_user_ids:'push'});
    expect(telfyPushTarget('account-2').include_external_user_ids).not.toContain('account-1');
  });
  it('invia direttamente ai telefoni confermati, senza doppio invio per account',()=>{
    expect(telfyPushTarget('account-1',['sub-aaaaaaaa','sub-aaaaaaaa'])).toEqual({include_player_ids:['sub-aaaaaaaa']});
    expect(telfyPushTarget('account-1',['sub-aaaaaaaa'])).not.toHaveProperty('include_external_user_ids');
  });
  it('distingue accettazione, destinatari assenti e rifiuto del servizio',()=>{
    expect(telfyPushFailure(200,true)).toBeNull();
    expect(telfyPushFailure(200,false)).toContain('Nessun destinatario');
    expect(telfyPushFailure(403,false)).toContain('configurazione');
    expect(telfyPushFailure(429,false)).toContain('limitato');
  });
});