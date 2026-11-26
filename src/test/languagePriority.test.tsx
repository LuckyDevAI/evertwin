import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLanguage } from '@/hooks/useLanguage';

const mocks = vi.hoisted(() => ({ update: vi.fn(), cloudLanguage: 'it' }));
vi.mock('@/lib/profileSync', () => ({ updateProfileFields: mocks.update }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { language: mocks.cloudLanguage } }) }) }) }),
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'language-test' } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

describe('explicit URL language priority', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.update.mockClear();
    mocks.cloudLanguage = 'it';
  });

  it('/en/faq stays English despite saved Italian, cloud Italian and an Italian change event', async () => {
    window.history.replaceState({}, '', '/en/faq');
    localStorage.setItem('gemello-language', 'it');
    const { result } = renderHook(() => useLanguage());
    expect(result.current.currentLanguage).toBe('en');
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    await act(async () => {
      window.dispatchEvent(new CustomEvent('gemello-language-change', { detail: 'it' }));
    });
    expect(result.current.currentLanguage).toBe('en');
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('/it/ stays Italian despite a saved and cloud English preference', async () => {
    window.history.replaceState({}, '', '/it/');
    mocks.cloudLanguage = 'en';
    localStorage.setItem('gemello-language', 'en');
    const { result } = renderHook(() => useLanguage());
    await act(async () => {});
    expect(result.current.currentLanguage).toBe('it');
    expect(document.documentElement.lang).toBe('it');
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('unprefixed pages still accept the account language', async () => {
    window.history.replaceState({}, '', '/faq');
    mocks.cloudLanguage = 'en';
    localStorage.setItem('gemello-language', 'it');
    const { result } = renderHook(() => useLanguage());
    await waitFor(() => expect(result.current.currentLanguage).toBe('en'));
  });
});