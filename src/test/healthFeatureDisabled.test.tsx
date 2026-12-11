import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HealthManager from '@/components/HealthManager';

const clinical = vi.hoisted(() => ({ unlock: vi.fn(() => null), data: vi.fn(() => null) }));
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ currentLanguage: 'it' }) }));
vi.mock('@/components/HealthSectionGate', () => ({ default: clinical.unlock }));
vi.mock('@/components/HealthDataManager', () => ({ default: clinical.data }));

describe('disattivazione delle vecchie funzioni sanitarie', () => {
  it('non apre sblocco né flussi clinici, impedendo importazioni e modifiche ai dati esistenti', () => {
    render(<HealthManager />);
    expect(clinical.unlock).not.toHaveBeenCalled();
    expect(clinical.data).not.toHaveBeenCalled();
  });
});