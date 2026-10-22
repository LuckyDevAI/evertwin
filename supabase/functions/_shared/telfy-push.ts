export const TELFY_ONESIGNAL_APP_ID = '82a5d4c9-72ef-4927-8fcd-9da3918b61d0';
export async function cancelTelfyPush(messageId: string, key: string): Promise<boolean> {
  try {
    const response = await fetch(`https://onesignal.com/api/v1/notifications/${messageId}?app_id=${TELFY_ONESIGNAL_APP_ID}`, { method: 'DELETE', headers: { Authorization: `Basic ${key}` } });
    return response.ok || response.status === 404;
  } catch { return false; }
}