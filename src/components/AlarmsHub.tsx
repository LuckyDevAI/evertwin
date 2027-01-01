import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLanguage } from '@/hooks/useLanguage';

const AlarmsManager = lazy(() => import('./AlarmsManager'));
const TimerManager = lazy(() => import('./TimerManager'));

export default function AlarmsHub({ preset, onPresetUsed }: { preset?: { minutes: number; seconds: number } | null; onPresetUsed?: () => void }) {
  const [params, setParams] = useSearchParams();
  const { currentLanguage, t } = useLanguage();
  const section = preset ? 'timer' : ['timer', 'stopwatch'].includes(params.get('alarmTool') || '') ? params.get('alarmTool')! : 'alarms';
  const [timerOpened, setTimerOpened] = useState(section !== 'alarms');
  useEffect(() => { if (section !== 'alarms') setTimerOpened(true); }, [section]);
  return <div className="space-y-4">
    <Tabs value={section} onValueChange={value => setParams(previous => { const next = new URLSearchParams(previous); next.set('alarmTool', value); return next; })}>
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="alarms">{t('tab.alarms')}</TabsTrigger>
        <TabsTrigger value="timer">Timer</TabsTrigger>
        <TabsTrigger value="stopwatch">{currentLanguage === 'it' ? 'Cronometro' : 'Stopwatch'}</TabsTrigger>
      </TabsList>
    </Tabs>
    <Suspense fallback={<p role="status">{currentLanguage === 'it' ? 'Caricamento…' : 'Loading…'}</p>}>
      <div hidden={section !== 'alarms'}><AlarmsManager onSave={() => {}} /></div>
      {(timerOpened || section !== 'alarms') && <div hidden={section === 'alarms'}><TimerManager modeOverride={section === 'alarms' ? undefined : section === 'stopwatch' ? 'stopwatch' : 'countdown'} hideModeToggle preset={preset} onPresetUsed={onPresetUsed} /></div>}
    </Suspense>
  </div>;
}