import { supabase } from '@/integrations/supabase/client';
export async function callSupermemory<T = any>(name: 'account'|'ingest'|'search'|'delete', body: Record<string,unknown>): Promise<T> {
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)throw new Error('unauthorized');
  const res=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/supermemory-${name}`,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify(body),
  });
  const data=await res.json();if(!res.ok||data.error)throw new Error(typeof data.error==='string'?data.error:'provider_unavailable');return data;
}
// Official export desks and documentation; login happens on the social provider, never in Gemello.
export const SOCIAL_MEMORY_EXPORTS = [
  {name:'Facebook',url:'https://accountscenter.facebook.com/info_and_permissions/dyi/',help:'https://www.facebook.com/help/212802592074644'},
  {name:'Instagram',url:'https://accountscenter.instagram.com/info_and_permissions/dyi/',help:'https://help.instagram.com/181231772500920'},
  {name:'X',url:'https://x.com/settings/download_your_data',help:'https://help.x.com/en/managing-your-account/how-to-download-your-x-archive'},
  {name:'TikTok',url:'https://www.tiktok.com/setting/download-your-data',help:'https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data'},
  {name:'LinkedIn',url:'https://www.linkedin.com/mypreferences/d/download-my-data',help:'https://www.linkedin.com/help/linkedin/answer/a1339364/downloading-your-account-data'},
  {name:'YouTube / Google',url:'https://takeout.google.com/',help:'https://support.google.com/accounts/answer/3024190'},
];
export function removeLegacySocialCredentials() {
  for(const platform of ['instagram','facebook','x','tiktok','linkedin','youtube','web']) {
    try { localStorage.removeItem(`teramemory_cred_${platform}`);sessionStorage.removeItem(`teramemory_cred_${platform}`); } catch { /* Storage can be unavailable; never require it. */ }
  }
}
