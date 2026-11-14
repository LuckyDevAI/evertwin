import { describe, it, expect } from 'vitest';
import { detectPlatform, pickAssets } from '@/lib/voiceStudio';
const a = (name: string) => ({ name, size: 1, browser_download_url: name });
const list = ['x.exe', 'x.exe.blockmap', 'x.dmg', 'x.AppImage', 'x.apk', 'x.ipa'].map(a);
describe('VoiceStudio', () => {
  it('rileva iPhone e Android', () => {
    expect(detectPlatform('Mozilla (iPhone; CPU iPhone OS 18)')).toBe('ios');
    expect(detectPlatform('Mozilla (Linux; Android 14)')).toBe('android');
    expect(detectPlatform('Mozilla (Windows NT 10.0)')).toBe('windows');
  });
  it('sceglie il file giusto senza blockmap', () => {
    expect(pickAssets(list, 'windows').map(x => x.name)).toEqual(['x.exe']);
    expect(pickAssets(list, 'android').map(x => x.name)).toEqual(['x.apk']);
  });
});
