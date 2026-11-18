import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook } from '@testing-library/react';
import { useDynamicFavicon } from '@/hooks/useDynamicFavicon';

afterEach(() => {
  cleanup();
  document.head.querySelectorAll("link[rel='icon'], link[rel='apple-touch-icon']").forEach(element => element.remove());
  vi.unstubAllGlobals();
});

describe('Identità condivisa dell’icona', () => {
  it('mantiene il logo dell’app invece della foto personale anche con un’icona precedente', () => {
    document.head.insertAdjacentHTML('beforeend', '<link rel="icon" href="/personal-avatar.png"><link rel="apple-touch-icon" href="/personal-avatar.png">');
    renderHook(() => useDynamicFavicon());
    expect(document.head.querySelector<HTMLLinkElement>("link[rel='icon']")?.getAttribute('href')).toBe('/favicon.png');
    expect(document.head.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']")?.getAttribute('href')).toBe('/apple-touch-icon.png');
  });

  it('i numerini vengono disegnati sul logo e rimuoverli ripristina quel logo', () => {
    const requested: string[] = [];
    class BadgeImage {
      crossOrigin = '';
      onload?: () => void;
      onerror?: () => void;
      set src(value: string) { requested.push(value); }
    }
    vi.stubGlobal('Image', BadgeImage);
    renderHook(() => useDynamicFavicon());
    window.dispatchEvent(new CustomEvent('gemello:badge-total', { detail: 3 }));
    expect(requested).toEqual(['/favicon.png']);
    window.dispatchEvent(new CustomEvent('gemello:badge-total', { detail: 0 }));
    expect(document.head.querySelector<HTMLLinkElement>("link[rel='icon']")?.getAttribute('href')).toBe('/favicon.png');
    expect(document.head.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']")?.getAttribute('href')).toBe('/apple-touch-icon.png');
  });
});