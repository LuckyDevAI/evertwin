import { act, cleanup, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEVICE_ALERT_REFRESH_MS, DEVICE_ALERT_HORIZON_MS, dailyAlertTimes, localDateKey, reminderAlertTimes, notifyDeviceAlertsChanged } from '@/lib/deviceAlertSchedule';
import { useDeviceAlertDeadlines, useDeviceAlertRefresh } from '@/hooks/useDeviceAlertSchedule';
vi.mock('@/lib/nativePlatform',()=>({isCapacitorNative:()=>false}));
afterEach(()=>{cleanup();vi.useRealTimers();});
function wrap(client:QueryClient){return ({children}:{children:React.ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;}
describe('24-hour device alert schedule',()=>{
  it('refreshes after exactly 20 hours, not every minute',()=>{
    vi.useFakeTimers();const refresh=vi.fn();const client=new QueryClient();
    renderHook(()=>useDeviceAlertRefresh(refresh,true,[]),{wrapper:wrap(client)});
    act(()=>vi.advanceTimersByTime(20*60*60*1000-1));expect(refresh).not.toHaveBeenCalled();
    act(()=>vi.advanceTimersByTime(1));expect(refresh).toHaveBeenCalledTimes(1);expect(DEVICE_ALERT_REFRESH_MS).toBe(72000000);
  });
  it('reloads on return and local edits but not unrelated query invalidation',()=>{
    vi.useFakeTimers();const refresh=vi.fn();const client=new QueryClient();client.setQueryData(['reminders'],[]);client.setQueryData(['other'],[]);
    renderHook(()=>useDeviceAlertRefresh(refresh,true,['reminders']),{wrapper:wrap(client)});
    act(()=>window.dispatchEvent(new Event('focus')));expect(refresh).toHaveBeenCalledTimes(1);
    act(()=>{void client.invalidateQueries({queryKey:['other']});vi.advanceTimersByTime(0);});expect(refresh).toHaveBeenCalledTimes(1);
    act(()=>{void client.invalidateQueries({queryKey:['reminders']});vi.advanceTimersByTime(0);});expect(refresh).toHaveBeenCalledTimes(2);
    act(()=>{notifyDeviceAlertsChanged();vi.advanceTimersByTime(0);});expect(refresh).toHaveBeenCalledTimes(3);
  });
  it('replaces deleted or changed deadlines and clears them at logout',()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-05T08:00:00Z'));const fire=vi.fn();
    const hook=renderHook(({times,enabled})=>useDeviceAlertDeadlines(times,fire,enabled),{initialProps:{times:[Date.now()+1000],enabled:true}});
    hook.rerender({times:[Date.now()+2000],enabled:true});act(()=>vi.advanceTimersByTime(1000));expect(fire).not.toHaveBeenCalled();
    act(()=>vi.advanceTimersByTime(1000));expect(fire).toHaveBeenCalledTimes(1);
    hook.rerender({times:[Date.now()+1000],enabled:false});act(()=>vi.advanceTimersByTime(1000));expect(fire).toHaveBeenCalledTimes(1);
  });
  it('includes only the next 24 hours and recent untriggered reminders',()=>{
    const now=Date.parse('2026-12-05T08:00:00Z');
    const rows=[-30000,0,DEVICE_ALERT_HORIZON_MS,DEVICE_ALERT_HORIZON_MS+1].map(offset=>({remind_at:new Date(now+offset).toISOString(),last_triggered_at:null}));
    expect(reminderAlertTimes(rows,now)).toEqual([now,now,now+86400000]);
    expect(reminderAlertTimes([{...rows[1],last_triggered_at:new Date(now).toISOString()}],now)).toEqual([]);
  });
  it('expands weekday alarms across midnight and respects date bounds',()=>{
    const now=new Date(2026,11,5,23,30).getTime();const tomorrow=new Date(2026,11,6,8,0).getTime();
    expect(dailyAlertTimes('08:00:00',[0],now)).toEqual([tomorrow]);
    expect(dailyAlertTimes('08:00:00',[6],now)).toEqual([]);
    expect(dailyAlertTimes('08:00:00',[0],now,'2026-12-07')).toEqual([]);
    expect(dailyAlertTimes('08:00:00',[0],now,null,'2026-12-05')).toEqual([]);
    expect(localDateKey(new Date(2026,11,6,0,1))).toBe('2026-12-06');
  });
  it('daily reminders still fire tomorrow after today was already triggered',()=>{
    const now=new Date(2026,11,5,9).getTime();const tomorrow=new Date(2026,11,6,8).getTime();
    expect(reminderAlertTimes([{remind_at:new Date(2026,11,1,8).toISOString(),recurrence_type:'daily',last_triggered_at:new Date(2026,11,5,8).toISOString()}],now)).toEqual([tomorrow]);
    expect(reminderAlertTimes([{remind_at:new Date(2026,11,1,8).toISOString(),recurrence_type:'weekly',recurrence_days:[1],last_triggered_at:null}],now)).toEqual([]);
  });
});