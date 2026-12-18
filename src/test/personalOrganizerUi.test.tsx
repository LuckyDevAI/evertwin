import { describe,it,expect,vi,beforeEach } from 'vitest';
import { render,screen,fireEvent,waitFor,act,cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import PersonalOrganizer from '@/components/personal/PersonalOrganizer';
const state=vi.hoisted(()=>({rows:[] as any[], resolve:null as null|(()=>void),defer:false}));
vi.mock('@/hooks/useLanguage',()=>({useLanguage:()=>({currentLanguage:'it'})}));
vi.mock('@/lib/deviceAlertSchedule',()=>({notifyDeviceAlertsChanged:vi.fn()}));
vi.mock('sonner',()=>({toast:{success:vi.fn(),error:vi.fn()}}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:()=>{
 let id='';let patch:any;let removing=false;
 const q:any={select:()=>q,eq:(key:string,value:string)=>{if(key==='id')id=value;return q;},order:()=>q,ilike:()=>q,filter:()=>q,range:(from:number,to:number)=>Promise.resolve({data:state.rows.slice(from,to+1),count:state.rows.length,error:null}),update:(value:any)=>{patch=value;return q;},delete:()=>{removing=true;return q;},single:()=>{
  const commit=()=>{state.rows=removing?state.rows.filter(r=>r.id!==id):state.rows.map(r=>r.id===id?{...r,...patch}:r);return {data:{id},error:null};};
  return state.defer?new Promise(resolve=>{state.resolve=()=>resolve(commit());}):Promise.resolve(commit());
 }};return q;
},rpc:vi.fn()}}));
beforeEach(()=>{cleanup();state.rows=[];state.resolve=null;state.defer=false;vi.spyOn(window,'confirm').mockReturnValue(true);});
function open(feature:'checklists'|'books',query='') {
 const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
 render(<MemoryRouter initialEntries={['/home?tab='+feature+query]}><QueryClientProvider client={client}><PersonalOrganizer feature={feature} userId="user" /></QueryClientProvider></MemoryRouter>);
}
describe('Personal organizer interactions',()=>{
 it('shows a checklist check immediately before its save finishes',async()=>{
  state.rows=[{id:'list',user_id:'user',title:'Valigia',notes:'',items:[{id:'key',text:'Chiavi',done:false}]}];state.defer=true;open('checklists');
  const input=await screen.findByRole('checkbox',{name:'Chiavi'});fireEvent.click(input);expect(input).toBeChecked();expect(screen.getByText('1/1')).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Modifica Valigia'})).toBeDisabled();
  await waitFor(()=>expect(state.resolve).not.toBeNull());await act(async()=>{state.resolve?.();});await waitFor(()=>expect(input).not.toBeDisabled());
 });
 it('returns to page one after deleting the only entry on page two',async()=>{
  state.rows=Array.from({length:21},(_,i)=>({id:'book'+i,user_id:'user',title:'Libro '+i,notes:'',author:'',status:'planned',rating:0,pages_read:0,pages_total:100}));open('books','&personalPage=1');
  await screen.findByRole('heading',{name:'Libro 20'});fireEvent.click(screen.getByRole('button',{name:'Elimina Libro 20'}));await screen.findByRole('heading',{name:'Libro 0'});expect(screen.queryByRole('heading',{name:'Libro 20'})).not.toBeInTheDocument();
 });
});
