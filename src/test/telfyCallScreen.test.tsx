import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TelfyCallScreen from '@/components/telfy/TelfyCallScreen';
import type { TelfyCall } from '@/lib/telfy';
import { telfyCallTitle } from '@/lib/telfyRules';
import { telfyDispatchFilter } from '../../supabase/functions/_shared/telfy-push-plan';

const mock = vi.hoisted(() => ({ action: vi.fn() }));
vi.mock('@/lib/telfy', () => ({ telfyAction: mock.action }));
vi.mock('@/lib/twinVoice', () => ({ speakWithTwinVoice: vi.fn(), stopDeviceVoice: vi.fn() }));
vi.mock('@/lib/telfyNative', () => ({ vibrateTelfy: vi.fn() }));
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ currentLanguage: 'it' }) }));
vi.mock('@/components/AITransparencyNotice', () => ({ default: () => null }));
const call = { id: 'call-1', user_id: 'a', kind: 'reminder', occurrence_key: 'reminder:x:2026-12-29', message: 'Promemoria: segreto', status: 'ringing', attempt: 0, lead_minutes: 0 } as TelfyCall;
const onClose = vi.fn();
beforeEach(() => { vi.clearAllMocks(); mock.action.mockResolvedValue(call); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const open = () => render(<TelfyCallScreen call={call} settings={null} onClose={onClose} />);

describe('Telfy — tasti della chiamata in arrivo', () => {
  it('mostra il titolo senza anticipare il contenuto', () => {
    open();
    expect(screen.getByText('Promemoria')).toBeInTheDocument();
    expect(screen.queryByText(/segreto/)).not.toBeInTheDocument();
  });
  it.each([['10 minuti', 10], ['50 minuti', 50], ['1 ora', 60], ['3 ore', 180], ['12 ore', 720]])('giallo: %s agisce al primo tocco', async (label, minutes) => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Scegli quando richiamare' }));
    expect(screen.getAllByRole('button', { name: /^Richiama tra/ })).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: `Richiama tra ${label}` }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mock.action.mock.calls).toEqual([['snooze', 'call-1', undefined, minutes]]);
  });
  it('rosso: chiude definitivamente', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi chiamata' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mock.action.mock.calls).toEqual([['cancel', 'call-1', undefined, undefined]]);
  });
  it('mentre si sceglie non scade dopo 30 secondi, ma non resta aperta per sempre', async () => {
    vi.useFakeTimers(); open();
    fireEvent.click(screen.getByRole('button', { name: 'Scegli quando richiamare' }));
    await act(async () => { vi.advanceTimersByTime(59_000); });
    expect(mock.action).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(1_000); });
    expect(mock.action.mock.calls).toEqual([['miss', 'call-1']]);
  });
});

describe('Telfy — titolo e programmazione', () => {
  it.each([
    ['joke:2026-12-29', 'joke', null, 'Battuta del giorno'],
    ['joke:2026-12-29:prealert:10', 'reminder', 'Preavviso', 'Battuta del giorno'],
    ['agenda:x:1', 'reminder', 'Agenda AI: x', 'Agenda AI'],
    ['alarm:x:2026-12-29', 'reminder', 'Sveglia: x', 'Sveglia'],
    ['routine:x:2026-12-29', 'reminder', 'Routine: x', 'Routine'],
    ['function:x:1:prealert:10', 'reminder', 'Preavviso di 10 minuti. Mio Calendario: Riunione', 'Mio Calendario'],
    ['function:x:1', 'reminder', 'Timer: il conto alla rovescia è terminato.', 'Timer'],
    ['globe:x:red', 'reminder', 'Allerta', 'Globe Alert'],
  ])('%s', (occurrence_key, kind, message, title) => {
    expect(telfyCallTitle({ occurrence_key, kind, message })).toBe(title);
  });
  it('affida subito alle notifiche anche un rinvio di 12 ore', () => {
    expect(telfyDispatchFilter(new Date('2026-12-29T20:00:00Z'))).toBe('due_at.lte.2026-12-29T20:20:00.000Z,and(status.eq.snoozed,due_at.lte.2026-12-30T08:20:00.000Z)');
  });
});
