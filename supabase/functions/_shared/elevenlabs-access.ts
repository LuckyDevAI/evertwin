/** Protected, immutable legacy cohort. Never derive access from roles or client flags. */
export async function hasElevenLabsAccess(client: any, userId: string): Promise<boolean> {
  try {
    const { data, error } = await client.from('elevenlabs_access')
      .select('user_id').eq('user_id', userId).maybeSingle();
    return !error && data?.user_id === userId;
  } catch { return false; }
}

export function deviceVoiceResponse(headers: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: 'device_voice_only', fallback: 'system' }), {
    status: 403, headers: { ...headers, 'Content-Type': 'application/json' },
  });
}