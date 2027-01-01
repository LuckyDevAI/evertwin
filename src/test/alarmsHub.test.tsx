import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AlarmsHub from '@/components/AlarmsHub';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ currentLanguage: 'it', t: () => 'Sveglie' }) }));
vi.mock('@/components/AlarmsManager', () => ({ default: () => <p>Elenco sveglie</p> }));
vi.mock('@/components/TimerManager', async () => {
  const { useState } = await import('react');
  return { default: ({ modeOverride }: { modeOverride?: string }) => {
    const [running, setRunning] = useState(false);
    return <button onClick={() => setRunning(true)}>{running ? 'In corso' : `Avvia ${modeOverride}`}</button>;
  } };
});
beforeEach(cleanup);
describe('Timer e cronometro dentro Sveglie', () => {
  it('non apre il timer prima della scelta esplicita e conserva la sessione tra le schede', async () => {
    render(<MemoryRouter initialEntries={['/home?tab=alarms']}><AlarmsHub /></MemoryRouter>);
    await screen.findByText('Elenco sveglie');
    expect(screen.queryByRole('button', { name: /Avvia/ })).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Cronometro' }), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole('button', { name: 'Avvia stopwatch' }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Sveglie' }), { button: 0, ctrlKey: false });
    expect(screen.queryByRole('button', { name: 'In corso' })).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Cronometro' }), { button: 0, ctrlKey: false });
    expect(await screen.findByRole('button', { name: 'In corso' })).toBeInTheDocument();
  });
  it('riapre il timer dal collegamento interno salvato', async () => {
    render(<MemoryRouter initialEntries={['/home?tab=alarms&alarmTool=timer']}><AlarmsHub /></MemoryRouter>);
    expect(await screen.findByRole('button', { name: 'Avvia countdown' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Timer' })).toHaveAttribute('aria-selected', 'true');
  });
});