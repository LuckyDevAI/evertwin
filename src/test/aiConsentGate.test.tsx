import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AIConsentGate from '@/components/AIConsentGate';
import { getAIConsent, setAIConsent } from '@/lib/aiConsent';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ currentLanguage: 'it', t: (key: string) => key }) }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('AI consent authorization', () => {
  it('opening authorization does not grant permission or reveal the protected feature', () => {
    const requested = vi.fn();
    window.addEventListener('eterny:ai-consent-request', requested);
    render(<AIConsentGate featureName="Test"><input aria-label="protected input" /></AIConsentGate>);
    fireEvent.click(screen.getByRole('button', { name: 'consent.enable' }));
    expect(requested).toHaveBeenCalledTimes(1);
    expect(getAIConsent()).toBe('unset');
    expect(screen.queryByRole('textbox')).toBeNull();
    act(() => setAIConsent(false));
    expect(getAIConsent()).toBe('denied');
    expect(screen.queryByRole('textbox')).toBeNull();
    window.removeEventListener('eterny:ai-consent-request', requested);
  });
  it('explicit authorization reveals the feature and revocation hides it', () => {
    render(<AIConsentGate featureName="Test"><input aria-label="protected input" /></AIConsentGate>);
    act(() => setAIConsent(true));
    expect(getAIConsent()).toBe('granted');
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    act(() => setAIConsent(false));
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
