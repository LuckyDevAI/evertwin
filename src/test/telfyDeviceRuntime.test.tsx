import { act, cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TelfyRuntime from '@/components/telfy/TelfyRuntime';
const mock=vi.hoisted(()=>({load:vi.fn(),notify:vi.fn(),query:vi.fn(),due:0,changed:null as null|((event:string,session:unknown)=>void)}));
vi.mock('@/lib/nativePlatform',()=>({isCapacitorNative:()=>false}));
vi.mock('@/lib/telfy',()=>({loadTelfyDeviceSchedule:mock.load}));
vi.mock('@/lib/notificationBadges',()=>({recordNotification:mock.notify,markNotificationsRead:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{
  auth:{getSession:async()=>({data:{session:{user:{id:'account-a'}}}}),onAuthStateChange:(cb:typeof mock.changed)=>{mock.changed=cb;return{data:{subscription:{unsubscribe:vi.fn()}}};}},
  from:()=>{mock.query();const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:null,error:null})};return q;},
}}));
vi.mock('@/components/telfy/TelfyCallScreen',()=>({default:({call}:{call:{id:string}})=><div role="dialog">{call.id}</div>}));
vi.mock('@/hooks/useBackgroundTicker',()=>({useBackgroundTicker:()=>{},scheduleBackgroundFire:(at:number,fire:()=>void)=>{const timer=setTimeout(fire,Math.max(0,at-Date.now()));return()=>clearTimeout(timer);}}));
beforeEach(()=>{vi.clearAllMocks();mock.changed=null;mock.due=Date.now()+60000;mock.load.mockImplementation(async()=>[{id:'scheduled-a',user_id:'account-a',attempt:0,due_at:new Date(mock.due).toISOString(),lead_minutes:0,status:'pending'}]);});
afterEach(()=>{cleanup();vi.useRealTimers();});
function mount(){const client=new QueryClient({defaultOptions:{queries:{retry:false}}});client.setQueryData(['reminders'],[]);render(<QueryClientProvider client={client}><MemoryRouter><TelfyRuntime/></MemoryRouter></QueryClientProvider>);return client;}
describe('Telfy device-clock runtime',()=>{
  it('opens a downloaded call without a database read at its deadline',async()=>{
    vi.useFakeTimers();await act(async()=>{mount();});expect(mock.load).toHaveBeenCalledTimes(1);
    const reads=mock.query.mock.calls.length;
    await act(async()=>{vi.advanceTimersByTime(61000);await Promise.resolve();});
    vi.useRealTimers();expect(await screen.findByRole('dialog')).toHaveTextContent('scheduled-a');
    expect(mock.load).toHaveBeenCalledTimes(1);expect(mock.query).toHaveBeenCalledTimes(reads);expect(mock.notify).toHaveBeenCalledTimes(1);
  });
  it('removes a cancelled local call immediately after a successful refresh',async()=>{
    vi.useFakeTimers();let client:QueryClient|undefined;await act(async()=>{client=mount();});expect(mock.load).toHaveBeenCalledTimes(1);
    mock.load.mockResolvedValue([]);await act(async()=>{await client?.invalidateQueries({queryKey:['reminders']});vi.advanceTimersByTime(0);});
    expect(mock.load).toHaveBeenCalledTimes(2);
    await act(async()=>{vi.advanceTimersByTime(61000);});vi.useRealTimers();expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('clears device deadlines on sign-out',async()=>{
    vi.useFakeTimers();await act(async()=>{mount();});expect(mock.load).toHaveBeenCalledTimes(1);
    act(()=>mock.changed?.('SIGNED_OUT',null));act(()=>vi.advanceTimersByTime(61000));vi.useRealTimers();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(mock.notify).not.toHaveBeenCalled();
  });
});