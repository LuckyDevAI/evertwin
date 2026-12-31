// Pure v5 contract rules, shared by handlers and tests.
export const SM_PAGE_SIZE = 20;
export const SM_PROVIDER = 'supermemory';
export const SM_API = 'https://api.supermemory.ai';
export const SM_PLATFORMS = ['instagram', 'facebook', 'x', 'tiktok', 'linkedin', 'youtube', 'web', 'pensieri'] as const;
export function smNamespace(userId: string) { return `user:${userId}`; }
export function smPath(userId: string, resource: string) { return `/ns/${encodeURIComponent(smNamespace(userId))}/${resource}`; }
export function smTextResult(r: {memory?:string;chunk?:string;similarity?:number;id?:string}) {
  return { id:r.id, content:r.chunk ?? r.memory ?? '', score:r.similarity };
}
export function smDeleteConfirmed(data: {count?:number;errors?:unknown[]}) {
  // Never claim deletion when the remote returns 200 with a per-item failure.
  return data.count === 1 && Array.isArray(data.errors) && data.errors.length === 0;
}
export async function smHash(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), x=>x.toString(16).padStart(2,'0')).join('');
}
