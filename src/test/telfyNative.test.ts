import {afterEach,describe,it,expect,vi} from 'vitest';
import {setNativePushAccount,vibrateTelfy,requestNativeTelfyPush} from '@/lib/telfyNative';
vi.mock('@/hooks/useIsNativeApp',()=>({isNativeApp:()=>true}));
const nativeWindow=window as unknown as {WTN?:unknown};
afterEach(()=>{delete nativeWindow.WTN;});
describe('Identità delle notifiche Telfy',()=>{
  it('collega il dispositivo all’account corrente e lo scollega all’uscita',()=>{
    const set=vi.fn();const remove=vi.fn();nativeWindow.WTN={OneSignal:{setExternalUserId:set,removeExternalUserId:remove}};
    expect(setNativePushAccount('account-a')).toBe(true);expect(set).toHaveBeenCalledWith('account-a');
    expect(setNativePushAccount('account-b')).toBe(true);expect(set).toHaveBeenLastCalledWith('account-b');
    expect(setNativePushAccount(null)).toBe(true);expect(remove).toHaveBeenCalledTimes(1);
  });
  it('chiede il permesso soltanto su azione esplicita',()=>{
    const optIn=vi.fn();nativeWindow.WTN={OneSignal:{optInUser:optIn}};
    setNativePushAccount('account-a');expect(optIn).not.toHaveBeenCalled();
    expect(requestNativeTelfyPush()).toBe(true);expect(optIn).toHaveBeenCalledTimes(1);
  });
  it('usa l’effetto aptico documentato su iPhone',()=>{
    const trigger=vi.fn();nativeWindow.WTN={haptics:{trigger}};
    vibrateTelfy();expect(trigger).toHaveBeenCalledWith({effect:'notificationWarning'});
  });
});